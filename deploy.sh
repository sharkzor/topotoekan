#!/usr/bin/env bash
# Beheer Topo Toekan op de server.
# Gebruik: ./deploy.sh [up|down|restart|logs|status|update] [--pull]

# Gestart met 'sh deploy.sh' (dash op Ubuntu)? Start dan opnieuw met bash.
if [ -z "${BASH_VERSION:-}" ]; then
  exec bash "$0" "$@"
fi
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

# .env wordt alleen als sleutel=waarde gelezen en nooit als script uitgevoerd.
env_get() { [ -f .env ] && grep -E "^$1=.+" .env | tail -n 1 | cut -d= -f2- || true; }
PORT="${TOPOTOEKAN_PORT:-$(env_get TOPOTOEKAN_PORT)}"
PORT="${PORT:-8251}"
NETWORK="${TOPOTOEKAN_PROXY_NETWORK:-$(env_get TOPOTOEKAN_PROXY_NETWORK)}"

if docker compose version >/dev/null 2>&1; then
  DC=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then
  DC=(docker-compose)
else
  echo "Docker Compose is niet gevonden. Installeer Docker met de compose-plugin en probeer opnieuw." >&2
  exit 1
fi

files=(-f docker-compose.yml)
[ -n "$NETWORK" ] && files+=(-f docker-compose.proxy-network.yml)
env_args=()
[ -f .env ] && env_args=(--env-file .env)
dc() { "${DC[@]}" ${env_args[@]+"${env_args[@]}"} "${files[@]}" "$@"; }

pull() {
  echo "Nieuwste versie ophalen met git pull..."
  git pull --ff-only
}

health() {
  echo "Even wachten tot Topo Toekan klaar is..."
  for _ in $(seq 1 30); do
    if curl -fsS "http://127.0.0.1:${PORT}/healthz" >/dev/null 2>&1; then
      echo "Alles werkt! Open http://localhost:${PORT}"
      return 0
    fi
    sleep 1
  done
  echo "Topo Toekan reageert niet op poort ${PORT}. Bekijk de logs met: ./deploy.sh logs" >&2
  return 1
}

cmd="${1:-up}"
[ $# -gt 0 ] && shift
flag_pull=0
for a in "$@"; do [ "$a" = "--pull" ] && flag_pull=1; done

case "$cmd" in
  up)
    [ "$flag_pull" = 1 ] && pull
    dc up -d --build
    health
    ;;
  update)
    pull
    dc up -d --build
    health
    ;;
  down)
    dc down
    echo "Topo Toekan is gestopt."
    ;;
  restart)
    dc restart
    health
    ;;
  logs)
    dc logs -f --tail=100
    ;;
  status)
    dc ps
    ;;
  -h|--help|help)
    echo "Gebruik: ./deploy.sh [up|down|restart|logs|status|update] [--pull]"
    ;;
  *)
    echo "Onbekend commando: $cmd. Gebruik: ./deploy.sh [up|down|restart|logs|status|update]" >&2
    exit 1
    ;;
esac
