#!/data/data/com.termux/files/usr/bin/bash
# PEC 0.4.0 • installation de l'exercice dans un répertoire privé de Termux.
set -euo pipefail
umask 077
cd "$HOME"
for program in curl unzip sha256sum; do
  if ! command -v "$program" >/dev/null; then
    pkg install -y curl unzip coreutils
    break
  fi
done
base="$HOME/.local/share/pec"
mkdir -p "$base/versions"
tmp=$(mktemp -d "$base/.tmp-XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
file=PEC-0.4.0.zip
hash=7efd9054683ecc252c685e21ca0c081540780fdcf7c5f0ed15fa50c3c95c653b
site=https://ghostbuilderdev.github.io/catena-pwa/
echo "Téléchargement de PEC 0.4.0 depuis GitHub…"
curl --proto '=https' --proto-redir '=https' -fLsS --retry 3 --connect-timeout 15 --max-time 100 -o "$tmp/$file" "https://raw.githubusercontent.com/ghostbuilderDev/catena-pwa/main/$file"
(cd "$tmp" && printf '%s  %s\n' "$hash" "$file" | sha256sum -c - && unzip -tq "$file" && unzip -q "$file")
test -s "$tmp/PEC/site/index.html"
grep -qF 'pec-pwa-0.4.0-studio' "$tmp/PEC/site/sw.js"
if [ -e "$base/actuel" ] && [ ! -L "$base/actuel" ]; then
  echo "Un dossier personnel existe à l’emplacement prévu. Aucun remplacement." >&2
  exit 1
fi
version=$(mktemp -d "$base/versions/0.4.0-XXXXXXXX")
mv "$tmp/$file" "$tmp/PEC" "$version/"
ln -s "$version/PEC" "$tmp/nouveau"
mv -Tf "$tmp/nouveau" "$base/actuel"
printf 'Installation terminée.\nZIP conservé dans %s/%s\nCode disponible dans %s/actuel\n' "$version" "$file" "$base"
echo "Exercice uniquement. Aucune autorisation de travail."
if curl --proto '=https' --proto-redir '=https' -fsSL --retry 2 --max-time 25 -o "$tmp/sw" "${site}sw.js?v=040" && grep -qF 'pec-pwa-0.4.0-studio' "$tmp/sw"; then
  echo "PEC 0.4.0 vérifié sur $site"
  if command -v termux-open-url >/dev/null; then termux-open-url "${site}?v=040" || echo "Ouvrir $site"; fi
else
  echo "ZIP installé. Version en ligne non confirmée. Vérifier $site après la publication."
fi
