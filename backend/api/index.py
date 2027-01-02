"""مدخل Django على Vercel (Python serverless). كل الطلبات بتتحوّل هنا من vercel.json."""
import os
import sys
from pathlib import Path
from urllib.parse import unquote_to_bytes

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.prod")

from django.core.wsgi import get_wsgi_application  # noqa: E402

_django = get_wsgi_application()


def app(environ, start_response):
    """Vercel بيبعت PATH_INFO لسه percent-encoded. الـ WSGI لازم يبعته مفكوك (بايتات latin-1)،
    وإلا أي slug عربي (/api/products/بنطلون-كتان) يطلع 404."""
    path = environ.get("PATH_INFO", "")
    if "%" in path:
        environ["PATH_INFO"] = unquote_to_bytes(path).decode("latin-1")
    return _django(environ, start_response)
