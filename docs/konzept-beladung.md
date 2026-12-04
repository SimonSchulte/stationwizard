# Konzept: Fahrzeug-Beladung und Beladungszettel

Status: **Umgesetzt (Stufen 1 bis 3, siehe `docs/arbeitsstand.md`).** Grundlage sind das Gespräch mit dem Betreiber, die Vorlage
„Kistenbezeichnung“ (Word, A5 quer) und das Mockup `docs/entwuerfe/fahrzeug-beladung-zettel.html`
(abgestimmt; `docs/entwuerfe/fahrzeug-beladung.html` ist die verworfene erste Runde). Das Modul ergänzt
die Packeinheiten (`docs/konzept-packeinheiten.md`), ersetzt sie nicht.

## 1. Warum

Der Aufbau eines Einsatzes (Packeinheiten) beantwortet „Was kommt für **diesen Einsatz** auf welches
Fahrzeug?“. Offen ist die dauerhafte Frage „Wie ist **dieser LKW** üblicherweise beladen?“: welche Wagen
stehen wo auf der Ladefläche, welche Kisten stehen auf welchem Wagen, was ist in der Kiste. Heute lebt das
auf Papier und in Köpfen. Ziel sind drei druckbare A5-Zettel, die sich nach einer Änderung mit neuem
Datum neu erzeugen lassen, ohne die Liste abzuschreiben.

Beispiel des Betreibers: Fahrzeugtyp **72 GW BT02**, darauf mehrere Rollwagen mit Kisten.

## 2. Begriffe und Entscheidungen

| Begriff                 | Festlegung                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Beladung**            | Eine benannte Vorlage je **Fahrzeugtyp** („72 GW BT02“): Ladefläche (Raster) und Wagen mit ihren Kisten. Gilt für ein oder mehrere Fahrzeuge dieses Typs.                                                                                                    |
| **Ladefläche**          | Raster aus Spalten (links nach rechts) und Zeilen (vorn nach hinten), Fahrerhaus oben. **Ein Stellplatz entspricht einer Europalette.**                                                                                                                      |
| **Wagen**               | Gehört der Beladung, kein Stammdatum. Name, optionaler Untertitel, **Platz**: Zeile, Spalte, Länge und Breite in Stellplätzen. Ein Wagen darf mehrere Plätze belegen und blockiert sie dann. Ohne Platz ist erlaubt. Die Wagennummer ist die Listenposition. |
| **Kiste**               | Verweis auf eine Kiste der **Kisten-Stammdaten** (Name, Inhalt) mit einer Anzahl. Name und Inhalt werden beim Drucken aus den Stammdaten gelesen, nicht in der Beladung kopiert.                                                                             |
| **Stand**               | Datum, das beim Erstellen der Zettel gewählt wird (Vorgabe: heute) und aufgedruckt wird. Gespeichert wird nur die Liste, **nie ein Zettel**.                                                                                                                 |
| **LKW-Zettel**          | Listet **nur die Wagen**: Nummer, Name, Zahl der Kisten, dazu der Grundriss.                                                                                                                                                                                 |
| **Wagen-Zettel**        | Listet **nur die Kisten** des Wagens (Anzahl × Name) und zeigt dessen Platz im kleinen Grundriss.                                                                                                                                                            |
| **Kisten-Zettel**       | Listet **nur den Inhalt** der Kiste. Je physischer Kiste ein Zettel (`anzahl` Kopien).                                                                                                                                                                       |
| **Keine Farbkodierung** | Die Zettel sind einfarbig im CI-Dunkelblau. Die Ebene steht als Zettelart im Fußband, der Weg als Pfad über dem Titel („GW BT02 › Wagen 2“).                                                                                                                 |
| **Kein Ist-Feld**       | Keine Kästchen, kein Gewicht, kein „Material zur Ausgabe an Laien?“. Es sind Schilder zum Lesen.                                                                                                                                                             |

Abgrenzung: Der **Wagen des Aufbaus** (`einsatz/models/aufbau.model.ts`) bleibt unabhängig. Er ist eine
Momentaufnahme je Einsatz, der Wagen der Beladung eine dauerhafte Ordnung je Fahrzeugtyp. Keine
künstliche Vereinheitlichung der beiden Modelle (siehe `CLAUDE.md`); eine spätere Verknüpfung wäre eigene
Arbeit.

