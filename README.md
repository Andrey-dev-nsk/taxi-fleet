# TaxiFleet CRM

B2B-система и админ-панель для управления таксопарком и арендой автомобилей.

## Стек технологий
- **Frontend / Backend:** Nuxt 4, Nuxt UI, TypeScript
- **База данных:** PostgreSQL (Docker) + Prisma 6

## Быстрый старт

1. Установить зависимости:
   ```bash
   npm install
   ```

2. Создать файл `.env` в корне проекта и указать подключение к PostgreSQL:
   ```env
   DATABASE_URL="postgresql://admin:secret@localhost:5432/taxi_fleet?schema=public"
   ```

3. Применить миграции и наполнить базу тестовыми данными:
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. Запустить сервер разработки:
   ```bash
   npm run dev
   ```
