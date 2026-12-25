from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
img = Image.new('RGB', (W, H))
px = img.load()
for y in range(H):
    for x in range(W):
        t = (x / W * 0.5) + (y / H * 0.5)
        px[x, y] = (int(255 - 20 * t), int(170 + 40 * t), int(60 + 90 * t))

d = ImageDraw.Draw(img)

def font(size):
    for name in ('DejaVuSans-Bold.ttf', 'Arial Bold.ttf', 'Arial.ttf'):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()

d.ellipse((820, 90, 1100, 370), fill=(255, 245, 200))
d.text((80, 200), 'SUNLINE', font=font(130), fill=(30, 30, 40))
d.text((84, 360), 'Good news, in 3D. Scroll the light.', font=font(44), fill=(30, 30, 40))
d.text((84, 520), 'poidh bounty #1627', font=font(32), fill=(60, 60, 70))
img.save('og.png')
print('og.png written')
