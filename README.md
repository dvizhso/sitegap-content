# SiteGap Content

Freemium-база лідів: безкоштовні записи як демо, повний доступ через Stripe.

## Стек

- Frontend: HTML + CSS + JS (без фреймворків), Netlify Free.
- База/аутентифікація: Supabase Free.
- Серверна логіка: Netlify Functions.
- Платежі: Stripe Checkout (комісія з транзакції, без абонплати).

## Початок

1. Створіть проєкт Supabase і виконайте `supabase/schema.sql` у SQL Editor.
2. У Netlify додайте змінні: `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (або legacy `SUPABASE_SERVICE_ROLE_KEY`), `FREE_FIRST_N`.
3. Підключіть цей репозиторій до Netlify: build — `npm install`, publish — `public`.

Деталі з'являться в наступних етапах.
