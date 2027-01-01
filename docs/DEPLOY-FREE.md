# النشر المجاني: Vercel + Render + Neon + Upstash + Cloudinary

```
المتصفح ─► Vercel (Next.js) ─rewrite /api,/admin/api─► Render (Django) ─► Neon (Postgres)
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

## 2) Render (الباك)
1. ارفع الكود على GitHub (`git push`)، وادخل <https://render.com> بحساب GitHub.
2. **New** ثم **Blueprint** واختار الريبو. هيقرا `render.yaml` ويعمل خدمة `arabia-store-api` على الخطة Free.
3. املا المتغيرات (Environment):

| المتغير | القيمة |
|---|---|
| `DATABASE_URL` | رابط Neon |
| `REDIS_URL` | رابط Upstash (لو `redis://` الكود بيحوّله `rediss://` لوحده) |
| `CLOUDINARY_URL` | `cloudinary://KEY:SECRET@CLOUD_NAME` |
| `GOOGLE_CLIENT_ID` | الـ Client ID بتاع جوجل |
| `ALLOWED_HOSTS` | `arabiastore-nine.vercel.app` (دومين الفرونت بدون https) |
| `CSRF_TRUSTED_ORIGINS` | `https://arabiastore-nine.vercel.app` |
| `CORS_ALLOWED_ORIGINS` | `https://arabiastore-nine.vercel.app` |
| `DJANGO_SUPERUSER_USERNAME/EMAIL/PASSWORD` | لو عايز الأدمن يتعمل أوتوماتيك (مش لازم لو عملته في الخطوة 1) |

`SECRET_KEY` و`CRON_SECRET` بيتولّدوا لوحدهم. لو عايز واتساب أو Bosta ضيف `WHATSAPP_TOKEN` و`WHATSAPP_PHONE_NUMBER_ID` و`BOSTA_API_KEY`.

4. بعد ما الـ deploy ينجح افتح `https://<اسم-الخدمة>.onrender.com/healthz` ولازم يرجّع `{"ok": true}`.

**ملاحظة:** الخطة المجانية بتنام بعد 15 دقيقة من غير زيارات، وأول طلب بعدها بياخد حوالي دقيقة. حل مجاني تحت في خطوة 4.

## 3) Vercel (الفرونت)
في المشروع، Settings ثم Environment Variables:
- `API_ORIGIN` = `https://<اسم-الخدمة>.onrender.com` (من غير `/` في الآخر)
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = الـ Client ID

وبعدين **Redeploy** (القيم دي بتتقرا وقت الـ build، فلازم إعادة build). تأكد إن Root Directory = `frontend`.

## 4) منع نوم الباك + مهام الخلفية (مجاني)
Celery beat مش شغال على الخطة المجانية، فبنستبدله بـ cron خارجي:
1. سجّل في <https://cron-job.org> (مجاني).
2. اعمل Job: URL = `https://<اسم-الخدمة>.onrender.com/internal/cron/cleanup`، Method = **POST**، كل **10 دقايق**، وفي Headers: `X-Cron-Secret: <قيمة CRON_SECRET من Render>`.
الـ job ده بيقفل الطلبات المنتهية، وبيجدّد كاش العروض، وبيمنع الخدمة من النوم.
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
- **Render Free:** ينام لما مفيش زيارات، والأداء بطيء شوية، وما فيش shell (الأوامر بتتعمل من جهازك كما فوق).
- **Neon Free:** الداتابيز بتنام وتصحى في ثانية، والمساحة محدودة.
- **Upstash Free:** حد أقصى لعدد الأوامر في اليوم/الشهر. كل طلب بيستخدم أوامر قليلة لحد الطلبات والكاش.
- **Cloudinary Free:** حد للتخزين والـ bandwidth الشهري.
لو المتجر كبر، ترقية Render لأقل خطة مدفوعة بتحل مشكلة النوم والبطء مباشرة.
