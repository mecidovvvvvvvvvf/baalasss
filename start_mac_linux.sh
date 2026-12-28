#!/usr/bin/env bash
cd "$(dirname "$0")"
echo "Nurcan — 3D Xatirə Oyunu: http://localhost:8080"
(sleep 1 && (open http://localhost:8080 2>/dev/null || xdg-open http://localhost:8080 2>/dev/null)) &
if command -v python3 >/dev/null 2>&1; then
  python3 -m http.server 8080
else
  npx --yes http-server -p 8080 -c-1
fi
