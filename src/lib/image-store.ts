import { promises as fs } from 'fs'
import path from 'path'

const PHOTOS_DIR = path.join(process.cwd(), 'public', 'vehicle-photos')

async function ensureDir() {
  try {
    await fs.mkdir(PHOTOS_DIR, { recursive: true })
  } catch {
    // ignore
  }
}

// Decodes a single base64 data URL and writes to /public/vehicle-photos/
// Returns the public URL path (e.g. /vehicle-photos/abc.jpg)
export async function saveDataUrlToFile(dataUrl: string): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:')) {
    return dataUrl || ''
  }
  await ensureDir()
  const matches = /^data:(.+?);base64,(.*)$/.exec(dataUrl)
  if (!matches) return ''
  const mime = matches[1]
  const buf = Buffer.from(matches[2], 'base64')
  const ext =
    mime.includes('png') ? 'png' :
    mime.includes('webp') ? 'webp' :
    mime.includes('gif') ? 'gif' :
    'jpg'
  const name = `ph_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`
  const filePath = path.join(PHOTOS_DIR, name)
  await fs.writeFile(filePath, buf)
  return `/vehicle-photos/${name}`
}

// Saves a list of data URLs (or already-public URLs which pass through unchanged)
export async function saveDataUrlsToFile(items: (string | undefined | null)[]): Promise<string[]> {
  const out: string[] = []
  for (const it of items) {
    if (!it) continue
    if (it.startsWith('data:')) {
      const u = await saveDataUrlToFile(it)
      if (u) out.push(u)
    } else {
      out.push(it)
    }
  }
  return out
}
