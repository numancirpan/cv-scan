# CV Scan icon: gradient tile, frosted-glass CV sheet, glass magnifier. Drawn at 1024px, downsampled.
import sys
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1]
S = 1024
a1, a2 = (0x6a, 0x5c, 0xff), (0x22, 0xb8, 0xff)

def gradient(size, c1, c2):
    g = Image.new('RGB', (size, size))
    px = g.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1))
            px[x, y] = tuple(round(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
    return g

def layer():
    return Image.new('RGBA', (S, S), (0, 0, 0, 0))

# tile
tile_mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(tile_mask).rounded_rectangle((0, 0, S - 1, S - 1), radius=int(S * .22), fill=255)
icon = layer()
icon.paste(gradient(S, a1, a2), (0, 0), tile_mask)

# soft light blobs behind the glass so the frosting has something to show
blobs = layer()
d = ImageDraw.Draw(blobs)
d.ellipse((S * .05, S * .02, S * .55, S * .5), fill=(255, 190, 240, 120))
d.ellipse((S * .5, S * .55, S * 1.0, S * 1.05), fill=(140, 240, 255, 110))
blobs = blobs.filter(ImageFilter.GaussianBlur(S * .08))
icon = Image.alpha_composite(icon, Image.composite(blobs, layer(), tile_mask))

# frosted CV sheet
sheet = (S * .2, S * .14, S * .68, S * .78)
shadow = layer()
ImageDraw.Draw(shadow).rounded_rectangle([v + S * .02 for v in sheet], radius=S * .06, fill=(30, 20, 90, 70))
icon = Image.alpha_composite(icon, shadow.filter(ImageFilter.GaussianBlur(S * .03)))
glass = layer()
d = ImageDraw.Draw(glass)
d.rounded_rectangle(sheet, radius=S * .06, fill=(255, 255, 255, 95), outline=(255, 255, 255, 200), width=int(S * .012))
x0, y0, x1, _ = sheet
d.ellipse((x0 + S * .07, y0 + S * .08, x0 + S * .17, y0 + S * .18), fill=(255, 255, 255, 230))  # avatar
for i, w in enumerate((.20, .14)):
    y = y0 + S * (.1 + i * .06)
    d.rounded_rectangle((x0 + S * .21, y, x0 + S * (.21 + w), y + S * .028), radius=S * .014, fill=(255, 255, 255, 220))
for i in range(3):
    y = y0 + S * (.27 + i * .075)
    d.rounded_rectangle((x0 + S * .07, y, x1 - S * .07 - (S * .08 if i == 2 else 0), y + S * .028), radius=S * .014, fill=(255, 255, 255, 170))
icon = Image.alpha_composite(icon, glass)

# magnifier: handle, glass lens, white ring, glint
cx, cy, r = S * .64, S * .62, S * .17
mag = layer()
d = ImageDraw.Draw(mag)
hw = S * .075
d.line((cx + r * .72, cy + r * .72, S * .86, S * .84), fill=(255, 255, 255, 255), width=int(hw))
d.ellipse((S * .86 - hw / 2, S * .84 - hw / 2, S * .86 + hw / 2, S * .84 + hw / 2), fill=(255, 255, 255, 255))
d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 255, 255, 70))
d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(255, 255, 255, 255), width=int(S * .045))
d.arc((cx - r * .62, cy - r * .62, cx + r * .62, cy + r * .62), 200, 260, fill=(255, 255, 255, 230), width=int(S * .025))
shadow = layer()
ImageDraw.Draw(shadow).ellipse((cx - r + S * .02, cy - r + S * .03, cx + r + S * .02, cy + r + S * .03), outline=(30, 20, 90, 90), width=int(S * .05))
icon = Image.alpha_composite(icon, shadow.filter(ImageFilter.GaussianBlur(S * .02)))
icon = Image.alpha_composite(icon, mag)

# glossy top highlight across the tile
gloss = layer()
ImageDraw.Draw(gloss).ellipse((-S * .3, -S * .75, S * 1.3, S * .42), fill=(255, 255, 255, 38))
icon = Image.alpha_composite(icon, Image.composite(gloss, layer(), tile_mask))

icon.resize((512, 512), Image.LANCZOS).save(f'{out}/preview512.png')
for size in (16, 48, 128):
    icon.resize((size, size), Image.LANCZOS).save(f'{out}/icon{size}.png')
print('ok')
