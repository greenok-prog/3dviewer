# syntax=docker/dockerfile:1.6
FROM node:20-slim

WORKDIR /app

# 1️⃣ Устанавливаем зависимости
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# 2️⃣ Копируем prisma и генерируем клиент ДО копирования остального кода
COPY prisma ./prisma
RUN npx prisma generate

# 3️⃣ Копируем весь остальной код
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

# 4️⃣ Собираем проект
RUN npm run build

EXPOSE 3000

# 5️⃣ На старте применяем миграции и запускаем сервер
CMD ["sh","-c","npx prisma migrate deploy && npm start"]