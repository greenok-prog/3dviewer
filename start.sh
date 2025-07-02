#!/bin/sh

echo "💡 Ждем Postgres..."
until nc -z db 5432; do
  sleep 1
done

echo "✅ Postgres доступен. Запускаем миграции..."
npx prisma migrate deploy

echo "🌱 Выполняем сид..."
npx tsx prisma/seed.ts

echo "🚀 Запускаем Next.js сервер..."
npm start