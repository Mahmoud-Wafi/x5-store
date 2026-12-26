"""مكان واحد لتحويل روابط الصور المخزّنة (relative) لروابط كاملة يقدر المتصفح يفتحها."""
from django.conf import settings


def absolutize(url, request=None):
    """
    - لينك كامل (http/https) أو فاضي: يرجع زي ما هو.
    - لينك بيبدأ بـ "/": لو PUBLIC_BASE_URL مضبوط نستخدمه، وإلا نبنيه من الـrequest الحالي.
    """
    if not url or not url.startswith("/") or url.startswith("//"):
        return url or ""
    if settings.PUBLIC_BASE_URL:
        return settings.PUBLIC_BASE_URL.rstrip("/") + url
    if request is not None:
        return request.build_absolute_uri(url)
    return url
