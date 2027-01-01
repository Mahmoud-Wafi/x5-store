# النشر المجاني: Vercel (فرونت + باك) + Neon + Upstash + Cloudinary

الباك بيتنشر على **Vercel كمان (مشروع تاني)** بدون Render وبدون بطاقة. لو عايز Render بدله شوف قسم "بديل: Render" في الآخر.

```
المتصفح ─► Vercel (Next.js) ─rewrite /api,/admin/api─► Vercel مشروع الباك (Django) ─► Neon (Postgres)
                                                              ├─► Upstash (Redis: كاش وحد الطلبات)
                                                              └─► Cloudinary (الصور)
```
الكوكيز بتتحط على دومين Vercel (الـ rewrite بيخلّي كل حاجة same-origin)، فمفيش مشاكل CORS ولا كوكيز طرف تالت.

## 0) أهم حاجة الأول: غيّر الأسرار اللي اتبعتت في الشات
أي رابط فيه باسورد اتكتب في شات أو اتحط في GitHub يعتبر مكشوف. غيّرهم قبل الإنتاج:
- **Neon:** Dashboard ثم Roles ثم `neondb_owner` ثم Reset password. هتاخد رابط جديد.
- **Upstash:** صفحة الـ database ثم Reset password (أو اعمل database جديدة).
- **Cloudinary:** Settings ثم API Keys ثم Generate new key، واحذف القديم.
وحط القيم الجديدة بس في لوحات Render، ومتحطهاش في أي ملف على GitHub (الـ `.env` متتجاهل من git).

## 1) جهّز قاعدة البيانات من جهازك (مرة واحدة)
اعمل `backend/.env` على جهازك فيه القيم الجديدة:
```
DATABASE_URL=<رابط Neon الجديد>
CLOUDINARY_URL=<رابط Cloudinary الجديد>
SECRET_KEY=أي-نص-طويل
```
وبعدين:
```
cd backend && source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser        # حساب الأدمن
python manage.py seed_demo              # بيانات تجريبية (اختياري). أو import_catalog لمنتجاتك الحقيقية
```
الأوامر دي بترفع الصور على Cloudinary لوحدها. أسعار الشحن اللي بيعملها `seed_demo` أرقام تجريبية، عدّلها من شاشة الأدمن بأرقام صاحب البراند قبل الإطلاق. بعد ما تخلّص امسح `DATABASE_URL` الإنتاج من `backend/.env` عشان مترجعش تمسح الداتا بالغلط.

## 2) الباك على Vercel (مشروع تاني من نفس الريبو)
1. في Vercel: **Add New → Project** واختار نفس الريبو `x5-store` مرة تانية.
2. **Root Directory = `backend`**، والـ Framework Preset = Other. الاسم مثلًا `arabia-store-api`.
3. في Environment Variables ضيف:

| المتغير | القيمة |
|---|---|
| `DJANGO_SETTINGS_MODULE` | `config.settings.prod` |
| `SECRET_KEY` | نص عشوائي طويل (`python -c "import secrets;print(secrets.token_urlsafe(50))"`) |
| `DATABASE_URL` | رابط Neon |
| `REDIS_URL` | رابط Upstash (لو `redis://` الكود بيحوّله `rediss://` لوحده) |
| `CLOUDINARY_URL` | `cloudinary://KEY:SECRET@CLOUD_NAME` |
| `GOOGLE_CLIENT_ID` | الـ Client ID بتاع جوجل |
| `ALLOWED_HOSTS` | `arabiastore-nine.vercel.app` (دومين الفرونت بدون https) |
| `CSRF_TRUSTED_ORIGINS` | `https://arabiastore-nine.vercel.app` |
| `CORS_ALLOWED_ORIGINS` | `https://arabiastore-nine.vercel.app` |
| `CRON_SECRET` | نص عشوائي |

ولو عايز واتساب أو Bosta ضيف `WHATSAPP_TOKEN` و`WHATSAPP_PHONE_NUMBER_ID` و`BOSTA_API_KEY`.

