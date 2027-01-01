# stationwizard

Gemeinsame Ausbildungs- und Personaleinsatzplanung für eine Katastrophenschutz-Einheit.
Eine Angular-App bündelt den Jahres-Ausbildungsplan und die Einsatzplanung für
Sanitätsdienste. Ein Cloudflare Worker liefert die App und ihre APIs unter derselben Origin
aus; Cloudflare Access mit Google übernimmt die Anmeldung.

Die App ist eingerichtet und läuft produktiv. Betriebskonfiguration (Secrets, Access,
API-Fehlercodes) steht im [Worker-README](worker/README.md); der Prüfstand der Arbeitspakete
in [Arbeitsstand](docs/arbeitsstand.md). Für eine erneute Einrichtung oder den Wechsel von
Zugangsdaten siehe [Einrichtung](docs/einrichtung.md).

## Fachbereiche

| Bereich            | Funktionen                                                                                                                                                                                                                                                      | Aktuelle Route      |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Startseite         | Schnellaktionen für unterwegs, Offenes, nächste Dienste und alle Bereiche                                                                                                                                                                                       | `/#/`               |
| Kalender           | Monatsansicht mit Tagesagenda und Agendaliste, Ideen, Auswertung, KatS-A-Plan, Feiertage, konfigurierbarer Diensttag und HiOrg-Terminabgleich; Daten in D1                                                                                                      | `/#/kalender`       |
| Einsatzplanung     | Einsatzübersicht aus dem HiOrg-Kalenderfeed (Dienste/Veranstaltungen) und gespeicherte Einsatzpläne                                                                                                                                                             | `/#/einsatz`        |
| Einsatzplan-Editor | Helferpool, Posten/Positionen, Qualifikationsabgleich, Zuordnung und Exporte                                                                                                                                                                                    | `/#/einsatz/editor` |
| Fahrzeuge          | Fuhrpark-Dashboard mit Tabs (Übersicht, Liste Fahrzeuge, Liste Wartungen); Fahrzeugdetail mit Stammdaten, Wartungsterminen, Kilometerverlauf (inkl. Korrektur und Löschen), QR-Codes, Druckbogen und Änderungsprotokoll; Kilometerübersicht mit Berichtsversand | `/#/fahrzeuge`      |
| Personal           | HiOrg-Personalübersicht, Führerscheinliste (Word-Vorlage, Kamera-Suche), Ehrungsmanager und Offene Ehrungen mit Antragsformular                                                                                                                                 | `/#/personal`       |
| Materialverwaltung | Prüfvorlagen, Behälter je Fahrzeug, Fahrzeugcheck mit Zwischenstand, Berichte (Bestellschein, Mängelanzeige)                                                                                                                                                    | `/#/material`       |
| Angebotswesen      | Preiskatalog und Angebote mit Schichten, Materialpauschale, Pauschalpreis und kopierbarer Kostenaufstellung                                                                                                                                                     | `/#/angebotswesen`  |
| Offene Aufgaben    | Freigabe öffentlicher Kilometermeldungen und Fahrzeugchecks; Marke mit Anzahl in der Navigation                                                                                                                                                                 | `/#/aufgaben`       |
| Verwaltung         | Einstieg in Stammdatenimport, Kalender-Übernahme, Systemkonfiguration, Prüfvorlagen, Benutzer und Dateivorlagen; kein Zugriffsschutz                                                                                                                            | `/#/verwaltung`     |
| Anleitung          | Anwenderdokumentation nach Funktionen mit Suche; jede Seite öffnet über das Fragezeichen das passende Kapitel                                                                                                                                                   | `/#/hilfe`          |

Hash-Routing bleibt vorerst bewusst erhalten. Der Worker ist bereits mit
`not_found_handling = "single-page-application"` vorbereitet, aber der reale
workerd-/SPA-Test wurde beim Laufzeitstart von der Ausführungsumgebung blockiert.
`npm run test:spa` und die Browserprüfung der Direkteinstiege müssen erfolgreich sein,
bevor `withHashLocation()` entfernt wird. Eine vorhandene Konfigurationsoption allein
belegt keinen funktionierenden SPA-Fallback.

## Architektur

