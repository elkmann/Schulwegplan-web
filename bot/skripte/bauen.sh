#!/usr/bin/env bash
# Baut und prüft den Testbot. Voraussetzung: PHP, Composer und ein fertiger Build der Vorschau (VORSCHAU=1 npm run build).
# Auf Carstens Rechner gibt es kein PHP, deshalb läuft das Skript auf GitHub.
set -euo pipefail
cd "$(dirname "$0")/../.."

composer install --working-dir=bot --no-dev --no-interaction --no-progress --classmap-authoritative
find bot/src bot/web bot/skripte bot/test -name '*.php' -print0 | xargs -0 -n1 php -l > /dev/null

rm -rf bot/paket
node bot/skripte/abschnitte.mjs dist bot/paket/abschnitte.json
php -d phar.readonly=0 bot/skripte/paket.php

php bot/test/suche.php
node --test 'bot/test/*.test.mjs'

mkdir -p dist/bot
cp bot/web/frage.php dist/bot/frage.php