4. **Deploy**، وبعدها افتح `https://<مشروع-الباك>.vercel.app/healthz` ولازم يرجّع `{"ok": true}`.
5. لو الفرونت رجّع 401 من الباك: في مشروع الباك Settings ثم Deployment Protection، وقفل **Vercel Authentication** للـ Production.

حدود مهمة على Vercel: أقصى حجم للطلب 4.5MB (صور المنتجات وإثبات التحويل لازم تحت الحجم ده)، وأول طلب بعد فترة راحة بياخد ثواني (cold start)، ومفيش shell (الأوامر من جهازك كما في الخطوة 1).

## 3) Vercel (الفرونت)
في مشروع الفرونت، Settings ثم Environment Variables:
- `API_ORIGIN` = `https://<مشروع-الباك>.vercel.app` (من غير `/` في الآخر)
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = الـ Client ID

وبعدين **Redeploy** (القيم دي بتتقرا وقت الـ build، فلازم إعادة build). تأكد إن Root Directory = `frontend`.

## 4) منع نوم الباك + مهام الخلفية (مجاني)
Celery beat مش شغال على الخطة المجانية، فبنستبدله بـ cron خارجي:
1. سجّل في <https://cron-job.org> (مجاني).
2. اعمل Job: URL = `https://<مشروع-الباك>.vercel.app/internal/cron/cleanup`، Method = **POST**، كل **10 دقايق**، وفي Headers: `X-Cron-Secret: <قيمة CRON_SECRET من Render>`.
الـ job ده بيقفل الطلبات المنتهية، وبيجدّد كاش العروض، وبيخلّي الباك "دافي" (أقل cold start).
المهام (Celery tasks) بتتنفّذ جوه الطلب نفسه (`CELERY_TASK_ALWAYS_EAGER`)، فمش محتاج worker.

## 5) جوجل
في Google Cloud Console ثم Credentials ثم الـ Client ID ثم **Authorized JavaScript origins**، ضيف `https://arabiastore-nine.vercel.app`. لو عملت Publish للتطبيق، أي حد يقدر يدخل. لو لسه Testing، ضيف الإيميلات في Test users.

## 6) اختبار بعد النشر
1. الرئيسية بتفتح وفيها منتجات وصور (الصور من `res.cloudinary.com`).
2. `/login` ثم دخول بجوجل ثم الهيدر بيعرض الإيميل.
3. ضيف منتج، وكمّل شراء (الموبايل مطلوب)، والأوردر يظهر في `/account`.
4. سجّل دخول الأدمن من `/admin` وشوف الأوردر، وارفع صورة منتج جديدة.
5. ارفع صورة إثبات تحويل من صفحة الأوردر، وافتحها من الأدمن (بتتفتح بلينك موقّع).

## حدود الخطط المجانية (اعرفها من الأول)
- **Vercel Hobby:** حد لوقت تنفيذ الدالة وحجم الطلب 4.5MB، والاستخدام للمشاريع الشخصية وغير التجارية حسب شروطهم، فراجع الشروط لو المتجر تجاري.
- **Neon Free:** الداتابيز بتنام وتصحى في ثانية، والمساحة محدودة.
- **Upstash Free:** حد أقصى لعدد الأوامر في اليوم/الشهر. كل طلب بيستخدم أوامر قليلة لحد الطلبات والكاش.
- **Cloudinary Free:** حد للتخزين والـ bandwidth الشهري.
لو المتجر كبر، ترقية Render لأقل خطة مدفوعة بتحل مشكلة النوم والبطء مباشرة.

## بديل: Render
لو لوحة Render بتفتح عندك: `render.yaml` جاهز في جذر الريبو (New ثم Blueprint) بنفس المتغيرات. الخدمة المجانية بتنام بعد 15 دقيقة، وأول طلب بعدها بياخد حوالي دقيقة.
