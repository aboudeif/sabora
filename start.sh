#!/bin/sh
# Open Sabora in the default browser (Linux/macOS).
dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
if command -v xdg-open >/dev/null 2>&1; then xdg-open "file://$dir/index.html"; else open "file://$dir/index.html"; fi
