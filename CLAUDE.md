# Konventionen für stationwizard

Dieses Repository führt Ausbildungsplanung und Personaleinsatzplanung in einer Angular-App
zusammen. Vor Änderungen [README](README.md), [Arbeitsstand](docs/arbeitsstand.md) und bei
Infrastrukturänderungen [Einrichtung](docs/einrichtung.md) sowie
[Worker-README](worker/README.md) lesen. Der Arbeitsstand benennt tatsächlich ausgeführte
Prüfungen und offene Abnahmegrenzen.

## Architektur und Sprache

- Neue Domänenbegriffe, Methoden, Felder und Hilfsfunktionen deutsch benennen:
  `termin`, `laden`, `zuBacklog`, `einsatzkraft`. Angular-/Browser-APIs und externe
  Schnittstellenfelder behalten ihre Namen. Bestehende englische PEP-Namen nicht ohne
  fachlichen Anlass pauschal umbenennen.
- Angular 21: standalone, `ChangeDetectionStrategy.OnPush`, zoneless. Sichtbaren Zustand
  mit `signal()` und `computed()` führen. Keine neuen `NgModule`, kein `zone.js`.
- Komponentennamen ohne `Component`-Suffix. Templates und LESS getrennt in `<name>.html`
  und `<name>.less`; keine großen Inline-Templates oder Inline-Styles.
- Kleine, wiederverwendbare Bausteine statt großer Seiten. Seiten halten Zustand und rufen
  Dienste; was sich wiederholt oder einen eigenen Zweck hat, wird eine rein darstellende
  Komponente mit `input()`/`output()` unter `<modul>/components/` (fachlich) oder `kern/`
  (fachübergreifend), reine Berechnungen eine Funktion mit eigenem Test. Beispiele:
  `einsatz/components/` (`PositionZeile`, `StaerkeBlock`, `QualifikationsChips`,
  `AnforderungsAuswahl`, `PostenSchiene`, `Helferpool`, `BesetzungsBand`, `KuerzelAvatar`), `personal/components/` (`AuszeichnungsGruppe`, `StundenZelle`,
  `StundenImport`, `BehoerdeFeld`, `PruefStatus`, `NummerScanner`, `ListenKopfdaten`, `TeilnehmendenAuswahl`), `ausbildung/components/` (`MonatsNavigation`, `HiorgEbenenAuswahl`, `AgendaFilter`),
  `kern/` (`Seitenkopf`, `Datumsblock`, `MeldungsDienst`/`Meldung`, `Leerzustand`, `Ladeanzeige`, `Suchfeld`,
  `Verbindungsstatus`, `StatusChip`, `HilfeKnopf`, `Filterbereich`, `schmalerBildschirm()`, `zurueckZiel()`, LESS-Vorlagen
  `kopfleiste.less`, `marke.less`, `tabelle-karten.less`, `eintragskarte.less`), `fahrzeuge/components/FahrzeugZeile`.
  Die Startseite liegt unter `src/app/startseite/` (nicht in `kern/`), weil sie Fachmodule zusammenführt.
  Vor einer neuen Komponente nach einer vorhandenen suchen.
- Worker-Module nach demselben Muster: `<modul>.ts` verteilt nur die festen Pfade,
  `<modul>-gemeinsam.ts` hält Konfiguration, Grenzen und Körperlesen, je Ressource eine
  eigene Datei (etwa `material-vorlagen.ts`, `fahrzeuge-ablesungen.ts`). Keine Importzyklen.
- Strict TypeScript und `strictTemplates` erhalten, einschließlich
  `noPropertyAccessFromIndexSignature`. Unbekannte externe Daten prüfen, bevor sie in
  Domänenmodelle gelangen; Prüfungen nicht durch `any` oder ungeprüfte Casts umgehen.
- Ausbildungsfachlogik bleibt unter `src/app/ausbildung/`, Einsatzfachlogik unter
  `src/app/einsatz/`. Gemeinsame Aufgaben gehören unter `src/app/kern/`; keine künstliche
  Vereinheitlichung inkompatibler Fachmodelle.
- Gemeinsame Verträge stehen in `kern/storage/datei-storage.ts`: `DateiStorage`,
  `DateiInhalt`, `StorageFaehigkeiten`, `StorageArt`, `StorageFehler` und
  `dateiHerunterladen()`. Fachliche Adapter darauf aufbauen.
- Fachmodule importieren einander nur, wo ein Fachmodul den Store eines anderen
  tatsächlich fachlich braucht (zum Beispiel Material → Fahrzeuge). Was mehrere Module
  gemeinsam brauchen, gehört nach `kern/`, nicht in das Modul, das es zuerst hatte.
  „Offene Aufgaben“ ist dafür das Muster: Vertrag (`Aufgabenquelle`,
  `provideAufgabenquelle()`) und `AufgabenStoreService` liegen unter `kern/aufgaben/`;
  jedes Fachmodul meldet in `app.config.ts` eine eigene Quelle an und gleicht nach einer
  Entscheidung mit `entferne()` beziehungsweise `abgleichen()` ab, statt die
  Aufgabenseite zu kennen. Die Seite selbst liegt unter `src/app/aufgaben/`.
- Datums-/Kalenderhilfen unter `kern/kalender/` bevorzugen. Lokale Kalendertage nicht
  unbemerkt durch UTC-Konvertierung verschieben. Wochenraster und Feiertagsrückfallebene
  erhalten.

## Darstellung

- Ein Material-Theme in `src/theme.scss`. Gemeinsame Design-Tokens liegen in
  `src/tokens.less` (eingebunden von `src/styles.less`), unter anderem `--ci-*`, `--kat-*`,
  `--space-*`, `--surface-*` und Statusfarben.
- Farben und Abstände in Komponenten ausschließlich über zentrale CSS-Variablen
  verwenden. Fehlende Tokens zentral ergänzen; keine verstreuten Farb-/Abstandsliterale,
  Inline-Fallbackfarben oder zweiten Theme-Paletten einführen.
- PDF-Bibliotheken benötigen konkrete Werte statt CSS-Variablennamen. Diese Werte aus der
  dafür vorgesehenen zentralen Farbquelle beziehungsweise aus aufgelösten gemeinsamen
  Tokens beziehen, nicht eine zweite unabhängige Palette im Export pflegen. Für pdfmake ist
  das `PDF_FARBEN` in `kern/pdf/pdf-bibliothek.ts` (Werte der `--ci-*`-Tokens, gemeinsam
  ändern); dort lädt `ladePdfBibliothek()` pdfmake samt Schriften genau einmal.
- Gemeinsame Hinweis-/Bestätigungsdialoge über `kern/dialog/dialog-dienst.ts` und
  `DialogDienst` verwenden; `VerlassenSchutz` für ungesicherte Änderungen erhalten.
  Gemeinsame Leerzustands- und Ladegestaltung verwenden.
- Material-Komponenten zuerst, Eigenbau nur, wo Material nichts Passendes hat (etwa die
  Kalenderzellen, die Checkposition zum Abhaken am Handy, die Inline-Felder des
  Einsatz-Editors). Material wird über seine CSS-Tokens (`--mat-…`) und die zentralen
  `--…`-Tokens angepasst, nicht nachgebaut. Feste Bausteine statt eigener Fassungen je Seite:
  - **Seitenkopf** `kern/seitenkopf/` (`mat-toolbar`): jede Fachseite, Zurück-Pfeil links
    (`zurueck`, nie ein Textknopf „Zurück zu …“), Symbol, Titel, Aktionen rechts; mobil teilen sich
    Titel und Aktionen eine Zeile, deshalb dort höchstens ein beschrifteter Knopf und der Rest im
    `more_vert`-Menü (`.nur-breit`/`.nur-schmal`). `ungespeichert` zeigt „Nicht gespeichert“. Damit der
    Kopf kleben bleibt, braucht die Seite `:host { min-height: 100% }`. Ausnahmen mit eigener Werkzeugleiste: Kalender und Einsatz-Editor.
    `hilfe` ist Pflicht und nennt das Kapitel der Anleitung.
  - **Anleitung und Hilfe** `kern/hilfe/`: Die Anwenderdokumentation steht als typisierter Inhalt in
    `inhalt/<bereich>.ts` und wird nur dynamisch geladen. Dieselben Kapitel zeigen das Hilfepanel
    (`HilfeDienst`, `<app-hilfe-knopf ziel="kapitel/abschnitt">`) und die Leseseite `/hilfe`
    (`src/app/hilfe/`). `HilfeZiel` ist aus dem Inhalt abgeleitet, ein ungültiger Sprung bricht den
    Build. Eine neue oder geänderte Funktion ändert ihr Kapitel im selben Schritt; Beschriftungen stehen
    dort wortgleich mit der Oberfläche. Auf der Seite selbst bleiben nur kurze Hinweise, die eine
    Entscheidung im Moment betreffen (Unwiderrufliches, Geheimnisse, Pflichtangaben); Erklärungen gehören
    in die Anleitung.
  - **Knöpfe**: höchstens eine Hauptaktion `matButton="filled"`, weitere `matButton="outlined"`,
    Nebenaktionen `matButton`, Symbolknöpfe `matIconButton`; viele Nebenaktionen in ein
    `more_vert`-Menü. Keine nativen `<button>` mit eigener Gestaltung, keine
    `mat-raised-button`/`mat-stroked-button`-Altschreibweisen, kein `color="primary"`.
  - **Meldungen** (Fehler, Warnungen, Hinweise, Erfolg) erscheinen ausschließlich als
    Material-Snackbar über den `MeldungsDienst` (`kern/zustand/meldungs-dienst.ts`):
    Warteschlange statt Verdrängung, Farbe je Art über die `--mat-snack-bar-*`-Tokens in
    `styles.less`, Fehler und Warnungen `assertive` angesagt. In Templates deklarativ mit
    `<app-meldung art="…">` (unsichtbare Brücke: erscheint das Element, öffnet sich die
    Snackbar; verschwindet es, schließt sie sich; eine `meldungAktion`-Schaltfläche wird die
    Snackbar-Aktion, `(geschlossen)` meldet das Schließen durch die Person), im Code mit
    `meldungen.fehler(…)` usw. Kein `MatSnackBar.open()` direkt, keine Inline-Hinweiskästen.
    Ausgenommen sind Fehler eines Formularfelds (`mat-error`) und Hinweise an einer
    Tabellenzeile oder Karte (etwa Staffelhinweise, „Name weicht ab“, Importvorschau).
  - **Zustände** `kern/zustand/`: `app-leerzustand`, `app-ladeanzeige`, `app-ladefehler` – keine
    eigenen `.empty-state` oder Spinner-Blöcke. Eine Liste, die nicht geladen werden konnte, zeigt
    `<app-ladefehler (erneut)="…">` und nie den Leerzustand: „Keine Einträge“ nach einem Fehler
    führt zu doppelt angelegten Daten und übersehenen Aufgaben.
  - **Zahlenfelder**: `<input matInput appZahlfeld>` (`kern/zahlfeld/`; `"dezimal"` für
    Nachkommastellen, `"betrag"` für Geld), gelesen mit `leseGanzzahl()`, `leseDezimalzahl()` oder
    `euroEingabeZuCent()`, angezeigt mit `zahlAlsEingabe()`. Kein `type="number"` für Werte mit
    Nachkommastellen oder Tausenderpunkten: Chromium macht dort aus „12,50“ ohne Meldung 1250.
  - **Speichern**: Jeder Speichervorgang sperrt sich selbst, bis die Antwort da ist (Prüfung im
    Store, zusätzlich `[disabled]` am Knopf). Ein zweiter Tipp bei langsamem Netz legt sonst
    doppelt an.
  - **Suche** `kern/suchfeld/` (`[(wert)]` an ein Signal); **Filter** als
    `mat-button-toggle-group` (eine Auswahl aus wenigen Werten) oder `mat-chip-listbox`
    (Mehrfachauswahl, Kategorien); Eingaben immer in `mat-form-field` mit `appearance="outline"`. Fachliche Labels bleiben
    deutsch. Umsetzungshinweise gehören in die Dokumentation, sofern sie keine
    Nutzerentscheidung unterstützen.
- **Handy (bis 780 px)** ist gleichrangig. Filter außer der Suche stehen in `<app-filterbereich [aktiv]="…">` (am
  Desktop wirkungslos, am Handy hinter „Filter (n)“). Breite Tabellen werden mit `.tabelle-karten()` zu Karten:
  `data-label` je Zelle, nur bei `mat-table` oder ausdrücklichen Tabellenrollen. Klebende Leisten am unteren Rand
  tragen die Klasse `aktionsleiste`, damit Snackbars darüber erscheinen. Roter Text nutzt `--ci-red-text`, nicht
  `--ci-red` (Kontrast). Jede Ziehgeste braucht einen Weg per Tipp und Tastatur.
- **Navigation**: Der Name eines Bereichs mit `link` öffnet dessen Seite, erst der Pfeil daneben klappt auf.
  Seiten mit mehreren Einstiegen nehmen als Zurück-Ziel `zurueckZiel()`.
- **Startseite**: Schnellaktionen (Kilometer, Fahrzeugcheck, Schaden, Führerschein(e) prüfen), Offenes, nächste HiOrg-Einträge, Bereiche. Die ersten
  Aktionen führen über `/fahrzeuge/liste?zweck=kilometer|schaden` mit einem Tipp zum Fahrzeug.
- Ausbildungs-`mobilAnsicht` und die untere Navigation bei kleinen Displays erhalten.
  Das Raster der Monatsansicht (gebaut aus `baueWochenraster()`, eine Zeile je Kalenderwoche
  mit KW-Spalte) kontrolliert horizontal in seinem Rahmen scrollen lassen. Der
  PEP-Editor ist bis 1023 px einspaltig (Umschalter Posten/Helferpool, Zuordnen per Tipp statt Ziehen);
  große Pläne bleiben am Desktop bequemer, mobile Grenzen ehrlich benennen.
- UI-Änderungen real im Browser auf Desktop und Mobil prüfen. Ein blockierter Browserlauf
  ist keine bestandene Sichtprüfung.

## Dateiformate und Fachverträge

- Der **Kalender** (frühere Ausbildungsplanung, Route `/kalender`, Code weiterhin unter
  `src/app/ausbildung/`) liegt in der D1-Datenbank `KALENDER_DB`; die Datenbank ist die
  führende Quelle. Excel ist nur noch **Importformat** (einmalige Übernahme) und **lokaler
  Download** als Rettungskopie. Das Excel-Schema mit **Jahresplan**, **Offene Ideen**
  und **KatS-A-Plan** sowie die bestehenden Excel-Zuordnungen bleiben für Lesen und
  Schreiben erhalten; es gibt keinen Weg mehr, eine Excel-Datei als Speicherort zu öffnen.
  `@e965/xlsx` dynamisch importieren.
- Die PEP liegt in der D1-Datenbank `EINSATZPLANUNG_DB` (Tabelle `peps`, eine je Einsatz, und
  `pep_vorlagen`; Datenvertrag in `docs/konzept-einsatzplanung-vb.md`, Abschnitt 10). Die
  einzelne versionierte Datei mit `version`, `meta`, `planung` gilt nur noch für den lokalen
  Datei-Export und -Import („JSON herunterladen“, „Datei öffnen“):
  `einsatz/services/pep-datei.ts` für Lesen/Serialisieren nutzen. Versionswarnungen
  erhalten; keine stillen, verlustreichen Konvertierungen.
- Der PEP-Editor (`einsatz/pages/planning-editor/`) arbeitet an einer `Planung` im
  `PlanungStoreService`; wohin „Speichern“ schreibt, hält `PepEditorKontext`: PEP eines
  Einsatzes (`PepStoreService`, `If-Match`, Planungs-Id = Einsatz-Id, Titel und Zeitraum
  gehören dem Einsatz), PEP-Vorlage (Route `pep-vorlagen/:id|neu`, `data.modus = 'vorlage'`,
  ohne Helferpool) oder keins (über „Datei öffnen“ geladen; „Speichern“ fragt dann nach dem
  Einsatz). Ein 412 bewahrt den lokalen Stand; „Neu laden“ sichert ihn zuerst als JSON.
  Ein offener, ungespeicherter Plan lebt nur im Editor (`planungVerlassenGuard`,
  `VerlassenSchutz`).
- Die frühere Nextcloud-Ablage der Einsatzpläne (`<UUID>.pep.json`, `/api/nextcloud/*`,
  `NEXTCLOUD_*`) ist entfallen und wird nicht wieder eingeführt; alte Dateien wurden nicht
  übernommen.
- `TAKTISCH_ORDER` und `MEDIZINISCH_ORDER` in `einsatz/models/planung.model.ts` definieren
  die bestehenden Rangfolgen. Aktuell medizinisch:
  `EH, SSD, SanH, RH, RS, RA, NotSan, A, NA`. Die Auftragsliste mit zwölf Werten stimmt
  nicht mit dem Quellcode überein. Ohne fachliche Klärung weder Werte ergänzen noch die
  Reihenfolge verändern. `match.service.spec.ts` muss das Verhalten weiterhin absichern.
- Vorhandenes EFS-Mapping für `med_qual`, `fuehr_qual`, `bes_ausbild` und `fw_qual`
  übernehmen. Keine neu erfundene Qualifikationshierarchie und keine vermeintliche
  Vervollständigung ohne fachlichen Nachweis.
- Die PEP eines Einsatzes hat die eigene Adresse `/einsatzplanung/einsatz/:id/pep`
  (`PepEditorOeffnenDienst.ueberAdresseLaden()`, Neuladen und Lesezeichen funktionieren);
  `/einsatzplanung/editor` bleibt für eine Datei ohne Einsatz.
- Der PEP-Editor zeigt drei Bereiche (Entwurf „Posten im Fokus“): links die `PostenSchiene`, in
  der Mitte den gewählten Posten mit seinen Positionen (Vorschläge passender verfügbarer
  Einsatzkräfte je freier Position per Klick), rechts den `Helferpool`; darüber das
  `BesetzungsBand`. Die Auswahl des Postens ist reiner Sitzungszustand. Ein separater Inspektor
  war im Quellstand nicht vorhanden; ihn nicht als bereits übernommene Funktion dokumentieren.

## Worker und Zugangsschutz

- Alle geschützten EFS-/Benutzer-API-Aufrufe über `kern/worker-client.ts` und den
  `WorkerClient` führen. Der bestehende öffentliche Feiertagsabruf bleibt separat und
  erhält keine Upstream-Zugangsdaten; seine lokale Berechnungsrückfallebene bewahren.
  `Verbindungszustand` unterscheidet `ungeprueft`, `erreichbar`, `nicht-erreichbar` und
  `sitzung-abgelaufen`. Keine früheren Standalone-/API-Key-Modi wieder einführen.
- Nur relative `/api/*`-Pfade derselben Origin. `credentials: 'same-origin'`,
  `redirect: 'error'` und `X-Requested-With: XMLHttpRequest` erhalten. Der Client darf
  keine Upstream-URL, kein `apikey` und keine Freigabedaten eines Upstream-Dienstes benötigen.
- `worker/src/index.ts` prüft die Anmeldung vor allen Assets und APIs, mit genau einer
  Ausnahme: den **fünf** festen Pfadmustern der öffentlichen Erfassungsseiten – der
  Kilometermeldung (`/e/<TOKEN>`, `/api/oeffentlich/meldung/<TOKEN>`), dem Fahrzeugcheck
  (`/c/<TOKEN>`, `/api/oeffentlich/check/<TOKEN>`) und `/oeffentlich/<datei>`, siehe unten.
  Sie stehen vollständig in `OEFFENTLICHE_MUSTER`
  (`worker/src/oeffentliche-erfassung.ts`); ein Test hält die Anzahl fest, damit der Bypass
  nicht unbemerkt wächst.
  `run_worker_first = true` in `worker/wrangler.toml` muss erhalten bleiben.
  Unbekannte `/api/*`-Pfade liefern JSON/404, niemals die Angular-Startseite.
