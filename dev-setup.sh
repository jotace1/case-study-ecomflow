#!/bin/bash

set -e

echo "🚀 Starting Ecomflow Development Environment..."
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
  echo "❌ Docker is not running!"
  echo "Please start Docker Desktop and try again."
  exit 1
fi

echo "✓ Docker is running"
echo ""

# Start Docker services
echo "📦 Starting Docker containers (PostgreSQL + Redis)..."
docker-compose up -d

echo ""
echo "⏳ Waiting for services to be ready..."

# Wait for PostgreSQL to be healthy
echo -n "  - PostgreSQL: "
max_attempts=30
attempt=0
until docker-compose exec -T postgres pg_isready -U ecomflow > /dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ $attempt -ge $max_attempts ]; then
    echo "❌ Failed"
    exit 1
  fi
  sleep 1
done
echo "✓ Ready"

# Wait for Redis to be healthy
echo -n "  - Redis: "
attempt=0
until docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ $attempt -ge $max_attempts ]; then
    echo "❌ Failed"
    exit 1
  fi
  sleep 1
done
echo "✓ Ready"

echo ""
echo "🔄 Running database migrations..."
pnpm --filter @ecomflow/backend db:migrate

echo ""
echo "✅ Setup complete! Starting development servers..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