## 3. Fachmodell

```
Beladung (Titel = Fahrzeugtyp)
  ├─ Ladefläche { spalten, zeilen }
  ├─ Fahrzeuge dieses Typs (0…n, je Fahrzeug höchstens eine Beladung)
  └─ Wagen[] (Reihenfolge = Nummer)
       ├─ name, untertitel, platz { zeile, spalte, laenge, breite } | null
       └─ Kisten[] { kisteId, anzahl }   ← Verweis auf Kisten-Stammdaten
              └─ Inhalt = Artikel × Menge (aus den Stammdaten)
```

Regeln:

- Spalten 1–4, Zeilen 1–8 (das Mockup zeigt nur bis 3 × 5; bestätigt, siehe 9).
- Der Platz eines Wagens liegt vollständig im Raster. Zwei Wagen belegen nie denselben Platz. Beides prüft
  der Worker und lehnt mit 400 ab; die Oberfläche warnt vorher und sperrt „Speichern“.
- Verkleinert man das Raster, passt die Oberfläche die Wagen an (Platz wird eingeklemmt); ein Wagen, der
  danach mit einem anderen überlappt, ist ein Fehler, den die Person auflöst.
- Der **Platztext** wird berechnet, nie gespeichert („vorn, links“, „Mitte bis hinten, rechts“, „ganze
  Länge“). Eine Platzzahl steht nicht auf den Zetteln, nur in der Einrichtung.
- Eine Kiste kommt je Wagen **einmal** als Zeile vor, mit `anzahl` 1–99. Gleiche Kisten werden gezählt,
  nicht wiederholt.
- Eine Kiste ohne Inhalt druckt „Kein Soll-Inhalt hinterlegt“ (`KEIN_SOLL_INHALT`), wie das bestehende
  Kistenschild.

## 4. Speicherung

Eigene Tabellen in **`EINSATZPLANUNG_DB`**, Migration `worker/migrations/einsatzplanung/0032_beladung.sql`
(die Nummern laufen über alle Verzeichnisse, die letzte ist `0031`). Begründung: die Kisten-Stammdaten
liegen dort, der Löschschutz „Kiste in Beladung“ bleibt eine Abfrage in einer Datenbank, es kommt kein
neues `[[d1_databases]]`-Binding dazu.

```sql
CREATE TABLE beladungen (
  id TEXT PRIMARY KEY,
  titel TEXT NOT NULL,           -- Fahrzeugtyp, z. B. „72 GW BT02“
  titel_vergleich TEXT NOT NULL, -- Vergleichsform, nur vom Worker gesetzt
  inhalt TEXT NOT NULL,          -- JSON: { ladeflaeche, wagen[] }, vom Worker streng geprüft
  wagen INTEGER NOT NULL,        -- Kennzahlen, nur vom Worker
  kisten INTEGER NOT NULL,       -- Summe der anzahl
  version INTEGER NOT NULL DEFAULT 1,
  angelegt_am TEXT NOT NULL,
  angelegt_von TEXT NOT NULL,
  geaendert_am TEXT NOT NULL,
  geaendert_von TEXT NOT NULL
);
CREATE UNIQUE INDEX beladungen_titel_vergleich ON beladungen (titel_vergleich);

CREATE TABLE beladung_fahrzeuge (
  fahrzeug_id TEXT PRIMARY KEY,  -- höchstens eine Beladung je Fahrzeug; kein Fremdschlüssel (andere Datenbank)
  beladung_id TEXT NOT NULL REFERENCES beladungen (id) ON DELETE CASCADE
);
CREATE INDEX beladung_fahrzeuge_beladung ON beladung_fahrzeuge (beladung_id);
```

Inhalt (JSON, kompakt und in fester Schlüsselfolge, damit die Suche
`inhalt LIKE '%"kisteId":"<id>"%'` wie bei Artikeln und Aufbau trägt):

```json
{
  "ladeflaeche": { "spalten": 2, "zeilen": 3 },
  "wagen": [
    {
      "id": "…",
      "name": "Küche",
      "untertitel": "",
      "platz": { "zeile": 1, "spalte": 1, "laenge": 1, "breite": 1 },
      "kisten": [{ "kisteId": "…", "anzahl": 3 }]
    }
  ]
}
```

