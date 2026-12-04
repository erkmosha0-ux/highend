import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

interface ScanResult {
  make?: string
  model?: string
  year?: number | null
  color?: string
  plate?: string
  odometerKm?: number | null
  damages?: string
}

// Translate common Chinese error messages from the upstream Z.AI API
function translateError(msg: string): string {
  if (!msg) return 'AI scan failed'
  if (/额度|余额|quota|insufficient/i.test(msg)) return 'AI quota exhausted. Contact admin.'
  if (/超时|timeout/i.test(msg)) return 'AI request timed out. Try again.'
  if (/无效|invalid|参数|parameter/i.test(msg)) return 'Invalid request to AI service.'
  if (/网络|network|connection/i.test(msg)) return 'Network error reaching AI service.'
  if (/权限|permission|denied|forbidden/i.test(msg)) return 'AI service permission denied.'
  return msg
}

function parseAIResponse(text: string): ScanResult {
  if (!text) return {}
  // Try JSON first (single or array)
  try {
    const parsed = JSON.parse(text)
    return normalize(parsed)
  } catch {
    // continue
  }

  // Sometimes the upstream wraps JSON in SSE-like "data:" lines
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  for (const ln of lines) {
    const m = /^data:\s*(.+)$/i.exec(ln)
    if (m) {
      try {
        const parsed = JSON.parse(m[1])
        return normalize(parsed)
      } catch {
        // continue
      }
    }
  }

  // Last resort: try to find a JSON object inside the text
  const match = text.match(/\{[\s\S]*\}/)
  if (match) {
    try {
      const parsed = JSON.parse(match[0])
      return normalize(parsed)
    } catch {
      // continue
    }
  }

  return {}
}

function normalize(parsed: any): ScanResult {
  if (!parsed) return {}
  if (Array.isArray(parsed)) parsed = parsed[0] || {}
  const out: ScanResult = {}
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      if (parsed[k] !== undefined && parsed[k] !== null && parsed[k] !== '') return parsed[k]
    }
    return undefined
  }
  const make = pick('make', 'Make', 'brand', 'Brand', 'العلامة', 'الماركة')
  if (make) out.make = String(make)
  const model = pick('model', 'Model', 'الموديل')
  if (model) out.model = String(model)
  const year = pick('year', 'Year', 'السنة', 'سنة')
  if (year) {
    const y = parseInt(String(year).replace(/[^0-9]/g, '').slice(0, 4), 10)
    if (!isNaN(y) && y > 1900 && y < 2100) out.year = y
  }
  const color = pick('color', 'Color', 'اللون')
  if (color) out.color = String(color)
  const plate = pick('plate', 'licensePlate', 'Plate', 'اللوحة', 'رقم_اللوحة')
  if (plate) out.plate = String(plate)
  const odo = pick('odometer', 'odometerKm', 'mileage', 'العداد', 'قراءة_العداد')
  if (odo) {
    const n = parseInt(String(odo).replace(/[^0-9]/g, ''), 10)
    if (!isNaN(n)) out.odometerKm = n
  }
  const dmg = pick('damages', 'damage', 'الأضرار', 'أضرار', 'damagesNotes')
  if (dmg) out.damages = String(dmg)
  return out
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const images: string[] = body.images || (body.image ? [body.image] : [])

    if (!images.length) {
      return NextResponse.json(
        { ok: false, error: 'no_image', messageAr: 'الرجاء رفع صورة أولاً', messageEn: 'Please upload an image first' },
        { status: 400 }
      )
    }

    // Initialize Z.AI SDK (server-side only)
    let zai: any
    try {
      zai = await ZAI.create()
    } catch (initErr: any) {
      console.error('ZAI init failed', initErr)
      return NextResponse.json(
        { ok: false, error: 'ai_init_failed', messageAr: 'تعذر تهيئة خدمة الذكاء الاصطناعي', messageEn: 'AI service init failed' },
        { status: 500 }
      )
    }

    // Build content parts (text + images)
    const prompt = `Analyze the vehicle in the provided photo(s) and extract these fields as a single JSON object (no markdown, no explanation):
{
  "make": "manufacturer name (e.g. Toyota, BMW, Hyundai)",
  "model": "model name (e.g. Camry, X5, Tucson)",
  "year": 2020,
  "color": "exterior color",
  "plate": "license plate text exactly as shown",
  "odometer": 0,
  "damages": "short description of visible damage, scratches, dents, or empty string if none"
}
Return ONLY the JSON. If a field cannot be determined from the photo, use null. For make/model/color/damages respond in English. If the plate has Arabic characters, transcribe them in Arabic.`

    const content: any[] = [{ type: 'text', text: prompt }]
    for (const img of images) {
      if (!img) continue
      const url = img.startsWith('data:') ? img : img
      content.push({ type: 'image_url', image_url: { url } })
    }

    let result: ScanResult = {}
    let rawText = ''

    try {
      // ZAI.chat.completions.createVision — non-streaming
      const completion: any = await zai.chat.completions.createVision({
        model: 'glm-4v-plus',
        messages: [
          { role: 'system', content: 'You are a vehicle inspection assistant. Return ONLY a JSON object.' },
          { role: 'user', content }
        ],
        stream: false,
        temperature: 0.1,
        thinking: { type: 'disabled' },
      })

      // Defensive extraction: read as text first
      if (completion && typeof completion === 'object') {
        if (typeof (completion as any).text === 'string') {
          rawText = (completion as any).text
        } else if (completion.choices?.[0]?.message?.content) {
          const c = completion.choices[0].message.content
          rawText = typeof c === 'string' ? c : JSON.stringify(c)
        } else if (completion.choices?.[0]?.delta?.content) {
          rawText = completion.choices[0].delta.content
        } else {
          rawText = JSON.stringify(completion)
        }
      }
      result = parseAIResponse(rawText)
    } catch (apiErr: any) {
      console.error('ZAI vision API error', apiErr)
      const msg = apiErr?.message || String(apiErr)
      return NextResponse.json(
        {
          ok: false,
          error: 'ai_call_failed',
          messageAr: translateError(msg),
          messageEn: translateError(msg),
          raw: msg,
        },
        { status: 502 }
      )
    }

    if (!result.make && !result.model && !result.plate && !result.damages) {
      // Instead of returning an error, return the raw response with ok:true
      // so the frontend can show whatever the AI returned (even if all null)
      // and let the user fill in fields manually
      return NextResponse.json({
        ok: true,
        ...result,
        warning: 'AI could not extract clear data — please fill fields manually',
        raw: rawText?.slice(0, 400),
      })
    }

    return NextResponse.json({ ok: true, ...result })
  } catch (e: any) {
    console.error('ai-scan route error', e)
    return NextResponse.json(
      { ok: false, error: 'server_error', messageAr: 'خطأ في الخادم', messageEn: 'Server error', raw: e.message },
      { status: 500 }
    )
  }
}
