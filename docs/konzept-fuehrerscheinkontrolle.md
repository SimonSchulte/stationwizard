# Führerscheinkontrolle

Vom Betreiber freigegeben am 2026-12-31.

**Anlass:** HiOrg liefert Nummer, Datum und Klassen des Führerscheins, aber nicht, wo er ausgestellt wurde. Die
Kontrollliste (Word) hat dafür die Spalte „Ort d. Ausstellung“, die bisher von Hand ausgefüllt wurde.

**Ziel:** Die Angabe einmal je Person erfassen und beim Erzeugen der Liste eintragen.

**Nicht-Ziel:** die Unterschrift ersetzen; sie bleibt auf dem Papier. (Das ursprüngliche Nicht-Ziel „Abhaken in der App“ hat der
Betreiber am 2027-01-02 aufgehoben, siehe „Erfasste Prüfungen“.)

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

„Führerscheine scannen“ auf der Führerscheinliste liest die Nummer (Feld 5) mit der Handykamera und zeigt die passende Person. Gesucht wird in allen Personen mit Nummer, unabhängig von Suche und Filter.

- **Tesseract.js** 7 läuft im Browser. Programm und englische Sprachdaten liefert die App selbst unter `/texterkennung/`
  aus (`angular.json`), kein Fremdabruf. Bilder verlassen das Gerät nicht und werden nicht gespeichert.
- `nummer-abgleich.ts` sucht unter den bekannten Nummern: zeichengenau, nur verwechselbare Zeichen (0/O, 1/I …), Abweichung
  bis zwei Zeichen (Vorschlag nach zwei gleichen Lesungen) oder mehrdeutig bei fast gleichen Nummern.
- **Ausstellungsdatum (Feld 4a):** Nach jedem Fund einer einzelnen Person vergleicht der Scanner das Datum der Karte mit dem
  Führerscheindatum aus HiOrg (`ausstellungsdatum-lesen.ts`) und zeigt „stimmt überein“, „weicht ab“ (mit beiden Daten), „in
  HiOrg fehlt ein gültiges Datum“ oder „nicht lesbar“. Die Nummer muss im selben Bild stehen; eine Abweichung erscheint erst
  nach zwei gleichen Lesungen. Der Vergleich ist ein Hinweis: er wird nicht gespeichert und ändert HiOrg nicht; eine
  Abweichung verhindert nur das automatische Erfassen der Prüfung.
- **Tempo:** Datum und Behörde werden zuerst aus demselben Kamerabild gelesen, das die Nummer geliefert hat, erst danach aus
  neuen Bildern; die deutsche Texterkennung lädt schon beim Kamerastart. Bewusst nicht: in jedem Bild die ganze Karte lesen
  (gemessen rund sechsmal so lange je Bild) und den Ausschnitt verkleinern (bei nah gehaltener Karte läge Feld 4a außerhalb).
  Wer nicht warten will, tippt „Nächste Karte“: eine sichere Nummer wird auch ohne Datumsvergleich erfasst.
- **Ausstellende Behörde (Feld 4c):** Fehlt sie der gefundenen Person, liest der Scanner sie mit deutschen Sprachdaten
  (`behoerde-lesen.ts`) und trägt sie ins Feld ein. Gespeichert wird sie, auch eine getippte, erst mit „Übernehmen und weiter“. Voraussetzung: sicherer
  Treffer, die Nummer steht im selben Bild (sonst könnte die Karte gewechselt haben) und zwei gleiche Lesungen. Ein
  erfasster oder gerade getippter Wert wird nie ersetzt. Eine zweite Zeile neben Feld 4b gehört zur Behörde.
- Der Test mit einer eigenen Testseite war laut Betreiber erfolgreich; die Testseite ist entfernt.

## Erfasste Prüfungen

Vom Betreiber beauftragt am 2027-01-02: Karten nacheinander scannen, die Papierliste hinterher ausfüllen.

**Wege:** (1) letzte Prüfung als Spalten an `fuehrerschein_angaben` (gewählt: ein Abruf, eine Zeile je Person); (2) eigene
Tabelle mit vollständiger Historie (kein Auftrag dafür, mehr Personendaten); (3) Zurückschreiben nach HiOrg (die API
bietet keinen Schreibweg).

- Gespeichert werden je HiOrg-Id Zeitpunkt und prüfende Person, dazu die Prüfung davor, allein damit „Rückgängig“ sie
  wiederherstellen kann (Migration `0034`). Weder Name noch Nummer.
- Sichere Nummer und kein abweichendes Datum: automatisch. Unsichere Nummer oder abweichendes Datum: erst per Knopf.
- Spalte „Zuletzt erfasst“ (App) neben „Letzte Dokumentation (HiOrg-Server)“. Letztere liest der Worker je Person einzeln,
  30 je Anfrage wegen der Grenze von 50 Unteranfragen; die Liste wartet nicht darauf und nichts davon wird gespeichert.
  Die Antwort enthält auch ärztliche Untersuchungen, der Worker verwirft alles außer dem einen Datum.
- E-Mail an den festen Empfänger aus der Systemkonfiguration (änderbar nur durch die Zugführung), mit Name, Zeitpunkt und
  prüfender Person, ohne Führerscheinnummern.
- Erfassen und senden dürfen vorerst alle Angemeldeten.

**Unbelegt:** ob der vorhandene Scope `personal:read` für die Überprüfungen reicht und ob der Eintrag in HiOrg genau
„Führerscheinüberprüfung“ heißt (verglichen wird ohne Groß-/Kleinschreibung, Leer- und Satzzeichen).
