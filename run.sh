#!/bin/sh
# Play PAREMOVAL locally: installs packages when needed, then runs the game and the
# multiplayer server together. Ctrl+C (or closing the window) stops both.
# Open http://localhost:8794 (add ?mute when testing; ?debug shows the F3 panel).
cd "$(dirname "$0")"
[ -d node_modules/socket.io ] || npm install
node server/index.js &
server=$!
trap 'kill $server 2>/dev/null' EXIT INT TERM HUP
npx vite "$@"
