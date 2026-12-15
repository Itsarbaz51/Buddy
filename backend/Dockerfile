FROM node:22-alpine

WORKDIR /app

# Required by Coolify health checks & Prisma on Alpine
RUN apk add --no-cache curl wget openssl

# Copy package files and Prisma schema first for better Docker layer caching
COPY package*.json ./
COPY prisma ./prisma/

# Install production dependencies cleanly
RUN npm ci --omit=dev

# Generate Prisma Client
RUN npx prisma generate

# Copy the rest of the application code
COPY . .

ENV NODE_ENV=production
ENV PORT=5001

EXPOSE 5001

CMD ["node", "src/server.js"]