- **Prüfung** (`worker/src/einsatzplanung-beladung-pruefung.ts`, `pruefeBeladung()`): unbekannte Felder
  abgelehnt, Wagen-Ids eindeutig, Name 1–60 Zeichen, Untertitel ≤ 60, höchstens 30 Wagen, höchstens 50
  Kistenzeilen je Wagen, Körper ≤ 128 KB, Raster- und Überschneidungsregeln aus Abschnitt 3.
- **Verweise:** `kisteId` ist kein Fremdschlüssel; der Worker prüft beim Schreiben in Blöcken zu 80 (D1
  erlaubt 100 gebundene Werte), dass jede Kiste existiert (sonst 400 `EINSATZPLANUNG_BELADUNG_KISTE_UNBEKANNT`).
- **Löschschutz:** Eine **Kiste** lässt sich nicht löschen, solange eine Beladung auf sie verweist (409
  `EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG`; `einsatzplanung-kisten.ts` und `einsatzplanung-aufbau-verweise.ts`
  um diese Quelle ergänzen). Das Gegenstück: Beladungen lassen sich frei löschen (`ON DELETE CASCADE` für die
  Fahrzeugzuordnung).
- **Fahrzeugzuordnung:** Im Körper als `fahrzeugIds` (höchstens 20). Sie wird mit der Beladung in **einer**
  `db.batch()` geschrieben (alte Zeilen der Beladung löschen, neue einfügen) und nur, wenn sie sich
  geändert hat. Ein Fahrzeug einer anderen Beladung ergibt 409
  `EINSATZPLANUNG_BELADUNG_FAHRZEUG_VERGEBEN` (der Primärschlüssel ist der verbindliche Schutz, die Vorabprüfung
  die freundliche Antwort davor). Die Fahrzeug-Ids werden **nicht** gegen `FAHRZEUGE_DB` geprüft (zwei
  Datenbanken); ein gelöschtes Fahrzeug bleibt als tote Zeile liegen und wird vom Client ignoriert.
  Eine Spalte `beladung_id` am Fahrzeug hätte das Fahrzeugmodul ändern müssen und ist deshalb verworfen.
- Name je Tabelle eindeutig in der Vergleichsform (`namenVergleich()` aus `einsatzplanung-stammdaten.ts`),
  sonst 409 `EINSATZPLANUNG_NAME_VERGEBEN`. Grenze 50 Beladungen (409 `EINSATZPLANUNG_GRENZE_ERREICHT`).
- `angelegt_von`/`geaendert_von` stammen aus der geprüften Anmeldung. Fehlt `EINSATZPLANUNG_DB`: 503
  `EINSATZPLANUNG_KONFIGURATION_FEHLT`. Fehlercodes ansonsten `EINSATZPLANUNG_BELADUNG_NICHT_GEFUNDEN` (404).
- Dateien `worker/src/einsatzplanung-beladungen.ts` (Handler), `-beladung-pruefung.ts`, Verteiler in
  `einsatzplanung.ts`. JSON-Körper über `leseJsonKoerper()`, Fehler über `fehlerAntwort()`.

### Endpunkte (Vorschlag, in `CLAUDE.md` nachzutragen)

| Pfad                                    | Methode            | Vertrag                                                                                             |
| --------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------- |
| `/api/einsatzplanung/beladungen`        | GET / POST         | Alle Beladungen samt Inhalt und `fahrzeugIds` in einem Aufruf; Neuanlage nur mit `If-None-Match: *` |
| `/api/einsatzplanung/beladungen/<UUID>` | GET / PUT / DELETE | Einzelne Beladung; Update und Löschen nur mit `If-Match`; Name und Fahrzeuge eindeutig              |

Free-Tier: ein Aufruf für den ganzen Bestand (klein, höchstens 50 Zeilen), gepuffert über
`kern/abruf-puffer.ts`, nach eigenem Schreiben verworfen, Einzelabruf mit ETag ungepuffert. Ein „Speichern“
schreibt **eine** Zeile in `beladungen` plus, nur bei Änderung, die Zuordnungszeilen. Zettel erzeugen
schreibt nichts und ruft nichts Zusätzliches ab: Beladung und Kisten kommen aus den gepufferten
Stammdaten-Aufrufen.