Angular 21, standalone, zoneless, Signals, OnPush und striktes TypeScript bilden die
gemeinsame Grundlage. Alle Fachbereiche werden über Lazy-Routen geladen. Material/CDK,
das Material-Theme, lokale Schriften und Design-Tokens werden gemeinsam verwendet.
Komponentenstyles sind LESS; die zentrale Material-Theme-Konfiguration liegt in SCSS.
Hinweis- und Bestätigungsdialoge nutzen den gemeinsamen `DialogDienst`. Der
`VerlassenSchutz` warnt vor dem Verlust ungesicherter Änderungen. Taktische Zeitangaben
und Kalenderhilfen liegen im Kern; Sommer-/Winterzeit wird dabei berücksichtigt.

| Pfad                           | Verantwortung                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------ |
| `src/app/ausbildung/`          | Kalender: D1-Anbindung, Excel-Import/-Download, Planoperationen, Monats-/Listen-/Jahresansicht   |
| `src/app/einsatz/`             | Einsatzmodelle, Qualifikationsmatching, EFS-Mapping, PEP-/PDF-Export und Editor                  |
| `src/app/fahrzeuge/`           | Fahrzeugstammdaten, Wartungstermine, Kilometerstände, Änderungsprotokoll; D1 als Persistenz      |
| `src/app/personal/`            | HiOrg-Personal (nur Anzeige), Führerscheinliste, Ehrungen und Ehrungsantrag                      |
| `src/app/material/`            | Prüfvorlagen, Behälter, Fahrzeugcheck und Freigabe öffentlicher Checks                           |
| `src/app/angebotswesen/`       | Preiskatalog und Angebotskalkulation                                                             |
| `src/app/aufgaben/`            | Seite „Offene Aufgaben“; die Quellen melden die Fachmodule über `provideAufgabenquelle()` an     |
| `src/app/benutzerverwaltung/`  | Rollenvergabe an bereits angemeldete Personen                                                    |
| `src/app/systemkonfiguration/` | Betriebseinstellungen aus fester Schlüsselliste                                                  |
| `src/app/verwaltung/`          | Nur Einstieg in administrative Seiten; Fachlogik bleibt beim Fachmodul                           |
| `src/app/hilfe/`               | Leseseite der Anleitung; die Texte liegen in `src/app/kern/hilfe/inhalt/`                        |
| `src/app/kern/`                | `WorkerClient`, Dialoge, Aufgabenvertrag und -store, Kalender-, Text-, PDF-Grundlagen            |
| `src/app/app.*`                | Gemeinsame Shell, Navigation und Anwendungsrouten                                                |
| `src/tokens.less`              | Gemeinsame Design-Tokens (`--ci-*`, `--kat-*`, `--space-*`, `--surface-*`, Statusfarben)         |
| `src/styles.less`              | Typografie und globale Oberflächenregeln; bindet `tokens.less` ein                               |
| `src/theme.scss`               | Ein Material-Theme für alle Fachbereiche                                                         |
| `oeffentlich/`                 | Zweites, sehr kleines Build-Ziel für die öffentliche Kilometermeldung und den öffentlichen Check |
| `worker/src/`                  | Access-Prüfung, feste API-Routen, D1-Module, EFS-/Nextcloud-/HiOrg-Anbindung, Mailversand        |
| `worker/migrations/`           | D1-Schemata je Datenbank                                                                         |
| `worker/tests/`                | Worker-Tests und isolierter Test der Static Assets mit workerd                                   |
| `docs/`                        | Einrichtung, Konzepte, Verifizierungsstand und bekannte Grenzen                                  |

Nextcloud- und HiOrg-Aufrufe gehen ausschließlich an API-Pfade derselben Origin; der Worker
kontaktiert diese Systeme serverseitig. Öffentliche Feiertagsdaten werden weiterhin direkt
von `feiertage-api.de` geladen, ohne Nextcloud-/HiOrg-Zugangsdaten. Bei fehlgeschlagenem
Feiertagsabruf bleibt die lokale Berechnungsrückfallebene erhalten. Fachlogik bleibt bei
ihrem jeweiligen Planer; der gemeinsame Kern enthält nur tatsächlich gemeinsame Aufgaben.

### Anmeldung und Zugangsdaten

Nach Einrichtung schützt Cloudflare Access den gesamten Worker mit **All traffic**, einschließlich
`workers.dev`, Vorschauen und später der bestätigten Custom Domain. Die Access-Richtlinie
begrenzt erlaubte Google-Konten auf die vereinbarten Adressen beziehungsweise eine
ausdrücklich vereinbarte Organisationsdomain.

