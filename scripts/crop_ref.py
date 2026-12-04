#!/usr/bin/env python3
"""Crop reference screenshot into zoomed regions for design study."""
from PIL import Image

src = "/home/z/my-project/upload/pasted_image_1795209961331.png"
out = "/home/z/my-project/download/ref-shots"
import os
os.makedirs(out, exist_ok=True)

im = Image.open(src)
print("size:", im.size)

w, h = im.size

# 1) Top bar: title + date
im.crop((0, 0, w, 60)).resize((w * 2, 120), Image.LANCZOS).save(f"{out}/crop-top.png")

# 2) Right card (نقدى) full
im.crop((1000, 60, w, 320)).resize(((w - 1000) * 2, 520), Image.LANCZOS).save(f"{out}/crop-card-cash.png")

# 3) Middle card (مصطكة ١) full
im.crop((520, 60, 990, 320)).resize((940, 520), Image.LANCZOS).save(f"{out}/crop-card-wallet.png")

# 4) Net balance bar + yellow section below
im.crop((0, 570, w, h)).resize((w * 2, (h - 570) * 2), Image.LANCZOS).save(f"{out}/crop-netbar.png")

# 5) Sample exact pixel colors
def px(x, y):
    r, g, b = im.convert("RGB").getpixel((x, y))
    return f"#{r:02x}{g:02x}{b:02x}"

print("page bg:", px(700, 560), px(10, 400))
print("card bg:", px(750, 200), px(1200, 200))
print("big number navy (20000.00):", px(600, 175), px(620, 175))
print("green (داخل value):", px(735, 250), px(740, 252))
print("red (خارج value):", px(590, 250), px(592, 252))
print("net bar bg:", px(700, 640), px(400, 645))
print("net number color:", px(180, 645), px(200, 650))
print("yellow bar:", px(700, 693), px(700, 690))
print("title color:", px(1400, 33), px(1380, 33))
print("icon chip bg (نقدى):", px(1435, 95), px(1437, 97))
print("phone gray:", px(760, 130))
print("label gray (افتتاحى):", px(1350, 228))