## 5. Oberfläche

Neues Fachmodul **`src/app/beladung/`** (standalone, OnPush, zoneless, Signale). Es importiert den
Kisten-Store der Einsatzplanung und das Fahrzeugmodell nur dort, wo es sie fachlich braucht; das
Fahrzeugmodul importiert das Beladungsmodul **nicht** statisch, sondern verweist per Route (kein Zyklus).

- **Routen:** `/beladung` (Liste der Beladungen), `/beladung/:id|neu` (Editor). Im Fahrzeug-Detail ein
  Reiter „Beladung“ als untergeordnete, lazy geladene Route `fahrzeuge/:id/beladung`: er zeigt die
  zugeordnete Beladung, „Zettel erstellen…“ und den Weg in den Editor; ohne Zuordnung eine
  `app-leerzustand`-Einladung.
- **Seiten halten Zustand, Bausteine stellen dar** (`beladung/components/`):
  `LadeflaechenPlan` (rein darstellend: Raster, Wagen, hervorgehobener Wagen; auch für den Zettel-Vorschau),
  `RasterEinrichtung` (Spalten, Zeilen), `WagenListe` (Reihenfolge mit Pfeilen, kein Drag and drop),
  `WagenEditor` (Name, Untertitel, Platz, Kistenzeilen mit Suche im Kistenbestand).
- **Zustand:** `BeladungStoreService` mit Entwurf, Basislinie, Rückgängig, ein Schreibvorgang je
  „Speichern“, `If-Match`; ein 412 bewahrt den Entwurf und bietet eine Kopie an (`VerlassenSchutz`,
  `DialogDienst`, `MeldungsDienst`, wie `AufbauEditorStoreService`).
- **Reine Funktionen mit eigenem Test:** `beladung-bearbeiten.ts` (Wagen/Kisten ändern, Raster anpassen),
  `beladung-platz.ts` (`platzText()`, Überschneidungen, Einklemmen), `beladung-pruefung.ts` (spiegelt den
  Worker; **gemeinsam zu ändern**), `beladung-zettel.ts` (`leiteZettelAb()`: LKW-Zettel, Wagen-Zettel,
  Kisten-Zettel aus Beladung und Kisten-Stammdaten).
- **Zettel erstellen** (Dialog): Stand (Datum, Vorgabe heute über `kern/kalender/`, lokaler Kalendertag,
  keine UTC-Verschiebung), Fahrzeug (für Funkrufname und Kennzeichen auf dem LKW-Zettel), Auswahl der
  Zettelarten und ggf. einzelner Wagen. Material-Komponenten, `mat-datepicker` über
  `isoZuLokalesDatum()`/`lokalesDatumZuIso()`.
- Rechte: „Rechte vorerst alle, Rollen später“, wie bei den übrigen Stammdaten.
- Mobil: Der Editor bleibt eine Desktop-Bedienung (Raster und Plätze); Zettel erstellen funktioniert
  überall. Das ehrlich in der Doku benennen.

## 6. Druck

pdfmake wie die übrigen Zettel (`ladePdfBibliothek()`, `PDF_FARBEN`). Neue Datei
`beladung/services/beladung-pdf-definition.ts` und `BeladungDruckDienst`; wiederverwendet werden
`SCHILD_RAHMEN` (Kopfband, Fußband, Logos aus der Vorlage „Kistenbezeichnung“), die Maße aus `SCHILD`,
`kistenschildSpalten()`, `schildZeile()`, `kuerze()` und `KEIN_SOLL_INHALT`. A5 quer, je A4-Hochformatblatt zwei Zettel
mit Schnittlinie (wie die Kistenschilder), Roboto.

