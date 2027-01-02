from django.core.exceptions import ImproperlyConfigured

from .base import *  # noqa

DEBUG = False
OTP_CONSOLE_ONLY = False

if not SECRET_KEY or SECRET_KEY == "dev-insecure-change-me":
    raise ImproperlyConfigured("SECRET_KEY environment variable must be set in production")

# Reverse proxy SSL headers (Render / Koyeb / Railway / Cloudflare)
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
USE_X_FORWARDED_HOST = True
SECURE_SSL_REDIRECT = env.bool("SECURE_SSL_REDIRECT", default=True)
SECURE_REDIRECT_EXEMPT = [r"^healthz$", r"^internal/cron/"]  # فحص Render والـ cron بيكلموا بـ http داخلي
SECURE_HSTS_SECONDS = env.int("SECURE_HSTS_SECONDS", default=31536000)
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SECURE_CONTENT_TYPE_NOSNIFF = True
REFERRER_POLICY = "strict-origin-when-cross-origin"
X_FRAME_OPTIONS = "DENY"

# Cookies hardening
SESSION_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_AGE = 60 * 60 * 24 * 14  # 14 يوم
CSRF_COOKIE_SECURE = True
CSRF_COOKIE_SAMESITE = "Lax"

# WhiteNoise for Django admin static files
if "whitenoise.middleware.WhiteNoiseMiddleware" not in MIDDLEWARE:
    MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

# Neon (pooler/PgBouncer): من غير cursors على السيرفر، واتصال قصير
DATABASES["default"]["CONN_MAX_AGE"] = 0
DATABASES["default"]["CONN_HEALTH_CHECKS"] = True
DATABASES["default"]["DISABLE_SERVER_SIDE_CURSORS"] = True

# Upstash بيشتغل بـ TLS بس: لو اللينك redis:// على upstash.io نحوّله rediss:// لوحده
if "upstash.io" in REDIS_URL and REDIS_URL.startswith("redis://"):
    REDIS_URL = "rediss://" + REDIS_URL[len("redis://"):]
    CACHES = {"default": {"BACKEND": "django.core.cache.backends.redis.RedisCache", "LOCATION": REDIS_URL}}
    CELERY_BROKER_URL = CELERY_RESULT_BACKEND = REDIS_URL

# الـ hosts: دومين الباك (Render) + دومين الفرونت (Vercel بيبعت X-Forwarded-Host)
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=[]) + [h for h in [
    env("RENDER_EXTERNAL_HOSTNAME", default=""),
    env("VERCEL_URL", default=""),
    env("VERCEL_PROJECT_PRODUCTION_URL", default=""),
] if h]

# Single free-tier web instance fallback for background tasks
CELERY_TASK_ALWAYS_EAGER = env.bool("CELERY_TASK_ALWAYS_EAGER", default=True)

# الإنتاج بيرجّع JSON بس (من غير صفحة Browsable API اللي محتاجة ملفات static)
REST_FRAMEWORK = {
    **REST_FRAMEWORK,
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
}

# على Vercel مفيش collectstatic: تخزين static عادي بدل الـ manifest عشان مفيش 500 لو صفحة طلبت ملف static
if env("VERCEL", default=""):
    STORAGES = {
        **STORAGES,
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }

# Celery على rediss:// (TLS) لازم ssl_cert_reqs في اللينك، وإلا بيرمي ValueError
def _with_ssl(url: str) -> str:
    if url.startswith("rediss://") and "ssl_cert_reqs" not in url:
        return url + ("&" if "?" in url else "?") + "ssl_cert_reqs=CERT_REQUIRED"
    return url


CELERY_BROKER_URL = _with_ssl(CELERY_BROKER_URL)
if CELERY_TASK_ALWAYS_EAGER:
    # المهام بتتنفذ جوه الطلب نفسه: مفيش داعي نخزّن النتايج في Redis
    CELERY_RESULT_BACKEND = None
    CELERY_TASK_IGNORE_RESULT = True
else:
    CELERY_RESULT_BACKEND = _with_ssl(CELERY_RESULT_BACKEND)
