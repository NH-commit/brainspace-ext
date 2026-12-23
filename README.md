# Brainspace

Chrome-Extension (Manifest V3) für asynchronen Faktencheck und Kontext mit Grok. Markierter Text bleibt Markierung: Neben der Markierung erscheint nur ein kleines Symbol, und die Prüfung startet erst, wenn du darauf klickst, **Alt+F** drückst oder das **Rechtsklick-Menü** benutzt. Grok erkennt an Seitentitel und Adresse, welche Hilfe gemeint ist: Nachrichten werden geprüft, Wikipedia und Lehrtexte werden erklärt, und gesucht wird dort nur bei zweifelhaften Zahlen oder Aussagen. Ein einzelnes Wort bekommt seine Bedeutung. Buch- und PDF-Stellen bekommen den roten Faden aus dem bisherigen Text, ohne Spoiler, wenn das Buch erkannt wird auch mit Hintergrund aus früheren Bänden. Die Prüfung läuft im Hintergrund, unten rechts erscheint erst eine Lade-Pille, danach eine Ampel-Pille. Die Karte mit Fazit, Korrektur und Quellen öffnet sich erst beim Klick. Rückfragen beziehen sich nur auf diese eine Stelle. Alles landet im Sidepanel und lässt sich als Markdown kopieren.

Kein Build, kein npm. Ordner entpacken und in Chrome laden.

## Features

- Auswahl allein startet keine Prüfung und öffnet kein Popup.
- Symbol neben der Markierung: ein kleiner runder Knopf am Ende der Auswahl, kein Menü. Ein Klick startet dieselbe Prüfung wie Alt+F. Er verschwindet beim Scrollen, Tippen, bei einem Klick daneben oder nach vier Sekunden. In Eingabefeldern erscheint er nicht. Im Sidepanel lässt er sich mit „Symbol beim Markieren zeigen“ abschalten.
- **Alt+F** oder Rechtsklick „Brainspace: Markierung verstehen“. Ein einzelnes Wort sowie Buch- und PDF-Stellen werden ohne Websuche erklärt. Ein längerer Satz auf einer normalen Seite läuft mit eingeschalteter Websuche. Grok liest den Seitentyp aus Titel und Adresse: Nachrichten, Kommentare und Pressemitteilungen werden geprüft, Wikipedia, Lehrtexte, Dokumentation und Paper werden erklärt. Dort wird nur bei zweifelhaften Zahlen oder Aussagen gesucht.
- Bilder: Rechtsklick auf ein Foto und „Brainspace: Bild verstehen“ schickt das Bild und den Text davor. Liegt ein Foto oder Video zwischen Anfang und Ende einer Markierung, geht es automatisch mit, höchstens zwei pro Prüfung. Von einem Video kommt nur das gerade sichtbare Standbild oder das Vorschaubild an, kein Ton.
- Liegt Grok daneben, steuert der Mini-Chat nach: „einfacher erklären“ liefert eine neue Erklärung, „stimmt das?“ oder „Quelle?“ prüft mit Websuche.
- Lade-Pille, dann Status-Pille (`FALSCH – ansehen`). Karte, Quellen und Mini-Chat sitzen in einem offenen Shadow DOM, damit Seiten-CSS sie nicht zerreißt.
- API-Calls nur im Service Worker gegen `https://api.x.ai/v1/responses`.
- API-Key und Modell nur in `chrome.storage.local`. Standardmodell: `grok-4-fast`. Der alte Name wird als `grok-4.3` aufgerufen: ohne Nachdenken beim Erklären, mit wenig Nachdenken bei der Websuche. `grok-4.7` wird mit wenig Nachdenken aufgerufen.
- Sidepanel: Verlauf mit Ampel, „Protokoll als Markdown kopieren“, „Verlauf leeren“.
- PDFs: Brave ab Chromium 151 übergibt ein geöffnetes PDF an den Brainspace-Leser. Text markieren, Alt+F, gleiche Pille und Karte. Der Schalter „PDFs in Brainspace öffnen“ gibt PDFs wieder an den Browser-Viewer zurück.
- Geprüfte Stellen bleiben dezent markiert, auf Webseiten und im PDF-Leser. Die Markierung kommt wieder, wenn dieselbe Seite neu geladen oder eine PDF-Seite neu gezeichnet wird. „Verlauf leeren“ nimmt sie weg.

## Installation

