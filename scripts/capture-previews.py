"""Capture screenshots of the main pages of HIGHEND CAR PROTECTION ERP.

يفتح كل صفحة، يستنى التحميل، ويأخذ screenshot عالي الجودة.
"""
import asyncio
import os
from playwright.async_api import async_playwright

OUT = "/home/z/my-project/download/previews"
os.makedirs(OUT, exist_ok=True)

# الصفحات الرئيسية + التسمية
PAGES = [
    ("/", "dashboard"),
    ("/?v=customers", "customers"),
    ("/?v=vehicles", "vehicles"),
    ("/?v=jobs", "jobs"),
    ("/?v=treasury", "treasury"),
    ("/?v=payments", "payments"),
    ("/?v=reports", "reports"),
    ("/?v=employees", "employees"),
    ("/?v=attendance", "attendance"),
    ("/?v=payroll", "payroll"),
    ("/?v=inventory", "inventory"),
    ("/?v=purchases", "purchases"),
    ("/?v=services", "services"),
    ("/?v=settings", "settings"),
]

BASE = "http://localhost:3000"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            device_scale_factor=2,
            locale="ar-EG",
        )
        page = await context.new_page()
        results = []
        for path, name in PAGES:
            url = f"{BASE}{path}"
            try:
                await page.goto(url, wait_until="networkidle", timeout=30000)
                await page.wait_for_timeout(1500)  # استنى الرسوم
                out = f"{OUT}/{name}.png"
                await page.screenshot(path=out, full_page=False)
                size = os.path.getsize(out)
                ok = size > 5000
                results.append((name, path, ok, size))
                print(f"{'OK ' if ok else 'FAIL'} {name:12s} {path:30s} {size:>8d} bytes")
            except Exception as e:
                results.append((name, path, False, 0))
                print(f"ERR {name:12s} {path:30s} {e}")
        await browser.close()

        ok_count = sum(1 for r in results if r[2])
        print(f"\n=== {ok_count}/{len(results)} صفحة اتصوّرت بنجاح ===")
        return results

if __name__ == "__main__":
    asyncio.run(main())
