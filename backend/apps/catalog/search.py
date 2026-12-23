import re

_DIACRITICS = re.compile(r"[\u064B-\u0652\u0640]")


def normalize_ar(text: str) -> str:
    """أ/إ/آ ← ا، ى ← ي، ة ← ه، وتشيل التشكيل."""
    text = _DIACRITICS.sub("", text or "")
    for src in "أإآ":
        text = text.replace(src, "ا")
    return text.replace("ى", "ي").replace("ة", "ه").strip().lower()
