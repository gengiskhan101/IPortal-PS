#!/bin/bash
# Sincroniza www/ (fonte única da interface) para electron/www/.
# O Electron carrega a interface de dentro da própria pasta (main.js usa
# path.join(__dirname, 'www', ...)), e o @electron/packager empacota só a
# pasta electron/ — por isso a cópia existe. Rode após editar www/.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
rm -rf "$ROOT/electron/www"
cp -r "$ROOT/www" "$ROOT/electron/www"
echo "electron/www sincronizado a partir de www/"
