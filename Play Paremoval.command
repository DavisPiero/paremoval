#!/bin/sh
# Double-click to play: starts the game and opens it in your browser.
# Close the Terminal window (or press Ctrl+C in it) to stop.
cd "$(dirname "$0")" || exit 1
if curl -s -o /dev/null http://localhost:8794; then
  echo "Already running, opening it."
  [ "$BROWSER" = none ] || open http://localhost:8794
  exit 0
fi
[ -d node_modules ] || npm install
echo "Starting PAREMOVAL. Close this window to stop the game."
exec npx vite --open
