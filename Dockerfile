FROM node:20-alpine

WORKDIR /app

# Устанавливаем зависимости
COPY package.json package-lock.json ./
RUN npm ci || (cat /root/.npm/_logs/* && false)

# Копируем проект
COPY . .
COPY prisma ./prisma  

# Генерируем Prisma Client
RUN npx prisma generate

# Сборка Next.js
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
