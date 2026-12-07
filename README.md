# KS Students — kurs o'quvchilari va qarzlar uchun oflayn ilova

Kursga yozilgan o'quvchilarni, ularning to'lovlari va qarzlarini yuritish uchun **internetsiz** ishlaydigan Android ilova.

## Yuklab olish

👉 **[Oxirgi versiyani yuklab olish (APK)](../../releases/latest/download/KS-Students.apk)**

Telefonda «Noma'lum manbalardan o'rnatish»ga ruxsat bering, so'ng APK'ni oching.

## Imkoniyatlar

- **Asosiy sahifa** — o'qiyotganlar, jami o'qiganlar, tushum, qarzdorlar, jins va yosh grafiklari, tariflar, top hududlar
- **O'quvchilar** — qidiruv, filtrlar (o'qiyapti, qarzdor, dostup, chetlatilgan), kartochka, to'lovlar tarixi
- **Qarzlar** — muddat kelganda va 7 kundan keyin telefonga eslatma; «Qaror kerak»: qoldirish yoki chetlatish
- **Dostupni uzaytirish** — tarif narxining belgilangan foizi bilan, +12 oy
- **Tushumlar** — oylar va yillar bo'yicha, tariflar bo'yicha
- **Ehson hisobi** — tushumdan belgilangan ulush
- **Qora ro'yxat** — chetlatilgan o'quvchi qayta qo'shilsa ogohlantiradi
- **Excel import/eksport**, JSON backup (Telegram'ga yuborish), PIN kod

## Maxfiylik

- Ilovada **INTERNET ruxsati yo'q** — ma'lumot telefondan tashqariga chiqa olmaydi (har bir build avtomatik tekshiriladi).
- Google avtomatik backup o'chirilgan.
- Barcha ma'lumot faqat telefonning o'zida saqlanadi. Telefon yo'qolsa ma'lumot ham yo'qoladi — **muntazam backup oling**.

## Boshlash

1. Ilovani o'rnating — u bo'sh ochiladi.
2. Sozlamalar → «Excel'ga eksport / shablon» orqali shablonni oling (yoki tayyor shablonni to'ldiring).
3. Sozlamalar → «Excel'dan import» orqali faylni yuklang.

## Texnik

HTML/JS + [Capacitor](https://capacitorjs.com). APK GitHub Actions orqali quriladi (`v*` teg qo'yilganda Release'ga chiqadi).
