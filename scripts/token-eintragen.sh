#!/bin/zsh
# Fragt einen geheimen Schlüssel in einem macOS-Dialogfenster ab und schreibt ihn in .env (Projektordner).
# Der Schlüssel wird nirgends angezeigt oder ausgegeben. Andere Einträge in .env bleiben erhalten.
#
# Aufruf:
#   zsh scripts/token-eintragen.sh            → Notion-Token (NOTION_TOKEN)
#   zsh scripts/token-eintragen.sh supabase   → Supabase Secret Key (SUPABASE_SECRET_KEY)
cd "${0:A:h}/.." || exit 1

case "$1" in
  supabase)
    NAME=SUPABASE_SECRET_KEY
    TEXT="Supabase Secret Key einfügen (⌘ + V) – beginnt mit sb_secret_ (oder eyJ… beim alten service_role-Key):"
    MUSTER='^(sb_secret_|eyJ)'
    ;;
  *)
    NAME=NOTION_TOKEN
    TEXT="Notion-Token einfügen (⌘ + V) – nur die Zeichenkette ab ntn_ :"
    MUSTER='^(ntn_|secret_)'
    ;;
esac

T=$(osascript \
  -e 'tell application "System Events" to activate' \
  -e "with timeout of 3600 seconds" \
  -e "tell application \"System Events\" to text returned of (display dialog \"$TEXT\" default answer \"\" with hidden answer with title \"SchulwegNAVI – Schlüssel speichern\" buttons {\"Abbrechen\", \"Speichern\"} default button \"Speichern\")" \
  -e "end timeout" 2>/dev/null) || { print "Abgebrochen. Nichts gespeichert."; exit 1; }

T="${T#$NAME=}"           # falls die ganze Zeile kopiert wurde
T="${T//[[:space:]]/}"

if [[ ! "$T" =~ $MUSTER ]]; then
  unset T
  print "Das sieht nicht nach dem erwarteten Schlüssel aus. Nichts gespeichert."
  exit 1
fi

touch .env
grep -v "^$NAME=" .env > .env.neu 2>/dev/null
print -r -- "$NAME=$T" >> .env.neu
mv .env.neu .env
unset T
print "$NAME gespeichert in .env"