Der Worker verifiziert zusätzlich `Cf-Access-Jwt-Assertion` gegen die öffentlichen
Access-Schlüssel, den konfigurierten Aussteller und die Audience. Abgelaufene oder ungültige
Tokens werden abgewiesen. `run_worker_first = true` führt diese Prüfung vor **allen** Assets
und APIs aus. Bei fehlender Konfiguration bleibt der Worker geschlossen.

Zwei Wege führen bewusst daran vorbei: die öffentliche Kilometermeldung unter `/e/<Token>`
und der öffentliche Fahrzeugcheck unter `/c/<Token>`, damit Helferinnen und Helfer ohne
Google-Konto am Fahrzeug melden können. Der QR-Code trägt dafür ein unerratbares Token je
Fahrzeug beziehungsweise je Behälter, beide Seiten liegen in einem eigenen, sehr kleinen
Build-Ziel ohne jeden Weg in die App, und eine Meldung wird erst durch die Freigabe der Zug-
oder Gruppenführung zum echten Kilometerstand beziehungsweise Check. Die festen Pfadmuster
stehen in `OEFFENTLICHE_MUSTER` (`worker/src/oeffentliche-erfassung.ts`). Die zugehörige, eng
begrenzte Access-Regel steht in [Einrichtung](docs/einrichtung.md).

`ACCESS_TEAM_DOMAIN` und `ACCESS_AUD` sind Worker-Laufzeitvariablen. Nextcloud- und
HiOrg-Zugangsdaten kommen aus Secrets-Store-Bindings oder klassischen Worker-Secrets.
`leseZugangsdatum()` unterstützt beide Formen. Der Store
`36762a3b5aa547bea7f547b1d66c30ee` ist in `worker/wrangler.toml` referenziert; Werte stehen
nicht im Repository. Google Client ID und Client Secret gehören ausschließlich in den
Cloudflare-Google-Identitätsanbieter.

Die bisherigen API-Key- und Zugriffsschlüssel-Eingaben entfallen. Die Shell zeigt die vom
Worker bestätigte E-Mail-Adresse und bietet `/cdn-cgi/access/logout` an. Der gemeinsame
Client zeigt Verbindungs- und Sitzungsfehler an; er enthält keine Upstream-Zugangsdaten.

### API-Verträge

