#!/bin/sh
# Play PAREMOVAL locally: installs packages the first time, then serves the game.
# Open http://localhost:8794 (add ?mute when testing; ?debug shows the F3 panel).
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
exec npx vite
