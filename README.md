# Brainspace

Chrome-Extension (Manifest V3) für asynchronen Faktencheck und Kontext mit Grok. Markierter Text bleibt Markierung: es öffnet sich nichts, bis du **Alt+F** oder das **Rechtsklick-Menü** benutzt. Ein einzelnes Wort sowie Buch- und PDF-Stellen werden erklärt. Bei einem längeren Satz auf einer normalen Seite ist die Websuche eingeschaltet, und Grok entscheidet, ob die Stelle erklärt oder als Tatsache geprüft wird. Die Prüfung läuft im Hintergrund, unten rechts erscheint erst eine Lade-Pille, danach eine Ampel-Pille. Die Karte mit Fazit, Korrektur und Quellen öffnet sich erst beim Klick. Rückfragen beziehen sich nur auf diese eine Stelle. Alles landet im Sidepanel und lässt sich als Markdown kopieren.

Kein Build, kein npm. Ordner entpacken und in Chrome laden.

## Features

- Auswahl allein öffnet nie ein Popup.
- **Alt+F** oder Rechtsklick „Brainspace: Markierung verstehen“. Ein einzelnes Wort sowie Buch- und PDF-Stellen werden ohne Websuche erklärt. Ein längerer Satz auf einer normalen Seite läuft mit Websuche; Grok entscheidet dann, ob eine Tatsache geprüft oder die Stelle nur erklärt wird.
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
2. Einen Nachrichtenartikel oder Wikipedia-Eintrag öffnen.
3. Einen Satz mit Zahl, Datum oder harter Behauptung markieren und **Alt+F** drücken. Weiterlesen. Unten rechts zuerst „Grok liest…“, dann „Grok sucht…“, danach zum Beispiel `FALSCH – ansehen`.
4. Pille anklicken. Karte zeigt Fazit, die korrigierte Zahl und Quellen. Eine Rückfrage stellen, etwa „Welche Primärquelle?“.
5. Einen Fachbegriff markieren und **Alt+F** drücken. Die Pille zeigt `KONTEXT – ansehen`.
6. Im Sidepanel **Protokoll als Markdown kopieren**.
7. Ein PDF mit echtem Text herunterladen und in Brave öffnen. Es erscheint der Brainspace-Leser. Ein Wort markieren und **Alt+F** drücken.

Alternativ denselben Ablauf über das Rechtsklick-Menü.

## Hinweise

- Es wird nur Text an xAI geschickt, den du aktiv prüfst, plus Seitentitel, URL und der Text bis zu dieser Stelle. Auf einer Buchseite und im PDF-Leser ist das ein längeres Stück davor, bis 28.000 Zeichen, endend an der Markierung. Bei einer Websuche auf einer normalen Seite gehen nur die letzten 6.000 Zeichen mit, bei einer Erklärung ohne Websuche die letzten 8.000 Zeichen. Die Antwort soll frühere Stellen erklären, auf die der Absatz anspielt, und nichts verraten, was danach kommt.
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
