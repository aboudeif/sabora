#!/usr/bin/env bash
# Package the desktop bundle: sabora-<version>.zip + SHA256SUMS.txt in dist/.
set -euo pipefail
cd "$(dirname "$0")/.."
version="${1:-$(node -p "require('./package.json').version")}"
name="sabora-${version}"
rm -rf dist staging
mkdir -p "staging/${name}" dist
cp -r index.html start.bat start.sh README.md LICENSE CHANGELOG.md src "staging/${name}/"
(cd staging && zip -qr "../dist/${name}.zip" "${name}")
(cd dist && sha256sum "${name}.zip" > SHA256SUMS.txt)
rm -rf staging
echo "dist/${name}.zip"
cat dist/SHA256SUMS.txt
