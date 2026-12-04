#!/usr/bin/env python3
"""Build a single self-contained HTML preview page that embeds all screenshots as base64.
The user can open this file directly in a browser — no server, no other files needed.
"""
import base64
import os

PREVIEWS_DIR = "/home/z/my-project/download/previews"
OUT = "/home/z/my-project/download/preview.html"

# ترتيب عرض الصفحات + عناوين عربية
SECTIONS = [
    ("dashboard",  "📊 Dashboard — لوحة التحكم"),
    ("treasury",   "🏦 الخزائن — حركات + إجمالي"),
    ("customers",  "👥 العملاء"),
    ("vehicles",   "🚗 المركبات"),
    ("jobs",       "🔧 أوامر العمل"),
    ("payments",   "💰 المدفوعات"),
    ("reports",    "📈 التقارير"),
    ("employees",  "👔 الموظفين"),
    ("attendance", "⏰ الحضور والانصراف"),
    ("payroll",    "💵 الرواتب"),
    ("inventory",  "📦 المخزون"),
    ("purchases",  "🛒 المشتريات"),
    ("services",   "🛠️ الخدمات"),
    ("settings",   "⚙️ الإعدادات"),
]

def img_b64(name):
    path = os.path.join(PREVIEWS_DIR, f"{name}.png")
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode()

cards = []
for name, label in SECTIONS:
    b64 = img_b64(name)
    cards.append(f'''
    <section class="card" id="{name}">
      <h2 class="card-title">{label}</h2>
      <img src="data:image/png;base64,{b64}" alt="{name}" loading="lazy" />
    </section>''')

html = f'''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HIGHEND CAR PROTECTION — معاينة النظام</title>
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    font-family: "Segoe UI", "Cairo", "Tahoma", system-ui, sans-serif;
    background: #0b0f14;
    color: #e8eaed;
    line-height: 1.6;
    padding: 24px 16px 80px;
  }}
  .header {{
    text-align: center;
    max-width: 1200px;
    margin: 0 auto 32px;
    padding: 32px 20px;
    background: linear-gradient(135deg, #1a2332 0%, #0f1729 100%);
    border: 1px solid #1f2937;
    border-radius: 16px;
  }}
  .header h1 {{
    font-size: clamp(1.6rem, 4vw, 2.4rem);
    color: #60a5fa;
    margin-bottom: 8px;
    font-weight: 800;
  }}
  .header p {{
    color: #9ca3af;
    font-size: clamp(0.9rem, 2vw, 1.1rem);
  }}
  .nav {{
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
    max-width: 1200px;
    margin: 0 auto 32px;
  }}
  .nav a {{
    padding: 8px 14px;
    background: #1a2332;
    color: #cbd5e1;
    text-decoration: none;
    border-radius: 8px;
    font-size: 0.9rem;
    border: 1px solid #1f2937;
    transition: all 0.2s;
  }}
  .nav a:hover {{
    background: #2563eb;
    color: #fff;
    border-color: #2563eb;
  }}
  .container {{
    max-width: 1200px;
    margin: 0 auto;
    display: grid;
    gap: 32px;
  }}
  .card {{
    background: #0f1729;
    border: 1px solid #1f2937;
    border-radius: 12px;
    overflow: hidden;
  }}
  .card-title {{
    padding: 16px 20px;
    font-size: 1.1rem;
    color: #e8eaed;
    border-bottom: 1px solid #1f2937;
    background: #131c2e;
    font-weight: 600;
  }}
  .card img {{
    display: block;
    width: 100%;
    height: auto;
  }}
  .footer {{
    text-align: center;
    max-width: 1200px;
    margin: 48px auto 0;
    padding: 24px;
    color: #6b7280;
    font-size: 0.85rem;
    border-top: 1px solid #1f2937;
  }}
  .note {{
    max-width: 1200px;
    margin: 0 auto 24px;
    padding: 14px 18px;
    background: #1a2332;
    border-right: 4px solid #60a5fa;
    border-radius: 8px;
    color: #cbd5e1;
    font-size: 0.9rem;
  }}
  .note a {{ color: #60a5fa; }}
  @media (max-width: 640px) {{
    body {{ padding: 12px 8px 60px; }}
    .card-title {{ font-size: 1rem; padding: 12px 14px; }}
    .nav a {{ font-size: 0.8rem; padding: 6px 10px; }}
  }}
</style>
</head>
<body>
  <header class="header">
    <h1>HIGHEND CAR PROTECTION</h1>
    <p>ERP &amp; CRM — معاينة مباشرة للنظام</p>
  </header>

  <nav class="nav">
    {''.join(f'<a href="#{name}">{label.split("—")[0].strip()}</a>' for name, label in SECTIONS)}
  </nav>

  <div class="note">
    💡 دي معاينة ثابتة (screenshots) للصفحات الرئيسية. للتشغيل التفاعلي الكامل، نزّل
    <strong>highendcar-source.tar.gz</strong> واتبع خطوات <strong>README.md</strong>.
  </div>

  <main class="container">
    {''.join(cards)}
  </main>

  <footer class="footer">
    HIGHEND CAR PROTECTION — نظام إدارة مراكز خدمة وحماية السيارات
  </footer>
</body>
</html>
'''

with open(OUT, "w", encoding="utf-8") as f:
    f.write(html)

size_kb = os.path.getsize(OUT) // 1024
print(f"✓ تم إنشاء {OUT}")
print(f"  الحجم: {size_kb} KB ({size_kb/1024:.1f} MB)")
print(f"  عدد الصفحات: {len(SECTIONS)}")