- Access-JWTs serverseitig in `worker/src/anmeldung.ts` verifizieren: öffentliche
  Team-JWKS, erlaubter Algorithmus, Issuer, Audience, Ablauf und erforderliche Claims.
  `ACCESS_TEAM_DOMAIN` ist eine vollständige HTTPS-Teamdomain ohne abschließenden Slash;
  `ACCESS_AUD` ist die Audience genau dieser Access-Anwendung.
- Fehlende Konfiguration oder nicht prüfbare Tokens sperren den Zugriff. Niemals einen
  Development-Auth-Bypass, ein festes Testtoken oder bloßes Vertrauen in den Header in
  Produktivcode einbauen. Isolierte Test-JWKS bleiben in Testcode. Die öffentliche
  Kilometermeldung und der öffentliche Fahrzeugcheck sind keins von dreien: dauerhafte,
  fachlich beauftragte Pfade mit einem eigenen Geheimnis je Fahrzeug beziehungsweise je
  Behälter, die keiner Identität glauben und deren Eingabe erst durch die Freigabe einer
  geprüften Identität wirksam wird.
- Access schützt mit **All traffic** Produktion, `workers.dev` und Vorschauen. Eine
  Google-Anmeldung allein ist keine Zugriffserlaubnis; die Richtlinie braucht die konkrete
  vereinbarte Zugriffsliste. Kein `Everyone` und kein **stiller** `Bypass`. Es gibt genau
  eine benannte Bypass-Anwendung, ausschließlich für die vier Pfadmuster der öffentlichen
  Erfassungsseiten (`/e/*`, `/c/*`, `/oeffentlich/*`, `/api/oeffentlich/*`) und
  ausschließlich auf der produktiven Domain – nicht auf `workers.dev` und nicht auf
  Vorschau-URLs. Sie ist in `docs/einrichtung.md` vollständig beschrieben.
  Der Worker prüft dieselben Muster unabhängig davon noch einmal selbst: eine zu weit
  gefasste Access-Regel macht die Anwendung deshalb trotzdem nicht öffentlich.
- `worker/src/zugangsdaten.ts` enthält `leseZugangsdatum()`: klassische Secret-Strings
  und Secrets-Store-Objekte mit asynchronem `get()` unterstützen. Bindingobjekte nie direkt
  als String vergleichen oder als Authorization-Wert einsetzen.
- Laufzeitvariablen und Build-Variablen sind getrennt. `keep_vars = true` betrifft Vars,
  keine Secrets, und steht in TOML vor allen Tabellen. Store-ID und Bindingnamen dürfen
  ins Repository; Secret-Werte niemals.
- Keine realen Personal-, Planungs-, Fahrzeug- oder Zugangsdaten in Repository, Fixtures,
  Screenshots, Logs oder Fehlertexte aufnehmen. Fachlich erforderliche Daten nicht in
  `localStorage` persistieren. API-Zugangsdaten bleiben vollständig im Worker.
  Genau zwei aufgezählte Ausnahmen von der `localStorage`-Regel. **Erstens** der Schlüssel
  `stationwizard.erfassung.name` auf der öffentlichen Meldeseite
  (`oeffentlich/src/app/gemerkter-name.ts`). Gespeichert wird ausschließlich eine
  Selbstauskunft des Geräteinhabers über sich selbst, keine Fachdaten – die führende
  Fassung jeder Meldung liegt in D1. Die Seite liegt außerhalb der Angular-App, jeder
  Zugriff ist gekapselt, und ein sichtbarer Knopf löscht den Namen. **Zweitens** der
  Zwischenstand eines laufenden Fahrzeugchecks, in zwei gekapselten Fassungen: im
  angemeldeten Bereich unter `stationwizard.materialcheck.<behaelterId>`
  (`src/app/material/services/check-entwurf.ts`, sieben Tage Verfall) und auf der
  öffentlichen Checkseite unter `stationwizard.check.entwurf.<token>`
  (`oeffentlich/src/app/gemerkter-check.ts`, 24 Stunden Verfall). Ein Check hat gut
  hundert Positionen und dauert leicht zwanzig Minuten; sperrt das Telefon und verwirft
  der Browser die Seite, wäre die Arbeit sonst verloren – in der Praxis der Rückfall aufs
  Papier. Gespeichert wird ein **unfertiger Arbeitsstand des Geräteinhabers**, nie eine
  Quelle für eine Kennzahl: die führende Fassung jedes Checks liegt in D1. Jeder Zugriff
  ist gekapselt, ein sichtbarer Knopf verwirft den Entwurf, er wird beim Einreichen
  gelöscht, ein abgelaufener Eintrag wird beim Lesen verworfen, und ein Entwurf, der nicht
  mehr zum Behälter beziehungsweise zur Prüfvorlage passt, wird verworfen statt halb
  übernommen. Geschrieben wird entprellt und ausschließlich lokal. Serverseitig gesichert
  wird ein Zwischenstand nur auf ausdrücklichen Knopfdruck
  (`PUT /api/material/behaelter/<UUID>/entwurf`, Tabelle `check_entwuerfe`) – automatisch
  nie, weil ein Schreibvorgang je Änderung gegen das Tageskontingent liefe. Diesen Knopf
  gibt es **nur im angemeldeten Bereich**; auf der öffentlichen Checkseite bleibt es beim
  Gerätestand. Die allgemeine Regel bleibt unverändert; weitere Ausnahmen werden hier
  aufgezählt oder es gibt sie nicht.
- Keine unbereinigten Upstream-Fehler oder Auth-Header durchreichen. Fehler über
  `fehlerAntwort()` mit festen Codes und `X-Stationwizard-Diagnose`; keine Secretwerte,
  Secretlängen oder vollständigen Bindinglisten veröffentlichen.
- JSON-Anfragekörper liest jedes Modul über `leseJsonKoerper()` aus
  `worker/src/json-lesen.ts` (Inhaltstyp, Größen- und Zeitlimit, feste Codes des Moduls);
  Pfadregeln bauen auf dem gemeinsamen `UUID_MUSTER`/`UUID_REGEX` derselben Datei auf.
  Keine eigene Kopie dieser Abläufe je Modul anlegen.
- Ursprungsschutz, feste Pfade, Größen-/Zeitlimits und Redirect-Verbot erhalten.
  `GET /api/status` belegt nur die Erreichbarkeit des Workers, nicht von EFS.
- `worker/src/profilbild.ts` kapselt den einzigen Aufruf, der das Google-Profilbild aus
  der Anmeldung holt: ein serverseitiger Abruf von `/cdn-cgi/access/get-identity` auf der
  **eigenen Anwendungs-Domain** (`new URL(anfrage.url).origin`, nicht die Team-Domain) mit
  dem bereits geprüften Access-JWT als `CF_Authorization`-Cookie. Ein Test gegen die
  Team-Domain per Browser lieferte das Bild, derselbe serverseitige Aufruf mit dem
  app-gebundenen JWT gegen die Team-Domain aber nicht (siehe Betreiberlogs
  `PROFILBILD_FELD_FEHLT ... oidc_fields=kein Objekt`) – erst der Wechsel auf die eigene
  Anwendungs-Domain (derselbe Audience-Kontext, in dem das JWT ausgestellt wurde) lieferte
  es zuverlässig. Das Bild steckt dort unter `oidc_fields.picture` (per
  Cloudflare-Zero-Trust-IdP-Testfunktion und echtem Produktivabruf bestätigt, kein
  top-level `picture`). `oidc_fields` ist dabei kein von Cloudflare offiziell
  dokumentierter fester Vertrag, sondern eine von Google durchgereichte IdP-Zusatzangabe.
  Der Endpunkt bleibt deshalb strikt best-effort: nicht erreichbar, kein
  `oidc_fields.picture`-Feld oder keine gültige `https`-URL liefert immer
  `{ "profilbildUrl": null }`, nie einen Fehlerstatus – ein fehlendes Bild darf die
  Anmeldung nie blockieren oder verzögern. Das Frontend (`Benutzerkontext`) kennt nur
  `profilbildUrl`, nicht den Umweg über Access; die Initialen bleiben der Rückfall.

### Erlaubte API-Oberfläche

| Pfad                                                | Methode             | Vertrag                                                                                                |
| --------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------ |
| `/api/status`                                       | GET                 | Worker-Status                                                                                          |
| `/api/benutzer`                                     | GET                 | Verifizierte E-Mail-Adresse                                                                            |
| `/api/benutzer/profilbild`                          | GET                 | Best-effort Google-Profilbild-URL oder `null`, siehe unten                                             |
| `/api/benutzer/anzeigename`                         | GET / PUT           | Eigener Anzeigename der geprüften Person (`null` setzt zurück); nie der einer anderen                  |
| `/api/efs/checkapikey`                              | POST                | JSON `{}`                                                                                              |
| `/api/efs/getveranstaltungen`                       | POST                | JSON `{}`                                                                                              |
| `/api/efs/getveranstaltung`                         | POST                | JSON mit ausschließlich `id`                                                                           |
| `/api/kalender`                                     | GET                 | Alle Jahre samt Ideen und KatS-Plan in einem Aufruf, je mit Version                                    |
| `/api/kalender/jahre`                               | POST                | Neues Jahr; nur mit `If-None-Match: *`                                                                 |
| `/api/kalender/jahre/<JJJJ>`                        | PUT                 | Jahr speichern; nur mit `If-Match`                                                                     |
| `/api/kalender/migration`                           | POST                | Einmalige Excel-Übernahme in den leeren Kalender; sonst 409                                            |
| `/api/hiorg/kalender`                               | GET                 | HiOrg-Kalenderfeed, nur lesend                                                                         |
| `/api/hiorg/verbindung`                             | GET / DELETE        | HiOrg-Server-API: Verbindungsstatus bzw. Token verwerfen                                               |
| `/api/hiorg/verbindung/code`                        | POST                | HiOrg-Server-API: kopierte Access-Callback-Adresse einlösen (manueller Rückruf)                        |
| `/api/hiorg/personal`                               | GET                 | HiOrg-Server-API: aktives Personal, feste kleine Feldauswahl                                           |
| `/api/hiorg/personal/<Id>/antragsdaten`             | GET                 | Nur Anrede, Straße, PLZ, Ort, Geburtsdatum genau einer Person; nur für den Ehrungsantrag               |
| `/api/hiorg/fuehrerscheinueberpruefungen`           | POST                | Datum der letzten „Führerscheinüberprüfung“ für höchstens 30 HiOrg-Ids; nur lesend                     |
| `/hiorg/verbinden`, `/hiorg/rueckruf`               | GET                 | OAuth-Seitenaufrufe (hinter Access); Token bleiben im Worker                                           |
| `/api/personal/fuehrerschein-vorlage`               | GET / PUT           | Word-Vorlage der Führerscheinliste: Metadaten bzw. Ersetzen; Update nur mit `If-Match`                 |
| `/api/personal/fuehrerschein-vorlage/datei`         | GET                 | Rohinhalt der Vorlage; der Worker liest ihn nie, er verwahrt sie nur                                   |
| `/api/personal/fuehrerschein-angaben`               | GET                 | Behörde und letzte Prüfung je HiOrg-Id, in einem Aufruf                                                |
| `/api/personal/fuehrerschein-angaben/<HiOrg-Id>`    | PUT                 | Setzt oder löscht (`null`) die ausstellende Behörde; ohne Version                                      |
| `/api/personal/fuehrerschein-angaben/<Id>/pruefung` | PUT / DELETE        | Prüfung erfassen (Zeit und Person setzt der Worker) bzw. eine von heute zurücknehmen; ohne Körper      |
| `/api/personal/fuehrerschein-kontrollliste/senden`  | POST                | Sendet die seit `seit` Geprüften an die gespeicherte Adresse; kein Empfängerfeld                       |
| `/api/personal/ehrungen`                            | GET                 | Ehrungen aller Personen mit Version je Person                                                          |
| `/api/personal/ehrungen/<UUID>`                     | PUT / DELETE        | Erhaltene Auszeichnungen, Eintrittsdatum, Verdienste; Update nur mit `If-Match`                        |
| `/api/personal/ehrungen/import`                     | POST                | Sammelimport für Stunden bzw. Eintrittsdaten; Ergebnis je Eintrag                                      |
| `/api/personal/ehrungen/<UUID>/aenderungen`         | GET                 | Änderungsprotokoll der Stundenzahlen, neueste zuerst; nur lesend                                       |
| `/api/personal/ehrungen/vorgaenge`                  | GET                 | Haken „Abgestimmt OB“/„Beantragt“ aller offenen Ehrungen in einem Aufruf                               |
| `/api/personal/ehrungen/<UUID>/vorgaenge/<art>`     | PUT                 | Setzt nur die genannten Felder (Haken, Begründung, Antrag erstellt); ohne Version                      |
| `/api/personal/ehrungen/<UUID>/zustaendigkeit`      | PUT                 | Zuständiger OV der Person (`bielefeld`, `werther` oder `null`); ohne Version                           |
| `/api/personal/ehrungsantrag-vorlage`               | GET / PUT           | PDF-Formular des Ehrungsantrags: Metadaten bzw. Ersetzen; Update nur mit `If-Match`                    |
| `/api/personal/ehrungsantrag-vorlage/datei`         | GET                 | Rohinhalt des PDF-Formulars; der Worker liest ihn nie, er verwahrt ihn nur                             |
| `/api/personal/teilnehmendenliste-vorlage`          | GET / PUT           | Word-Formular der Liste: Metadaten bzw. Ersetzen (`If-Match`); Rohinhalt unter `…/datei`               |
| `/api/personal/alarmierungsnachweis-vorlage`        | GET / PUT           | Dasselbe Formular mit Uhrzeit, gleiche Regeln, ebenfalls mit `…/datei`                                 |
| `/api/fahrzeuge`                                    | GET / POST          | Fahrzeugliste; Neuanlage nur mit `If-None-Match: *`, Kennzeichen eindeutig                             |
| `/api/fahrzeuge/<UUID>`                             | GET / PUT           | Einzelnes Fahrzeug; Update nur mit `If-Match`, Kennzeichen eindeutig                                   |
| `/api/fahrzeuge/<UUID>/ablesungen`                  | GET / POST          | Kilometerablesungen; kein Update, nur Anhängen                                                         |
| `/api/fahrzeuge/<UUID>/ablesungen/<UUID>`           | DELETE              | Einzelne Ablesung löschen; gesperrt, solange eine Korrektur darauf verweist                            |
| `/api/fahrzeuge/<UUID>/aenderungen`                 | GET                 | Änderungsprotokoll, neueste zuerst; nur lesend, kein Client-Schreibzugriff                             |
| `/api/fahrzeuge/km-bericht`                         | GET                 | Kilometerstandsbericht über alle Fahrzeuge; Vorschau und Übersicht                                     |
| `/api/fahrzeuge/km-bericht/senden`                  | POST                | Versendet denselben Bericht an die gespeicherte Adresse; kein Empfängerfeld                            |
| `/api/benutzerverwaltung`                           | GET                 | Liste aller bereits geprüft angemeldeten Personen samt Rolle                                           |
| `/api/benutzerverwaltung/<E-Mail>`                  | PUT                 | Setzt Hauptrolle und Sonderrollen vollständig; 404 ohne vorherige Anmeldung                            |
| `/api/systemkonfiguration`                          | GET / PUT           | Betriebseinstellungen aus fester Schlüsselliste; niemals Zugangsdaten                                  |
| `/api/angebotswesen/preiskatalog`                   | GET / POST          | Preiskatalog-Liste (mit Version je Zeile); Neuanlage nur mit `If-None-Match: *`                        |
| `/api/angebotswesen/preiskatalog/<UUID>`            | PUT / DELETE        | Einzelner Eintrag; Update nur mit `If-Match`                                                           |
| `/api/angebotswesen/angebote`                       | GET / POST          | Angebotsliste (vollständig, inkl. Schichten); Neuanlage nur mit `If-None-Match: *`                     |
| `/api/angebotswesen/angebote/<UUID>`                | GET / PUT / DELETE  | Einzelnes Angebot; Update nur mit `If-Match`                                                           |
| `/api/einsatzplanung/einsaetze`                     | GET / POST          | Alle Einsätze samt Aufbau- und PEP-Kennzahlen (ein Aufruf); Neuanlage nur mit `If-None-Match: *`       |
| `/api/einsatzplanung/einsaetze/<UUID>`              | GET / PUT           | Einzelner Einsatz; Update nur mit `If-Match`, HiOrg-Veranstaltung eindeutig                            |
| `/api/einsatzplanung/einsaetze/<UUID>/pep`          | GET / PUT / DELETE  | PEP; Anlage mit `If-None-Match: *`, sonst `If-Match`; Löschen nur mit `If-Match`                       |
| `/api/einsatzplanung/pep-vorlagen`                  | GET / POST          | PEP-Vorlagen als Kopfdaten mit Kennzahlen; Neuanlage nur mit `If-None-Match: *`                        |
| `/api/einsatzplanung/pep-vorlagen/<UUID>`           | GET / PUT / DELETE  | Einzelne Vorlage samt Inhalt; Update und Löschen nur mit `If-Match`                                    |
| `/api/einsatzplanung/lager`                         | GET / POST          | Alle Lager in einem Aufruf (Version je Zeile); Neuanlage nur mit `If-None-Match: *`                    |
| `/api/einsatzplanung/lager/reihenfolge`             | PUT                 | Reihenfolge aller Lager in einem Schreibvorgang; ohne Version, 412 bei geänderter Menge                |
| `/api/einsatzplanung/lager/<UUID>`                  | PUT / DELETE        | Update und Löschen nur mit `If-Match`; Löschen gesperrt, solange Artikel es nutzen                     |
| `/api/einsatzplanung/artikel`                       | GET / POST          | Ganzer Artikelkatalog in einem Aufruf; Neuanlage nur mit `If-None-Match: *`                            |
| `/api/einsatzplanung/artikel/<UUID>`                | PUT / DELETE        | Update und Löschen nur mit `If-Match`                                                                  |
| `/api/einsatzplanung/kisten`                        | GET / POST          | Alle Kisten samt Inhalt in einem Aufruf; Neuanlage nur mit `If-None-Match: *`                          |
| `/api/einsatzplanung/kisten/<UUID>`                 | PUT / DELETE        | Update und Löschen nur mit `If-Match`                                                                  |
| `/api/einsatzplanung/einsaetze/<UUID>/aufbau`       | GET / PUT / DELETE  | Aufbau (Packliste); Anlage mit `If-None-Match: *`, sonst `If-Match`; Löschen nur mit `If-Match`        |
| `/api/einsatzplanung/aufbau-vorlagen`               | GET / POST          | Aufbau-Vorlagen als Kopfdaten mit Kennzahlen; Neuanlage nur mit `If-None-Match: *`                     |
| `/api/einsatzplanung/aufbau-vorlagen/<UUID>`        | GET / PUT / DELETE  | Einzelne Vorlage samt Inhalt; Update und Löschen nur mit `If-Match`                                    |
| `/f/<UUID>`, `/f/<UUID>/km`                         | GET                 | QR-Kurzlink, leitet auf die aktuelle Hash-Route weiter                                                 |
| `/api/fahrzeuge/erfassungslinks`                    | GET                 | Öffentliche Erfassungstoken, auf die eigenen Freigabegruppen begrenzt                                  |
| `/api/fahrzeuge/<UUID>/erfassungslink`              | GET / POST          | Token lesen; POST erneuert es und macht gedruckte Aufkleber ungültig                                   |
| `/e/<TOKEN>`                                        | GET                 | **Ohne Anmeldung.** Öffentliche Meldeseite, siehe unten                                                |
| `/oeffentlich/<datei>`                              | GET                 | **Ohne Anmeldung.** Nur die drei Dateien des zweiten Build-Ziels                                       |
| `/api/oeffentlich/meldung/<TOKEN>`                  | GET / POST          | **Ohne Anmeldung.** Fahrzeugangaben lesen bzw. Meldung einreichen                                      |
| `/api/material/vorlagen`                            | GET / POST          | Prüfvorlagen als Kopfdaten mit Kennzahlen; Neuanlage nur mit `If-None-Match: *`                        |
| `/api/material/vorlagen/<UUID>`                     | GET / PUT / DELETE  | Einzelne Vorlage samt Baum; Update nur mit `If-Match`; Löschen gesperrt bei Nutzung                    |
| `/api/material/behaelter`                           | GET / POST          | Alle Behälter mit Fahrzeug, Vorlage und letztem Check; Neuanlage mit `If-None-Match: *`                |
| `/api/material/behaelter/<UUID>`                    | GET / PUT / DELETE  | Einzelner Behälter; Update nur mit `If-Match`; Löschen gesperrt, solange Checks bestehen               |
| `/api/material/behaelter/<UUID>/pruefauftrag`       | GET                 | Behälter, Fahrzeug und vollständige Vorlage in einem Aufruf                                            |
| `/api/material/behaelter/<UUID>/checks`             | GET / POST          | Checkhistorie ohne Positionen; POST legt einen Check an, kein Update                                   |
| `/api/material/behaelter/<UUID>/entwurf`            | PUT / DELETE        | Eigener Zwischenstand eines laufenden Checks; **kein GET** – er reist im Prüfauftrag mit               |
| `/api/material/behaelter/<UUID>/pruefcode`          | GET / POST          | Prüftoken lesen; POST erneuert es und macht gedruckte Aufkleber ungültig                               |
| `/api/material/pruefcodes`                          | GET                 | Alle Prüftoken, auf die eigenen Freigabegruppen begrenzt                                               |
| `/api/material/checks/<UUID>`                       | GET                 | Einzelner Check vollständig, inklusive Positionen                                                      |
| `/api/material/checks/<UUID>/bericht/<art>`         | GET                 | Bestellschein oder Mängelanzeige als Text; `art` im Pfad, nie als Query                                |
| `/api/material/checks/<UUID>/bericht/<art>/senden`  | POST                | Versendet denselben Bericht; nur Empfänger im Körper, nie ein Text                                     |
| `/api/material/einreichungen`                       | GET                 | Offene Check-Meldungen, serverseitig auf die eigenen Freigabegruppen gefiltert                         |
| `/api/material/einreichungen/<UUID>`                | GET                 | Einzelne Meldung samt Positionen, für die Durchsicht vor der Freigabe                                  |
| `/api/material/einreichungen/freigabe`              | POST                | Mehrfachfreigabe; Ergebnis je Eintrag, höchstens 50 je Aufruf                                          |
| `/api/material/einreichungen/<UUID>/ablehnung`      | POST                | Verwirft die Meldung mit Grund; dieselbe Rollenprüfung                                                 |
| `/c/<TOKEN>`                                        | GET                 | **Ohne Anmeldung.** Öffentliche Checkseite                                                             |
| `/api/oeffentlich/check/<TOKEN>`                    | GET / POST          | **Ohne Anmeldung.** Behälter und Soll-Liste lesen bzw. Prüfung einreichen                              |
| `/api/fahrzeuge/einreichungen`                      | GET                 | Offene Meldungen, serverseitig auf die eigenen Freigabegruppen gefiltert                               |
| `/api/fahrzeuge/einreichungen/<UUID>/freigabe`      | POST                | Erzeugt daraus die echte Ablesung; nur Zugführung oder Gruppenführung                                  |
| `/api/fahrzeuge/einreichungen/<UUID>/ablehnung`     | POST                | Verwirft die Meldung mit Grund; dieselbe Rollenprüfung                                                 |
| `/api/benutzer/unterschrift`                        | GET / PUT / DELETE  | Hinterlegte Unterschrift der eigenen Person (gezeichnet oder Schrift); nie die einer anderen           |
| `/api/vorlagen`                                     | GET                 | Stand aller fünf Dokumentvorlagen in einem Aufruf, ohne die Dateien; nur lesend                        |
| `/api/vorlagen/schadensmeldung`, `…/datei`          | GET / PUT           | PDF-Formular Anlage 5: Metadaten bzw. Ersetzen (`If-Match`) und Rohinhalt                              |
| `/api/vorgaenge`                                    | GET / POST          | Alle Vorgänge mit Kennzahlen in einem Aufruf; Neuanlage nur mit `If-None-Match: *`                     |
| `/api/vorgaenge/aufgaben`                           | GET                 | Offene Unterschriftsanfragen und Zahl offener Postfachmails der aufrufenden Person                     |
| `/api/vorgaenge/<UUID>`                             | GET                 | Vorgang mit Meldung, Unterschriften, Angeboten (Metadaten) und Verlauf                                 |
| `/api/vorgaenge/<UUID>/meldung`                     | PUT                 | Inhalt der Meldung; nur mit `If-Match`, gesperrt nach dem Einreichen                                   |
| `/api/vorgaenge/<UUID>/unterschriften/<slot>`       | PUT / POST / DELETE | Unterschreiben (Abbild kopiert der Worker), anfragen, zurücknehmen                                     |
| `/api/vorgaenge/<UUID>/stufe`                       | PUT                 | Stufenwechsel mit Prüfung (zwei Unterschriften, Angebot, „Genehmigt“ nur Zugführung)                   |
| `/api/vorgaenge/<UUID>/einreichen`                  | POST                | Versendet die Meldung samt gewählten Angeboten und setzt die Stufe „Eingereicht“                       |
| `/api/vorgaenge/<UUID>/angebote/<UUID>`             | PUT / GET / DELETE  | Angebot (PDF/PNG/JPEG ≤ 10 MB) in R2 ablegen, laden, entfernen; Notiz im Header                        |
| `/api/postfach/mails`, `…/<UUID>`, `…/<UUID>/datei` | GET / DELETE        | Offene Mails (nach Rolle gefiltert), verwerfen, Rohmail für die Vorschau im Browser                    |
| `/api/postfach/mails/<UUID>/zuordnung`              | POST                | Ordnet die Mail einem Vorgang zu und löscht sie                                                        |
| `/api/postfach/adressen`                            | GET                 | Sammeladresse und je Fahrzeug zwei abgeleitete Adressen (Kennzeichen, Funkrufname); nichts gespeichert |

