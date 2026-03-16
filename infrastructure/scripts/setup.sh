#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
DOCKER_DIR="$ROOT_DIR/infrastructure/docker"

echo "==> Badem AI Platform Setup"
echo ""

# 1. Copy .env.example to .env if not exists
if [ ! -f "$ROOT_DIR/.env" ]; then
  if [ -f "$ROOT_DIR/.env.example" ]; then
    cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
    echo "[+] Created .env from .env.example"
  else
    echo "[!] No .env.example found, skipping .env creation"
  fi
else
  echo "[=] .env already exists, skipping"
fi

# 2. Create storage directories
echo "[+] Creating storage directories..."
mkdir -p "$ROOT_DIR/storage/projects"
mkdir -p "$ROOT_DIR/storage/uploads"
mkdir -p "$ROOT_DIR/storage/logs"

# 3. Pull required Docker images
echo "[+] Pulling Docker images..."
docker pull postgres:16-alpine
docker pull redis:7-alpine
docker pull traefik:v3.2
docker pull node:22-alpine

# 4. Build sandbox base image
echo "[+] Building sandbox base image..."
docker build -t badem-sandbox:latest -f "$DOCKER_DIR/Dockerfile.sandbox" "$ROOT_DIR"

# 5. Start services
echo "[+] Starting services with docker compose..."
cd "$DOCKER_DIR"
docker compose up -d --build

# 6. Wait for services to be healthy
echo "[+] Waiting for services to be ready..."
sleep 5

# 7. Run database migrations
echo "[+] Running database migrations..."
docker compose exec -T backend npx prisma migrate deploy 2>/dev/null || \
  echo "[!] Migration skipped (prisma not configured yet)"

echo ""
echo "========================================="
echo "  Badem AI Platform is running!"
echo "========================================="
echo ""
echo "  Frontend:    http://localhost:3000"
echo "  Backend API: http://localhost:4000"
echo "  Traefik:     http://localhost:8081"
echo "  Previews:    http://localhost:8080"
echo "  PostgreSQL:  localhost:5432"
echo "  Redis:       localhost:6379"
echo ""
echo "  Run 'docker compose -f $DOCKER_DIR/docker-compose.yml logs -f' to view logs"
echo ""
