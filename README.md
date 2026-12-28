# ClipHub Maroc

موقع ClipHub، مجتمع Clipping فالمغرب. صفحة وحدة فيها فورم قصير، والطلبات كيتسجلو في Google Sheet.

![الصفحة الأولى](docs/preview.png)

HTML وCSS وJavaScript، بلا مكتبات وبلا build.

## تشغيل الموقع في الجهاز

خاص يكونو `npm` و`python3` في الجهاز. ما كاينش `npm install`.

```bash
npm run dev
```

من بعد فتح http://localhost:4000

الفورم في الجهاز كيصيفط الطلبات للـ Google Sheet الحقيقي. مسح الطلبات التجريبية من بعد.

## الملفات

| الملف | شنو فيه |
|---|---|
| `index.html` | الصفحة، الستايل، والروابط من الفوق |
| `form.js` | الأسئلة، التحقق من الرقم، وإرسال الطلب |
| `gate.js` | رسم الباب المغربي في الخلفية |
| `google-sheet/Code.gs` | الكود اللي كيتلصق في Google Apps Script |
| `_headers` | إعدادات الكاش ديال Netlify |
| `fonts/` | خط IBM Plex Sans Arabic والرخصة ديالو |

## تبديل الروابط

الروابط كاملين في `LINKS` من الفوق ديال `index.html`:

| الاسم | الدور |
|---|---|
| `leads` | رابط Google Apps Script اللي كيسالي بـ `/exec` |
| `discord` | دعوة Discord، خاصها تكون بلا تاريخ انتهاء |
| `whatsappGroup` | رابط مجموعة واتساب |
| `whatsapp` | رقم واتساب ديال ClipHub، أرقام فقط، بحال `212612345678` |
| `tiktok` و`instagram` و`youtube` | الأيقونة كتبان غير إلا كان الرابط |

هاد الملف كيشوفو أي زائر. ما تحطش فيه كلمات السر.

## ربط Google Sheet

1. صاوب Google Sheet جديد، وفتح Extensions ثم Apps Script.
2. لصق الكود ديال `google-sheet/Code.gs` وسجل.
3. ختار `setup` وبرك على Run، ووافق على الصلاحيات.
4. دير Deploy ثم New deployment ثم Web app. Execute as: Me. Who has access: Anyone.
5. حط الرابط في `leads`.

إلا بدلتي الكود من بعد: Deploy ثم Manage deployments ثم Edit ثم New version. هكا كيبقى نفس الرابط.

## النشر

في Netlify، ربط هاد الـ repo وخلي Build command خاوي، وPublish directory هو `.`
