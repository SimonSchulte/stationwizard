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

## Kamera-Erkennung (Test)

Die Nummer soll per Handykamera gelesen und der passende Eintrag gesucht werden, damit nur noch auf dem Papier abgehakt
werden muss. Ob das mit echten Karten klappt, zeigt die **Testseite** `/personal/fuehrerschein-scan-test` (ohne Menüpunkt).
Sie bleibt auf ihrem Branch und wird nicht nach `main` übernommen; danach wird sie durch die fertige Funktion ersetzt.

- **Tesseract.js** 7 läuft im Browser. Programm und englische Sprachdaten liefert die App selbst unter `/texterkennung/`
  aus (`angular.json`), kein Fremdabruf. Bilder verlassen das Gerät nicht und werden nicht gespeichert.
- `nummer-abgleich.ts` sucht unter den bekannten Nummern: zeichengenau, nur verwechselbare Zeichen (0/O, 1/I …), Abweichung
  bis zwei Zeichen (Vorschlag nach zwei gleichen Lesungen) oder mehrdeutig bei fast gleichen Nummern.
- **Weiter, wenn** mindestens acht von zehn Karten in wenigen Sekunden gefunden werden, sonst PaddleOCR prüfen.