Die vollständige, verbindliche Liste aller Endpunkte steht in
[CLAUDE.md](CLAUDE.md#erlaubte-api-oberfläche). Hier nur die Grundverträge; alle folgenden
Endpunkte benötigen eine verifizierte Access-Anmeldung:

| Endpunkt                                  | Methode          | Inhalt                                                                                              |
| ----------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------- |
| `/api/status`                             | GET              | `{ "status": "erreichbar" }`; prüft den Worker, nicht die Upstream-Systeme                          |
| `/api/benutzer`                           | GET              | `{ "email": "…" }` aus dem verifizierten Anwendungstoken                                            |
| `/api/efs/checkapikey`                    | POST             | JSON `{}`; prüft den serverseitig konfigurierten EFS-Zugang                                         |
| `/api/efs/getveranstaltungen`             | POST             | JSON `{}`; Veranstaltungen aus HiOrg                                                                |
| `/api/efs/getveranstaltung`               | POST             | JSON `{ "id": "…" }`; Details einer Veranstaltung                                                   |
| `/api/kalender`, `/api/kalender/…`        | GET / POST / PUT | Kalender in D1: alle Jahre samt Ideen lesen, Jahr versioniert speichern, einmalige Migration        |
| `/api/nextcloud/planungen`                | GET              | `{ "dateien": [{ "id": "…", "etag": "…" }] }` mit UUIDs und Dateiversionen                          |
| `/api/nextcloud/planungen/<UUID>`         | GET / PUT        | Genau eine `.pep.json` im gesonderten Ordner                                                        |
| `/api/hiorg/kalender`                     | GET              | `{ "status": "OK", "eintraege": [...] }`; HiOrg-Kalenderfeed, nur lesend, optional `?monat=JJJJ-MM` |
| `/api/fahrzeuge`                          | GET / POST       | Fahrzeugliste; Neuanlage nur mit `If-None-Match: *`                                                 |
| `/api/fahrzeuge/<UUID>`                   | GET / PUT        | Einzelnes Fahrzeug mit `ETag`; Update nur mit passendem `If-Match`                                  |
| `/api/fahrzeuge/<UUID>/ablesungen`        | GET / POST       | Kilometerablesungen; kein Update, nur Anhängen                                                      |
| `/api/fahrzeuge/<UUID>/ablesungen/<UUID>` | DELETE           | Einzelne Ablesung löschen; gesperrt, solange eine Korrektur darauf verweist                         |
| `/api/fahrzeuge/<UUID>/aenderungen`       | GET              | Änderungsprotokoll des Fahrzeugs, neueste zuerst; nur lesend                                        |
| `/f/<UUID>`, `/f/<UUID>/km`               | GET              | QR-Kurzlink, leitet auf die aktuelle Hash-Route weiter                                              |

EFS-Aufrufe setzt der Worker in `application/x-www-form-urlencoded` mit `apikey`,
`version=2` und einer der drei bekannten Aktionen um. Die Ziel-URL stammt aus
`HIORGSERVER_BASE_URL`. Es gibt keine frei wählbaren Proxy-Ziele, keine unbekannten
EFS-Aktionen und keine Nextcloud-Löschroute. Unbekannte `/api/*`-Pfade liefern eine
JSON-Fehlerantwort und fallen nicht auf die SPA zurück.

Die Einsatzübersicht liest Dienste und Veranstaltungen aus dem HiOrg-Kalenderfeed
(`GET /api/hiorg/kalender`, zwölf Monate voraus und sechs zurück) und lässt sich auf Dienste
oder Veranstaltungen filtern. Der Feed kennt weder Einsatzkräfte noch Einsatzmittel; die
Einsatzkräfte einer PEP kommen über „Personal aus HiOrg-Server übernehmen“ oder den Import. Ist
der Feed nicht erreichbar, bleiben gespeicherte Einsätze und die lokale JSON-Planung möglich.
Die `/api/efs/*`-Routen bestehen im Worker weiter, die Oberfläche nutzt sie nicht mehr. Das bestehende medizinische Mapping wird auch auf
`bes_ausbild` angewendet, sodass `Notarzt / Notärztin` wie in der Fachspezifikation als `NA`
erkannt wird; die Rangfolge der Qualifikationen wurde dabei nicht verändert.

Fehler enthalten feste Codes, auch im Header `X-Stationwizard-Diagnose`. Rohantworten mit
Zugangsdaten werden nicht als Diagnose durchgereicht. Weitere Details:
[Worker-Dokumentation](worker/README.md).

## Dateiformate und Speichern

**Kalender (früher Ausbildungsplanung):** Führende Quelle ist die D1-Datenbank
`KALENDER_DB`, eine Zeile je Jahr mit Terminen, eigenen Offenen Ideen und eigenem KatS-Plan,
versioniert. Ideen und KatS-Themen lassen sich über _Jahresübernahme_ (`/kalender/uebernahme`)
bewusst in ein anderes Jahr kopieren.
Gespeichert wird nur, was sich geändert hat, mit `If-Match` bzw. `If-None-Match: *`. Die
frühere Excel-Arbeitsmappe (**Jahresplan**, **Offene Ideen**, **KatS-A-Plan**) wird einmalig
unter _Verwaltung → Kalender aus Excel übernehmen_ importiert und bleibt als lokaler
Download („Excel-Kopie herunterladen“) erhalten; `@e965/xlsx` wird dynamisch geladen. Die
NextCloud-Dateifreigabe der Arbeitsmappe ist entfallen. Eine Exportschnittstelle ist als
Vertrag vorbereitet (`src/app/ausbildung/export/kalender-export.ts`), aber noch ohne
Format. Entwürfe für eine optimierte Kalenderansicht: `docs/entwuerfe/kalender-ansichten.html`.

**HiOrg-Termine im Jahresplan:** Der HiOrg-Kalenderfeed wird über den Worker gelesen und
im Wochenraster **zusätzlich und deutlich als Fremdquelle gekennzeichnet** angezeigt; ein
Umschalter im Menü blendet die Ebene aus. Steht an einem Tag mit Ausbildungsthema ein
HiOrg-Termin, dessen Bezeichnung nach Entitäten-Dekodierung, Whitespace-Normalisierung und
Groß-/Kleinschreibung nicht exakt übereinstimmt, erscheint eine deutliche Warnung mit zwei
Wegen: den HiOrg-Namen in den Plan übernehmen (rückgängig über Strg+Z) oder den Termin im
HiOrg-Server öffnen und den Titel dort ändern. HiOrg-Termine ohne Ausbildungsthema im Plan
lassen sich als Termin übernehmen. Die Feed-Daten werden weder in die Kalender-Datenbank
geschrieben noch im Browser gespeichert; es gibt bewusst **kein** dauerhaftes
„geklärt"-Kennzeichen, weil das eine zusätzliche Spalte im Jahresplan-Blatt bräuchte.

**Einsatz:** Eine `.pep.json` enthält weiterhin eine einzelne Planung mit `version`, `meta`
und `planung`. Versionsabweichungen werden angezeigt. Lokaler Import/Download bleibt
möglich; **In Nextcloud speichern** legt im gesonderten freigegebenen Ordner
`<UUID>.pep.json` ab. Die Liste enthält zunächst nur UUID und ETag. Eine Planung wird
bewusst einzeln geladen; Namen sind nach Laden oder Speichern bekannt. PDF-Export nutzt
weiterhin `pdfmake` und die bestehenden taktischen Zeichen. Die PDF-Bibliothek wird erst
beim Export geladen; erzeugte PDF-Bytes werden durch eigene Exporttests geprüft.

Ein Listen-ETag kann fehlen (`null`). Ohne verlässlich vergleichbaren starken ETag darf
eine bereits geladene Datei nicht überschrieben werden; die App fordert dann erneutes
Laden beziehungsweise eine lokale Sicherung. Vor einem Seitenneuladen lokale Änderungen
speichern oder exportieren. Nach dem Neuladen die gewünschte Planung erneut aus Nextcloud
oder einer JSON-Datei öffnen; das bloße Öffnen der Editor-Route stellt sie nicht wieder her.

Nextcloud-Schreibzugriffe verwenden ETags: `If-Match` für geladene Dateien beziehungsweise
`If-None-Match: *` für ausdrücklich neue Dateien. Bei HTTP 412 bleiben lokale Änderungen
erhalten. Zuerst eine lokale Kopie herunterladen, dann den aktuellen Stand laden und die
Änderungen zusammenführen. Nach einem unklaren Speicherergebnis nicht ungeschützt erneut
schreiben. Einsatzpläne werden nicht automatisch in Nextcloud gespeichert.

Für den Einsatzplanordner wird zusätzlich `NEXTCLOUD_PEP_SHARE_TOKEN` benötigt; für
passwortgeschützte Freigaben das jeweilige optionale Freigabepasswort. Der Ordner muss
Lesen, Bearbeiten und Hochladen erlauben. [Freigaben einrichten](docs/einrichtung.md)

## Entwicklung und Prüfungen

Node.js **24** gemäß `.node-version` und npm **11 oder neuer** verwenden. Alle Kommandos
werden aus der Repository-Wurzel ausgeführt:

```bash
npx npm@11 ci
npm start
```

`npm start` startet Angular zur Oberflächenentwicklung. Die lokalen Dateifunktionen lassen
sich unabhängig von den produktiven Upstream-Verbindungen entwickeln. Nextcloud und HiOrg
benötigen den eingerichteten Worker; der Angular-Devserver ersetzt diesen nicht.

| Kommando                 | Zweck                                                                                     |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| `npm run build`          | Angular-Produktionsbuild und Worker-TypeScript-Prüfung                                    |
| `npm test`               | Angular-Tests über `@angular/build:unit-test` und Worker-Tests mit Vitest                 |
| `npm run test:watch`     | Angular-Tests im Watch-Modus                                                              |
| `npm run format:check`   | Prettier prüfen                                                                           |
| `npm run format`         | Prettier anwenden                                                                         |
| `npm run worker:check`   | Worker-TypeScript ohne Ausgabe prüfen                                                     |
| `npm run worker:test`    | Worker-Vitest-Tests ausführen                                                             |
| `npm run test:spa`       | Reales Worker-Bundle, lokale Test-JWKS und Static Assets mit workerd prüfen; vorher bauen |
| `npm run deploy:dry-run` | Wrangler-Bundle, Assets und Bindings ohne Deployment prüfen; vorher bauen                 |
| `npm run worker:dev`     | Worker lokal starten; vollständige JWT-Prüfung bleibt aktiv                               |
| `npm run deploy`         | Worker und bereits gebaute Static Assets deployen                                         |

Vor einem AP-PR müssen `npm run build`, `npm test` und `npm run format:check` erfolgreich
sein. Tests verwenden erfundene Daten und lokal erzeugte Excel-Inhalte. Die übernommenen
Fachtests für Matching, Excel-Rundlauf, Planoperationen, Raster, Datum und Feiertage bleiben
erhalten. Eine erfolgreiche Unit-Test-Suite ersetzt weder Desktop-/Mobiltests im Browser
noch die Prüfung echter Nextcloud-/HiOrg-Verbindungen.

### Deployment über Workers Builds

Cloudflare verbindet `SimonSchulte/stationwizard` mit Produktionsbranch `main` und der
Repository-Wurzel als Build-Verzeichnis. Die vorbereiteten Kommandos sind:

| Einstellung            | Wert                                                                 |
| ---------------------- | -------------------------------------------------------------------- |
| Build-Variablen        | `NODE_VERSION=24`, `SKIP_DEPENDENCY_INSTALL=true`                    |
| Build                  | `npx npm@11 ci && npm run format:check && npm test && npm run build` |
| Produktion deployen    | `npm run deploy`                                                     |
| Nichtproduktionsbranch | `npx wrangler versions upload --config worker/wrangler.toml`         |

Nichtproduktionsbranches erzeugen eigene Vorschauversionen und ändern die Produktion nicht.
Details zu Secrets, Access-Richtlinie und Domainanbindung stehen im
[Worker-README](worker/README.md) und in [Einrichtung](docs/einrichtung.md).

## Mobil und bekannte fachliche Abweichungen

Der Kalender behält `mobilAnsicht` und die untere Navigation bis einschließlich 780 Pixel
bei; dort startet er in der Listenansicht. Das Monatsraster scrollt horizontal in seinem
Rahmen und bleibt eine Desktop-Darstellung. Der PEP-Editor ist bis
1023 Pixel einspaltig und ohne Ziehen bedienbar; für umfangreiche Pläne bleibt der Desktop
bequemer.

Eine eigenständige mobile App ist nicht umgesetzt. Ein Entwurf dazu, einschließlich der
beiden blockierenden Punkte Anmeldung in einer WebView und Erreichbarkeit von
`/.well-known/`, steht in [Konzept Mobile App](docs/konzept-mobile-app.md).

Die gelesenen Quellprojekte weichen an zwei Stellen von der Auftragsbeschreibung ab:

- `MEDIZINISCH_ORDER` enthält tatsächlich neun Werte:
  `EH, SSD, SanH, RH, RS, RA, NotSan, A, NA`. Die beschriebene Zwölferliste einschließlich
  `SAN`, `FR` und `RDH` ist dort nicht implementiert. Die bestehende Reihenfolge bleibt bis
  zur fachlichen Klärung erhalten; ihr Rang beeinflusst das Matching.
- Der ursprüngliche Einsatzplan-Editor enthält Helferpool und Postenbereich, aber keinen
  separaten dritten Inspektor. Dieser Quellstand wurde übernommen.

Die Liste mit 27 echten Fahrzeugstammdatensätzen wurde nicht übernommen. Fahrzeuge können
weiter frei erfasst werden. Es gehören keine realen Personal-, Einsatz- oder Planungsdaten
in dieses Repository.

## Herkunft

| Quellrepository                                                                                 | Übernommener Quellstand                    |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------ |
| [SimonSchulte/ausbildungs-planer](https://github.com/SimonSchulte/ausbildungs-planer)           | `9a1110c4fd7d9ada8575b198d24fe6d90f3a1e85` |
| [SimonSchulte/personal-einsatz-planer](https://github.com/SimonSchulte/personal-einsatz-planer) | `b6eb36d09ca1994d284cc1084ce8e1be0c5fc67e` |

Die Git-Historien wurden bewusst nicht importiert. Die ursprüngliche PEP-Fachspezifikation
bleibt im [Quellstand von spec.md](https://github.com/SimonSchulte/personal-einsatz-planer/blob/b6eb36d09ca1994d284cc1084ce8e1be0c5fc67e/spec.md)
nachlesbar. Beide Altrepositorys erst nach erfolgreicher Produktionsabnahme archivieren;
dies wurde noch nicht durchgeführt. Neue Änderungen folgen den
[Repository-Konventionen](CLAUDE.md).
