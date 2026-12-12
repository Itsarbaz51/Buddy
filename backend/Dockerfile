FROM node:22-alpine

WORKDIR /app

# Required by Coolify health checks
RUN apk add --no-cache curl wget

# Copy package files first for better Docker layer caching
COPY package*.json ./

# Install production dependencies cleanly
RUN npm ci --omit=dev

# Copy the rest of the application code
COPY . .

ENV NODE_ENV=production
ENV PORT=5001

EXPOSE 5001

CMD ["node", "src/server.js"]