| Zettel | Kopfband                                                      | Inhalt                                                                                               | Fußband links                     |
| ------ | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------- |
| LKW    | Titel (Fahrzeugtyp), Funkrufname und Kennzeichen, Stand       | Grundriss (Fahrerhaus oben, nummerierte Wagenfelder, Hinweis Europalette), Wagenliste mit Kistenzahl | „Wagenliste“, Zahl Wagen/Kisten   |
| Wagen  | Pfad „Fahrzeugtyp › Wagen n“, Name, Platztext, Stand          | Kistenliste (Anzahl × Name), kleiner Grundriss mit dunkel gefülltem Platz                            | „Kistenliste“, Zahl Kisten        |
| Kiste  | Pfad „Fahrzeugtyp › Wagen n, Name › Kiste“, Kistenname, Stand | Inhalt (Menge, Einheit, Artikel; ab 12 Zeilen zwei Spalten)                                          | „Inhalt“, Heimatlager, Positionen |

Der Stand ist rot (`PDF_FARBEN.rot`), alles andere Dunkelblau und Grau. Der Grundriss wird als pdfmake-Canvas
gezeichnet (Rechtecke, kein Bild). Reihenfolge im PDF: LKW-Zettel, Wagen-Zettel in Wagenreihenfolge,
Kisten-Zettel je Wagen und je physischer Kiste. Ein sehr langer Wagen (mehr Kistenzeilen als Platz) endet mit
„… und n weitere“, wie das Kistenschild.

## 7. Stufen

1. **Worker:** Migration `0032`, Prüfung, Handler, Verteiler, Löschschutz „Kiste in Beladung“,
   Endpunkte in `CLAUDE.md` und `docs/arbeitsstand.md`. Worker-Tests mit echtem SQLite über
   `worker/tests/sqlite-d1.ts`: Prüfung (Raster, Überschneidung, unbekannte Felder), Konflikte
   (412, 428, Name vergeben, Fahrzeug vergeben, Rennen), Löschschutz der Kiste, Grenzen.
2. **Frontend-Fachlogik und Editor:** Modell, Storage (`ApiBeladungStorage` mit Abruf-Puffer), Store, reine
   Funktionen samt Tests, Liste und Editor, Reiter im Fahrzeug-Detail, Menüeintrag.
3. **Druck:** `beladung-zettel.ts`, PDF-Definition, Dialog „Zettel erstellen“, Tests der Ableitung und der
   PDF-Definition (Reihenfolge, Spalten, Fußzeilen), Sicht im Browser auf Desktop und Mobil.

Jede Stufe ist eigenständig prüfbar (Build, Tests, Format). Mehrere Stufen in einem PR sind möglich; die
Branches folgen dem AP-Schema.

## 8. Bestehende Daten

Es gibt nichts zu migrieren. Der Betreiber legt die Beladungen neu an, die Kisten kommen aus den vorhandenen
Stammdaten. Kein Excel-Import.

## 9. Entscheidungen des Betreibers und offene Punkte

Entschieden:

- Drei Zettelarten je Ebene, jede nennt nur die nächste.
- A5 quer im Rahmen der Vorlage „Kistenbezeichnung“, ohne Farbkodierung, Kästchen und Ist-Feld.
- Kisten und Inhalt aus den Kisten-Stammdaten.
- Stand ist ein beim Erstellen gewähltes, aufgedrucktes Datum; es gibt keine Zettel-Historie.
- Ladefläche konfigurierbar, Fahrerhaus oben. Ein Wagen kann mehrere Stellplätze belegen. Ein Stellplatz
  entspricht einer Europalette (Hinweis nur auf dem LKW-Zettel). Wagen haben keine Palettenmaße, die
  Platzzahl steht nicht auf dem Zettel.

- Zuordnung zu Fahrzeugen über die Tabelle `beladung_fahrzeuge`, kein Eingriff ins Fahrzeugmodell.
- Kisten sind ein Live-Verweis auf die Stammdaten: Änderungen am Kisteninhalt wirken beim nächsten Drucken,
  die Beladung bekommt dadurch keine neue Version.
- Eine Überschneidung zweier Wagen **sperrt** das Speichern (Worker 400, Oberfläche sperrt „Speichern“).
- Rastergrenzen 4 Spalten und 8 Zeilen; das Mockup zeigt nur bis 3 × 5.
- „Material zur Ausgabe an Laien?“ und „Gewicht“ der Vorlage werden nicht übernommen.
- Kein Foto und kein QR-Code auf den Zetteln. Falls später gewünscht, wie im Aufbau (Foto je Einheit).

