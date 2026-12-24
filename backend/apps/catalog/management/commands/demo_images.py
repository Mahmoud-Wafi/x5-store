"""رسم صور ديمو للهدوم (مش صور حقيقية). بتتولّد محليًا من غير أي تحميل من النت."""
from PIL import Image, ImageDraw, ImageFilter

W, H = 900, 1200


def _shade(hex_color, f):
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return tuple(max(0, min(255, int(c * f))) for c in (r, g, b))


def _bg():
    img = Image.new("RGB", (W, H), "#F4F1EA")
    d = ImageDraw.Draw(img)
    for y in range(H):  # تدرّج خفيف
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(244 - 14 * t), int(241 - 14 * t), int(234 - 16 * t)))
    return img


def _tee(d, c, long_sleeve=False, collar=False):
    dark, light = _shade(c, 0.78), _shade(c, 1.12)
    s_end = 600 if long_sleeve else 400
    body = [(300, 230), (380, 200), (520, 200), (600, 230), (760, 300 if not long_sleeve else 360),
            (720, s_end), (640, s_end - 40), (630, 300), (630, 800), (270, 800), (270, 300),
            (260, s_end - 40), (180, s_end), (140, 360 if long_sleeve else 300)]
    d.polygon(body, fill=_shade(c, 1.0), outline=dark)
    d.polygon([(270, 300), (300, 230), (380, 200), (380, 800), (270, 800)], fill=_shade(c, 0.94))
    d.ellipse((385, 170, 515, 250), fill=_shade(c, 0.6) if not collar else light, outline=dark, width=3)
    d.line([(450, 250), (450, 800)], fill=dark, width=1) if collar else None
    d.line([(270, 765), (630, 765)], fill=dark, width=2)


def _hoodie(d, c):
    dark = _shade(c, 0.76)
    _tee(d, c, long_sleeve=True)
    d.ellipse((350, 140, 550, 300), fill=_shade(c, 0.88), outline=dark, width=3)
    d.ellipse((395, 175, 505, 285), fill=_shade(c, 0.55))
    d.rounded_rectangle((350, 560, 550, 680), radius=26, fill=_shade(c, 0.9), outline=dark, width=3)
    d.line([(430, 290), (430, 420)], fill="#EDEDED", width=5)
    d.line([(470, 290), (470, 420)], fill="#EDEDED", width=5)


def _jacket(d, c):
    dark = _shade(c, 0.72)
    _tee(d, c, long_sleeve=True, collar=True)
    d.line([(450, 250), (450, 800)], fill="#D8D8D8", width=6)
    d.polygon([(380, 200), (450, 250), (410, 330)], fill=_shade(c, 0.85), outline=dark)
    d.polygon([(520, 200), (450, 250), (490, 330)], fill=_shade(c, 0.85), outline=dark)
    for x in (340, 560):
        d.rounded_rectangle((x - 40, 600, x + 40, 630), radius=8, fill=_shade(c, 0.8), outline=dark)


def _shirt(d, c):
    dark = _shade(c, 0.74)
    _tee(d, c, collar=True)
    d.polygon([(380, 205), (450, 270), (420, 330)], fill=_shade(c, 1.15), outline=dark)
    d.polygon([(520, 205), (450, 270), (480, 330)], fill=_shade(c, 1.15), outline=dark)
    for y in range(340, 780, 80):
        d.ellipse((443, y, 457, y + 14), fill="#F5F5F5", outline=dark)


def _pants(d, c, short=False):
    dark = _shade(c, 0.76)
    end = 700 if short else 1040
    d.polygon([(290, 220), (610, 220), (650, end), (470, end), (450, 560), (430, end), (250, end)],
              fill=c, outline=dark)
    d.polygon([(290, 220), (450, 220), (450, 560), (430, end), (250, end)], fill=_shade(c, 0.93))
    d.rectangle((290, 200, 610, 262), fill=_shade(c, 0.85), outline=dark)
    d.line([(450, 262), (450, 560)], fill=dark, width=2)


def draw(kind: str, color_hex: str) -> Image.Image:
    img = _bg()
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((170, 1010, 730, 1080) if kind == "pants" else (170, 780, 730, 850) if kind != "shorts" else (170, 690, 730, 760), fill=(0, 0, 0, 55))
    img.paste(shadow.filter(ImageFilter.GaussianBlur(18)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(18)))
    d = ImageDraw.Draw(img)
    {"tee": lambda: _tee(d, color_hex), "polo": lambda: _tee(d, color_hex, collar=True),
     "hoodie": lambda: _hoodie(d, color_hex), "jacket": lambda: _jacket(d, color_hex),
     "shirt": lambda: _shirt(d, color_hex), "pants": lambda: _pants(d, color_hex),
     "shorts": lambda: _pants(d, color_hex, short=True),
     "sweat": lambda: _tee(d, color_hex, long_sleeve=True)}[kind]()
    d.text((W - 90, H - 50), "X5", fill=(70, 71, 99))
    # نقص الفراغ: قصّ حول الرسمة وكبّر
    box = {"pants": (60, 120, 840, 1160), "shorts": (60, 120, 840, 880)}.get(kind, (60, 100, 840, 920))
    img = img.crop(box)
    out = Image.new("RGB", (W, H), "#F4F1EA")
    img.thumbnail((W - 80, H - 120))
    out.paste(img, ((W - img.width) // 2, (H - img.height) // 2))
    return out
