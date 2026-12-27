#!/bin/sh
# Builds monsters: art/run.sh wendigo yeti [quick|clips]. Its own hidden Blender; touches no other project.
cd "$(dirname "$0")/.." || exit 1
B="${BLENDER:-/Applications/Blender 5.2.app/Contents/MacOS/Blender}"; how=""; names=""
for a in "$@"; do if [ "$a" = quick ] || [ "$a" = clips ]; then how="$how $a"; else names="$names $a"; fi; done
for n in $names; do
  nice -n 5 "$B" -b --factory-startup -noaudio --python-exit-code 1 --python art/build.py -- "$n" $how > ".cache/monsters/$n.log" 2>&1 || { echo "$n failed"; grep -vE "^$|^Fra:|^Info" ".cache/monsters/$n.log" | tail -12; continue; }
  grep -E "^  (body|wrap|no bone|turned)|^$n:" ".cache/monsters/$n.log"; node tools/pack-monsters.mjs "$n" | head -1
done