Es gibt derzeit keine offenen Fragen. Die Umsetzung kann mit Stufe 1 beginnen.

## 10. Risiken

- **Zwei Fassungen der Prüfung** (Worker und Client) wie bei Aufbau und Check: gemeinsam ändern, Tests
  spiegeln die Fälle.
- **Tote Fahrzeugzuordnung** nach dem Löschen eines Fahrzeugs: harmlos, wird beim Lesen ignoriert; ein
  Aufräumen beim Löschen bräuchte einen Aufruf des Fahrzeugmoduls in die Einsatzplanung und ist bewusst nicht
  vorgesehen.
- **Layout aus Word:** Das Mockup rendert im Browser; der PDF-Druck setzt dieselben Maße mit pdfmake neu um.
  Kopf-, Fuß- und Inhaltsfeld müssen per Sicht auf das erzeugte PDF geprüft werden, nicht nur im Test.

## 11. Nachtrag: einzelnes Material auf dem Wagen und Herkunft im Aufbau

Auf Wunsch des Betreibers (02.12.2026):

- **Wagen mit losem Material.** Ein Wagen führt neben den Kisten `material`: Katalogartikel (je Wagen einmal) und freie
  Artikel mit Menge und Bemerkung, wie im Aufbau; höchstens 60 Zeilen je Wagen. Der Wagen-Zettel listet das Material
  unter den Kisten in derselben Liste. Das Feld ist Pflicht (es gab noch keine gespeicherten Beladungen).
- **Lagerpfad Fahrzeug › Wagen › Kiste im Aufbau.** Ein loser Artikel im Aufbau nennt als Quelle entweder ein Lager oder
  eine Herkunft aus einer Beladung (Wagen, optional Kiste). Der Pfad steht auf dem Laufzettel als eigene Gruppe hinter den
  Lagern. Dieselbe Herkunft kann auch eine **Kiste** im Aufbau nennen (Entscheidung vom 03.12.2026); auf ihrem Schild und Packzettel steht dann der Pfad statt des Heimatlagers.
- **Schutz.** Eine Beladung, ein Wagen oder eine Kiste auf einem Wagen, die ein Aufbau oder eine Aufbau-Vorlage als
  Herkunft nennt, lässt sich nicht löschen oder entfernen; ein Katalogartikel auf einem Wagen sperrt das Löschen des
  Artikels.
- **Offen.** Ob die Herkunft eines Artikels auf dem Zettel
  einen eigenen Platz im Laufweg verdient (heute: hinter den Lagern) und ob die Menge an Material auf einem Wagen im
  LKW-Zettel gezählt werden soll, ist nicht entschieden.
- **Drag and drop (03.12.2026).** Im Editor lässt sich ein Wagen aus der Wagenliste oder dem Grundriss auf einen freien
  Stellplatz ziehen und in der Liste umsortieren (natives Ziehen, nur Desktop; die Auswahlfelder bleiben).

## Nachtrag: Layout nach dem echten Kistenschild

Die Zettel folgen dem fotografierten Original: Titel mittig im Kopfband (Pfad klein darüber), „Inhalt:“ beziehungsweise „Wagen:“ mit schlichter Liste ohne Hinterlegung und Linien, Stand-Datum rot rechts unten, Kistenzettel mit leerer Zeile „Gewicht: ___ kg“ (kein Gewichtsfeld in den Daten), Fußband mit zweizeilig fetter Zettelart links neben den Logos. Das Element „Material zur Ausgabe an Laien“ entfällt. Schrift ist durchgehend Roboto (Standard des PDF-Erzeugers).

## Nachtrag: Fächer

Ein Fahrzeugtyp hat neben den Wagen **Fächer** (`inhalt.faecher`): fest eingebaut, ohne Platz im Raster, mit Kisten und losem Material wie ein Wagen. Eigener Fach-Zettel im Layout des Wagen-Zettels ohne Grundriss; der LKW-Zettel nennt sie unter den Wagen („F1“). Auch als Herkunft im Aufbau wählbar: `herkunft.wagenId` darf eine Fach-Id nennen, Prüfung und Löschschutz im Worker gelten gleich, der Pfad lautet „Typ › Fach n, Name › Kiste“.
