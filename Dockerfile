FROM node:20-alpine

WORKDIR /app

# 1️⃣ зависимости (кешируется отдельно)
COPY package.json package-lock.json ./
RUN npm ci

# 2️⃣ КОПИРУЕМ ТОЛЬКО prisma сначала
COPY prisma ./prisma

# 3️⃣ генерируем prisma client (ВАЖНО ДО build)
RUN npx prisma generate

# 4️⃣ теперь копируем остальной проект
COPY . .

# env для next build
ENV NEXT_PUBLIC_BASE_PATH=/
ENV BASE_PATH=/

# 5️⃣ build next
RUN npm run build

EXPOSE 3000

# 6️⃣ миграции при старте контейнера
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]