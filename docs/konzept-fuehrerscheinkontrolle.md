# Führerscheinkontrolle: ausstellende Behörde

Vom Betreiber freigegeben am 2026-12-31.

**Anlass:** HiOrg liefert Nummer, Datum und Klassen des Führerscheins, aber nicht, wo er ausgestellt wurde. Die
Kontrollliste (Word) hat dafür die Spalte „Ort d. Ausstellung“, die bisher von Hand ausgefüllt wurde.

**Ziel:** Die Angabe einmal je Person erfassen und beim Erzeugen der Liste eintragen.

**Nicht-Ziel:** Abhaken in der App. Kontrolle, Haken und Unterschrift bleiben auf dem Papier.

## Wege

1. **Eigene Tabelle je HiOrg-Id mit festen Spalten (gewählt).** Prüfbar, weitere Angaben kommen als Spalte dazu.
2. Frei benennbare Zusatzfelder (Schlüssel/Wert): flexibler, aber nicht prüfbar und mit uneinheitlichen Namen.
3. Spalte an `ehrungen_personen`: dort wird über den Namen abgeglichen, nicht über die HiOrg-Id.

## Festlegungen

- Tabelle `fuehrerschein_angaben` in `BENUTZER_DB` (Migration `0032`): HiOrg-Id, Behörde, Zeitpunkt und Person der
  letzten Änderung. Weder Name noch Führerscheinnummer werden gespeichert.
- `GET /api/personal/fuehrerschein-angaben` liefert alles in einem Aufruf, `PUT …/<HiOrg-Id>` setzt oder löscht
  (`null`) den Wert. Ohne Version, weil es ein idempotenter Einzelwert ist: die letzte Eingabe gilt.
- Ein Freitextfeld (höchstens 100 Zeichen) mit Vorschlägen aus den bereits erfassten Werten; gespeichert wird beim
  Verlassen des Feldes. Es erscheint nur bei Personen mit Führerscheinnummer, denn nur sie stehen auf der Liste.
- Filter „Ohne Behörde“. Fehlt die Angabe, bleibt die Spalte im Dokument frei.
- Bearbeiten dürfen vorerst alle Angemeldeten.

## Grenze

Verlässt eine Person HiOrg, bleibt ihre Zeile (Id und Behörde) liegen. Eine Bereinigung gibt es noch nicht.

## Kamera-Erkennung

„Mit Kamera suchen“ auf der Führerscheinliste liest die Nummer (Feld 5) mit der Handykamera und zeigt die passende Person;
abgehakt wird weiter auf dem Papier. Gesucht wird in allen Personen mit Nummer, unabhängig von Suche und Filter.

- **Tesseract.js** 7 läuft im Browser. Programm und englische Sprachdaten liefert die App selbst unter `/texterkennung/`
  aus (`angular.json`), kein Fremdabruf. Bilder verlassen das Gerät nicht und werden nicht gespeichert.
- `nummer-abgleich.ts` sucht unter den bekannten Nummern: zeichengenau, nur verwechselbare Zeichen (0/O, 1/I …), Abweichung
  bis zwei Zeichen (Vorschlag nach zwei gleichen Lesungen) oder mehrdeutig bei fast gleichen Nummern.
- **Ausstellungsdatum (Feld 4a):** Nach jedem Fund einer einzelnen Person vergleicht der Scanner das Datum der Karte mit dem
  Führerscheindatum aus HiOrg (`ausstellungsdatum-lesen.ts`) und zeigt „stimmt überein“, „weicht ab“ (mit beiden Daten), „in
  HiOrg fehlt ein gültiges Datum“ oder „nicht lesbar“. Die Nummer muss im selben Bild stehen; eine Abweichung erscheint erst
  nach zwei gleichen Lesungen. Der Vergleich ist ein Hinweis: er sperrt nichts, wird nicht gespeichert und ändert HiOrg nicht.
- **Ausstellende Behörde (Feld 4c):** Fehlt sie der gefundenen Person, liest der Scanner sie mit deutschen Sprachdaten
  (`behoerde-lesen.ts`) und trägt sie ins Feld ein. Gespeichert wird sie, auch eine getippte, erst mit „Übernehmen und weiter“. Voraussetzung: sicherer
  Treffer, die Nummer steht im selben Bild (sonst könnte die Karte gewechselt haben) und zwei gleiche Lesungen. Ein
  erfasster oder gerade getippter Wert wird nie ersetzt. Eine zweite Zeile neben Feld 4b gehört zur Behörde.
- Der Test mit einer eigenen Testseite war laut Betreiber erfolgreich; die Testseite ist entfernt.
