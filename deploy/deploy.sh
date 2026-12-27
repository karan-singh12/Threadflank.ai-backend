#!/usr/bin/env bash
# Deploys one image tag on the VM: pull, migrate, swap the container, wait for readiness.
# Usage: deploy.sh <git-sha> [--skip-migrations]
# Rollback calls it with an older SHA and --skip-migrations (expand/contract keeps old code safe).
set -euo pipefail

TAG="${1:?usage: deploy.sh <git-sha> [--skip-migrations]}"
SKIP_MIGRATIONS="${2:-}"
DIR=/opt/threadflank
COMPOSE=(docker compose -f "$DIR/deploy/docker-compose.prod.yml" --project-directory "$DIR/deploy")

cd "$DIR"
PREVIOUS="$(cat IMAGE_TAG 2>/dev/null || echo none)"
echo "Deploying $TAG (live: $PREVIOUS)"

export IMAGE_TAG="$TAG"
"${COMPOSE[@]}" pull app

if [[ "$SKIP_MIGRATIONS" != "--skip-migrations" ]]; then
  echo "Running migrations"
  "${COMPOSE[@]}" run --rm --no-deps app ./node_modules/.bin/prisma migrate deploy
fi

"${COMPOSE[@]}" up -d --remove-orphans redis caddy
"${COMPOSE[@]}" up -d app

echo "Waiting for /readyz"
for _ in $(seq 1 30); do
  if "${COMPOSE[@]}" exec -T app curl -fsS http://localhost:3003/readyz >/dev/null 2>&1; then
    echo "$TAG" > IMAGE_TAG
    echo "$(date -u +%FT%TZ) $TAG" >> deploy-history.log
    echo "Live: $TAG"
    exit 0
  fi
  sleep 2
done

echo "Not ready after 60 s. Recent logs:" >&2
"${COMPOSE[@]}" logs --tail 80 app >&2
echo "Roll back with: $DIR/deploy/deploy.sh $PREVIOUS --skip-migrations" >&2
exit 1
