#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DOCKER_DIR="$SCRIPT_DIR/../docker"

echo "==> Badem AI Cleanup"
echo ""

# 1. Stop all compose services
echo "[+] Stopping docker compose services..."
cd "$DOCKER_DIR"
docker compose down --remove-orphans -v 2>/dev/null || true

# 2. Remove orphan sandbox containers
echo "[+] Removing sandbox containers..."
docker ps -a --filter "ancestor=badem-sandbox:latest" -q | xargs -r docker rm -f 2>/dev/null || true
docker ps -a --filter "name=sandbox-" -q | xargs -r docker rm -f 2>/dev/null || true

# 3. Remove sandbox network leftovers
echo "[+] Cleaning up networks..."
docker network ls --filter "name=badem" -q | xargs -r docker network rm 2>/dev/null || true

# 4. Prune unused images
echo "[+] Pruning unused images..."
docker image prune -f

echo ""
echo "[+] Cleanup complete."