Der Kalender (`src/app/ausbildung/`, `worker/src/kalender-planung.ts`) löst die frühere
Excel-Arbeitsmappe in der früheren Dateifreigabe ab. Eigene D1-Datenbank `KALENDER_DB`
(`stationwizard-kalender`), Schema in `worker/migrations/kalender/0012_kalender.sql`, dokumentartig
wie `angebote`: eine Zeile je Jahr (`kalender_jahre`, Termine, **Offene Ideen** und
KatS-Themen als geprüftes JSON) mit eigener Version. Jedes Jahr hat seine eigene Ideensammlung
und seinen eigenen KatS-Ausbildungsplan; ein neues Jahr beginnt mit leeren Listen. Die Ideen
sind seit `0013_ideen_je_jahr.sql` eine Spalte der Jahreszeile (das Migrationsskript legt die
frühere jahresübergreifende Sammlung ins jüngste Jahr; `kalender_ideen` bleibt ungenutzt
bestehen, der Worker liest und schreibt sie nicht mehr, einen `/api/kalender/ideen`-Endpunkt
gibt es nicht mehr). Im Excel steht pro Jahr ein Blatt `Offene Ideen <Jahr>`; das alte Blatt
`Offene Ideen` ohne Jahreszahl gehört beim Lesen dem jüngsten Jahr. Was aus einem Jahr ins
nächste weiterlaufen soll, wählt die Seite **Jahresübernahme** (`/kalender/uebernahme`,
`src/app/ausbildung/pages/jahresuebernahme/`, Berechnung in `services/jahresuebernahme.ts`;
Einstieg im Menü des Kalenders): Quell- und Zieljahr, Auswahl je Idee und KatS-Thema,
Kopien mit neuen Ids, Verweise von Ideen auf Themen werden auf die Kopie umgebogen, bereits
vorhandene Einträge (Idee: Thema+Kategorie+Ausbilder, Thema: Nummer+Titel) sind markiert und
abgewählt. Die Übernahme ändert nur den Arbeitsstand (mit Rückgängig), gespeichert wird sie
mit dem normalen „Speichern“. Ein Speichern schreibt nur die tatsächlich geänderten Teile
(`KalenderDatenService`), jeweils mit `If-Match` beziehungsweise `If-None-Match: *` für ein
neues Jahr; ein 412 bewahrt den lokalen Stand und bietet eine Excel-Kopie an. Die festen
Wertelisten (Kategorien, Typen, Nachweise) stehen in `plan.model.ts` **und** in
`kalender-planung.ts`; gemeinsam ändern. Die einmalige Übernahme liegt im
Verwaltungsbereich (`/verwaltung/kalender-migration`, Seite unter
`src/app/ausbildung/pages/kalender-migration/`): die Excel-Datei wird im Browser mit
`excel-lesen.ts` gelesen und in **einer** Anfrage an `POST /api/kalender/migration`
übergeben, die der Worker in einer `db.batch()` vollständig oder gar nicht schreibt – nur
solange beide Tabellen leer sind, sonst 409 `KALENDER_BEREITS_BEFUELLT`. Die Kopfleiste
zeigt „Datenbank“ und „HiOrg“ als Verbindungen. Der Kalender hat vier Ansichten
(`Jahresplan.ansicht`, Umschalter Monat/Liste/KatS/Jahr): **Monat** (`components/monatsansicht/`,
Monatsraster auf Basis des Wochenrasters mit Tagesagenda für den gewählten Tag, Drag & Drop
auf Tage und Karten wie bisher) und **Liste** (`components/agendaliste/`, nach Kalenderwochen
gruppiert, nur Tage mit Einträgen oder Lücken, Filter nach Kategorie und Typ). **Jahr** (`components/jahresueberblick/`, `services/jahresueberblick.ts`: nur die Diensttage, zwölf
Monatszeilen, Lücken, Abweichungen und Kennzahlen; ein Klick öffnet den Monat). **KatS** (`components/kats-ausbildungsplan/`, `services/kats-ausbildungsplan.ts`:
alle datierten Termine des Jahres mit KatS-Bezug – verknüpftes Thema, Pflicht oder KatS-Titel –
nach Monat, dazu die Themen ohne Termin). Monat und Liste tönen jeden zweiten Monat
(`--monat-ungerade-bg`) und Wochenenden rötlich (`--wochenende-bg`). Alle Ansichten teilen den
**Datumsblock** (`kern/datumsblock/`: Monat, Tag, Wochentag mit Beginn; Breite
`--einsatz-datum-breite`, auch von der Einsatzkarte genutzt) und die Berechnungen in
`services/datum-anzeige.ts`: Abstand zu heute („heute“, „morgen“, „in n Tagen“, nur 14 Tage im
Voraus), Uhrzeit nur bei Abweichung vom Dienstabend 19:00–22:30 (`hatBesondereZeit()`, ein Termin
mit Zeit zeigt sie immer), Monatstrenner und „1. APR“ am Monatsersten. Neben einem Datumsblock
zeigt `app-termin-karte` kein eigenes Datum (`datumsblock`-Eingabe). Die **Nachweisgruppen** der
Termine (`NACHWEISE`) bleiben im Datenmodell, im Excel und im Worker erhalten, erscheinen aber in
keiner Oberfläche mehr; ob sie fachlich sinnvoll sind, ist noch im Backend zu klären. Neue
Einträge sind standardmäßig vom Typ „Termin“. Startansicht ist
auf Bildschirmen bis 780 px die Liste, sonst der Monat; Ansicht und Filter gelten nur für die
Sitzung und werden nicht gespeichert. Beide Ansichten sind rein darstellend und melden jede
Änderung an den `Jahresplan` (Undo, Bestätigungen, Meldungen bleiben dort). Die Seitenleiste
mit Offene Ideen, Auswertung und KatS-A-Plan sowie `mobilAnsicht` bleiben; eine Idee lässt sich
über „Auf nächste Lücke legen“ einplanen (`naechsteLuecke()` in `plan-raster.ts`). Die Monatsansicht ist am
Handy eng (Karten brechen in schmalen Spalten um) und bleibt dort eine Desktop-Darstellung; am
Handy ist die Liste gedacht: Kategorie und Typ (`AgendaFilter`) stehen dort im Filterbereich und zählen in „Filter (n)“
mit, „Termin an diesem Tag“ ist ein Plus im Datumsblock, das Kartenmenü sitzt fest in der Ecke. `main` in `app.less` hat eine feste Höhe, damit der Kalender
selbst scrollt und die untere Navigation am Rand bleibt. Eine Exportschnittstelle ist nur als
Vertrag vorbereitet (`src/app/ausbildung/export/kalender-export.ts`, leere
`KALENDER_EXPORTFORMATE`), ohne Endpunkt und ohne Menüpunkt. Rechte vorerst alle, Rollen
später. Der Worker-Dateiname lautet `kalender-planung.ts`, weil `worker/src/kalender.ts`
bereits die Berliner Kalendertag-Hilfe enthält.

