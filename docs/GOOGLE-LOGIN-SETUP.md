# إعداد تسجيل الدخول بجوجل

الدخول في Arabia Store بحساب جوجل بس (من غير موبايل أو OTP). محتاج **Client ID** واحد بتعمله مرة واحدة، مجاني.

## 1) إنشاء المشروع
1. افتح <https://console.cloud.google.com> وادخل بإيميل جوجل بتاعك.
2. من فوق اختار **Select a project** ثم **New project**. سمّيه `Arabia Store` واضغط **Create**.

## 2) شاشة الموافقة (OAuth consent screen)
1. من القائمة: **APIs & Services** ثم **OAuth consent screen** (أو **Google Auth Platform**).
2. اضغط **Get started**. اكتب App name: `Arabia Store`، وإيميل الدعم (إيميلك).
3. Audience: اختار **External**.
4. Contact: اكتب إيميلك واوافق على الشروط ثم **Create**.
5. في **Audience** سيبه **Testing** أثناء التجربة وضيف إيميلك في **Test users**. لما تفتح للعملاء اضغط **Publish app** (تسجيل الدخول بالإيميل والاسم بس مش محتاج مراجعة من جوجل).

## 3) إنشاء الـ Client ID
1. **APIs & Services** ثم **Credentials** ثم **Create credentials** ثم **OAuth client ID**.
2. Application type: **Web application**. الاسم: `Arabia Store web`.
3. **Authorized JavaScript origins** ضيف:
   - `http://localhost:3000` (للتجربة على جهازك)
   - الدومين الحقيقي بتاع الموقع، مثلاً `https://arabiastore.example` (لازم https، من غير `/` في الآخر)
4. سيب **Authorized redirect URIs** فاضي (الزرار بيشتغل بـ JavaScript بس).
5. اضغط **Create** وانسخ **Client ID**. شكله `1234567890-abc.apps.googleusercontent.com`. الـ Client secret مش محتاجه.

## 4) حطه في المشروع
- `backend/.env`: `GOOGLE_CLIENT_ID=<الـ Client ID>`
- `frontend/.env.local`: `NEXT_PUBLIC_GOOGLE_CLIENT_ID=<نفس الـ Client ID>`

وبعدها:
```
cd backend && pip install -r requirements.txt && python manage.py migrate
cd ../frontend && npm run dev   # أو npm run build لو production
```
`NEXT_PUBLIC_*` بتتحط وقت الـ build، فلو غيّرتها لازم تعيد الـ build.

في الـ deploy (Render/Vercel وغيره) ضيف نفس المتغيرين في إعدادات البيئة، وضيف دومين الـ production في Authorized JavaScript origins.

## إزاي بيشتغل
1. العميل بيضغط زرار جوجل في `/login`، وجوجل بترجّع `credential` (ID token).
2. الفرونت بيبعته لـ `POST /api/auth/google`، والباك بيتحقق منه من جوجل نفسها بالـ Client ID، وبيفتح جلسة.
3. العميل بيتعرّف بالإيميل. الموبايل بيتطلب وقت الشراء بس (مطلوب للتوصيل) ومتسجّل مع الطلب.

## الطلبات القديمة (اللي كانت بالموبايل)
مفيش ربط أوتوماتيك، عشان ماحدش يشوف طلبات حد تاني بمجرد ما يكتب رقمه. العميل بيدخل بجوجل، وبعدين من `/login` يفتح **"اربط طلباتك القديمة"** ويكتب رقم أي طلب قديم + رقم الموبايل بتاعه (نفس إثبات صفحة تتبّع الطلب). كل طلباته ومفضلته القديمة بتتنقل لحسابه.

## مشاكل شائعة
- زرار جوجل مش ظاهر: `NEXT_PUBLIC_GOOGLE_CLIENT_ID` فاضي أو الـ build قديم.
- `Error 400: origin_mismatch`: الدومين اللي بتفتح منه مش مضاف في Authorized JavaScript origins (لازم يطابق بالظبط بما فيه البورت).
- "تسجيل الدخول بجوجل مش متفعّل": `GOOGLE_CLIENT_ID` فاضي في الباك.
- "تعذّر التحقق من حساب جوجل": الـ Client ID في الباك غير الموجود في الفرونت.
