#!/bin/zsh
# Fragt den Notion-Token in einem macOS-Dialogfenster ab und schreibt ihn in .env (Projektordner).
# Der Token wird nirgends angezeigt oder ausgegeben.
# Aufruf: zsh scripts/token-eintragen.sh
cd "${0:A:h}/.." || exit 1

T=$(osascript \
  -e 'tell application "System Events" to activate' \
  -e 'text returned of (display dialog "Notion-Token einfügen (⌘ + V) – nur die Zeichenkette ab ntn_ :" default answer "" with hidden answer with title "SchulwegNAVI – Notion-Token" buttons {"Abbrechen", "Speichern"} default button "Speichern")' 2>/dev/null) || { print "Abgebrochen. Nichts gespeichert."; exit 1; }

T="${T#NOTION_TOKEN=}"   # falls die ganze Zeile kopiert wurde
T="${T//[[:space:]]/}"

if [[ "$T" != ntn_* && "$T" != secret_* ]]; then
  unset T
  print "Das sieht nicht nach einem Notion-Token aus (muss mit ntn_ beginnen). Nichts gespeichert."
  exit 1
fi

print -r -- "NOTION_TOKEN=$T" > .env
unset T
print "Gespeichert in .env"
