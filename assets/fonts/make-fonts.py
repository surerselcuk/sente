# Ekran görüntüsü çubuğunun yazı tiplerini (.fnt + .png) üretir. Jimp'in kendi yazı tipinde ş, ğ, ı, İ yoktur.
# Kaynak: Noto Sans (SIL Open Font License 1.1). Çalıştırma: python3 make-fonts.py (Pillow gerekir)
import math, os
from PIL import Image, ImageDraw, ImageFont
SRC = '/usr/share/fonts/truetype/noto/NotoSans-%s.ttf'
CHARS = [chr(c) for r in ((32, 127), (160, 384)) for c in range(*r)] + list('–—‘’“”•…€₺→')
OUT = os.path.dirname(os.path.abspath(__file__))
for name, style, size, color in (('badge', 'Bold', 15, (255, 255, 255)), ('text', 'Regular', 18, (30, 41, 59)), ('info', 'Regular', 15, (100, 116, 139)), ('small', 'Regular', 12, (100, 116, 139))):
    font = ImageFont.truetype(SRC % style, size)
    ascent, descent = font.getmetrics()
    cell = [math.ceil(font.getlength(c)) + 6 for c in CHARS]
    height, width, x, y, places = ascent + descent + 2, 1024, 0, 0, []
    for w in cell:
        if x + w > width: x, y = 0, y + height
        places.append((x, y)); x += w
    mask = Image.new('L', (width, y + height), 0)
    draw = ImageDraw.Draw(mask)
    for c, (px, py) in zip(CHARS, places): draw.text((px + 3, py), c, font=font, fill=255)
    page = Image.new('RGBA', mask.size, color + (0,)); page.putalpha(mask)
    page.save(f'{OUT}/{name}.png', optimize=True)
    with open(f'{OUT}/{name}.fnt', 'w') as f:
        f.write(f'info face="Noto Sans {style}" size={size}\ncommon lineHeight={height} base={ascent} scaleW={width} scaleH={mask.height} pages=1 packed=0\npage id=0 file="{name}.png"\nchars count={len(CHARS)}\n')
        for c, w, (px, py) in zip(CHARS, cell, places):
            f.write(f'char id={ord(c)} x={px} y={py} width={w} height={height} xoffset=-3 yoffset=0 xadvance={round(font.getlength(c))} page=0 chnl=15\n')
