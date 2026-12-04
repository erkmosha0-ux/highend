#!/usr/bin/env python3
"""Sample exact colors from reference screenshot regions."""
from PIL import Image
from collections import Counter

src = "/home/z/my-project/upload/pasted_image_1795209961331.png"
im = Image.open(src).convert("RGB")
w, h = im.size
print("size:", (w, h))

def dominant(box, exclude_white=True, n=6):
    """Most common colors in a region."""
    region = im.crop(box)
    cnt = Counter(region.getdata())
    items = []
    for (r, g, b), c in cnt.most_common(200):
        if exclude_white and r > 235 and g > 235 and b > 235:
            continue
        items.append((f"#{r:02x}{g:02x}{b:02x}", c))
        if len(items) >= n:
            break
    return items

# Middle card (مصطكة ١): box approx (530, 65, 980, 320)
print("\n-- middle card region --")
print("big number area:", dominant((560, 155, 730, 200)))
print("stats labels:", dominant((600, 215, 900, 240)))
print("stats values:", dominant((560, 240, 930, 265)))
print("phone area:", dominant((690, 120, 850, 145)))
print("name area:", dominant((700, 85, 850, 115)))
print("icon chip:", dominant((930, 80, 970, 115)))

# Right card (نقدى)
print("\n-- right card (نقدى) --")
print("name:", dominant((1300, 80, 1450, 115)))
print("big number:", dominant((1040, 130, 1220, 200)))
print("updated label:", dominant((1180, 280, 1420, 305)))

# Top title
print("\n-- top --")
print("title:", dominant((1290, 15, 1460, 50)))
print("date:", dominant((60, 20, 240, 45)))

# Net bar
print("\n-- net bar --")
print("bg:", dominant((100, 600, 1400, 680), exclude_white=False))
print("label:", dominant((1150, 615, 1400, 665)))
print("number:", dominant((90, 610, 320, 675)))

# bottom yellow
print("\n-- bottom strip --")
print("y685-690:", dominant((100, 684, 1400, 690), exclude_white=False))