1. `chrome://extensions` öffnen, **Entwicklermodus** einschalten, **Entpackte Erweiterung laden**.
2. Diesen Ordner wählen (der Ordner, in dem `manifest.json` liegt).
3. Das Brainspace-Icon klicken, API-Key von [x.ai/api](https://x.ai/api) eintragen, Modell stehen lassen oder anpassen, **Speichern**. In Brave die Erweiterung danach einmal neu laden.

Offene Tabs danach einmal neu laden. Unter `chrome://extensions/shortcuts` siehst du **Alt+F** und kannst es umbelegen, falls Chrome die Taste schon für das Menü nutzt. Das Rechtsklick-Menü funktioniert unabhängig davon.

## Demo für die Jury

1. Sidepanel öffnen und den Key speichern.
2. Einen Nachrichtenartikel öffnen.
3. Einen Satz mit Zahl, Datum oder harter Behauptung markieren. Neben der Markierung erscheint das Brainspace-Symbol. Darauf klicken oder **Alt+F** drücken. Weiterlesen. Unten rechts zuerst „Grok liest…“, dann „Grok sucht…“, danach zum Beispiel `FALSCH – ansehen`.
4. Pille anklicken. Karte zeigt Fazit, die korrigierte Zahl und Quellen. Eine Rückfrage stellen, etwa „Welche Primärquelle?“.
5. Einen Wikipedia-Eintrag öffnen, etwa [Gravity assist](https://en.wikipedia.org/wiki/Gravity_assist), einen schwierigen Absatz markieren und **Alt+F** drücken. Die Pille zeigt `KONTEXT – ansehen`, die Karte erklärt den Absatz einfach.
6. Einen Fachbegriff markieren und **Alt+F** drücken. Die Pille zeigt `KONTEXT – ansehen`.
7. Im Sidepanel **Protokoll als Markdown kopieren**.
8. Ein PDF mit echtem Text herunterladen und in Brave öffnen. Es erscheint der Brainspace-Leser. Ein Wort markieren und **Alt+F** drücken.

Alternativ denselben Ablauf über das Rechtsklick-Menü. Wer das Symbol nicht möchte, schaltet es im Sidepanel ab; Alt+F und Rechtsklick bleiben.

## Hinweise

- An xAI geht nur, was du aktiv prüfst, plus Seitentitel, URL und der Text bis zu dieser Stelle. Ein angeklicktes Bild oder ein Bild innerhalb der Markierung geht ebenfalls mit: Fotos meist als Bildadresse, Video-Standbilder als verkleinertes Bild.
- Bilder hinter einem Login sowie manche Formate wie GIF und SVG lassen sich oft nicht lesen. Eine Markierung wird dann nur mit Text geprüft, und die Karte sagt das, wenn Grok ein Bild nicht laden konnte. Im PDF-Leser werden keine Bilder mitgeschickt.
- Vom Text vor der Stelle gehen auf einer Buchseite und im PDF-Leser bis zu 28.000 Zeichen mit, endend an der Markierung. Bei einer Websuche auf einer normalen Seite gehen nur die letzten 6.000 Zeichen mit, bei einer Erklärung ohne Websuche die letzten 8.000 Zeichen. Die Antwort soll frühere Stellen erklären, auf die der Absatz anspielt, und nichts verraten, was danach kommt. Erkennt Grok Buch und Band sicher, darf es Hintergrund aus früheren Bänden derselben Reihe nutzen, sonst nur den mitgeschickten Text.
- Der Key wird nie ins Repo geschrieben. Lege keine `.env` an.
- Funktioniert auf normalen Webseiten mit DOM-Text und in PDFs mit Textebene. Kein Overlay auf `chrome://`-Seiten oder in Google Docs (Canvas). Gescannte PDFs ohne Text lassen sich nicht markieren.
- PDF-Übergabe braucht Chrome oder Brave mit Chromium 151 oder neuer. Ältere Versionen ignorieren den Leser; dann im Sidepanel **PDF-Datei wählen**.
- Ein einzelnes Wort sowie Buch- und PDF-Stellen werden ohne Websuche erklärt, auch wenn im Satz eine Jahreszahl steht. Als Buch zählt Titel, Adresse oder der PDF-Leser, nicht ein einzelnes Wort im langen mitgeschickten Text. Auf einer normalen Seite schaltet ein längerer Satz die Websuche ein, auch ohne Zahl oder Datum. Die Suche ist auf eine Runde begrenzt.
- Die dezente Markierung gilt nur für fertige Prüfungen derselben Adresse. Steht der Satz mehrfach auf der Seite, gewinnt die Stelle, deren Umgebung zum gespeicherten Kontext passt.
- Wenn die API den Modellnamen ablehnt, im Sidepanel einen gültigen Namen eintragen und speichern. Der Default bleibt `grok-4-fast`, wie für dieses Projekt festgelegt.
- Antworten sollen reines JSON sein. Markdown-Codefences werden vor `JSON.parse` entfernt. Fehlt valides JSON, wird eine Erklärung als `KONTEXT` gespeichert, jede andere Prüfung als `UNKLAR`.
- Bricht eine Prüfung durch einen Neustart der Extension ab, steht der Eintrag danach als Fehler im Verlauf. Ein spätes Ergebnis legt keinen Eintrag neu an, wenn der Verlauf inzwischen geleert wurde.

## Ablauf

1. `content.js` liest Markierung, Absatz, Titel und URL.
2. `background.js` speichert die Stelle, ruft Grok auf und schreibt das Ergebnis nach `chrome.storage.local`.
3. Die Seite zeigt Pille und, nach dem Klick, die Karte.
4. `sidepanel.js` liest denselben Verlauf.
