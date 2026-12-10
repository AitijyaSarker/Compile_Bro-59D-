FROM node:22-bookworm-slim

# Install C11 compiler, Flex, Bison, and Make for custom Mode A compiler
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    flex \
    bison \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 1. Build custom Flex/Bison/C compiler -> /app/build/compilebro_cc
COPY Makefile ./
COPY src ./src
RUN make clean && make all

# 2. Build React + Vite production frontend -> /app/frontend/dist
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm ci
COPY frontend ./frontend
RUN cd frontend && npm run build

# 3. Install Express backend dependencies
COPY runner ./runner
COPY server/package*.json ./server/
RUN cd server && npm ci
COPY server ./server

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

WORKDIR /app/server
CMD ["npm", "start"]
