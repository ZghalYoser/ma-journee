#!/usr/bin/env bash
# Construit le site et le place à la racine du dépôt GitHub Pages ; les sources vont dans source/.
# Usage : bash scripts/publier.sh /chemin/du/clone   puis commit et push depuis ce clone.
set -euo pipefail; D=$(realpath "$1"); cd "$(dirname "$0")/.."; [ -d "$D/.git" ]
npm test && npm run build
sed -i.bak "s/const V = 'dearme-v1'/const V = 'dearme-$(date +%Y%m%d%H%M)'/" dist/sw.js && rm -f dist/sw.js.bak
rm -rf "$D/assets" "$D/img" "$D/icons" "$D/ocr"; cp -R dist/. "$D/"; touch "$D/.nojekyll"
if [ "$PWD" != "$D/source" ]; then rm -rf "$D/source"; mkdir "$D/source"; tar --exclude=node_modules --exclude=dist --exclude=.git --exclude=public/ocr -cf - . | tar -xf - -C "$D/source"; fi
echo "Prêt dans $D"