Das Fahrzeugmodul (`src/app/fahrzeuge/`, `worker/src/fahrzeuge.ts`) hält Domäne und
Persistenz strikt getrennt und liegt hinter Cloudflare D1 (`FAHRZEUGE_DB`, Schema in
`worker/migrations/`); siehe `docs/konzept-fahrzeuge.md` für Konzept und Begründung.
`erfasstVon`/`erfasstAm` einer Ablesung setzt ausschließlich der Worker aus der geprüften
Anmeldung, nie der Anfragekörper. Löschen einer Ablesung steht mangels Rollenmodell aktuell
jeder geprüften Identität offen (siehe „Rechte vorerst alle, Rollen später",
`docs/konzept-fahrzeuge.md` Abschnitt 8); eine spätere Admin-Rolle soll dies einschränken.
Jede Anlage, Stammdaten-/Wartungsänderung sowie Kilometererfassung/-löschung erzeugt
serverseitig einen Eintrag im Änderungsprotokoll (`fahrzeug_aenderungen`); die Beschreibung
entsteht aus dem tatsächlichen Unterschied zum vorherigen Stand, nie aus einer
Client-Eingabe (siehe `docs/konzept-fahrzeuge.md`, Abschnitt „Änderungsprotokoll").

Die Benutzerverwaltung (`src/app/benutzerverwaltung/`, `worker/src/benutzer.ts`) ist keine
Nutzerverwaltung im Sinne von Anlegen/Löschen von Zugängen und kein Zugriffsschutz: wer
sich überhaupt anmelden darf, entscheidet ausschließlich die Cloudflare-Access-Zugriffsliste
außerhalb dieser App. Die eigene D1-Datenbank (`BENUTZER_DB`, Schema in
`worker/migrations/benutzer/0004_benutzer.sql`) merkt nur vor, wer sich bereits mindestens einmal
geprüft angemeldet hat (bei jedem `GET /api/benutzer`), und ordnet optional eine
Hauptrolle aus `zugfuehrung`, `gruppenfuehrung-sanitaet`, `gruppenfuehrung-betreuung`,
`gruppenfuehrung-tesi`, `gruppenfuehrung-verpflegung`, `gruppenfuehrung-fuehrung`,
`helfer` zu. Unabhängig davon kombinierbare Sonderrollen (`sonderrollen`, aktuell
`verwaltungshelfer` für den Verwaltungsbereich und `sanitaetsdienste` für die
Einsatzplanung/PEP) stehen als JSON-Array, damit künftige weitere Sonderrollen ohne
Schemaänderung dazukommen können. Die Hauptrolle `zugfuehrung` schließt beide Sonderrollen
ein, unabhängig davon, ob sie zusätzlich gesetzt sind – eine künftige Berechtigungsprüfung
muss `rolle === 'zugfuehrung' || sonderrollen.includes(...)` prüfen, nicht nur
`sonderrollen.includes(...)`. Rollenvergabe ist vorerst jeder geprüften Identität möglich –
dieselbe Übergangslösung wie beim Löschen einer Ablesung (siehe „Rechte vorerst alle, Rollen
später", `docs/konzept-fahrzeuge.md` Abschnitt 8); eine spätere Admin-Rolle soll dies
einschränken. Eine tatsächliche serverseitige Durchsetzung dieser Sonderrollen auf den
Verwaltungs- und Einsatzplanungs-Endpunkten steht noch aus (siehe Arbeitsstand).

Der **Anzeigename** (Benutzermenü → „Anzeigename“, `worker/src/anzeigename.ts`, Spalte `benutzer.anzeigename`,
Migration `0031`) überschreibt den aus der E-Mail-Adresse abgeleiteten Namen. Die Adresse bleibt der Schlüssel
jeder Zuordnung (Rollen, Unterschriften, Freigaben, Spalten `…_von`); der Name ist reine Darstellung und wird nur
von der Person selbst gesetzt (1–60 Zeichen, ohne Steuerzeichen). Der Worker setzt ihn in neu entstehende Ausgaben
(`ermittleAnzeigename()`: Unterschriftsname, Versandtext, Verlaufstexte – Momentaufnahme beim Schreiben); die
Oberfläche löst Adressen in Logeinträgen und Listen beim Anzeigen auf (`kern/namensverzeichnis.ts`, Pipe
`anzeigename`, ein gepufferter Abruf von `/api/benutzerverwaltung`), spätere Änderungen wirken dort rückwirkend.
Neue Anzeigen einer Person aus einer E-Mail-Adresse über diese Pipe beziehungsweise `Namensverzeichnis.anzeige()`
führen, nicht über `anzeigenameAusEmail()`.

Die Systemkonfiguration (`src/app/systemkonfiguration/`, `worker/src/systemkonfiguration.ts`)
hält Betriebseinstellungen, die zur Laufzeit in der Oberfläche gesetzt werden. Die Tabelle
`systemkonfiguration` (in `BENUTZER_DB`, Schema in
`worker/migrations/benutzer/0005_systemkonfiguration.sql`) ist ein Schlüssel-Wert-Speicher, der
Vertrag ist es nicht: welche Schlüssel existieren und welche Werte gelten, steht
ausschließlich in `EINSTELLUNGEN` in `systemkonfiguration.ts`; ein unbekannter Schlüssel
wird abgelehnt, nie gespeichert. Dort stehen **keine Zugangsdaten** – alles in dieser
Tabelle ist über die API lesbar. Absenderadresse (`MAIL_ABSENDER`), Anzeigename
(`MAIL_ABSENDER_NAME`, gewöhnliche Laufzeitvariable) und API-Token (`MAIL_API_TOKEN`)
bleiben am Worker. `GET` meldet je bekanntem Versandweg nur ein Ja/Nein zur Verfügbarkeit,
nie eine Bindingliste. Der Reiter „E-Mail“ zeigt je E-Mail-Art eine Karte (`MailKarte`) wie die
Dokumentvorlagen; eine neue E-Mail-Art ist ein Eintrag in `mail-arten.ts`, kein eigener Formularblock.
Rollenvergabe fehlt auch hier – dieselbe Übergangslösung „Rechte
vorerst alle, Rollen später".

Die **Vorgänge** (`src/app/vorgaenge/`, `worker/src/vorgaenge*.ts`, `postfach*.ts`, `unterschrift-pruefung.ts`,
`benutzer-unterschrift.ts`; Konzept `docs/konzept-vorgaenge.md`) führen den festen Vorgang „Fahrzeug/Material defekt“ mit sechs
Stufen (Schadensmeldung ausgefüllt, Angebote eingeholt, Eingereicht, Genehmigt, Geplant, Erledigt) je Fahrzeug. Tabellen in
`FAHRZEUGE_DB` (`0027_vorgaenge.sql`, `0030_postfach.sql`), die Unterschrift je Benutzerkonto und die Formularvorlage in
`BENUTZER_DB` (`0028`, `0029`). Die Schadens- und Verlustmeldung (Anlage 5) wird im Browser mit `pdf-lib` in das hochgeladene
Formular gefüllt (`schadensmeldung-pdf.ts`; Feldnamen haben doppelte Leerzeichen, Unterschriften werden neben das Datumsfeld
gezeichnet, ein langer Sachverhalt erzeugt ein Beiblatt). Das Abbild einer Unterschrift kopiert der Worker aus dem Benutzerkonto
in `meldung_unterschriften`, der Client sendet nie ein Bild. Einreichen und Senden verschicken über `mail-versand.ts` (nur
`resend` unterstützt Anhänge); Empfänger sind eine Teilmenge der Systemkonfiguration (`vorgangEmpfaenger`). Dateien (Angebote,
Rohmails, Kopie der Meldung) liegen in R2 (`VORGAENGE_DATEIEN`, bis zur Einrichtung auskommentiert); fehlt es, antworten die
Endpunkte mit festen 503-Codes. **Postfach:** Cloudflare Email Routing (Catch-all der Zone) ruft den `email()`-Handler des
Workers (`postfach-eingang.ts`); er legt nur die Rohmail in R2 und eine Zeile in `postfach_mails` ab – geparst wird im Browser
(`postal-mime`, exakt gepinnt), nie im Worker (CPU-Zeit im Free-Tarif). Der Handler hat keinen HTTP-Pfad und ändert
`OEFFENTLICHE_MUSTER` nicht. `angebote@<Domain>` ist das Sammelpostfach (nur Zugführung), je Fahrzeug gibt es zwei Adressen, **abgeleitet und nie gespeichert**: `<kennzeichen>@<Domain>` und `<funkrufname ohne 72>@<Domain>`
(`leiteAdressenAb()` in `postfach-gemeinsam.ts`, Beispiel `bi-ju-7260@` und `gw-tech-01@`; ungültige, reservierte oder mehreren Fahrzeugen
zustehende Adressen entfallen; die Tabelle `postfach_adressen` bleibt ungenutzt bestehen). Die Systemkonfiguration (Tab „Vorgänge“) lädt
alle Adressen als Kontakte herunter (Outlook-CSV, vCard); Sichtbarkeit je Gruppe über `ermittlePostfachSicht()`. Offene Mails verfallen nach 30 Tagen, zugeordnete werden
gelöscht, das Angebot behält eine Notiz. Rollen: „Genehmigt“, Empfänger nur `zugfuehrung`. Worker-Tests mit echtem
SQLite und den echten Migrationen über `worker/tests/sqlite-d1.ts`.

Das Angebotswesen (`src/app/angebotswesen/`, `worker/src/angebotswesen.ts`) hält einen
Preiskatalog und darauf aufbauende Angebote für Kostenkalkulationen von Sanitätsdiensten.
Eigene D1-Datenbank `ANGEBOTSWESEN_DB`, Schema in `worker/migrations/angebotswesen/0008_angebotswesen.sql`,
zwei unabhängig versionierte Tabellen: `preiskatalog_eintraege` und `angebote`. Der
Preiskatalog ist – anders als die Systemkonfiguration oben – keine feste Schlüsselliste,
sondern eine frei erweiterbare Liste (Einträge anlegen/umbenennen/löschen), weil die
Preiskategorien fachlich nicht abschließend feststehen; er ist deshalb Fahrzeuge-artig
strukturiert (eigene D1-Tabelle, Version je Zeile), nicht Systemkonfiguration-artig. Jeder
Eintrag hat eine `art` (`einsatzkraft` – Stundensatz – oder `fahrzeug` – Pauschale je
Schicht/Tag) und einen `einzelpreisCent` (Integer-Cent, nie Fließkomma-Euro, um
Rundungsdrift bei vielen Positionen zu vermeiden). Ein Angebot besteht aus mehreren
Schichten (je ein Kalendertag mit `von`/`bis`; ein Dienst über Mitternacht wird als zwei
Schichten erfasst) mit je mehreren Positionen; jede Position trägt eine **eigene,
editierbare Momentaufnahme** von Bezeichnung und Preis (`herkunftEintragId` verweist nur
zur Nachverfolgung auf den Preiskatalogeintrag) – eine Anpassung bei einer Kalkulation wirkt
nie auf den Preiskatalog zurück, und ein späteres Löschen eines Katalogeintrags kann kein
gespeichertes Angebot beschädigen. Eine Schicht lässt sich im Editor duplizieren
(`SchichtEditor.schichtDupliziert`, `AngebotDetail.schichtDuplizieren()`); die Kopie erhält
neue Ids für sich und alle Positionen und wird direkt hinter dem Original einsortiert. Neben
dem Pauschalpreis gibt es eine **Materialpauschale pro Dienst**
(`materialpauschaleAktiv`/`materialpauschaleCent`, Schema-Nachtrag in
`worker/migrations/angebotswesen/0009_angebot_materialpauschale.sql`): anders als der Pauschalpreis ersetzt
sie nichts, sondern fließt als zusätzliche, einmalige Position (nicht je Schicht) immer in die
rechnerische Summe ein (`materialpauschaleGesamtCent()`/`angebotRechnerischGesamtCent()` in
`angebot-kalkulation.ts`) – auch wenn ein aktiver Pauschalpreis am Ende die Gesamtsumme
ersetzt. Ein optionaler Pauschalpreis (`pauschalpreisAktiv`/`pauschalpreisCent`) ersetzt
ausschließlich die Gesamtsumme des kompletten Angebots, nie einzelner Schichten; die
Einzelpositionen bleiben dabei immer berechnet und sichtbar, auch in der als Word-Tabelle
kopierbaren Kostenaufstellung (`src/app/angebotswesen/services/tabellen-zwischenablage.ts`,
asynchrone Clipboard-API mit `text/html`- und `text/plain`-Eintrag, da Angular CDKs
`Clipboard.copy()` nur Klartext unterstützt). Das Schichtdatum verwendet `mat-datepicker`
über die gemeinsamen Umrechnungsfunktionen `isoZuLokalesDatum()`/`lokalesDatumZuIso()` in
`kern/kalender/datum.ts` (auch vom Fahrzeugmodul genutzt, statt sie zweimal zu pflegen); Von/
Bis verwenden analog `mat-timepicker` (`interval="15m"`) über das Gegenstückpaar
`zeitZuLokalesDatum()`/`lokalesDatumZuZeit()` in derselben Datei. Beide Picker-Modellsignale
melden auch die erste Zuweisung beim Rendern über ihr `valueChange` zurück, unabhängig von
einer tatsächlichen Änderung; `SchichtEditor.datumAktualisieren()`/`vonAktualisieren()`/
`bisAktualisieren()` vergleichen deshalb den umgerechneten Wert gegen den aktuellen
Schicht-Wert und verwerfen ihn bei Gleichheit, statt bei jedem Rendern ungewollt zu emittieren.
Ein Angebot lässt sich aus der Liste heraus löschen (`AngebotStoreService.angebotLoeschen()`,
Löschknopf je Zeile in `angebot-liste.html` mit `DialogDienst.bestaetigen()`, mirrors das
Preiskatalog-Löschen) – der Worker-Endpunkt dafür bestand bereits, war aber zunächst nicht aus
der Oberfläche erreichbar. `AngebotDetail`s Routen-Effekt lädt ein Angebot nur nach, wenn es
noch nicht mit derselben Id geladen ist (`this.store.geladen()?.daten.id !== id`) – nach dem
Anlegen navigiert `speichern()` mit `replaceUrl: true` von `'neu'` zur echten Id, ohne die
Komponente neu zu erzeugen, und der Effekt lief dadurch ein zweites Mal; ein per `void`
unbeobachteter, zeitlich unabhängiger Zweit-Request konnte dabei kurz nach der Neuanlage
`geladen`/`entwurf` mit einem zwischenzeitlich veralteten Stand überschreiben.
Rollenvergabe fehlt auch hier – dieselbe Übergangslösung „Rechte vorerst alle,
Rollen später" wie ursprünglich bei Fahrzeugen/Benutzerverwaltung/Systemkonfiguration.

Die **Einsatzübersicht** (`einsatz/pages/planning-list/`) bezieht Dienste und Veranstaltungen
aus dem HiOrg-Kalenderfeed (`GET /api/hiorg/kalender`), nicht mehr aus EFS:
`HiorgVeranstaltungenQuelle` ruft zwei Fenster ab (zwölf Monate voraus, sechs zurück), die reine
Funktion `gruppiereVeranstaltungen()` (`hiorg-veranstaltungen.ts`) führt gleiche Art und Feed-`id`
zu einer Veranstaltung mit Schichten zusammen. Der Schlüssel `Einsatz.hiorgVeranstaltungId` ist
jetzt `dienst-<id>` bzw. `termin-<id>` (die Feed-`id` ist über beide Arten nicht eindeutig);
Altbestand mit früherer EFS-Id bleibt gültig, hat aber keine Art. Ein gespeicherter Einsatz, den
der Feed nicht (mehr) liefert, erscheint weiter mit seinen gespeicherten Angaben. Der Umschalter
Alle/Dienste/Veranstaltungen (`EinsatzFilter.art`) blendet Einsätze ohne Art aus. Der Feed kennt
keinen Ort, keine Einsatzkräfte und keine Einsatzmittel: eine neue PEP bekommt einen Posten je
Schicht, Einsatzkräfte kommen über die HiOrg-Server-API oder den Import. EFS dient seit dem
Abgleich (`einsatz/services/efs-abgleich.ts`, `efs-quelle.service.ts`, `efs-api.service.ts`) nur noch als
**Zusatzquelle für Personal**: die Veranstaltungsliste kommt in einem Aufruf (`getveranstaltungen`),
der Abgleich mit dem Kalenderfeed läuft über den normalisierten Titel und den Kalendertag (Treffer,
„bitte prüfen“, kein Treffer), Einsatzkräfte (`getveranstaltung`) werden erst beim Anlegen der PEP oder
auf ausdrücklichen Abgleich im Editor je EFS-Schicht geholt und nur für die Sitzung gepuffert.
Eine Wahl bei mehrdeutigem Treffer wird nicht gespeichert. Ein EFS-Ausfall blendet die Hinweise aus
und sperrt nichts.

Die Einsatzplanung (`worker/src/einsatzplanung.ts` als Verteiler, `einsatzplanung-gemeinsam.ts`,
`-pruefung.ts`, `-einsaetze.ts`, `-peps.ts`, `-pep-vorlagen.ts`, `-pep-pruefung.ts`, `-aufbauten.ts`,
`-aufbau-vorlagen.ts`; Konzept und Datenvertrag in `docs/konzept-einsatzplanung-vb.md`, Abschnitte 3, 9
und 10, sowie `docs/konzept-packeinheiten.md`) führt zu jedem Einsatz eine PEP und einen Aufbau.
Die frühere **Vorbereitung (VB)** ist entfallen: ihre Endpunkte (`…/vb`, `…/vb-vorlagen`), der
Editor und der Reiter „VB“ sind entfernt; die alten Adressen leiten das Frontend auf den Aufbau
beziehungsweise die Vorlagenverwaltung um. Die Tabellen `vorbereitungen` und `vb_vorlagen` (Migration
`0020`) bleiben ungenutzt bestehen, der Worker liest und schreibt sie nicht mehr; Bestandsdaten wurden nicht
übernommen. Eigene D1-Datenbank `EINSATZPLANUNG_DB` (`stationwizard-einsatzplanung`), dokumentartig wie
`angebote`: eine Zeile je Einsatz, PEP, Aufbau und Vorlage, Inhalt als vom Worker streng geprüftes JSON,
eigene `version` je Zeile; die Einsatzliste holt die Kennzahlen von PEP und Aufbau per `LEFT JOIN` in einem
Aufruf. Eine HiOrg-Veranstaltung gehört höchstens zu einem Einsatz: der partielle eindeutige Index ist
verbindlich, die Vorabprüfung nur die freundliche Antwort davor, beide enden in 409
`EINSATZPLANUNG_VERANSTALTUNG_VERGEBEN`. `angelegt_von`/`geaendert_von` stammen aus der
geprüften Anmeldung. Ein Aufbau und eine PEP hängen an genau einem Einsatz (PUT auf einen unbekannten
Einsatz ist 404); eine Vorlage ist beim Kopieren nur eine Momentaufnahme (`vorlage_id` ohne
Fremdschlüssel). Ein Einsatz lässt sich nicht löschen. Fehlt der Binding-Eintrag, antworten
die Endpunkte mit 503 `EINSATZPLANUNG_KONFIGURATION_FEHLT`. Rollenvergabe fehlt auch hier –
dieselbe Übergangslösung „Rechte vorerst alle, Rollen später“.

Zu jedem Einsatz gehört außerdem höchstens eine **PEP** (Personaleinsatzplanung), und es gibt
**PEP-Vorlagen** – beides in derselben Datenbank, Migration
`worker/migrations/einsatzplanung/0021_pep.sql` (Tabellen `peps` und `pep_vorlagen`;
`Einsatz.pepId` ist entfallen, die Spalte `einsaetze.pep_id` hat
`0022_einsaetze_pep_id_entfernen.sql` entfernt). Gleiches Muster wie der Aufbau
und seine Vorlagen: eine Zeile je PEP beziehungsweise Vorlage, Inhalt als vom Worker streng geprüftes
JSON (`pruefePep()`/`pruefePepVorlage()` in `einsatzplanung-pep-pruefung.ts`: unbekannte Felder
abgelehnt, Ids je Art eindeutig, jede `einsatzkraftId`/`einsatzleiterId` zeigt auf eine vorhandene
Einsatzkraft, Grenzen 100 Posten, 50 Positionen je Posten, 500 Einsatzkräfte, Körper ≤ 512 KB),
eigene `version`, Anlage mit `If-None-Match: *`, sonst `If-Match`. Die Kennzahlen (`posten`,
`positionen`, `besetzt` = Positionen mit Einsatzkraft, `einsatzkraefte`) setzt ausschließlich der
Worker; die Einsatzliste liefert `pep` und `aufbau` je Einsatz per `LEFT JOIN` in einem Aufruf.
`Taktisch`/`Medizinisch` sind im Worker aus `TAKTISCH_ORDER`/`MEDIZINISCH_ORDER` gespiegelt
(gemeinsam ändern). Eine PEP-Vorlage trägt keine Einsatzkräfte und keine Zuordnung (jede
`einsatzkraftId` ist `null`). Fehlercodes `EINSATZPLANUNG_PEP_NICHT_GEFUNDEN` und
`EINSATZPLANUNG_PEP_VORLAGE_NICHT_GEFUNDEN` (404). Alte Nextcloud-Dateien werden nicht
übernommen; nach dem Einspielen der Migration kann der Betreiber die Secrets `NEXTCLOUD_*`
löschen.

**Stammdaten der Packeinheiten, Stufe 1** (Entwurf und Begründung in
`docs/konzept-packeinheiten.md`): **Lager** (feste Liste, `reihenfolge` = Laufweg) und der
**Artikelkatalog** (Name, feste Einheit, Heimatlager) liegen in `EINSATZPLANUNG_DB`
(`worker/migrations/einsatzplanung/0023_lager_artikel.sql`; Worker `einsatzplanung-lager.ts`,
`einsatzplanung-artikel.ts`, gemeinsam `einsatzplanung-stammdaten.ts`). Je Zeile eine eigene `version`
(Anlage `If-None-Match: *`, sonst `If-Match`), `angelegt`/`geaendert_von` aus der geprüften Anmeldung.
Der Name ist je Tabelle eindeutig in einer **Vergleichsform** (ohne Groß-/Kleinschreibung und überzählige
Leerzeichen, Spalte `name_vergleich`, nur vom Worker gesetzt): 409 `EINSATZPLANUNG_NAME_VERGEBEN`. Die
Vergleichsform steht im Worker (`namenVergleich()`) und im Frontend (`lagerSchluessel()` in
`einsatz/services/lager.ts`, auch für Sortierung) – gemeinsam ändern. Ein Lager
mit Artikeln lässt sich nicht löschen (409 `EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG`, zusätzlich
Fremdschlüssel `ON DELETE RESTRICT`), Grenzen 100 Lager und 2000 Artikel (409
`EINSATZPLANUNG_GRENZE_ERREICHT`). Die Einheiten sind eine feste Liste (`ARTIKEL_EINHEITEN`, Worker und
`stammdaten.model.ts` gemeinsam ändern). Beide Listen kommen in **einem** Aufruf, `ApiStammdatenStorage`
puffert sie über `kern/abruf-puffer.ts`. Die Oberfläche (`einsatz/pages/stammdaten/`, Route
`/verwaltung/einsatz-stammdaten`, Karte „Lager und Artikel“ in der Verwaltung) hält den Zustand im
`StammdatenStoreService`; die Komponenten `LagerListe` (Ziehen am Griff oder Pfeile) und `ArtikelTabelle`
(Suche, Filter „Ohne Heimatlager“, 50 je Seite) sind rein darstellend. Rollenvergabe fehlt auch hier –
dieselbe Übergangslösung „Rechte vorerst alle, Rollen später“.

**Plätze je Lager** (Migration `0026_lager_plaetze.sql`, Konzept `docs/konzept-packeinheiten.md` Abschnitt 10): Ein Lager führt in
`lager.plaetze` eine feste Liste `[{ id, name }]` (höchstens 40, Name höchstens 60 Zeichen, je Lager eindeutig in der
Vergleichsform; Worker `pruefePlaetze()`). Artikel und Kisten haben optional `platz_id`, ein Aufbau-Eintrag (Katalogartikel,
freier Artikel, Kiste) optional `platzId` neben `lagerId` – kein Fremdschlüssel, der Worker prüft beim Schreiben
(`platzGehoertZuLager()`, `pruefeAufbauVerweise()`), dass der Platz zum Lager desselben Eintrags gehört, und lehnt einen
Platz ohne Lager ab (400). Ein Platz lässt sich aus der Liste nur entfernen, solange kein Artikel, keine Kiste und kein
Aufbau oder keine Aufbau-Vorlage darauf verweist (409 `EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG`, Suche `"platzId":"<id>"`).
Wechselt das Lager, fällt der Platz weg (`mitLagerUndPlatz()`, `StammdatenStoreService.artikelAendern()`). Worker und Frontend
(`stammdaten.model.ts`, `aufbau-pruefung.ts`) prüfen dieselben Formen und sind gemeinsam zu ändern. Die Zettel ordnen Zeilen
innerhalb eines Lagers nach der Reihenfolge der Plätze und nennen den Platz an der Zeile.

Der Aufbau-Editor kann den gespeicherten Aufbau eines Einsatzes und eine Vorlage löschen (Menü „Weitere Aktionen“ → „Aufbau löschen…“ beziehungsweise „Vorlage löschen…“, mit Rückfrage; `AufbauEditorStoreService.loeschen()`, `If-Match`; der Einsatz selbst bleibt). Vorlagen lassen sich außerdem in der Vorlagenverwaltung löschen.

Im `EinheitDetail` lässt sich ein **freier Artikel umbenennen** (`eintragAendern(…, { name })`, ein leerer Name gilt nicht; Katalogartikel tragen den Namen des Katalogs) und jeder **lose Artikel in eine Kiste des Aufbaus legen** (Knopf „In eine Kiste legen“, Ziele aus `kistenZiele()` über alle Einheiten und Wagen; `eintragInKisteLegen()` macht daraus eine Kistenposition, zählt einen schon vorhandenen Katalogartikel hoch, hebt die Standard-Kiste auf und lässt eine volle Kiste mit 100 Positionen unverändert). Damit lassen sich auch Einträge aus „Ohne Ziel“ des Packlisten-Imports einsortieren. Ebenso lässt sich jeder Artikel und jede Kiste per Knopf „In andere Einheit verschieben“ in ein anderes Fahrzeug oder einen anderen Wagen legen (`einheitenZiele()`, `eintragVerschieben()`: Id und Angaben bleiben, der Eintrag steht danach am Ende des Ziels; Wagen verschiebt weiterhin nur der Baum).

**Packlisten-Import** (einmalig, `/verwaltung/packliste-import`, `einsatz/pages/packliste-import/`, Konzept `docs/konzept-packeinheiten.md` Abschnitt 11): Eine Excel-Packliste (Anzahl, Material, Lagerort, Lagerplatz, Transport mit) wird im Browser gelesen (`PacklisteLeser`) und über `leitePacklisteAb()` zu einem Plan aus Fahrzeugen, Wagen, Kisten und freien Artikeln; `baueAufbauInhalt()` baut daraus eine **Aufbau-Vorlage** (nur freie Artikel/Positionen, Standard-Kisten für Kisten ohne Inhalt). Fehlende Lager und Plätze entstehen vorher über `StammdatenStoreService.lagerMitPlaetzenSicherstellen()`. In der Vorschau lässt sich jeder gefundene Lagerort einem bestehenden Lager und jeder gefundene Artikel (eine Zeile je Excel-Zeile, `sammleArtikel()`) einem Katalogartikel und – bei losen Artikeln – einer Kiste aus dem Bestand zuordnen (`ArtikelZuordnung`); ein Komma im Lagerort trennt Lager und Kistenhinweis („Kaltlager, Alu-Kiste“), die gleichnamige Kiste ist vorbelegt und der Artikel liegt dann als Position in deren Momentaufnahme im Aufbau; ähnliche Namen werden vorbelegt (`besterTreffer()` in `name-abgleich.ts`: Einzahl/Mehrzahl, „Küchenlager“ ↔ „Lager Küche“, Schwelle `VORBELEGUNG_AB`), sonst stehen die ähnlichsten Katalogartikel in der Suche oben, zugeordnete Artikel werden Katalogeinträge im Aufbau (gleiche Artikel einer Kiste addieren sich), der Rest bleibt frei. Es gibt keinen Import-Endpunkt: die Seite nutzt die vorhandenen Stammdaten- und Vorlagen-Aufrufe. Unklares (kein Ziel, Kiste ohne Zeile, Kiste in Kiste, fehlende Menge) wird als Warnung gezeigt, nie verworfen.

**Kisten (Stufe 2)** liegen in derselben Datenbank (`0024_kisten.sql`, Worker `einsatzplanung-kisten.ts`): eine
Zeile je Kiste mit `name` (eindeutig in der Vergleichsform), Heimatlager (`lager_id`, leer möglich,
Fremdschlüssel `ON DELETE RESTRICT`) und `inhalt` als vom Worker streng geprüftes JSON
(`pruefeKisteEingabe()`: unbekannte Felder abgelehnt, `artikelId` je Kiste einmal und vorhanden, `menge` > 0 mit
höchstens drei Nachkommastellen bis 1 000 000, `bemerkung` ≤ 200 Zeichen, höchstens 100 Positionen und 300
Kisten). Die Kennzahl `positionen` setzt nur der Worker. Löschschutz: ein **Artikel in einer Kiste** (Suche
`inhalt LIKE '%"artikelId":"<id>"%'`, deshalb schreibt der Worker den Inhalt immer in dieser Schlüsselfolge und
ohne Leerraum) und ein **Lager mit Kisten** lassen sich nicht löschen (409
`EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG`). Die Seite hat den Reiter „Kisten“ (`KisteListe`, `KisteEditor`):
Eine Kiste wird **ausdrücklich mit „Speichern“** gespeichert (ein Schreibvorgang je Kiste, nie je Zeile);
ungespeicherte Änderungen fragen beim Wechsel der Kiste und beim Verlassen der Seite nach
(`verlassenGuard`, `Stammdaten.hatUngespeichertes()`). Druck: `kisten-pdf-definition.ts` und `KistenDruckDienst`
– **Kistenschild** (A5 quer, zwei je A4-Hochformatblatt mit Schnittlinie, Inhaltsliste in einer bis drei Spalten
mit „… und n weitere“, unten das Heimatlager) und **Kistenzettel** (ein Laufzettelstreifen „<Kiste> packen“ über
`baueLaufzettelStreifen()`, „Auf / In“ als Schreiblinie, ohne Schild-Nummer im Fuß). Gedruckt wird der gespeicherte
Stand; ohne Aufbau gibt es weder Ziel noch Einsatz, deshalb dunkelblauer Rahmen und neutrales Farbband (Stufe 3
setzt Zielfarbe und Einsatz ein).

**Aufbau (Stufe 3, Worker-Teil)** liegt in derselben Datenbank (`0025_aufbau.sql`: `aufbauten`, eine Zeile je
Einsatz, und `aufbau_vorlagen`; Worker `einsatzplanung-aufbauten.ts`, `-aufbau-vorlagen.ts`,
`-aufbau-pruefung.ts`, `-aufbau-verweise.ts`). Gleiches Muster wie die PEP: vom Worker streng geprüftes
JSON (`pruefeAufbauInhalt()`: unbekannte Felder abgelehnt, **alle** Ids im ganzen Inhalt eindeutig, höchstens 60
Einheiten, 200 Einträge je Einheit, Kiste bis 99-fach mit höchstens 100 Positionen, Körper ≤ 1 MB wegen der
Fotos), eigene `version`, Kennzahlen (`einheiten`, `kisten`, `positionen`) nur vom Worker. Ein Wagen steht nur
direkt in einem Fahrzeug, nie in einem Wagen. Eine Kiste im Aufbau ist eine **Momentaufnahme** (Name, Heimatlager,
Inhalt; `kisteId` nur zur Nachverfolgung, ohne Prüfung gegen die Stammdaten). `artikelId` und `lagerId` im Inhalt
sind keine Fremdschlüssel; der Worker prüft sie beim Schreiben in Blöcken zu 80 (D1 erlaubt 100 gebundene Werte)
und sperrt das Löschen eines Artikels oder Lagers, solange ein Aufbau oder eine Aufbau-Vorlage darauf verweist
(409 `EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG`, Suche `inhalt LIKE '%"artikelId":"<id>"%'`, deshalb schreibt der
Worker den Inhalt als kompaktes JSON). Fehlercodes `EINSATZPLANUNG_AUFBAU_NICHT_GEFUNDEN` und
`EINSATZPLANUNG_AUFBAU_VORLAGE_NICHT_GEFUNDEN` (404). Die Migration `0025` muss vor dem Deployment dieses Workers
eingespielt sein, weil das Löschen von Artikeln und Lagern die neuen Tabellen liest. Rollenvergabe fehlt auch hier
– dieselbe Übergangslösung „Rechte vorerst alle, Rollen später“.

**Der Aufbau ist von Artikelkatalog und Lagern unabhängig bedienbar.** Neben dem Katalogartikel
(`art: 'artikel'`, `artikelId` + `lagerId`) kennt er den **freien Artikel** (`art: 'frei'`: `id`, `name` ≤ 100,
`einheit` ≤ 20 Zeichen und leer erlaubt, `menge`, `bemerkung`, **`lagerId` = Quelllager**, `phase`; keine Prüfung gegen die
Stammdaten außer dem Lager). Eine Kiste im Aufbau darf ohne Stammdaten-Kiste entstehen (`kisteId: null`, zunächst leer), und ihre
Positionen (`AufbauKistenPosition`) sind entweder Katalogartikel (`artikelId`, `menge`, `bemerkung`, je Kiste
einmal) oder **freie Positionen** (`artikelId: null` mit `name`, `einheit`, `menge`, `bemerkung`, beliebig oft).
`sammleVerweise()` und damit die Verweisprüfung und der Löschschutz kennen Katalogartikel und Lager (auch das Quelllager
eines freien Artikels); der Rest der freien Einträge verweist auf nichts. Worker (`einsatzplanung-aufbau-pruefung.ts`) und Frontend (`aufbau-pruefung.ts`,
`aufbau.model.ts`) prüfen dieselben Formen und sind gemeinsam zu ändern. Ein freier Artikel erscheint auf dem
Zettel in der Gruppe seines Quelllagers (Laufweg wie ein Katalogartikel); ohne Quelllager steht er unter „Ohne
Heimatlager“ und die Prüfung meldet `ohne-heimatlager` als Fehler. Das Quelllager lässt sich beim Anlegen und in der
Tabelle wählen, ebenso das Lager einer Kiste; bei der Übernahme in den Katalog wird es zum Heimatlager des Artikels. Eine Stammdaten-Kiste mit freien Positionen gilt als „weicht von den Stammdaten ab“ (`kisteWeichtAb()`).
**Übernahme in den Katalog:** Ein freier Artikel und eine freie Kistenposition lassen sich im `EinheitDetail` per
Knopf „In den Artikelkatalog übernehmen“ zum Katalogartikel machen (`AufbauEditor.katalogartikelFuer()`,
`freienArtikelVerknuepfen()`/`freiePositionVerknuepfen()` in `aufbau-bearbeiten.ts`). Gibt es den Namen schon
(`StammdatenStoreService.artikelFinden()`, Vergleichsform), wird nach Rückfrage verknüpft; sonst legt die Seite den
Artikel nach Rückfrage an – Einheit nur bei exakter Übereinstimmung mit `ARTIKEL_EINHEITEN`, sonst „Stück“, ohne
Heimatlager (bei einem freien Artikel das Quelllager). Der Katalog wird **sofort** geschrieben, unabhängig vom „Speichern“ des Aufbaus; der Aufbau-Eintrag
behält Id, Menge, Bemerkung und Phase und wird erst mit „Speichern“ umgestellt.
**Übernahme einer freien Kiste in die Kisten-Stammdaten** (Knopf an der Kistenzeile im `EinheitDetail`, solange `kisteId` leer ist; `AufbauEditor.kisteUebernehmen()`, `kisteMitStammdatenVerknuepfen()`): Gibt es den Namen schon (`StammdatenStoreService.kisteFinden()`), wird nach Rückfrage nur `kisteId` gesetzt (Momentaufnahme bleibt, `kisteWeichtAb()` zeigt Unterschiede). Sonst legt die Seite die Kiste nach Rückfrage mit Heimatlager, Platz und Inhalt in **einem** Schreibvorgang an (`kisteMitInhaltAnlegen()`); freie Positionen werden dabei Katalogartikel (gleichnamige verwendet, fehlende neu angelegt, Einheit „Stück“ ohne exakte Entsprechung), gleiche Artikel addieren sich. Alles wird sofort geschrieben, unabhängig vom „Speichern“ des Aufbaus; der Aufbau-Eintrag erhält die neue `kisteId` und den aufgelösten Inhalt.

**Aufbau-Editor (Stufe 3, Frontend)** (`einsatz/pages/aufbau-editor/`, Routen `einsatz/:id/aufbau` und
`aufbau-vorlagen/:id|neu`): Der Zustand liegt im `AufbauEditorStoreService` (Entwurf, Basislinie, Rückgängig,
ein Schreibvorgang je „Speichern“, `If-Match`, Konflikt bewahrt den Entwurf); die Seite hält nur Auswahl und
Sortierung. Alle Änderungen sind reine Funktionen in `services/aufbau-bearbeiten.ts`, Zettel und Prüfung werden
nie gespeichert, sondern in `aufbau-zettel.ts` (`leiteZettelAb()`) und `aufbau-abgleich.ts` (`pruefeAufbau()`)
abgeleitet. Die Zahl der Rasterzeilen (23) kommt aus `laufzettel-platz.ts`. Gedruckt wird über
`aufbau-druck.ts`, das die Zettel in das Druckmodell (`druck.model.ts`) bringt und den vorhandenen `ZettelDruckDienst` (`zettel-druck.ts`, `zettel-pdf-definition.ts`) nutzt; ein
Lagertrenner ist dabei eine Hinweiszeile. Eine Kiste im Aufbau wird beim Hinzufügen als Momentaufnahme kopiert (eine Stammdaten-Kiste ohne Inhalt kommt als Standard-Kiste, mit Inhalt entfällt das Kennzeichen beim „Übernehmen“); beim Einlesen aus Excel und beim Packlisten-Import verlinkt der Name eine Kiste ohne bekannte `kisteId` mit der Stammdaten-Kiste (`besterTreffer()`);
„Übernehmen“ gleicht sie mit den Stammdaten ab. Die Einsatzkarte zeigt die Kennzahlen des Aufbaus
(`aufbau` der Einsatzliste, `istAufbauKennzahlen()` in `einsatz-pruefung.ts`).

Im `EinheitDetail` legt die Person freie Artikel und freie Kisten an und befüllt den Inhalt jeder Kiste („Inhalt
bearbeiten“: Menge ändern, entfernen, freie Position oder Katalogartikel hinzufügen; Änderungen sind reine
Funktionen `kistePosition…()` in `aufbau-bearbeiten.ts`). **Kistenschilder und Kistenzettel aus dem Aufbau**
(Menü „Weitere Aktionen“ des Editors): `aufbau-kistenschilder.ts` leitet je **physischer Kiste** (`anzahl` Kopien,
auch in Wagen) ein `Kistenschild` beziehungsweise einen Laufzettel ab. Das Schild trägt den Inhalt der
Momentaufnahme, unten das Heimatlager und einen Rahmen in der **Farbe der Einheit, in der die Kiste steht**
(`abschnittFarbeHex()` in `zettel-pdf-definition.ts`). Beim Zettel ist „Auf / In“ die Einheit (ein Wagen
im Fahrzeug nennt das Fahrzeug) und das Farbband deren Farbe. Beide nutzen die Bausteine von
`kisten-pdf-definition.ts` (`baueSchilderDefinition()`, `baueKistenzettelAusInhalt()`); die Druckwege der
Stammdaten-Kisten bleiben unverändert. Der Name einer Kiste lässt sich im Aufbau ändern (Eingabefeld in der
Tabelle, `eintragAendern(…, { name })`); die Stammdaten bleiben unberührt, `kisteWeichtAb()` meldet danach den
Unterschied, „Übernehmen“ stellt den Stammdaten-Namen wieder her. `AufbauDruckDienst.kistenschilderDrucken()`/`kistenzettelDrucken()`
liefern `false`, wenn der Aufbau keine Kiste enthält.

**Packzettel enthalten immer den Soll-Inhalt der Kiste** (Abhakliste aus der Momentaufnahme im Aufbau, mit Menge, Einheit
und Bemerkung), damit sich die Kiste kontrollieren lässt. Eine Kiste ohne Inhalt druckt die Hinweiszeile „Kein
Soll-Inhalt hinterlegt“ (`KEIN_SOLL_INHALT`) statt eines leeren Streifens, im Editor steht „ohne Inhalt“ an der
Kistenzeile und die Prüfung meldet `kiste-ohne-inhalt` als Fehler; der Kistenzettel der Stammdaten verhält sich genauso. **Ausnahme Standard-Kiste:** Eine Kiste im Aufbau mit leerem Inhalt lässt sich im `EinheitDetail` als „Standard-Kiste“ kennzeichnen (`standardInhalt: true`, nur im Aufbau, nicht in den Stammdaten; `istStandardKiste()`). Sie gilt als gleichbleibend und bekannt bestückt: die Prüfung meldet kein `kiste-ohne-inhalt`, der Packzettel druckt `STANDARD_INHALT` statt `KEIN_SOLL_INHALT`, das Kistenschild bleibt unverändert. Das Feld ist optional (Altbestand gültig), der Worker speichert es nur als `true` und nur bei leerem Inhalt; der erste Inhalt hebt es auf. Worker (`einsatzplanung-aufbau-pruefung.ts`) und Frontend (`aufbau-pruefung.ts`) gemeinsam ändern. Eine Standard-Kiste kontrolliert auf dem Zettel nichts.

**Farbcodierung:** Jede Einheit trägt ihre **eigene Farbe** – auch ein Wagen im Fahrzeug (Farbwahl und Foto im
`EinheitDetail` für alle Einheiten; ein neuer Wagen im Fahrzeug startet in der Farbe des Fahrzeugs). Laufzettel,
Packzettel, Aushang und Kistenschild nehmen die Farbe der jeweiligen Einheit. Der Druck bildet je Fahrzeug **und** je
Wagen einen `DruckAbschnitt` (Reihenfolge wie die Aushänge, damit die Schildnummer auf dem Laufzettel stimmt).

**Druck des Aufbaus („Drucken“):** Außer Anweisungsseite und Laufzettelstreifen je Einheit enthält er (a) einen
**Packzettel je physischer Kiste** (`DruckInhalt.kistenzettel`, aus `kistenzettelAusAufbau()`; Abschnitt „Packzettel“
nach den Laufzetteln, eigene Zählung, ohne Schildnummer) und (b) einen **Aushang je Fahrzeug und je Wagen**, auch je
Wagen im Fahrzeug (`DruckInhalt.schilder`, `schilderVon()` in `aufbau-druck.ts`; A5-Schild mit Titel, Foto, eigener
Farbe und dem **Soll-Inhalt**: Kisten mit Anzahl, lose Artikel, Wagen – `sollInhaltZeilen()`).
Zuletzt folgen die **Kistenschilder** (ein A5-Schild je physischer Kiste, `DruckInhalt.kistenschilder`, aus
`schilderAusAufbau()`; `ZettelDruckDienst` hängt sie über `kistenschildAbschnitt()` aus `kisten-pdf-definition.ts` an,
weil `zettel-pdf-definition.ts` sie sonst zyklisch importieren müsste). Reihenfolge im PDF: Anweisungen, Laufzettel je
Fahrzeug und Wagen, Packzettel je Kiste, Aushang je Fahrzeug und Wagen, Kistenschilder. Fehlt `schilder`, bleibt es bei der Zettelliste je Abschnitt (`schildInhaltZeilen()`); die Zeilenanordnung teilen
beide über `schildSpalten()`.

Die Seite des Aufbau-Editors zeigt die **Packliste** (`AufbauBaum`) als vollständigen Baum bis zur Kistenebene
(Fahrzeug → Kisten und Wagen → Kisten; ein Klick auf eine Kiste wählt ihre Einheit, lose Artikel stehen nicht im
Baum). Der Baum erlaubt **Drag and drop** am Griff (CDK `cdkDropList`, `AufbauBaum.verschoben` meldet Quelle und die
Zeile davor als Anker, die Änderung ist die reine Funktion `verschiebeImBaum()`): eine Kiste wandert in die Einheit des
Ankers (auch zwischen Fahrzeug und Wagen), ein Wagen in ein anderes Fahrzeug (nie in einen freien Wagen), ein Fahrzeug
oder freier Wagen ändert seinen Platz auf oberster Ebene und nimmt seinen Inhalt mit; unzulässige Ziele ändern nichts.
Ein **freier Wagen** lässt sich durch **seitliches Ziehen nach rechts** (mehr als 32 px, `EINRUECKEN_PX`) als Wagen in das
Fahrzeug des Ankers einrücken, ein Wagen im Fahrzeug durch Ziehen **nach links** zum freien Wagen herausnehmen
(`ebene: 'tiefer' | 'hoeher'` an `verschiebeImBaum()`; das geht auch ohne Platzwechsel). Am Griff bewusst nur ein
natives `title`, kein `matTooltip`: dessen Fläche deckte beim Ziehen die nächsten Griffe ab.
**Tastatur:** Alt+Pfeil hoch/runter verschiebt die fokussierte Zeile um einen Platz (ein Fahrzeug oder freier Wagen um eine
ganze Gruppe), Alt+Pfeil rechts/links rückt einen Wagen ein oder nimmt ihn heraus (`AufbauBaum.taste()`, hinterlegt über
`aria-keyshortcuts` und `aria-describedby`; Ziehen und Tastatur laufen über denselben Ausgang `verschoben`). **Prüfung, Reihenfolge am Aushang und allgemeine Anweisungen** stehen in einer einklappbaren Seitenleiste
(`pruefungOffen`, standardmäßig zu, Knopf mit Zähler der Hinweise; mobil unter dem Inhalt).

Die Materialverwaltung (`src/app/material/`, `worker/src/material.ts`) prüft den Bestand von
Behältern – zunächst ausschließlich als **Fahrzeugcheck**; das Modul ist für spätere Punkte
offen angelegt, aber nicht dafür gebaut, jede Materialfrage aufzunehmen. Konzept und
Begründungen stehen in `docs/konzept-material.md`. Die Tabellen liegen bewusst in
`FAHRZEUGE_DB` (`worker/migrations/fahrzeuge/0010_material.sql`) und **nicht** in einer eigenen
Datenbank: ein Behälter hängt an genau einem `fahrzeuge.id`, die Freigabeberechtigung eines
Checks ergibt sich aus `fahrzeuge.gruppe`, und die Behälterübersicht braucht in einem Aufruf
Behälter samt Fahrzeugangaben – zwei Datenbanken kosteten den Fremdschlüssel und verdoppelten
jede Abfrage. Präzedenzfall ist `systemkonfiguration` in `BENUTZER_DB`. Kein neues
`[[d1_databases]]`-Binding.

Eine **Prüfvorlage** (`pruefvorlagen`) führt Fächer und Artikel als JSON in der Spalte
`inhalt`, eine Zeile je Vorlage mit eigener `version` – dasselbe Muster wie `angebote` mit
seinen Schichten. Startbestand ist die NFR-EE-Liste (11 Fächer, 125 Artikel, feste Ids), als
ein `INSERT` in der Migration; eine zweite Vorlage braucht keine Migration, sondern
`POST /api/material/vorlagen`. Vorlagen sind vollständig in der Oberfläche pflegbar. Welche
Artikel `verfallsdatumPflicht` tragen, folgt einer mit dem Betreiber abgestimmten Regel:
markiert ist, was ein aufgedrucktes Verfalls- oder Haltbarkeitsdatum trägt und verbraucht
wird – steriles Einmalmaterial, Flüssigkeiten und Chemikalien, unsteriles Verbrauchsmaterial
mit Haltbarkeitsangabe; nicht markiert sind Geräte und Mehrweginstrumente, Textilien ohne
Sterilverpackung, Papier, Behälter und Schienenmaterial. Das sind 83 der 125 Artikel; die
Regel samt ihrer vier Grenzfälle steht im Kommentar über dem `INSERT` der Migration und ist
dort gemeinsam zu ändern. Eine Markierung erzwingt keine Eingabe – ein nicht erfasstes Feld
bleibt `null`, und der Check lässt sich trotzdem abschließen.

Ein **Behälter** (`behaelter`) ist ein physisches Einzelstück mit eigener Identität: ein GW SAN
trägt zehn Notfallrucksäcke, jeder KTW-B einen; jeder wird einzeln geprüft. Ein Check prüft
genau einen Behälter.

Ein **Check** (`materialchecks`) ist eine Zeile mit `positionen` als JSON, nicht eine Zeile je
Position: ein Check hat gut hundert Positionen, und eine Zeile je Position wäre ein
Schreibvorgang je Position gegen das Tageskontingent. Zulässig ist das, weil ein
abgeschlossener Check eine **unveränderliche Momentaufnahme** ist – es gibt kein Bearbeiten
einzelner Positionen und keine Auswertung quer über Positionen verschiedener Checks. Für die
Listen stehen die Kennzahlen zusätzlich als eigene Spalten (`positionen_gesamt`,
`positionen_geprueft`, `fehlmengen`, `unbrauchbar`, `abgelaufen`), damit die Übersicht kein
JSON parsen muss; sie setzt ausschließlich der Worker über `zaehleKennzahlen()`. Wie eine
Angebotsposition trägt jede Checkposition ihre **eigene Momentaufnahme** von Bezeichnung,
Sollmenge, Einheit und Herkunft; `vorlage_id`/`vorlage_version` verweisen nur zur
Nachverfolgung. Ein späteres Umbenennen oder Löschen eines Vorlagenartikels kann damit keinen
gespeicherten Check beschädigen. `pruefePositionen()` in `worker/src/material-check.ts` prüft
jede eingereichte Position gegen die **gespeicherte** Vorlage; unbekannte Artikel-Ids werden
abgelehnt, und Bezeichnung, Sollmenge, Einheit und Herkunft kommen aus der Vorlage, nie aus dem
Anfragekörper. `erfasstVon`, `erfasstAm`, `geprueftAm` (Berliner Kalendertag) und `quelle` setzt
ausschließlich der Worker.

Die reine Statuslogik steht **zweimal**: `worker/src/material-check.ts` und
`src/app/material/services/check-status.ts` (`verfallsdatumStatus()`, `WARNFRIST_TAGE = 90`,
Monatsende als Stichtag). Das ist dieselbe bewusste Verdopplung wie beim Kilometerbericht und
aus demselben Grund unvermeidbar: die Rückmeldung beim Ausfüllen darf keinen Serveraufruf
kosten. Beide Fassungen sind gemeinsam zu ändern. Die **Berichtslogik** dagegen steht nur
serverseitig (`worker/src/material-bericht.ts`, Arten `bestellschein`, `maengel-land`,
`maengel-seg`, Land-Block vor SEG-Block, Fußzeile aus `pruefvorlagen.grundlage`); die Vorschau
holt denselben Text über den Berichtsendpunkt, statt ihn ein zweites Mal zu berechnen. Das ist
eine bewusste Abweichung vom ursprünglichen Plan, der ein Frontend-Gegenstück vorsah.

Der **Zwischenstand** eines laufenden Checks liegt zweifach. Automatisch und entprellt auf
dem Gerät (`localStorage`, siehe oben), und auf ausdrücklichen Knopfdruck zusätzlich in
`check_entwuerfe` – nur so lässt sich ein Check auf einem anderen Gerät fortsetzen. Der
zusammengesetzte Schlüssel aus `behaelter_id` und `inhaber` sorgt dafür, dass jedes
Speichern ein `INSERT … ON CONFLICT DO UPDATE` ist und niemand beliebig viele Zeilen anlegen
kann; `inhaber` ist ausschließlich die geprüfte E-Mail, ein fremder Stand ist über keinen
Weg lesbar. Gelesen wird der Stand **nicht** über einen eigenen Endpunkt, sondern als Feld
des Prüfauftrags – ein zweiter Abruf wäre eine weitere Worker-Anfrage für Daten, die immer
zusammen gebraucht werden; `PUT` und `DELETE` gibt es, `GET` bewusst nicht. Geprüft wird der
Entwurf mit `pruefeEntwurf()` (`material-check.ts`), das absichtlich laxer ist als
`pruefePositionen()`: ein Entwurf ist unfertig, Vollständigkeit darf er nicht verlangen –
streng bleibt, dass jede Artikel-Id in der Vorlage vorkommt. Beim Abschließen eines Checks
räumt der Worker den eigenen Entwurf in derselben `db.batch()`-Folge weg. Auf der
öffentlichen Checkseite gibt es diesen Weg **nicht**: dort wäre `inhaber` leer, der
Zwischenstand also je Behälter geteilt und für jeden Scan des Aufklebers les- und
überschreibbar; dazu käme ein weiteres Muster im Access-Bypass und ein unangemeldeter
Schreibzugriff, der keine Einreichung ist.

Am Handy zeigt eine Checkposition Menge und Meldeknopf erst nach dem Aufklappen oder bei einer Abweichung
(`zeigtSteller`). „Rest vollständig (n)“ je Fach hakt nur noch Offenes ab, lässt erfasste Abweichungen und
Verfallsdaten unverändert und lässt sich zurücknehmen (`offeneArtikel()`, `mitGeprueft()` in `check-status.ts`);
angemeldete und öffentliche Seite verhalten sich gleich.

Der **öffentliche Check** (`/c/<TOKEN>`, `worker/src/oeffentlicher-check.ts`) ist der zweite
Weg am Zugangsschutz vorbei und folgt der öffentlichen Kilometermeldung Zug um Zug: eigenes
unerratbares Zufallstoken je Behälter (`behaelter.check_token`, Geheimnis – nie in einer
Behälterantwort, nie in einem Log, nie in einem Fehlertext, auslesbar allein über die
Prüfcode-Endpunkte), byteweise gleiche 404 `CHECK_UNBEKANNT` für ungültiges, unbekanntes und
gelöschtes Token, behälterbezogene statt IP-bezogene Mengenbremsen
(`MAX_OFFENE_JE_BEHAELTER = 3`, `WIEDERHOLFENSTER_MS = 300_000`). Die Seite gibt nur
Behälterbezeichnung, Fahrzeugbezeichnung und Funkrufname preis – keine UUID, keinen früheren
Check, kein Kennzeichen, keine E-Mail-Adresse. Die Körpergrenze liegt bei 256 KB statt der
2 KB der Kilometermeldung; das ist der eine Punkt, an dem der öffentliche Weg mehr zulässt, und
wird dadurch aufgewogen, dass der Inhalt gegen die gespeicherte Vorlage geprüft wird, bevor
irgendetwas geschrieben wird. Die Seite läuft im **bestehenden** Build-Ziel `oeffentlich` mit:
`OEFFENTLICHE_DATEIEN` und damit die gefährlichste Stelle bleiben unangetastet, Preis ist, dass
die Kilometerseite den Checkcode mitlädt. Die fünf Muster stehen gemeinsam in
`OEFFENTLICHE_MUSTER`; `istOeffentlicherPfad()` prüft sie exakt verankert, weiterhin ohne
Präfixabgleich.

Eine öffentliche Meldung wird nie von selbst ein Check. Sie liegt in `check_einreichungen` und
wird erst durch **Freigabe** zum Eintrag in `materialchecks` – aus demselben Grund wie bei den
Ablesungen: in `materialchecks` steht ausschließlich, was als geprüfter Stand gilt. Nach der
Freigabe nennt `erfasst_von` die geprüfte E-Mail der **freigebenden** Person, der selbst
angegebene Name steht daneben in `gemeldet_von_name`. `quelle = 'oeffentlich'` entsteht
ausschließlich intern bei der Freigabe und ist über `POST …/checks` nicht einreichbar. Die
Rollenprüfung ist dieselbe wie bei den Ablesungen (`worker/src/rollen.ts`, `pruefeFreigabeRecht`);
`GET /api/material/einreichungen` ist serverseitig auf die eigenen Freigabegruppen gefiltert und
liefert ohne Rolle eine leere Liste. Freigegeben wird über **eine** Sammelanfrage
(`POST /api/material/einreichungen/freigabe`, höchstens 50 Einträge): sie antwortet mit 200 und
einem Ergebnis **je Eintrag** (`freigegeben`, `nicht-erlaubt`, `nicht-gefunden`,
`nicht-offen`) statt die ganze Anfrage abzulehnen – ein einzelner Fehlschlag darf die
übrigen Freigaben nicht verwerfen. Die Freigabe selbst ist über
`WHERE id = ? AND status = 'offen'` gegen ein Rennen abgesichert.

Der Versand der Materialberichte liegt **ausschließlich im angemeldeten Bereich**; die
öffentliche Seite verschickt nichts. Die Standardwerte stehen in der Systemkonfiguration
(`materialBestellscheinEmpfaenger`, `materialMaengelLandEmpfaenger`,
`materialMaengelSegEmpfaenger`, `materialVersandweg`, `materialBetreff`) und sind die ersten
Schlüssel mit einer **Rollenschranke je Schlüssel**: `Beschreibung.erfordertRolle` nennt
`MATERIAL_ROLLEN = ['zugfuehrung', 'gruppenfuehrung-sanitaet']`. `PUT /api/systemkonfiguration`
nimmt seit dieser Änderung einen **Teilkörper** (fehlende Schlüssel bleiben unverändert),
schreibt nur tatsächlich geänderte Schlüssel und liest die Rolle nur dann, wenn ein
geschützter Schlüssel **geändert** wird; die Kilometer-Schlüssel ändern ihr Verhalten nicht.
Fehlende `BENUTZER_DB` sperrt zu. Diese Schranke ist so stark wie die Rollenvergabe, und
`PUT /api/benutzerverwaltung/<E-Mail>` steht weiterhin jeder geprüften Identität offen – kein
Grund, hier nicht zu prüfen, aber ehrlich zu benennen. Die **Organisationsstammdaten**
(`organisationLandesverband`, `organisationRegionalverband`, Reiter „Organisationsstammdaten“)
sind die zweite geschützte Gruppe mit `ORGANISATION_ROLLEN = ['zugfuehrung']`; Migration
`0019_ehrungsantrag.sql` legt den Startbestand „Nordrhein-Westfalen“/„Ostwestfalen“ an. Sie
stehen im Ehrungsantrag (siehe unten). Ebenfalls nur die Zugführung ändert `fuehrerscheinEmpfaenger`, `fuehrerscheinVersandweg` und
`fuehrerscheinBetreff` (`FUEHRERSCHEIN_ROLLEN`).

Der Mailversand (`worker/src/mail-versand.ts`) ist ein Vertrag mit zwei Adaptern:
`email-routing` über das `send_email`-Binding (in `wrangler.toml` bewusst auskommentiert,
weil es eine bestätigte Zieladresse in Cloudflare Email Routing voraussetzt) und `resend`
über einen **festen** HTTPS-Endpunkt. Keine konfigurierbare Ziel-URL – eine frei setzbare
Adresse wäre ein Weiterleitungspunkt für das Token. SMTP ist in Workers nicht möglich.
Upstream-Antworten werden nie weitergereicht: nur feste Codes, im Log nur Status
beziehungsweise Fehlername. Ein weiterer Anbieter ist ein weiterer Adapter, keine Änderung
an den Aufrufern.

Jede Fehlerursache hat einen **eigenen** festen Code, weil die Oberfläche vom
`WorkerClient` nur Status und `X-Stationwizard-Diagnose` zu sehen bekommt und den
Meldungstext des Workers verwirft — ohne eigenen Code wäre ein abgelaufenes Token ohne
Zugriff auf die Worker-Logs nicht von einem Netzwerkausfall zu unterscheiden:
`MAIL_VERSANDWEG_NICHT_EINGERICHTET` (503), `MAIL_VERSAND_ZEITLIMIT` (504),
`MAIL_VERSAND_NICHT_ERREICHBAR`, `MAIL_VERSAND_UMLEITUNG`,
`MAIL_VERSAND_ZUGANG_ABGELEHNT`, `MAIL_VERSAND_ABGELEHNT` und
`MAIL_VERSAND_FEHLGESCHLAGEN` (je 502, letzterer für Wege ohne HTTP-Antwort wie
`email-routing`). Die Zuordnung steht in `VERSANDFEHLER_ANTWORTEN` in `km-bericht.ts`.
Der Resend-Weg folgt demselben Muster wie EFS: eigener `AbortController`
statt `AbortSignal.timeout()` (nur so ist ein Zeitlimit von einem Verbindungsfehler zu
unterscheiden) und `redirect: 'manual'` mit `istUmleitung()` statt `redirect: 'error'` —
einer Weiterleitung wird weiterhin nicht gefolgt, sie ist aber keine ununterscheidbare
Transportstörung mehr. Ein Token, das nicht aus sichtbaren ASCII-Zeichen besteht, gilt als
Konfigurationsfehler und nicht als Anbieterproblem: es ließe `fetch()` schon beim Bauen der
Anfrage scheitern.

Der Kilometerstandsbericht (`worker/src/km-bericht.ts`) ist Fahrzeugfachlichkeit und liegt
deshalb neben `fahrzeuge.ts`; die Systemkonfiguration sagt nur, wohin er geht. Er ist
zugleich die einzige Quelle der Kilometerbilanzen im Fuhrpark-Dashboard: ein Aufruf für den
gesamten Fuhrpark statt einer Ablesungshistorie je Fahrzeug. Die Übersicht rechnet nichts
nach und lädt keine Ablesungen je Fahrzeug nach; `BerichtZeile.id` trägt dafür die
Fahrzeug-UUID. Er bildet
die Kennzahlen aus `src/app/fahrzeuge/services/kilometer-soll.ts` serverseitig nach
(Jahressoll, Jahresstartstand, „unvollständig"), damit Mail und Vorschau dieselben Zahlen
zeigen. Beide Fassungen sind gemeinsam zu ändern; `worker/tests/km-bericht.spec.ts`
spiegelt die Fälle der dortigen Tests. Der Stichtag ist ein Berliner Kalendertag, nie über
UTC gerechnet. Es gibt bewusst keinen Zeitplan und keinen Cron-Trigger: der Versand wird
ausschließlich von Hand in der Systemkonfiguration ausgelöst.

Die öffentliche Kilometermeldung (`oeffentlich/`, `worker/src/oeffentliche-erfassung.ts`)
ist der einzige Weg am Zugangsschutz vorbei. Sie kehrt die frühere Entscheidung „kein Token
im Code" bewusst um (siehe `docs/konzept-fahrzeuge.md`, Abschnitt 4 und 10): der öffentliche
QR-Code trägt ein unerratbares Zufallstoken je Fahrzeug, weil es ohne Access-Sitzung das
einzige Zugangsmerkmal ist. Für `/f/<UUID>` und `/f/<UUID>/km` gilt „kein Token" unverändert
weiter. Das Token (`erfassung_token`, Migration 0007) ist ein Geheimnis: es steht nie in
einer Fahrzeugantwort, nie in einem Log, nie in einem Fehlertext und nie im
Änderungsprotokoll; auslesbar ist es allein über die Erfassungslink-Endpunkte. Erneuern
macht alle gedruckten Aufkleber dieses Fahrzeugs ungültig — es gibt bewusst keine
Übergangsfrist mit zwei gültigen Token.

Die öffentliche Seite ist ein **zweites, sehr kleines Angular-Build-Ziel** (`angular.json`,
Projekt `oeffentlich`, `outputHashing: none`, ausgeliefert unter `/oeffentlich/`). Die
App-Hülle bleibt damit vollständig hinter Access; ein Bypass für die Hauptanwendung wäre
„alles außer `/api/*`" gewesen. Der Worker liefert unter `/oeffentlich/` nur eine **feste
Erlaubnisliste** aus und verwirft eine HTML-Antwort auf eine `.js`/`.css`-Anfrage, damit die
SPA-Rückfallebene niemals die geschützte Hülle nach außen gibt; `npm run test:spa` prüft die
Liste gegen das echte Build-Ergebnis. Kein Router und kein Link führt von dort in die App.
`inlineCritical` ist abgeschaltet, damit die Seite ohne `unsafe-inline` auskommt.

Die Seite gibt nur Bezeichnung, Funkrufname und Kennzeichen preis — keine UUID, keinen
Kilometerstand, keinen Verlauf, keine E-Mail-Adresse. Der letzte Stand fehlt bewusst: er
würde die Fahrzeugnutzung offenlegen und erlauben, die eigene Zahl passend zu wählen. Ein
Datumsfeld gibt es ebenfalls nicht; `abgelesen_am` setzt der Worker als Berliner
Kalendertag (`worker/src/kalender.ts`). Unbekanntes Token, formal ungültiges Token und
gelöschtes Fahrzeug beantwortet der Worker byteweise gleich (404
`MELDUNG_UNBEKANNT`) — kein Orakel. Weder Access noch die Ursprungsprüfung aus `index.ts`
laufen hier vor, beides erbringt das Modul selbst; die Mengenbremsen sind bewusst
fahrzeugbezogen und nicht IP-bezogen, weil eine IP-Speicherung eine neue personenbezogene
Verarbeitung ohne fachlichen Auftrag wäre.

Eine Meldung wird nie von selbst ein Kilometerstand. Sie liegt in
`ablesung_einreichungen` und wird erst durch eine Freigabe zur Ablesung. Deshalb liegt sie
in einer eigenen Tabelle und nicht mit einem Statusfeld in `ablesungen`: dort steht
ausschließlich, was als echter Stand gilt, und jede Kennzahl liest diese Tabelle
vollständig. Nach der Freigabe steht in `erfasst_von` die geprüfte E-Mail der
**freigebenden** Person — die Zusage „`erfasstVon` ist immer eine geprüfte Identität" bleibt
unangetastet —, der selbst angegebene Name daneben in `gemeldet_von_name`. Die `quelle`
`oeffentlich` entsteht ausschließlich intern bei der Freigabe und ist über
`POST /api/fahrzeuge/<UUID>/ablesungen` **nicht** einreichbar; sonst könnte jede angemeldete
Person eine Freigabe fingieren.

`worker/src/rollen.ts` ist die erste tatsächlich serverseitig durchgesetzte Rollenprüfung
des Projekts: freigeben darf `zugfuehrung` (alle Gruppen) oder `gruppenfuehrung-<gruppe>`
genau der Fahrzeuggruppe; `gruppenfuehrung-verpflegung` nie, weil dafür keine Fahrzeuge
vorgesehen sind. Rollen liegen in `BENUTZER_DB`, Fahrzeuge in `FAHRZEUGE_DB` — zwei
getrennte Datenbanken, also zwei Abfragen und der Vergleich in TypeScript. Fehlende
Konfiguration sperrt. Diese Prüfung ist allerdings nur so stark wie die Rollenvergabe, und
`PUT /api/benutzerverwaltung/<E-Mail>` steht weiterhin jeder geprüften Identität offen: wer
sich selbst `zugfuehrung` setzt, darf anschließend freigeben. Das ist die auffälligste
verbleibende Lücke und der nächste fällige Schritt, kein Grund, die Prüfung zu unterlassen.
Für alles andere — Rollenvergabe, Systemkonfiguration, Löschen einer Ablesung,
Verwaltungsbereich — gilt weiterhin „Rechte vorerst alle, Rollen später".

Der Verwaltungsbereich (`src/app/verwaltung/`, Route `/verwaltung`) hält nur den Einstieg in
administrative Aufgaben; die Fachlogik bleibt beim jeweiligen Fachmodul. Er kennt kein
Rollenmodell und ist kein Zugriffsschutz — das nicht anders dokumentieren. Der
CSV-Stammdatenimport (`src/app/fahrzeuge/services/fahrzeug-import.ts`, Seite unter
`src/app/fahrzeuge/pages/fahrzeug-import/`, CSV-Leser in `src/app/kern/text/csv.ts`) legt
Fahrzeuge ausschließlich über den bestehenden `POST /api/fahrzeuge` mit `If-None-Match: *`
an; keinen Massenschreibpfad und keinen Importendpunkt ergänzen. Pflichtspalten sind
`bezeichnung` und `kennzeichen`, als Prüftermin wird nur die HU übernommen.

Jedes Kennzeichen darf es nur einmal geben. Verbindlich ist der partielle eindeutige Index
aus `worker/migrations/fahrzeuge/0003_kennzeichen_eindeutig.sql` auf einer Vergleichsform
(Großschreibung ohne Leerzeichen, Bindestriche, Punkte); ein leeres Kennzeichen bleibt
mehrfach erlaubt. Der Worker prüft vorab und antwortet mit
`409 / FAHRZEUG_KENNZEICHEN_VERGEBEN`, übersetzt aber auch eine Indexverletzung aus einem
Rennen in dieselbe Antwort — die Vorabprüfung nicht als alleinigen Schutz behandeln. Die
Vergleichsform steht an drei Stellen und wird nur gemeinsam geändert: Migration,
`kennzeichenVergeben()` in `worker/src/fahrzeuge-stammdaten.ts` und
`src/app/fahrzeuge/services/kennzeichen.ts`. `InMemoryFahrzeugStorage` und
`FakeFahrzeugeDb` bilden die Regel nach; das so erhalten. Die Fachschicht sieht
`KennzeichenVergebenFehler`, nicht `FahrzeugKonfliktFehler` — erneutes Laden hilft hier
nicht (siehe `docs/konzept-fahrzeuge.md`, Abschnitt „Verwaltungsbereich und
Stammdatenimport").

EFS verwendet ausschließlich die drei bekannten Aktionen. Der Worker ergänzt serverseitig
`apikey`, `version=2` und `action` als Formulardaten. Ziel aus
`HIORGSERVER_BASE_URL`, Token aus `HIORGSERVER_EFS_API_TOKEN`. Neue Aktionen benötigen
zuerst einen Nachweis durch die echte API und deren offizielle Dokumentation. Es gibt
keinen Nextcloud-/WebDAV-Weg mehr; `/api/nextcloud/*` antwortet wie jede unbekannte API
mit JSON-404.

Die HiOrg-Server-API (`worker/src/hiorg-api.ts` als Verteiler, dazu `hiorg-oauth.ts`,
`hiorg-upstream.ts`, `hiorg-tokenablage.ts`, `hiorg-personal-felder.ts`) ist ein zweiter, von EFS unabhängiger
Weg: OAuth2 Authorization Code mit `HIORG_SERVER_CLIENTID`/`HIORG_SERVER_CLIENTSECRET`, je
Access-Identität ein eigenes HiOrg-Konto, Token nur AES-GCM-verschlüsselt in
`hiorg_verbindungen` (`BENUTZER_DB`). Redirect-URI ist standardmäßig der Access-Callback
der Team-Domain, damit die Anwendungsdomain HiOrg gegenüber ungenannt bleibt: Access reicht
IdP-Token nie an Anwendungen weiter, deshalb kopiert die Person die Adresse der
Access-Fehlerseite in die App (`POST /api/hiorg/verbindung/code`, `state`-Prüfung gegen
das HttpOnly-Cookie). `HIORG_SERVER_REDIRECT_URI = <Origin>/hiorg/rueckruf` schaltet auf
den automatischen Rückruf; andere Adressen gelten als nicht eingerichtet. Verbinden über
den gemeinsamen Baustein `kern/hiorg/hiorg-verbinden/`. Nur Scope
`openid personal:read`, feste Ziele, feste Feldauswahl ohne Anschrift, Geburtsdaten,
Bankverbindung, Ernährung, Allergien, Bemerkungen, Rechte oder benutzerdefinierte Felder.
Die Fahrerlaubnis (`attributes.fahrerlaubnis`: `klassen`, `beschraenkung`,
`fuehrerscheinnummer`, `fuehrerscheindatum`) ist die eine bewusste Ausnahme von „keine
Führerscheindaten" – belegt durch die offizielle Feldbeschreibung der Personal-Ressource
(`filterePersonal()`/`HiorgFahrerlaubnis` in `hiorg-personal-felder.ts`) – und verlässt den Worker
ausschließlich für die Führerscheinliste
(`src/app/personal/pages/fuehrerscheinliste/`). Die zweite, ebenso eng gefasste Ausnahme sind
**Anschrift und Geburtsdatum für den Ehrungsantrag**: `GET /api/hiorg/personal/<Id>/antragsdaten`
(`antragsdatenAusPersonal()` in `hiorg-personal-felder.ts`, vom Betreiber beauftragt, Feldnamen `adresse`,
`plz`, `ort`, `gebdat`, `anrede` aus der offiziellen Beispielantwort der Personal-Ressource) liest
denselben belegten Personalabruf, gibt aber nur diese fünf Felder genau **einer** Person heraus –
nie in der allgemeinen Personalliste, nie gespeichert, abgerufen erst beim Erstellen eines
Antrags. Die Person wird im Client über `personSchluessel()` der HiOrg-Id zugeordnet; bei
doppeltem Namen gibt es keine Zuordnung und die Felder bleiben leer. `?ziel=` an `/hiorg/verbinden` wählt nur
aus der festen Liste `einsatz`/`personal` das Rückkehrmodul. Gemeinsamer Client unter
`kern/hiorg/hiorg-personal.service.ts`; das Modul Personal (`src/app/personal/`, Route
`/personal`) zeigt die HiOrg-Personaldaten nur an und speichert sie nie – die einzige
Ausnahme ist die unten beschriebene Word-Vorlage, die selbst keine Personaldaten enthält.
Qualifikationsbezeichnungen laufen über dasselbe übernommene EFS-Mapping
(`einsatz/services/qualifikation-zuordnung.ts`); die frei benannten HiOrg-Listen werden
nicht als Hierarchie gedeutet. Weitere Endpunkte oder Scopes erst nach Nachweis gegen die
echte API.

Die Führerscheinliste füllt beim Herunterladen eine im Verwaltungsbereich hinterlegte
Word-Vorlage (`.docx`) mit Name, ausstellender Behörde, Führerscheindatum und -nummer je Person –
`src/app/personal/services/fuehrerschein-dokument.ts` – statt eines eigenen CSV-Formats.
Nur diese vier Spalten werden befüllt; die übrigen (Fahrgastbeförderung,
Prüfung, Unterschrift) bleiben für die Eintragung von Hand, wie der Bearbeitungshinweis der
Vorlage es vorsieht. Die Vorlage trägt `w:documentProtection w:edit="forms"`: Word lässt
Menschen darin nur die vorhandenen Formularfelder ausfüllen. Diese Sperre wirkt
ausschließlich in Words eigener Bearbeitungsoberfläche, nie auf die zugrunde liegende
ZIP/XML-Struktur – das Füllen selbst ersetzt gezielt den Ergebnislauf jedes betroffenen
Legacy-Formularfelds (`w:ffData`/`FORMTEXT`, Text zwischen `fldCharType="separate"` und
`fldCharType="end"`) durch einen neuen Lauf mit dem echten Wert; das Feld bleibt danach ein
Feld, in geöffnetem Word weiterhin ausfüllbar. Das Füllen läuft bewusst im Browser
(`kern/dateien/zip.ts`, ein eigener minimaler ZIP-Lese-/Schreibzugriff ohne Bibliothek wie
`kern/text/csv.ts` – Lesen über `DecompressionStream('deflate-raw')`, Schreiben
ausschließlich unkomprimiert), nicht im Worker: der Worker verwahrt die Vorlage nur binär,
ohne sie je zu lesen. Aufgenommen werden nur Personen mit erfasster Führerscheinnummer –
für alle anderen gäbe es nichts einzutragen.

Die **ausstellende Behörde** liefert HiOrg nicht. Sie liegt je HiOrg-Id in `fuehrerschein_angaben` (`BENUTZER_DB`,
Migration `0032`, `worker/src/fuehrerschein-angaben.ts`, Konzept `docs/konzept-fuehrerscheinkontrolle.md`) – ohne Name,
Nummer oder Ausstellungsdatum des Führerscheins und ohne Version (idempotenter Einzelwert). Weitere Zusatzangaben werden eine eigene
Spalte, keine frei benannten Felder; das Löschen mit `null` entfernt die Zeile nur, wenn auch keine Prüfung erfasst ist. Erfasst wird sie auf der
Führerscheinliste (`BehoerdeFeld`, Speichern beim Verlassen des Feldes) nur bei Personen mit Führerscheinnummer. Die
Ortsspalte der Vorlage ist kein Formularfeld, deshalb ergänzt `zellenTextErgaenzen()` dort einen Textlauf; ohne Angabe
bleibt sie frei.

**Erfasste Prüfungen** (Konzept ebd., Abschnitt „Erfasste Prüfungen“, Migration `0034`): Beim Scannen erfasst die Seite je HiOrg-Id Zeitpunkt
und Person der letzten Prüfung (`FuehrerscheinPruefungenStore`); beides setzt der Worker, am selben Berliner Tag zählt die erste. Automatisch nur
bei sicherer Nummer ohne abweichendes Ausstellungsdatum (`NummerScanner.sicherErkannt`), sonst per Knopf. Die Prüfung davor bleibt allein für „Rückgängig“
(nur am selben Tag) erhalten, eine Historie gibt es nicht. Die Spalte „Letzte Dokumentation (HiOrg-Server)“ liest `hiorg-ueberpruefungen.ts` blockweise
(30 Ids, Blöcke nacheinander); die HiOrg-Antwort enthält auch ärztliche Untersuchungen, deshalb verlässt nur das eine Datum den Worker. Scope und
Bezeichnung sind nicht gegen die echte API belegt; ein 401/403 trennt die Verbindung dort bewusst nicht. Die Kontrollliste per E-Mail
(`fuehrerschein-liste-versand.ts`) enthält nie Führerscheinnummern, ihr Empfänger steht nur in der Systemkonfiguration. Die Unterschrift bleibt auf dem Papier.

„Führerscheine scannen“ (`NummerScanner`) liest die Nummer mit `tesseract.js` im Browser und zeigt die passende Person. Danach vergleicht er das
Ausstellungsdatum (Feld 4a) mit HiOrg (`ausstellungsdatum-lesen.ts`; nur Anzeige, nichts wird gespeichert; eine Abweichung erst nach zwei gleichen Lesungen). Fehlt die ausstellende
Behörde, liest er auch Feld 4c und schlägt sie vor, gespeichert wird erst mit „Übernehmen und weiter“ (nur bei sicherem Nummerntreffer im selben Bild, zwei gleiche Lesungen, nie über einen erfassten Wert). Programm
und Sprachdaten liefert die App selbst unter `/texterkennung/` aus (`angular.json`), nie ein Fremdserver; Bilder verlassen das
Gerät nicht und werden nicht gespeichert.

Die Vorlage selbst liegt als einzelne, versionierte Zeile (feste `id`) in
`fuehrerschein_vorlage` (`BENUTZER_DB`, Migration 0012) –
`worker/src/fuehrerschein-vorlage.ts`, `GET`/`PUT /api/personal/fuehrerschein-vorlage` für
Metadaten bzw. Ersetzen (`If-Match`/`If-None-Match` wie bei der Excel-Arbeitsmappe),
`GET …/datei` für den Rohinhalt. Ersetzen läuft für **alle Dokumentvorlagen auf einer Seite**
(`/verwaltung/dokumentvorlagen`, `src/app/verwaltung/pages/dokumentvorlagen/`; die früheren
Einzelseiten leiten um), mit Rückfrage vor dem Überschreiben einer bestehenden Vorlage. Den Stand
aller Vorlagen liefert `GET /api/vorlagen` (`worker/src/vorlagen-uebersicht.ts`). Eine neue Vorlage
ist ein Eintrag in `src/app/verwaltung/vorlagen-arten.ts` und in `vorlagen-uebersicht.ts`, keine
eigene Seite; Rollenvergabe fehlt auch hier – dieselbe
Übergangslösung „Rechte vorerst alle, Rollen später". `leseBegrenzt()`/`istZip()`
stehen gemeinsam in `worker/src/binaer-lesen.ts`, damit der Upload nicht dieselbe
Größenprüfung ein zweites Mal bekommt.

Die **Teilnehmendenliste** (`/personal/teilnehmendenliste`, `src/app/personal/pages/teilnehmendenliste/`) erzeugt aus dem
HiOrg-Personal die Teilnehmendenliste oder den **Alarmierungsnachweis** (dasselbe Formular mit einer
Zeitspalte; deren Überschrift, derzeit „Eintreffzeit“, und der Titel im Dokument kommen aus dem hinterlegten Formular). Auswahl und Seitenaufteilung stehen in `teilnehmendenliste.ts`: „OV
Bielefeld“ ist vorausgewählt, weitere Gruppen **erweitern** die Liste, „EFD Einsatzleiter“ und „Heda Schnittstelle“ stehen
nie darauf, ohne Gruppe ist der Export gesperrt. Seite 1 trägt Kopfblock und 16 Zeilen, Folgeseiten nur die Tabelle mit 19;
zum Schluss folgt immer eine leere Seite, „Nr.“ zählt auch über freie Zeilen weiter. Kopfdaten, Auswahl und abgewählte
Personen werden nicht gespeichert. Das PDF entsteht immer, die Word-Datei auf Wunsch, beide im Browser aus denselben Seiten.
Die Word-Formulare liegen in `teilnehmendenliste_vorlagen` (`BENUTZER_DB`, Migration `0033`), nicht im Repository: ihre
Fußzeile nennt die freigebende Person. Das PDF ist ein Nachbau der Revision 3.2 (`teilnehmendenliste-pdf-definition.ts`)
und übernimmt Titel, Freigabe, Geltungsbereich und Revision aus dem hinterlegten Formular; ein geändertes Formularlayout
muss dort nachgezogen werden. Gemeinsame Word-Hilfen: `kern/dateien/word-formular.ts`.

Die Hauptnavigation (Sidenav in `app.html`, Daten `NAVIGATION` in `app.ts`) ist ein `mat-tree`: „Personal“ klappt
auf und führt als eigene Seiten zu Übersicht (`/personal`, nur exakt aktiv), Führerscheine und Ehrungsmanager;
beim Besuch einer Personal-Seite ist der Zweig aufgeklappt.

Der **Ehrungsmanager** (Seitentitel und Menüknopf; früher „Ehrungen 2026“, `src/app/personal/pages/ehrungen/`, `worker/src/ehrungen.ts`, Route
`/personal/ehrungen`) bilden die Arbeitstabelle „Ehrungen 2026“ nach: Leistungsabzeichen
(Bronze/Silber/Gold), Jubiläumszeichen (25/40/50/60 Jahre) und Ehrenzeichen („Ehrenzeichen“,
„am Bande“, „Ehrennadel am Band des Johanniterordens“). Eine Zeile je Person in
`ehrungen_personen` (`BENUTZER_DB`, Migration `0014_ehrungen.sql`) mit eigener Version. Gespeichert
wird nur, was erfasst oder importiert ist: Stunden (Import `stunden` und manueller Nachtrag `stunden_manuell`, Migration `0015`; für **alle** Berechnungen zählt die größere der beiden Zahlen, `wirksameStunden()` in Worker und Client gemeinsam ändern; die Seite zeigt beide mit Symbol und Tooltip), zu jedem manuellen Nachtrag gehört zwingend ein **Stand** (Jahr, `stunden_manuell_stand`, Migration `0016`; der Worker lehnt einen Nachtrag ohne Stand mit 400 ab, die Seite sperrt „Speichern“, solange er fehlt; das Protokoll hält den Stand des neuen Werts fest, auch eine reine Änderung des Stands erzeugt einen Eintrag), Eintrittsdatum, „Besondere Verdienste“ und die
bereits erhaltenen Auszeichnungen mit dem **Jahr der Vergabe** (JSON-Objekt Schlüssel → Jahr oder
`null` für „erhalten, Jahr unbekannt“; feste Schlüsselliste in `ehrungen-gemeinsam.ts` (Worker) **und**
`ehrungen-regeln.ts`; ein Jahr wird beim Anhaken bewusst nicht vorbelegt, ein fehlendes ist
markiert und filterbar; die früher gespeicherte Liste ohne Jahre wird als `null`-Jahre gelesen). Was zu vergeben ist, wird im Client berechnet (`ehrungen-regeln.ts`) und nie
gespeichert: Leistungsabzeichen nach Stunden (> 1000/2000/4000), Jubiläum nach Mitgliedsjahren
(laufendes Jahr minus Eintrittsjahr, ab 25/40/50/60, höchstes erreichtes), Ehrenzeichen nur bei
„Besondere Verdienste“ und Eintrittsdatum (Ehrenzeichen ab 4, am Bande ab 6 Dienstjahren, Ehrennadel
12 Jahre nach Verleihung des Ehrenzeichens am Bande – dessen Vergabejahr muss erfasst sein, sonst
bleibt die Ehrennadel unerreicht; so vom Betreiber vorgegeben, die Arbeitstabelle rechnete noch
anders). Die Schwellen der Leistungsabzeichen stammen aus der Arbeitstabelle. „Fällig“ heißt: die erfüllte Stufe ist
noch nicht angehakt. **Staffelung**: Leistungsabzeichen (Bronze → Silber → Gold) und Ehrenzeichen (Ehrenzeichen → am Bande → Ehrennadel) werden nur der Reihe nach vergeben; die Seite sperrt die Chips einer höheren Stufe, solange die Vorstufe fehlt (`stufeGesperrt()` in `ehrungen-regeln.ts`), „Zu vergeben“ und der Export „Zu Ehrende“ nennen die nächste vergebbare Stufe (`Anspruch.naechste`), und eine Warnung (`staffelHinweise()`/`warnungen()`) erscheint, wenn der Anspruch weiter reicht („Anspruch bis Silber, aber zuerst Bronze vergeben“) oder Erhaltenes ohne Vorstufe erfasst ist. Der Excel-Export enthält in beiden Exporten eine Spalte „Hinweis“ (im Export „Zu Ehrende“ dazu „Anspruch bis“) und ein Blatt „Warnungen“. Nur clientseitig: der Worker erzwingt die Staffel nicht (Altbestand bleibt speicherbar); Jubiläumszeichen und -uhr sind keine Staffel. Die **Jubiläumsuhr** (30/40/50 Jahre ununterbrochene aktive Tätigkeit, Schlüssel `uhr-30/40/50`, ab
erreicht, höchste Stufe) wird wie das Jubiläumszeichen aus dem Eintrittsdatum berechnet; Unterbrechungen
der Tätigkeit sind nicht erfasst und werden nicht geprüft. Erfasst wird nur „Jubiläumsuhr“ plus Stufe;
ob Damen- oder Herrenuhr, ermittelt allein der Export „Zu Ehrende“ aus der HiOrg-Anrede
(`attributes.anrede`, in `filterePersonal()` als kurzer Text durchgereicht, nie gespeichert;
`uhrArtAusAnrede()` erkennt nur Frau/Herr und gleichbedeutende Kürzel – die tatsächlichen HiOrg-Werte sind
nicht belegt, alles Unklare bleibt in der Liste „(Damen/Herren offen)“). Ein Symbol vor jeder Zeile gleicht das höchste angehakte Leistungsabzeichen mit
dem Anspruch aus den Stunden ab (`leistungAbgleich()`: Haken bei Übereinstimmung, Warnung bei
fehlendem oder zu viel angehaktem Abzeichen); Jubiläum und Ehrenzeichen gehen nicht in dieses
Symbol ein. Jede Änderung einer Stundenzahl – Import (auch die Erstanlage) und manueller Nachtrag – schreibt der Worker
in `ehrungen_aenderungen` (Zeitpunkt und Benutzer aus der geprüften Anmeldung, nie aus dem Anfragekörper; Name
und Person bleiben im Protokoll, auch wenn die Person entfernt wird; in derselben `db.batch()` wie die
Änderung, mit der Version nach dem Schreiben als Bedingung, damit ein verlorenes Rennen keinen Eintrag erzeugt;
unveränderte Zahlen erzeugen keinen Eintrag). Lesen über `GET …/<UUID>/aenderungen`, Anzeige im Dialog der
Zeile. Eintrittsdatum, Häkchen und Verdienste werden nicht protokolliert. Der Stundenimport (`POST …/import`, ein Aufruf für den ganzen Text) gleicht
über Nachname und Vorname ab (`personSchluessel()`, Vergleichsform in Worker, Client und
Migration gemeinsam ändern), legt neue Personen an, aktualisiert vorhandene nur mit der
bekannten Version (sonst Ergebnis `konflikt`) und schreibt nichts, wenn sich nichts ändert. Die
Seite (Material: Tabelle mit Sortierung – Standard Stunden absteigend –, Chips in den Farben
Bronze/Silber/Gold aus den `--abzeichen-*`-Tokens, Datumsauswahl, Suche, Filter nach Auszeichnung
und Status Alle/Erhalten/Fällig/Jahr fehlt, Vollbild über die Fullscreen-API mit Rückfall auf eine
Vollbild-Fläche; seitenweise Anzeige mit `mat-paginator` und stabile Zeilenobjekte mit `trackBy`,
weil sonst jede Änderung alle Zeilen neu aufbaut) schreibt Häkchen gesammelt über „Speichern“, ein `PUT` je tatsächlich geänderter Person.
Der Eintrittsdatum-Abgleich mit HiOrg nutzt `mitglied_seit` aus der Personal-Antwort
(`leseMitgliedSeit()` in `hiorg-personal-felder.ts`, nur als `mitgliedSeit` im Format `JJJJ-MM-TT`; ein
unlesbarer Wert verwirft die Antwort nicht). Der Feldname wurde vom Betreiber genannt und ist
**nicht** gegen die offizielle HiOrg-Feldbeschreibung oder die echte API belegt. Die Seite **Offene Ehrungen** (`/personal/offene-ehrungen`, `src/app/personal/pages/offene-ehrungen/`, Menüpunkt unter Personal) ersetzt den früheren Excel-Knopf „Zu Ehrende“ im Ehrungsmanager: sie zeigt dieselbe Liste (`zuEhrende()`, aus dem **gespeicherten** Stand, nicht aus ungesicherten Änderungen) mit den Haken „Abgestimmt OB“ (mit dem Ortsbeauftragten abgestimmt) und „Beantragt“, die sofort je Klick gespeichert werden (`ehrungen_vorgaenge` in `BENUTZER_DB`, Migration `0017`; Schlüssel Person + Auszeichnung). Die Haken sind unabhängige, idempotente Werte: jede Anfrage setzt nur das genannte Feld, deshalb gibt es bewusst keine Version und kein `If-Match`. Zeitpunkt und Benutzer setzt der Worker; beim Entfernen einer Person räumt er die Haken weg. Was offen ist, wird weiterhin nie gespeichert – erscheint eine Auszeichnung als erhalten, verschwindet sie aus der Liste (ihre Zeile bleibt unbeachtet liegen). Je Person (nicht je Auszeichnung) wählt die Seite den **Zuständigen OV** (`bielefeld`, `werther`; feste Liste `OV_SCHLUESSEL` in Worker und Client gemeinsam ändern; Tabelle `ehrungen_zustaendigkeit`, Migration `0018`, ohne Version; `GET …/vorgaenge` liefert sie als `zustaendigkeiten` mit, `PUT …/<UUID>/zustaendigkeit` setzt oder löscht sie mit `ov: null`); der Excel-Export enthält die Spalte "Zuständiger OV". Der Excel-Export dieser Seite (`zuEhrendeExcelErzeugen()`) enthält die Haken als Spalten. **Antrag:** an die Stelle des Hakens „Beantragt“ ist ein Knopf getreten, der das PDF-Formular „Antrag auf Verleihung einer Auszeichnung“ (Revision 3.2) im Browser füllt (`ehrungsantrag-pdf.ts`, `pdf-lib` dynamisch importiert) und herunterlädt; die Felder bleiben ausfüllbar, nichts wird abgeflacht. Gefüllt werden Name, Frau/Herr (nur bei eindeutiger HiOrg-Anrede), LV/RV aus den Organisationsstammdaten, Mitglied seit (Eintrittsdatum), Tätigkeit (bei jedem Download abgefragt, nicht gespeichert), Dienststunden (wirksame Stunden), „verliehen am“ der bereits erhaltenen Auszeichnungen (nur das Vergabejahr, ohne Jahr „erhalten“), das Kästchen der beantragten Auszeichnung (Leistungsabzeichen in der allgemeinen Zeile, nie Jugend/Ausland) und die Begründung aus der gleichnamigen Spalte (Freitext, beim Verlassen des Feldes gespeichert, Spalte `begruendung`, höchstens 2000 Zeichen). Straße, Wohnort (PLZ und Ort) und Geburtsdatum kommen beim Download einzeln aus `GET /api/hiorg/personal/<Id>/antragsdaten` (siehe HiOrg-Abschnitt), ebenso die Anrede für Frau/Herr; ist HiOrg beim Öffnen der Seite nicht verbunden, wird die Zuordnung beim Download einmal nachgeladen. Fehlt etwas, bleibt das Feld leer und die Seite nennt den Grund. Datum der Verleihung und Unterschriften bleiben immer leer. Nach dem Download vermerkt `PUT …/vorgaenge/<art>` mit `{ "antragErstellt": true }` den Zeitpunkt (`antrag_erstellt_am`, nur vom Worker gesetzt, nie aus dem Körper) und setzt `beantragt`, damit der Filter „Beantragt“ weiter gilt; angezeigt wird „zuletzt erstellt am <Datum>“. Das Formular liegt wie die Führerschein-Vorlage im Verwaltungsbereich (`/verwaltung/dokumentvorlagen`, Tabelle `ehrungsantrag_vorlage`, Migration `0019`; gemeinsame Ablage `worker/src/datei-vorlage.ts` und `DateiVorlageDienst`). Die Feldnamen sind an die Revision 3.2 gebunden (`ANTRAG_KAESTCHEN`, `VERLIEHEN_AM_FELD`); fehlen Felder, lehnt die Verwaltungsseite den Upload ab und der Download bricht ab, statt halb zu füllen. Der Export „Zu Ehrende“
(`zuEhrende()`, `zuEhrendeExcelErzeugen()`) listet je Person und Gruppe die höchste fällige, noch nicht
angehakte Auszeichnung mit Grundlage und bereits Erhaltenem. Der Excel-Export
(`ehrungen-excel.ts`, `@e965/xlsx` dynamisch) enthält Name getrennt in Nach-/Vorname, die einzelnen
Auszeichnungen und die „Erfüllt“-Spalten als berechnete Werte, keine Formeln. Rollenvergabe fehlt
auch hier – dieselbe Übergangslösung „Rechte vorerst alle, Rollen später“.

Beim HiOrg-Kalenderfeed ist die vollständige URL aus `HIORGSERVER_CALENDER_FEED` selbst
das Zugangsdatum: die Anmeldedaten stehen als Query-Parameter darin. Sie bleibt vollständig
im Worker, wird in Fehlern und Logs redigiert und darf weder als Anfrageparameter wählbar
noch aus dem Client heraus setzbar sein. `pruefeFeedZugang()` nimmt beide Formen an: die
vollständige Freigabe-URL (führend, an HTTPS und `hiorg-server.de` gebunden; der Worker
ersetzt darin nur `monate`) und ersatzweise den reinen `lab`-Tokenwert, aus dem der Worker
die Adresse aus `FEED_URL_BASIS`/`FESTE_FEED_PARAMETER` selbst baut. Diese feste
Parameterliste ist nur aus einer einzelnen Freigabe abgeleitet und nicht durch die
HiOrg-Dokumentation belegt – sie nicht als nachgewiesenen Vertrag behandeln und die
vollständige URL nicht erneut als Konfigurationsweg entfernen. Der Feed ist reine Anzeige-
und Abgleichquelle; er wird nicht in die Kalender-Datenbank geschrieben und nicht im Browser
persistiert. Die Schreibweise „CALENDER" ist bewusst übernommen und wird nicht korrigiert.

### Konflikte und unklare Speicherergebnisse

- Geladene Dateien mit starkem ETag und `If-Match` speichern. Neue Dateien ausschließlich
  mit `If-None-Match: *` anlegen. Keine unbedingten PUTs, kein `If-Match: *` als Ersatz
  für eine konkrete Dateiversion und keine Kombination beider Bedingungen.
- Der Worker **gibt** seine Version immer als starken ETag aus, **nimmt** sie in `If-Match`
  aber auch abgeschwächt (`W/"3"`) an: Cloudflare wandelt einen starken ETag unterwegs in
  einen schwachen um, sobald es die Antwort verändert (Normalfall: automatische
  Komprimierung), und „Respect Strong ETags" ist eine Enterprise-Einstellung, die auf dem
  kostenlosen Tarif fehlt. Die Versionsnummer liest für die eigenen D1-Module gemeinsam
  `worker/src/etag.ts`; verglichen wird weiterhin die exakte Zahl, ein veralteter Stand
  bleibt 412. Diese Annahme nicht wieder auf „nur starke ETags" verengen – genau das ließ
  in Produktion jedes Speichern eines geladenen Datensatzes mit 428 scheitern, während
  workerd und jeder Test mit fest notiertem `"1"` unauffällig blieb. Fehlender Header
  bleibt 428 (`…_VORBEDINGUNG_FEHLT`), vorhandener aber unlesbarer wird 400
  (`…_VORBEDINGUNG_UNGUELTIG`).
- HTTP 412 bedeutet Konflikt: lokalen Stand erhalten, Kopie herunterladen lassen,
  aktuellen gespeicherten Stand bewusst laden und Änderungen zusammenführen.
- Timeout oder unklarer Upstream-Erfolg darf keinen automatischen ungeschützten
  Schreibwiederholungsversuch auslösen. Den Stand zuerst klären; lokale Änderungen nicht
  als gespeichert markieren oder verwerfen.
- Lokale Datei-/JSON-Exporte als Rettungsweg erhalten (PEP-JSON, Excel-Kopie des
  Kalenders). Die Nextcloud-Anbindung ist vollständig entfallen (frühere Excel-Dateifreigabe
  und PEP-Ordner, `NEXTCLOUD_*`, `/api/nextcloud/*`) und wird nicht wieder eingeführt; die PEP
  liegt in `EINSATZPLANUNG_DB`.

## D1-Migrationen

Eine Tabelle, auf die andere verweisen, nie neu aufbauen (`DROP TABLE` und neu anlegen): D1
erzwingt Fremdschlüssel, `ON DELETE CASCADE` löscht dabei abhängige Zeilen (etwa PEP und Aufbau zu
`einsaetze`, Meldungen und Angebote zu `vorgaenge`). Spalten per `ALTER TABLE` ergänzen.

## Sparsamkeit im Free-Tier

Der Betrieb läuft auf dem kostenlosen Cloudflare-Tarif: jede Worker-Anfrage – wegen
`run_worker_first = true` auch jede Asset-Anfrage – und jede D1-Schreibung zählt gegen ein
Tageskontingent. Neue Oberflächen deshalb nicht mit einem Abruf je Listeneintrag bauen,
sondern mit einem Aufruf über den ganzen Bestand; wo es einen solchen Endpunkt schon gibt,
diesen verwenden statt einen zweiten Weg zu erfinden. Wiederholte lesende Abrufe über
`kern/abruf-puffer.ts` bündeln und nach jedem eigenen Schreibzugriff verwerfen; versionierte
Einzelabrufe (ETag für ein späteres `If-Match`) bleiben ungepuffert. Inhalte, die selten
angesehen werden, erst beim Öffnen laden. Wiederholte Schreibvorgänge ohne fachliche
Änderung vermeiden, statt sie blind auszuführen. `worker/src/index.ts` setzt für Dateien mit
Inhalts-Hash `Cache-Control: private, max-age=31536000, immutable`; `index.html` und die
SPA-Ersatzantwort auf unbekannte Pfade bleiben ungepuffert – das so erhalten, sonst bliebe
ein Deployment unbemerkt. Keine dieser Maßnahmen darf das Access-Gate, die Prüfung fremder
Daten oder die Konfliktbehandlung mit `If-Match`/`If-None-Match` abschwächen.

## Tests und Arbeitsweise

Node 24 und npm mindestens 11 verwenden. Abhängigkeiten über das gemeinsame Lockfile
installieren; keine getrennten Angular-/Material-Versionen und keine Karma-/Jasmine-Reste
wieder einführen. Prettier: `printWidth: 100`, `singleQuote: true`, Angular-Parser für HTML.

```bash
npx npm@11 ci
npm run build
npm test
npm run format:check
```

Angular-Tests laufen über `@angular/build:unit-test` mit Vitest, Worker-Tests über
`worker/vitest.config.ts`. Übernommene Abdeckung erhalten, insbesondere Matching,
Excel-Rundlauf (Import und Download), Planoperationen, Wochenraster, Datum und Feiertage. Neue Tests sichern
beobachtbares Verhalten und konkrete Risiken ab; keine Implementierung nur nacherzählen.
Testdaten im Test erzeugen, Excel-Struktur mit erfundenem Inhalt nachbilden.

Für Worker-/Routingänderungen zusätzlich gezielt prüfen:

```bash
npm run worker:check
npm run worker:test
npm run test:spa
npm run deploy:dry-run
```

`test:spa` benötigt den vorherigen Produktionsbuild. Es startet das echte Worker-Bundle
mit Static Assets und einer isolierten Test-JWKS in workerd. Die bisherige Umgebung hat
den Laufzeitstart mit `network approval was cancelled before a decision was returned`
abgebrochen. Dies dokumentieren; weder das Gate abschwächen noch Hash-Routing entfernen,
solange dieser Test und die Browserprüfung der Direkteinstiege nicht erfolgreich sind.

Arbeitspakete in nachvollziehbaren AP-Branches und eigenständig prüfbaren Pull Requests
umsetzen. Jeder PR braucht erfolgreichen Build, Tests und Formatprüfung. Ein beschreibbarer
Fork genügt für Pull Requests an das Original; Schreibrechte am Original sind dafür nicht
nötig. Ohne erfolgreichen Upload und bestätigte PR-Erstellung lokale Commits als lokale
Commits bezeichnen; keine Veröffentlichung behaupten. Tests mit echten HiOrg-Daten
und produktiven Google-Sitzungen nur als geprüft melden, wenn sie tatsächlich ausgeführt wurden.

**Ablauf („PR und Abfahrt“):** Ist eine beauftragte Änderung fertig und geprüft, den Branch pushen, einen Pull Request
gegen `main` erstellen und ihn per Squash mergen, sobald alle CI-Prüfungen des letzten Commits grün sind – ohne
erneute Rückfrage. Bei roter CI die Ursache beheben, nie Tests abschalten oder trotzdem mergen. Der Merge nach `main`
löst das Deployment aus: Nicht mergen, solange eine nötige Migration noch nicht eingespielt ist, ein
Review-Einwand offen ist oder eine Entscheidung des Betreibers fehlt; dann nachfragen.

Infrastrukturänderungen erst mit bestätigtem Hostnamen, DNS-/Mail-Bestand und vereinbarter
Google-Zugriffsliste ausführen. Altrepositorys und alten Worker erst nach erfolgreicher
Abnahme stilllegen. DNS-/Mail-Daten oder fremde Services nicht für eine vermeintlich
einfachere Einrichtung überschreiben.
