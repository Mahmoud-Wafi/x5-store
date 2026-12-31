from .base import *  # noqa

DEBUG = True
# أثناء التطوير: الـ OTP بيتطبع في التيرمنال. حط OTP_CONSOLE_ONLY=False في .env عشان تبعت واتساب حقيقي.
OTP_CONSOLE_ONLY = env.bool("OTP_CONSOLE_ONLY", default=True)
# بدون Redis: Celery بينفذ التاسكات فورًا لو CELERY_ALWAYS_EAGER=1
CELERY_TASK_ALWAYS_EAGER = env.bool("CELERY_ALWAYS_EAGER", default=False)

import sys  # noqa: E402

if "test" in sys.argv:  # الاختبارات من غير Redis
    CELERY_TASK_ALWAYS_EAGER = True
    CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
    REST_FRAMEWORK = {
        **REST_FRAMEWORK,
        "DEFAULT_THROTTLE_RATES": {k: "1000/minute" for k in REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]},
    }
