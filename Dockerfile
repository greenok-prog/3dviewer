FROM node:20-alpine

WORKDIR /app

# Устанавливаем зависимости
COPY package.json package-lock.json ./
RUN npm ci || (cat /root/.npm/_logs/* && false)

# Копируем весь проект, включая Prisma
COPY . .
COPY prisma ./prisma
COPY public ./public

# Указываем переменные окружения для сборки
ENV NEXT_PUBLIC_BASE_PATH=/viewer
ENV BASE_PATH=/viewer

# Генерация Prisma клиента
RUN npx prisma generate

# Сборка Next.js (с учётом basePath)
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
