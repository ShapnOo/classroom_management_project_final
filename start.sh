#!/usr/bin/env bash
set -o pipefail

# ──────────────────────────────────────────────────────────────────────────────
# Scholaris Classroom Management System — Unified Launcher (`air`)
# Starts Backend (:5001), Main Portal (:3000), and Public Web (:3001) together.
# Usage:
#   air          Start all services (Ctrl+C stops all cleanly)
#   air stop     Stop all running services
#   air status   Check status of PostgreSQL and all 3 services
# ──────────────────────────────────────────────────────────────────────────────

# Resolve real project directory even when invoked via symlink or from any path
SOURCE="${BASH_SOURCE[0]}"
while [ -L "$SOURCE" ]; do
  DIR="$(cd -P "$(dirname "$SOURCE")" >/dev/null 2>&1 && pwd)"
  SOURCE="$(readlink "$SOURCE")"
  [[ "$SOURCE" != /* ]] && SOURCE="$DIR/$SOURCE"
done
PROJECT_DIR="$(cd -P "$(dirname "$SOURCE")" >/dev/null 2>&1 && pwd)"

# Ports & PID lockfile
PORT_BACKEND=5001
PORT_FRONTEND=3000
PORT_PUBLICWEB=3001
PID_FILE="/tmp/scholaris-air.pid"

# Colors
RESET=$'\033[0m'
BOLD=$'\033[1m'
DIM=$'\033[2m'
RED=$'\033[0;31m'
GREEN=$'\033[0;32m'
YELLOW=$'\033[0;33m'
BLUE=$'\033[0;34m'
MAGENTA=$'\033[0;35m'
CYAN=$'\033[0;36m'

PIDS=()
MONITOR_PID=""
CLEANED_UP=0

print_banner() {
  echo ""
  echo "${CYAN}${BOLD}╔══════════════════════════════════════════════════════════════╗${RESET}"
  echo "${CYAN}${BOLD}║${RESET}  ${BOLD}JU Classroom Management System — Unified Runner (air)${RESET}       ${CYAN}${BOLD}║${RESET}"
  echo "${CYAN}${BOLD}╚══════════════════════════════════════════════════════════════╝${RESET}"
  echo "  ${DIM}Project:${RESET} $PROJECT_DIR"
  echo ""
}

port_listening() {
  local port="$1"
  lsof -nP -tiTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
}

free_port() {
  local port="$1"
  local label="$2"
  local pids
  pids="$(lsof -nP -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
  if [ -n "$pids" ]; then
    printf "  ${YELLOW}●${RESET} Stopping existing %s on port ${BOLD}%s${RESET}...\n" "$label" "$port"
    echo "$pids" | xargs kill -TERM 2>/dev/null || true
    sleep 0.8
    pids="$(lsof -nP -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
    if [ -n "$pids" ]; then
      echo "$pids" | xargs kill -KILL 2>/dev/null || true
    fi
  fi
}

kill_tree() {
  local pid="$1"
  local children
  children="$(pgrep -P "$pid" 2>/dev/null || true)"
  for child in $children; do
    kill_tree "$child"
  done
  kill -TERM "$pid" 2>/dev/null || true
}

show_status() {
  print_banner
  echo "  ${BOLD}Service Status:${RESET}"
  if command -v pg_isready >/dev/null 2>&1 && pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo "  ${GREEN}●${RESET} PostgreSQL :5432   ${GREEN}RUNNING${RESET}"
  else
    echo "  ${RED}●${RESET} PostgreSQL :5432   ${RED}STOPPED${RESET}"
  fi

  if port_listening "$PORT_BACKEND"; then
    echo "  ${GREEN}●${RESET} Backend    :$PORT_BACKEND   ${GREEN}RUNNING${RESET}  (http://localhost:$PORT_BACKEND)"
  else
    echo "  ${RED}●${RESET} Backend    :$PORT_BACKEND   ${RED}STOPPED${RESET}"
  fi

  if port_listening "$PORT_FRONTEND"; then
    echo "  ${GREEN}●${RESET} Frontend   :$PORT_FRONTEND   ${GREEN}RUNNING${RESET}  (http://localhost:$PORT_FRONTEND)"
  else
    echo "  ${RED}●${RESET} Frontend   :$PORT_FRONTEND   ${RED}STOPPED${RESET}"
  fi

  if port_listening "$PORT_PUBLICWEB"; then
    echo "  ${GREEN}●${RESET} Public Web :$PORT_PUBLICWEB   ${GREEN}RUNNING${RESET}  (http://localhost:$PORT_PUBLICWEB)"
  else
    echo "  ${RED}●${RESET} Public Web :$PORT_PUBLICWEB   ${RED}STOPPED${RESET}"
  fi
  echo ""
}

stop_previous_runner() {
  if [ -f "$PID_FILE" ]; then
    local prev_pid
    prev_pid="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [ -n "$prev_pid" ] && [ "$prev_pid" != "$$" ] && kill -0 "$prev_pid" 2>/dev/null; then
      echo "  ${YELLOW}●${RESET} Stopping active air runner (PID $prev_pid)..."
      kill -TERM "$prev_pid" 2>/dev/null || true
      for _ in 1 2 3 4 5; do
        kill -0 "$prev_pid" 2>/dev/null || break
        sleep 0.4
      done
    fi
    rm -f "$PID_FILE" 2>/dev/null || true
  fi
}

stop_all() {
  print_banner
  echo "  ${BOLD}Stopping all services...${RESET}"
  stop_previous_runner
  free_port "$PORT_BACKEND" "Backend"
  free_port "$PORT_FRONTEND" "Frontend"
  free_port "$PORT_PUBLICWEB" "Public Web"
  rm -f "$PROJECT_DIR/frontend/.next/dev/lock" "$PROJECT_DIR/publicweb/.next/dev/lock" 2>/dev/null || true
  echo "  ${GREEN}✓${RESET} All services stopped."
  echo ""
}

ensure_postgres() {
  if ! command -v pg_isready >/dev/null 2>&1; then
    return 0
  fi

  if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo "  ${GREEN}✓${RESET} PostgreSQL is running on port ${BOLD}5432${RESET}"
    return 0
  fi

  echo "  ${YELLOW}●${RESET} PostgreSQL is not running. Attempting to start via Homebrew..."
  if command -v brew >/dev/null 2>&1; then
    local pg_service
    pg_service="$(brew services list 2>/dev/null | awk '/postgres/ {print $1; exit}')"
    if [ -n "$pg_service" ]; then
      brew services start "$pg_service" >/dev/null 2>&1 || true
      for _ in 1 2 3 4 5; do
        if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
          echo "  ${GREEN}✓${RESET} PostgreSQL ($pg_service) started successfully"
          return 0
        fi
        sleep 1
      done
    fi
  fi
  echo "  ${YELLOW}⚠${RESET} Could not verify PostgreSQL on :5432 — Backend will retry connection on boot."
}

cleanup() {
  if [ "$CLEANED_UP" -eq 1 ]; then
    return
  fi
  CLEANED_UP=1

  echo ""
  echo "${YELLOW}${BOLD}Shutting down all services cleanly...${RESET}"

  if [ -n "$MONITOR_PID" ]; then
    kill "$MONITOR_PID" 2>/dev/null || true
  fi

  if [ "${#PIDS[@]}" -gt 0 ]; then
    for pid in "${PIDS[@]}"; do
      if [ -n "$pid" ]; then
        kill_tree "$pid"
      fi
    done
  fi

  sleep 0.5
  free_port "$PORT_BACKEND" "Backend" >/dev/null 2>&1 || true
  free_port "$PORT_FRONTEND" "Frontend" >/dev/null 2>&1 || true
  free_port "$PORT_PUBLICWEB" "Public Web" >/dev/null 2>&1 || true
  rm -f "$PROJECT_DIR/frontend/.next/dev/lock" "$PROJECT_DIR/publicweb/.next/dev/lock" 2>/dev/null || true
  if [ -f "$PID_FILE" ] && [ "$(cat "$PID_FILE" 2>/dev/null || true)" = "$$" ]; then
    rm -f "$PID_FILE" 2>/dev/null || true
  fi

  echo "${GREEN}${BOLD}✓ All services stopped. Goodbye!${RESET}"
}

start_service() {
  local subdir="$1"
  local tag="$2"
  local color="$3"
  shift 3

  (
    cd "$PROJECT_DIR/$subdir" || exit 1
    export FORCE_COLOR=1
    exec "$@"
  ) > >(
    while IFS= read -r line || [ -n "$line" ]; do
      printf "${color}[%-13s]${RESET} %s\n" "$tag" "$line"
    done
  ) 2>&1 &

  PIDS+=("$!")
}

watch_readiness() {
  local backend_up=0
  local frontend_up=0
  local publicweb_up=0

  for _ in $(seq 1 45); do
    [ "$backend_up" -eq 0 ] && port_listening "$PORT_BACKEND" && backend_up=1
    [ "$frontend_up" -eq 0 ] && port_listening "$PORT_FRONTEND" && frontend_up=1
    [ "$publicweb_up" -eq 0 ] && port_listening "$PORT_PUBLICWEB" && publicweb_up=1

    if [ "$backend_up" -eq 1 ] && [ "$frontend_up" -eq 1 ] && [ "$publicweb_up" -eq 1 ]; then
      sleep 1
      echo ""
      echo "${GREEN}${BOLD}══════════════════════════════════════════════════════════════${RESET}"
      echo "${GREEN}${BOLD}  ✓ ALL 3 SERVICES ARE LIVE & READY!${RESET}"
      echo "    ${CYAN}• Backend API  :${RESET} http://localhost:$PORT_BACKEND  ${DIM}(Docs: /api/docs)${RESET}"
      echo "    ${GREEN}• Main Portal  :${RESET} http://localhost:$PORT_FRONTEND  ${DIM}(Admin / Teacher / Student)${RESET}"
      echo "    ${MAGENTA}• Public Web   :${RESET} http://localhost:$PORT_PUBLICWEB  ${DIM}(Onboarding: /onboarding)${RESET}"
      echo "${DIM}  Press Ctrl+C anytime to stop all services.${RESET}"
      echo "${GREEN}${BOLD}══════════════════════════════════════════════════════════════${RESET}"
      echo ""
      return 0
    fi
    sleep 1
  done
}

# Handle subcommands
case "${1:-start}" in
  stop)
    stop_all
    exit 0
    ;;
  status)
    show_status
    exit 0
    ;;
  start|"")
    ;;
  *)
    echo "Usage: air [start|stop|status]"
    exit 1
    ;;
esac

# Main startup flow
print_banner
ensure_postgres

# Clear any existing runner/listeners so ports 5001, 3000, 3001 are guaranteed clean
stop_previous_runner
free_port "$PORT_BACKEND" "Backend"
free_port "$PORT_FRONTEND" "Frontend"
free_port "$PORT_PUBLICWEB" "Public Web"
rm -f "$PROJECT_DIR/frontend/.next/dev/lock" "$PROJECT_DIR/publicweb/.next/dev/lock" 2>/dev/null || true

echo ""
echo "  ${BOLD}Launching services...${RESET}"
echo "  ${CYAN}▸ Backend    →${RESET} http://localhost:$PORT_BACKEND"
echo "  ${GREEN}▸ Frontend   →${RESET} http://localhost:$PORT_FRONTEND"
echo "  ${MAGENTA}▸ Public Web →${RESET} http://localhost:$PORT_PUBLICWEB"
echo "  ${DIM}(Press Ctrl+C to stop everything)${RESET}"
echo ""

trap cleanup INT TERM EXIT
echo "$$" > "$PID_FILE"

start_service "backend"   "BACKEND :5001" "$CYAN"    npm run dev
start_service "frontend"  "PORTAL  :3000" "$GREEN"   npm run dev
start_service "publicweb" "PUBLIC  :3001" "$MAGENTA" npm run dev

watch_readiness &
MONITOR_PID="$!"

# Keep running until interrupted or all child services exit
wait "${PIDS[@]}" 2>/dev/null || true
