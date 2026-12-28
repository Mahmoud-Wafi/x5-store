import re

_DIACRITICS = re.compile(r"[\u064B-\u0652\u0640]")
_SPACES = re.compile(r"\s+")

# مرادفات بسيطة تساعد البحث بالعربي والإنجليزي والدارج المصري
SYNONYMS = {
    "شتا": ["شتاء", "winter"],
    "شتاء": ["شتا", "شتوي", "winter"],
    "شتوي": ["شتاء", "winter"],
    "winter": ["شتاء", "الشتاء"],
    "صيف": ["صيفي", "summer"],
    "صيفي": ["صيف", "summer"],
    "summer": ["صيف", "الصيف"],
    "اطفال": ["طفل", "kids", "اولاد"],
    "طفل": ["اطفال", "kids"],
    "kids": ["اطفال", "الاطفال"],
    "رجالي": ["رجال", "men"],
    "men": ["رجالي"],
    "جاكت": ["جاكيت", "jacket"],
    "جاكيت": ["جاكت", "jacket"],
    "تيشرت": ["تيشيرت", "tee"],
    "تيشيرت": ["تيشرت", "tee"],
    "هودى": ["هودي", "hoodie"],
    "hoodie": ["هودي"],
    "سويت": ["sweat", "سويتشيرت"],
    "بولو": ["polo"],
    "جينز": ["jeans", "بنطلون"],
    "بنطلون": ["pants", "جينز", "جوجر"],
    "شورت": ["shorts"],
    "قميص": ["shirt"],
    "كارديجان": ["cardigan"],
}


def normalize_ar(text: str) -> str:
    """أ/إ/آ ← ا، ى ← ي، ة ← ه، ؤ ← و، ئ ← ي، وتشيل التشكيل والمسافات الزيادة."""
    text = _DIACRITICS.sub("", text or "")
    for src in "أإآ":
        text = text.replace(src, "ا")
    text = text.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return _SPACES.sub(" ", text).strip().lower()


def token_variants(token: str) -> list[str]:
    """يولّد صيغ بديلة للكلمة: بدون 'ال' التعريف، مع/بدون ة/ه، ومرادفات شائعة."""
    norm = normalize_ar(token)
    if not norm:
        return []
    out = {norm}
    if norm.startswith("ال") and len(norm) >= 4:
        out.add(norm[2:])
    elif len(norm) >= 3 and norm.isascii() is False:
        out.add("ال" + norm)
    # ة / ه
    for base in list(out):
        if base.endswith("ه") and len(base) >= 3:
            out.add(base[:-1] + "ة")
        if base.endswith("ا") and len(base) >= 3:
            out.add(base + "ء")
        if base.endswith("اء") and len(base) >= 4:
            out.add(base[:-1])
        for syn in SYNONYMS.get(base, ()):
            out.add(normalize_ar(syn))
    return [x for x in out if x]


def search_tokens(text: str) -> list[str]:
    norm = normalize_ar(text)
    return [t for t in norm.split(" ") if t]
