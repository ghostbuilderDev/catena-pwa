#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
 echo "Installer Node.js 24 avant de démarrer PEC."
 exit 1
fi
node --test tests/*.test.cjs
exec node server.cjs
