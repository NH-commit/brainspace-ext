# Brainspace

Chrome-Extension, die markierte Stellen mit Grok erklärt oder prüft, ohne dass du die Seite verlässt. Brainspace schickt Seitentitel, Adresse und den Text davor automatisch mit. Du musst also nicht erst erklären, was du gerade liest.

## Benutzung

Text markieren, dann auf das Symbol neben der Markierung klicken, **Alt+F** drücken oder per Rechtsklick „Brainspace: Markierung verstehen“ wählen. Unten rechts erscheint eine Pille, ein Klick darauf öffnet die Karte mit Ergebnis, Quellen und Mini-Chat.

| Stelle | Was Grok macht |
|---|---|
| Nachricht, Kommentar, Social Media | Faktencheck mit Websuche |
| Wikipedia, Lehrtext, Doku, Paper | einfache Erklärung, Suche nur bei zweifelhaften Aussagen |
| Einzelnes Wort | Bedeutung an dieser Stelle |
| Buch oder PDF | roter Faden aus dem bisherigen Text, ohne Spoiler |
| Bild | Rechtsklick auf das Bild, „Brainspace: Bild verstehen“ |

- Fotos und Videos innerhalb einer Markierung gehen automatisch mit, höchstens zwei. Die Karte zeigt, was Grok darin erkannt hat.
- Videos auf X ruft Grok selbst ab und sieht sie sich an. Das dauert länger und kostet extra. Von anderen Videos kommen ein Standbild und, falls vorhanden, die Untertitel an, von eingebetteten YouTube-Videos nur Titel und Vorschaubild.
- Passt die Antwort nicht, hilft der Mini-Chat: „einfacher erklären“, „stimmt das?“ oder „Quelle?“. Ein kopiertes Bild lässt sich dort mit Strg+V einfügen.
- Geprüfte Stellen bleiben auf der Seite dezent markiert.
- Im Sidepanel liegen Verlauf, Markdown-Export, die Denkstufe (Schnell, Mittel, Gründlich) und die Schalter für Symbol und PDF-Leser. Einzelne Wörter laufen immer schnell.

## Installation

Kein Build, kein npm.

1. `chrome://extensions` öffnen, **Entwicklermodus** einschalten, **Entpackte Erweiterung laden** und diesen Ordner wählen.
2. Brainspace-Icon anklicken, API-Key von [x.ai/api](https://x.ai/api) eintragen und speichern.
3. Offene Tabs neu laden, auch nach jedem Update der Extension.

**Alt+F** lässt sich unter `chrome://extensions/shortcuts` ansehen. Lehnt die API den Modellnamen ab, im Sidepanel einen gültigen eintragen, zum Beispiel `grok-4.7`.

## Datenschutz

- API-Key, Modell und Verlauf liegen nur lokal in `chrome.storage.local`.
- An xAI geht nur, was du aktiv prüfst: die Stelle, Seitentitel, Adresse, der Text davor und gegebenenfalls Bilder, Untertitel und der Link zum X-Beitrag. Vom Text davor sind es bis zu 28.000 Zeichen bei Büchern und PDFs, sonst höchstens 8.000.

## Grenzen

- Kein Zugriff auf `chrome://`-Seiten, Google Docs und gescannte PDFs ohne Text.
- PDFs öffnen sich ab Chromium 151 direkt im Brainspace-Leser, sonst über **PDF-Datei wählen** im Sidepanel. Bilder aus PDFs werden nicht mitgeschickt.
- Andere eingebettete Player lassen sich nicht auslesen, geschützte X-Beiträge vermutlich auch nicht.
- Bilder hinter einem Login sowie GIF und SVG klappen oft nicht. Eine Markierung wird dann nur mit Text geprüft.

## Aufbau

- `content.js`: Markierung, Symbol, Pille und Karte auf der Seite
- `background.js`: Anfragen an Grok, Verlauf, Rechtsklick-Menü
- `sidepanel.*`: Einstellungen und Verlauf
- `viewer.*`: PDF-Leser
