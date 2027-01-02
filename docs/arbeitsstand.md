# Arbeitsstand

## AP1 – Gerüst und Übernahme

- Angular 21.2.22, Material/CDK 21.2.14, Build/CLI 21.2.23; standalone, zoneless, strict.
- Beide Fachbereiche mit Lazy-Routen, gemeinsamer Shell, lokal ausgelieferten Schriften.
- Alle 58 Fachtests erhalten; zwei PEP-App-Tests auf tatsächliche gemeinsame Shell angepasst
  (der alte Titeltest erwartete eine nicht mehr vorhandene Angular-Willkommensseite).
- Ergebnis: Produktionsbuild erfolgreich, Vitest 9 Dateien / 60 Tests bestanden.
- Reale Fahrzeugstammdaten nicht übernommen; freie Eingabe bleibt möglich.
- Quelle enthält nur 9 medizinische Enumwerte, entgegen 12 Werten im Auftrag.
  Der Quellstand bleibt erhalten; eine Änderung der fachlichen Rangfolge benötigt Klärung.
- Browserprüfung versucht: Cloud-Browser blockiert beide lokalen Vorschauadressen
  mit ERR_BLOCKED_BY_CLIENT. Desktop/Mobil deshalb noch NICHT verifiziert.
- Beim ursprünglichen AP1-Abschluss bestand noch kein beschreibbarer Fork; deshalb
  zunächst nur lokaler Commit. Den aktuellen GitHub-Übergabestand beschreibt der letzte
  Abschnitt dieses Dokuments. Ein Deployment wurde noch nicht vorgenommen.

## Abnahmegrenzen

Produktion, Google-Zugriffsliste, DNS/Hostname sowie Nextcloud-/EFS-Verbindungen sind
eingerichtet; die App läuft. Weiterhin offen bleiben `npm run test:spa` und die daran
gekoppelte Umstellung von Hash-Routing auf saubere Pfade (siehe AP7). Keine
Altrepositories archivieren, bevor sie nicht mehr benötigt werden.

## AP2 – Worker und Static Assets

- Static Assets aus Angular-Build, Worker vor allen Assets (`run_worker_first = true`).
- Access-JWT-Grundlage aus Sicherheitsgründen schon vor den Proxy-Paketen implementiert.
- GET `/api/benutzer`, GET `/api/status`, unbekannte APIs liefern JSON/404.
- Gemeinsamer WorkerClient: gleiche Origin, keine API-Schlüssel, Sitzungs-/Netzwerkfehler.
- Geprüft: 64 Angular-Tests, 51 Worker-Tests, TypeScript und Wrangler dry-run.
- Der tatsächliche SPA/workerd-Test wurde von der Umgebung beim Laufzeitstart mit
  „network approval was cancelled before a decision was returned“ abgebrochen,
  auch ohne Telemetrie/externe CF-Erkennung. Kein positiver Laufzeitnachweis.
  Hash-Routing bleibt daher bis erfolgreichem `npm run test:spa` erhalten.
- Workers Builds/Access sind vorbereitet und dokumentiert, nicht im Konto eingerichtet.

## AP3 – NextCloud für beide Dateiformate

- `/api/nextcloud/arbeitsmappe`: bestehende Excel-Dateifreigabe, GET/PUT.
- `/api/nextcloud/planungen`: separate Ordnerfreigabe, UUID-Dateien im bisherigen
  `.pep.json`-Format; Liste, bewusstes Laden und Speichern, keine Löschroute.
- If-Match / If-None-Match verhindern unbemerkte Überschreibkonflikte.
- Direkte NextCloud-Konfiguration und Zugriffsschlüssel-Eingabe im Browser entfernt.
- Größen- und Zeitlimits, geschlossene Pfade, bereinigte Upstream-Fehler,
  keine Weitergabe von Auth-/Freigabedaten.
- Verwaiste Einsatzleiterreferenz beim Ersetzen einer Helferliste behoben.
- Geprüft: 84 Angular-Tests, 122 Worker-Tests, Gesamtbuild/TypeScript und Prettier grün.
- Zusätzlicher Deployment-Trockenlauf in diesem Paket durch Umgebungsfreigabe
  abgebrochen; AP2-Trockenlauf war erfolgreich. Live-NextCloud weiterhin ungeprüft.
- Zusätzliches Runtime-Secret erforderlich: `NEXTCLOUD_PEP_SHARE_TOKEN` für
  den neuen Ordner; optional `NEXTCLOUD_PEP_SHARE_PASSWORD`.

## AP4 – EFS dauerhaft über den Worker

- Drei bekannte POST-Aktionen, Formularkodierung und Zugangsdaten ausschließlich serverseitig.
- API-Key-Dialog und optionaler App-Modus entfernt; Verbindungsstatus und Wiederholen ergänzt.
- Bestehendes Qualifikationsmapping übernommen; Notarzt aus `bes_ausbild` ebenfalls erkannt.
- Fahrzeugfunkrufe können aus dem jeweiligen Live-Einsatz übernommen werden.
- Planwechsel und Bearbeitung während asynchronem Laden/Speichern abgesichert.
- Alte Zugangsdaten-Schlüssel werden beim Start auf derselben Origin entfernt.
- Drei Angular-Integrationstests instanziieren Jahresplan, Einsatzliste und Editor.
- Geprüft: 116 Angular-Tests, 209 Worker-Tests, Gesamtbuild/TypeScript und Prettier grün.
- Echte EFS-Antworten und visuelle Browserabnahme weiterhin ungeprüft.

## AP5 – Access-Identität und Sitzung

- Shell lädt nur die vom Worker geprüfte E-Mail-Adresse aus `/api/benutzer`.
- Abmeldung über `/cdn-cgi/access/logout`, neue Anmeldung bei abgelaufener Sitzung.
- Gemeinsame Ladeanzeige und wiederholbarer Benutzerabruf; keine Browser-Tokens.
- JWT-Signatur, Team-Issuer, Audience und Ablauf werden bereits seit AP2 geprüft.
- Geprüft: 120 Angular-Tests, 209 Worker-Tests, Gesamtbuild/TypeScript und Prettier grün.
- Externe Google-/Access-Einrichtung, konkrete Zugriffsliste, Team/AUD und Domain
  sind offen. Ohne diese Konfiguration liefert der Worker bewusst 503 statt Inhalte.
- Kein eigener OIDC-Ersatz und keine ungeschützte Entwicklungs-Hintertür implementiert.

## AP6 – Konsistenz und Abschlussprüfung

- Gemeinsame Material-Dialoge und konsolidierte Design-Tokens; alle verwendeten
  CSS-Variablen sind definiert. Fachstyles enthalten keine festen Farbwerte mehr.
- Umbrechende PEP-Bedienelemente, schmale Karten, scrollbare Tabellen und Arbeitsfläche.
  Der Editor besitzt die beiden tatsächlich übernommenen Bereiche Helferpool und Posten.
- PDF-Bibliothek und Fonts erst beim Export geladen; Fontregistrierung korrigiert.
  Echte PDF-Bytes samt eingebetteten Schriften mit ausschließlich erfundenen Daten geprüft.
- Editor-Lazy-Chunk 291,28 kB statt zuvor etwa 2,17 MB; Initialbundle 383,29 kB.
- Taktische Zeit im gemeinsamen Kalenderkern, Berliner Sommerzeit und Jahreswechsel geprüft.
- Gemeinsamer Verlassensschutz berücksichtigt beide Fachbereiche und inaktive Einsatzpläne.
- Excel- und PEP-Speicherzustände beziehen sich auf den übertragenen Stand. Änderungen
  während Laden, Speichern oder Bestätigungsdialogen werden nicht still verworfen.
- Sicherheitsreview: rohe Nextcloud-URLs strenger geprüft; offene EFS-Uploadstreams
  nach 30 Sekunden abgebrochen. Regressionstests sichern beide Fehlerfälle.
- README, CLAUDE.md, Webeinrichtung, Abschlussbericht und sechs PR-Beschreibungen fertig.
- Finaler Gesamtlauf: **150 Angular-Tests in 26 Dateien**, **216 Worker-Tests in 4 Dateien**,
  Produktionsbuild, Worker-TypeScript und Prettier erfolgreich; `git diff --check` sauber.
- Verbleibende Buildwarnungen: Editor-Styles 18,15 kB über 12-kB-Warnlimit, unter der
  unveränderten 24-kB-Fehlergrenze; CommonJS bei pdfmake/Fonts und base64-js.
- Desktop/Mobil, workerd-SPA, Cloudflare-Builds, Google-Login und echte Upstream-Aufrufe
  bleiben wie oben beschrieben ungeprüft. Die Definition of Done ist damit noch offen.

## AP7 – HiOrg-Kalenderfeed im Jahresplan

- Neuer Worker-Endpunkt `GET /api/hiorg/kalender` hinter demselben Access-Gate wie alle
  übrigen APIs. Das Secret `HIORGSERVER_CALENDER_FEED` ist die vollständige Feed-URL; die
  Zugangsdaten stehen als Query-Parameter darin. Der Query-String ist deshalb hier – anders
  als beim EFS-Ziel – ausdrücklich erlaubt, das Ziel dafür fest an `hiorg-server.de`
  gebunden. Feed-URL und Parameterwerte werden in Fehlern und im Betreiberlog redigiert;
  vor dem Senden prüft der Worker die eigene Ausgabe gegen ein Spiegeln des Geheimnisses.
- Weitergereicht werden nur `sortdate`, `enddate`, `verbez`, `typ`, `id` und die geprüfte
  `url`. `ansprech` und `bemerkung` (Klarnamen, Freitext mit Zugangslinks), `verort`,
  `treff`, `kursnr`, `max_meldungen` und die `personal_*`-Felder bleiben bewusst draußen.
- `leseJsonBegrenzt`, `verwerfeInhalt`, `istObjekt` und `istKennung` liegen jetzt in
  `worker/src/json-lesen.ts` statt privat in `efs.ts`. Die unveränderten EFS-Tests belegen,
  dass die Extraktion das EFS-Verhalten nicht verändert.
- Epoch-Sekunden werden über `Intl.DateTimeFormat` mit `timeZone: 'Europe/Berlin'` auf den
  lokalen Kalendertag abgebildet, nie über UTC. Beide Umschaltnächte und ein Zeitpunkt, den
  eine reine UTC-Rechnung um einen Tag verschöbe, sind abgesichert.
- Der Abgleich ist eine reine Funktion: gleich heißt nach Entitäten-Dekodierung, NFC,
  Whitespace-Normalisierung, Trim und Casefold identisch – keine Ähnlichkeitsstufe.
  Mehrtägige Termine erscheinen an jedem Tag, jahresübergreifende werden auf das Planjahr
  beschnitten. Ein Tag ohne benanntes Thema gilt als Lücke, nicht als Namensabweichung.
- Der Feed wird **nicht** im Browser gespeichert; nur der Umschalter „HiOrg-Termine
  anzeigen" liegt wie Diensttag und Bundesland im `localStorage`. Ein Abruffehler ist nie
  blockierend. `plan-raster.ts` und das Excel-Schema blieben unverändert – es gibt bewusst
  kein persistentes „geklärt"-Kennzeichen, weil das eine neue Spalte bräuchte.
- Gesamtlauf: **221 Angular-Tests in 30 Dateien**, **273 Worker-Tests in 5 Dateien**,
  `npm run build`, `npm run worker:check` und `npm run format:check` erfolgreich.
  `npm run deploy:dry-run` listet alle sechs Secrets-Store-Bindings einschließlich
  `HIORGSERVER_CALENDER_FEED`.
- **Browserprüfung durchgeführt** (Chromium, echtes Produktionsbundle, lokaler Stub für
  `/api/hiorg/kalender` mit ausschließlich erfundenen Terminen; kein echter Feed, weil das
  Secret hier nicht vorliegt). Desktop 1440×900 und Mobil 390×844:
  HiOrg-Karten sind durch Marke, Icon und gestrichelten Rahmen klar von Planterminen zu
  unterscheiden; ein mehrtägiger Termin erscheint an allen drei Tagen; die Namensabweichung
  zeigt Warnrahmen, Warntext und die Marke „1 Namensabweichung(en)" in der Kopfzeile; das
  Kartenmenü bietet „Namen übernehmen" und „In HiOrg öffnen" mit korrektem Ziel;
  die Übernahme setzt das Thema und lässt die Warnung verschwinden, Strg+Z stellt sie
  wieder her. Der Seitenkörper scrollt in keiner Breite waagerecht, das Wochenraster
  scrollt mobil in seinem eigenen Bereich, die untere Navigation bleibt erhalten.

### Offene Abnahmegrenzen von AP7

- Ein Abruf gegen den **echten** HiOrg-Feed hat nicht stattgefunden; das Secret liegt in
  dieser Umgebung nicht vor. Ob HiOrg die Feldstruktur exakt so liefert, ist damit nur
  gegen die vorliegende Beispielantwort geprüft, nicht gegen den Livedienst.
- `npm run test:spa` schlägt weiterhin fehl, inzwischen aber mit einer **anderen** Ursache
  als bisher dokumentiert: nicht mehr der abgebrochenen Netzfreigabe, sondern
  `MiniflareCoreError [ERR_VALIDATION]` – `worker/tests/spa-routing.mjs` übergibt der
  installierten Miniflare-Fassung kein `workers`-Array. Das ist ein Bestandsfehler des
  Prüfskripts und unabhängig von AP7; das Gate wurde nicht abgeschwächt und das
  Hash-Routing bleibt bestehen.
- Die Browserprüfung lief gegen einen lokalen Stub ohne Cloudflare Access. Anmeldung,
  Google-Zugriffsliste und das Zusammenspiel mit dem echten Worker sind unverändert offen.
- Node 24 stand nicht zur Verfügung; alle Läufe erfolgten unter Node 22.22.2 mit npm 11.

## Zeiträume, Uhrzeiten, Typ und Monatsansicht im Rahmenplan

Der Anschluss des HiOrg-Kalenderfeeds hat vier Lücken im Ausbildungsplan sichtbar gemacht;
diese sind jetzt geschlossen.

- **Excel-Mappe erweitert** (die Mappe wird nicht mehr für formatierte Exporte gebraucht):
  vier neue Spalten `Datum bis`, `Von`, `Bis` und `Typ` auf den Jahresblättern; das Blatt
  „Offene Ideen" führt `Von`, `Bis` und `Typ` mit, aber weiterhin kein Datum und kein
  Enddatum. Blattnamen und alle bisherigen Spalten sind unverändert. Eine Mappe **ohne**
  die neuen Spalten liest sich unverändert ein: eintägig, ohne Uhrzeit, Typ `Dienst`.
  Ein `Datum bis` ohne oder vor dem Datum wird verworfen und dem Nutzer gemeldet.
- **Mehrere Termine pro Tag**: In jeder belegten Tageszelle gibt es einen dezenten
  „+"-Knopf; bisher ließ sich nur an leeren Tagen etwas anlegen. Innerhalb eines Tages
  sortieren die Uhrzeiten (Termine ohne Uhrzeit stehen hinten), sodass ein Rookies-Termin
  vor dem Dienstabend steht. Die Lückenmarkierung sitzt jetzt an der Tageszelle und
  erscheint einmal je Tag statt an der ersten Karte.
- **Mehrtägige Termine**: `Termin.datumBis` bildet den Zeitraum ab. Im Wochenraster steht
  der Termin an jedem seiner Tage; der Beginn trägt die vollständige Karte, die Folgetage
  flache Fortsetzungen mit „2/4". Die Segmente überbrücken Rasterlücke und Zellpolsterung
  und wirken als durchgehender Balken, der am Wochenende umbricht. Mehrtägige Termine
  stehen in jeder Tageszelle an erster Stelle, damit der Balken nicht gegen seine
  Fortsetzung versetzt liegt. Gezogen wird nur am Beginn; Verschieben und Datumstausch
  erhalten die Dauer. Ein Diensttag innerhalb eines Zeitraums gilt nicht mehr als Lücke.
- **Monatsansicht**: Der Plan startet im laufenden Monat, mit Vor-/Zurück-Pfeilen,
  Monatsmenü einschließlich „Ganzes Jahr" und einem Knopf „Zum aktuellen Monat". Eine
  Suche hebt den Monatsfilter bewusst auf, sonst blieben Treffer anderer Monate
  unsichtbar. Der heutige Tag ist im Raster markiert.
- **Typ „Dienst" / „Termin"**: als `Termin.typ` gepflegt, in der Mappe gespeichert, im
  Dialog umschaltbar und auf der Karte durch Symbol und Grundfläche unterschieden. Der
  Wertebereich ist derselbe wie das Feld `typ` des Feeds; `HiorgArt` ist jetzt ein Alias.
  Nicht zu verwechseln mit dem abgeleiteten `TerminArt` (`ausbildung`/`ereignis`), das nur
  beschreibt, ob ein Eintrag ein Ausbildungsthema trägt.
- **Uhrzeiten aus dem Feed**: Der Parser wertet die Tageszeit der bereits vorhandenen
  Zeitstempel in Europe/Berlin aus; übernommene HiOrg-Termine bringen Zeitraum, Uhrzeit
  und Typ mit. Der Worker-Vertrag und die erlaubte API-Oberfläche bleiben unverändert.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (241 Angular- und
280 Worker-Tests) und `npm run format:check` – alle grün. Zusätzlich eine reale
Browserprüfung mit Chromium gegen `ng serve` in Desktop- (1440×900) und Mobilbreite
(390×844): Start im laufenden Monat, Monatswechsel und „Zum aktuellen Monat", zwei
Termine an einem Tag in der richtigen Reihenfolge, ein viertägiger Termin als
durchgehender Balken über einen Wochenwechsel und die Typ-Unterscheidung. Zwei
Darstellungsfehler kamen dabei ans Licht und wurden behoben (versetzter Balken bei
zusätzlicher Uhrzeit, abgeschnittener Fortschrittstext). Nicht geprüft: der echte
HiOrg-Feed und ein Rundlauf gegen die produktive Nextcloud-Mappe; `npm run test:spa`
bleibt unverändert am dokumentierten Bestandsfehler hängen und wurde nicht abgeschwächt.

## HiOrg-Anbindung sichtbar und immer eingeblendet

Beim Test gegen die echte Nextcloud-Mappe zeigte sich, dass die HiOrg-Anbindung selbst
zu unauffällig war. Drei Ergänzungen und eine Vereinfachung:

- Ein Plan-Termin, dessen Thema exakt zu einem HiOrg-Eintrag passt, zeigt jetzt ein
  „link"-Symbol im Kartenkopf (mit Direktlink, wenn eine URL vorliegt).
  `hiorg-abgleich.ts` erfasst dafür jetzt auch Treffer (`HiorgTagesAbgleich.treffer`,
  `HiorgAbgleich.terminNachId`) statt sie wie bisher nur mit einem `continue` zu
  verwerfen – nur Abweichungen und Einträge ohne Gegenstück waren vorher ausgewertet.
- Der Verbindungsstatus zum Kalenderfeed steht als Chip in der Kopfleiste (verbunden,
  lädt, nicht eingerichtet, Fehler), statt nur in der Fußzeile des Overflow-Menüs
  lesbar zu sein.
- Jede HiOrg-Karte hat jetzt einen immer sichtbaren Öffnen-Knopf zum
  HiOrg-Server-Termin, nicht mehr nur bei einer Namensabweichung.
- Die HiOrg-Ebene ist nicht mehr abschaltbar: `HiorgKalenderService` kennt kein
  `anzeigen`-Signal und keine gespeicherte Ansichtsvorliebe mehr, der Feed wird beim
  Öffnen des Jahresplans immer geladen und immer angezeigt. Der Menüpunkt „HiOrg-Termine
  anzeigen" ist entfallen; „HiOrg-Termine neu laden" bleibt.

Geprüft: `npm run build`, 245 Angular- und 280 Worker-Tests, `npm run format:check` –
alle grün. Browserprüfung mit gemocktem Feed (der echte HiOrg-Feed ist hier nicht
erreichbar) in Desktop- und Mobilbreite: alle Verbindungszustände, Link-Icon, Öffnen-
Knopf, sowie dass die Ebene ohne weiteres Zutun sichtbar ist.

Rückmeldung aus dem Test gegen die echte Vorschau-Umgebung: Der Statuschip in der
Kopfleiste war zwar sofort verbunden, aber das Wochenraster selbst erscheint erst nach
dem Öffnen einer Arbeitsmappe – der „Rahmenplan öffnen"-Bildschirm zeigte bis dahin gar
keinen Kalender. Ergänzt: Der Willkommen-Bildschirm zeigt jetzt zusätzlich eine reine
Terminliste „Nächste HiOrg-Termine" (`Jahresplan.naechsteHiorgTermine`, bis zu 20 laufende
und künftige Einträge, nach Beginn sortiert, vergangene ausgeblendet) über
`app-hiorg-eintrag-karte` – bewusst ohne Wochenraster, Diensttage oder Namensabgleich, die
alle an einer geöffneten Arbeitsmappe hängen. Geprüft: build, 248 Angular- und
280 Worker-Tests, format:check sowie eine Browserprüfung mit gemocktem Feed: ein
vergangener Termin bleibt draußen, ein bereits laufender mehrtägiger Termin erscheint
zuerst, Sortierung nach Beginn stimmt.

## GitHub-Übergabe

Die sechs AP-Branches (AP1 bis AP6) wurden über Pull Requests aus dem Fork
[stexeflex/stationwizard](https://github.com/stexeflex/stationwizard) in Reihenfolge nach
`main` übernommen. Die App ist seitdem eingerichtet und läuft produktiv; Details zur
laufenden Konfiguration stehen in [Einrichtung](einrichtung.md) und im
[Worker-README](../worker/README.md).

## Arbeitsmappe und HiOrg-Vorschau vereinheitlicht

Die separate Terminliste „Nächste HiOrg-Termine" auf dem früheren Willkommen-Bildschirm
ist entfallen. Das Wochenraster wird jetzt immer angezeigt – auch ohne geöffnete
Arbeitsmappe –, sodass die HiOrg-Ebene direkt in der Kalenderform erscheint statt in
einer eigenen Liste. Passend dazu lädt `Jahresplan` die zentrale NextCloud-Arbeitsmappe
jetzt wie den HiOrg-Feed automatisch beim Öffnen der Ansicht, statt erst auf den
„Öffnen"-Knopf zu warten (`autoOeffnen()`, nur wenn weder eine Quelle offen noch lokale
Daten vorhanden sind). Ein Fehlschlag ist nie blockierend: fehlt die NextCloud-
Konfiguration (503 `NEXTCLOUD_KONFIGURATION_FEHLT`), bleibt die Ansicht wie zuvor
nutzbar, und die Plan-Kopfzeile zeigt „Keine Arbeitsmappe geöffnet" mit den bisherigen
Knöpfen „Arbeitsmappe öffnen" und „Leeren Plan beginnen" als Rettungsweg.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (248 Angular- und
280 Worker-Tests) und `npm run format:check` – alle grün. Neue Tests sichern, dass der
Autolade-Versuch nur ohne bereits offene Quelle und ohne lokale Daten läuft. Eine reale
Browserprüfung gegen eine echte NextCloud-Arbeitsmappe hat in dieser Umgebung nicht
stattgefunden.

## HiOrg-Link auf feste Detailseiten umgestellt

Der Öffnen-Link einer HiOrg-Karte und die Verknüpfungsmarke am Plantermin nutzten bisher
die vom Feed gelieferte `url` (führt teils auf `formulare.php` statt auf die Detailseite).
`hiorgServerLink()` in `hiorg-kalender.model.ts` baut jetzt aus `art` und `id` fest
`https://www.hiorg-server.de/termin.php?ov=biel&id=<id>` (Typ `termin`) beziehungsweise
`https://www.hiorg-server.de/dienstform.php?action=show_existing&ov=biel&id=<id>`
(Typ `dienst`); `ov=biel` ist bei beiden Formularen Pflichtparameter des HiOrg-Servers.
Die `id` kommt jetzt zusätzlich zum bestehenden `url`-Feld aus dem Parser. Der
Kartenkontextmenüpunkt „In HiOrg öffnen" (`app-hiorg-eintrag-karte`) und der
Verknüpfungs-Kopf sowie ein neuer Kontextmenüpunkt „Im HiOrg-Server öffnen" bei
`app-termin-karte` nutzen jetzt beide diesen festen Link statt der Feed-`url`.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (248 Angular- und
280 Worker-Tests) und `npm run format:check` – alle grün. Keine Browserprüfung in dieser
Runde.

## EFS- und Nextcloud-Diagnose

Beide Proxy-Pfade fragen mit `redirect: 'manual'` an und trennen `3xx`-Antworten
(`EFS_UMLEITUNG` / `NEXTCLOUD_UMLEITUNG`) von echten Transportfehlern
(`EFS_NICHT_ERREICHBAR` / `NEXTCLOUD_NICHT_ERREICHBAR`) und, im EFS-Fall, vom
15-Sekunden-Zeitlimit (`EFS_ZEITLIMIT`). Ziel, Inhalt und Header einer Weiterleitung werden
verworfen; der Transportfehler wird redigiert im Worker-Log protokolliert. Der vollständige
Fehlercode-Katalog steht im [Worker-README](../worker/README.md#schutzgrenzen-und-diagnose).

## HiOrg-Karte bei exaktem Treffer nicht mehr doppelt

Ein Plan-Termin mit exakt passendem HiOrg-Eintrag zeigte im Wochenraster bisher zwei
Karten übereinander: die Termin-Karte (mit Verknüpfungssymbol) und zusätzlich die
eigenständige HiOrg-Karte darunter – für denselben Tag und dasselbe Thema. Das war
gegenüber der vorherigen Festlegung „HiOrg-Ebene immer eingeblendet" (siehe oben) eine
bewusste Korrektur auf Nutzerwunsch: Bei einem Treffer reicht das Verknüpfungssymbol auf
der Termin-Karte, die zweite Karte entfällt.

`Jahresplan.istBereitsAufTerminKarte()` prüft je HiOrg-Eintrag, ob er in
`HiorgTagesAbgleich.treffer` steckt (`hiorg-abgleich.ts`, unverändert); `jahresplan.html`
überspringt die `app-hiorg-eintrag-karte` für solche Einträge. Abweichungen und Einträge
ohne Gegenstück bleiben wie bisher sichtbar – nur der exakte Treffer verschwindet als
zweite Karte.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (249 Angular- und
280 Worker-Tests) und `npm run format:check` – alle grün. Keine Browserprüfung in dieser
Runde.

## AP-F1 – Fahrzeugmodul: Domäne und Persistenzabstraktion

Erste Umsetzungsstufe von `docs/konzept-fahrzeuge.md`. Ausschließlich Fachschicht, keine
Oberfläche und kein Worker – das folgt in AP-F2 nach der dort noch offenen
Backendfestlegung.

- `src/app/fahrzeuge/models/fahrzeug.model.ts`: `Fahrzeugstamm`, `Wartungstermin`,
  `Kilometerstand`, `AblesungEingabe`. Keine Bestandszeiträume (Zu-/Abgang) in dieser
  Fassung – bewusste Entscheidung vom 12.09.2026, siehe Konzeptdokument Abschnitt 8.
- `src/app/fahrzeuge/storage/fahrzeug-storage.ts`: `FahrzeugStorage`-Interface und
  `FahrzeugKonfliktFehler`. Die Fachschicht kennt ausschließlich diese Typen, keinen
  Datenbank-, ETag- oder HTTP-Bezug; ein Backendwechsel bleibt auf einen neuen Adapter
  begrenzt.
- `src/app/fahrzeuge/services/`: `fahrzeug-pruefung.ts` (Prüfung unbekannter externer
  Daten, analog `pep-datei.ts`, kein `any`), `kilometer-soll.ts` (Jahresbilanz je
  Fahrzeug – starres Kalenderjahr, volles Jahressoll, `unvollstaendig`-Kennzeichnung ohne
  Vorjahresablesung), `wartungsstatus.ts` (Ampel je Wartungstermin mit individuellem
  Vorlauf), `ablesung-pruefung.ts` (Plausibilitätshinweis bei Rückschritt/Sprung, feste
  30-Tage-Schwelle für die Ablese-Lücke).
- `src/app/fahrzeuge/testing/`: `InMemoryFahrzeugStorage` als Referenzadapter (bildet
  Versionsprüfung und serverseitige Identität nach) sowie Testdaten-Factories. Alle
  Fachtests laufen dagegen und bleiben bei der Backendentscheidung unverändert.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (296 Angular- und
  280 Worker-Tests) und `npm run format:check` – alle grün. Keine Oberfläche, daher keine
  Browserprüfung in diesem Paket.

## AP-F2 – Fahrzeugmodul: Cloudflare D1, Worker-Routen und Client-Adapter

Backendentscheidung aus dem Konzept umgesetzt: Cloudflare D1. Domäne aus AP-F1 unverändert;
die Trennung hat sich in der Praxis bestätigt – kein D1-, SQL- oder HTTP-Typ musste in
`models/` oder `services/` einziehen.

- **D1-Datenbank real angelegt**: `stationwizard-fahrzeuge`
  (`698facb9-4c99-45de-8879-d262c2144144`), Region `weur`. Schema aus
  `worker/migrations/0001_fahrzeuge.sql` über die Cloudflare-D1-API angewendet und gegen
  `sqlite_master` verifiziert (Tabellen `fahrzeuge`, `ablesungen`, Index
  `idx_ablesungen_fahrzeug_datum`). Wartungstermine liegen als geprüftes JSON-Array in der
  Fahrzeugzeile, analog zur bestehenden PEP-Datei als ein zusammengehöriger Datensatz –
  keine eigene Kindtabelle, damit ein Update mit Versionsprüfung ein einzelnes Statement
  bleibt.
- `worker/wrangler.toml`: `[[d1_databases]]`-Block mit Binding `FAHRZEUGE_DB`, echte
  `database_id`. `deploy:dry-run` bestätigt das Binding.
- `worker/src/fahrzeuge.ts`: `GET`/`POST /api/fahrzeuge`, `GET`/`PUT
/api/fahrzeuge/<UUID>`, `GET`/`POST /api/fahrzeuge/<UUID>/ablesungen`. Optimistische
  Sperre über `If-Match`/`If-None-Match` und ein starkes ETag aus einem Versionszähler,
  analog zum bestehenden Nextcloud-Muster; `412` bei Konflikt oder unbekannter Kennung.
  `geaendertAm`/`geaendertVon` und `erfasstVon`/`erfasstAm` setzt der Worker ausschließlich
  aus der bereits geprüften Access-Identität – ein gleichnamiges Feld im Anfragekörper wird
  verworfen und in einem Test bewusst mitgeschickt, um das zu belegen. Ohne `FAHRZEUGE_DB`
  liefert die Route 503 statt eines Absturzes.
- `kurzlinkWeiterleitung()` in derselben Datei, in `worker/src/index.ts` verdrahtet:
  `/f/<UUID>` und `/f/<UUID>/km` leiten (302) auf die aktuelle Hash-Route weiter, damit
  gedruckte QR-Codes eine spätere Routenumstellung überleben (siehe Konzept, Abschnitt 4).
  Access wird für diese Pfade wie für alle anderen vorher geprüft.
- `src/app/fahrzeuge/storage/api-fahrzeug-storage.ts`: Adapter gegen `WorkerClient`, einzige
  Stelle, die zwischen Worker-JSON und Domänentypen übersetzt; Ergebnisse laufen durch die
  AP-F1-Prüffunktionen, bevor sie die Fachschicht erreichen. Ein 412 wird in
  `FahrzeugKonfliktFehler` übersetzt.
- **Interface-Lücke aus AP-F1 behoben**: `FahrzeugStorage.ladeFahrzeug()` lieferte nur den
  `Fahrzeugstamm`, nicht die Version – ein späteres `speichereFahrzeug()` hätte die zuletzt
  gelesene Version nicht kennen können. Jetzt `FahrzeugMitVersion` (`{ daten, version }`);
  In-Memory-Adapter und Tests entsprechend angepasst.
- Neuer Fake `worker/tests/fahrzeug-db-fake.ts`: bildet nur die tatsächlich genutzte
  D1-Teilmenge (`prepare().bind().run()/.first()/.all()`) fest verdrahtet nach, kein
  echter SQL-Parser, damit ein Test nie über eine falsch nachgebildete Query hinwegtäuscht.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (306 Angular- und
  310 Worker-Tests), `npm run format:check` und `npm run deploy:dry-run` – alle grün.
  `npm run worker:test`/`test:spa` mit echtem D1-Zugriff nicht Teil dieses Laufs (Worker-
  Tests laufen weiterhin gegen den Fake, nicht gegen die echte Datenbank). Keine
  Browserprüfung – es gibt noch keine Oberfläche (folgt in AP-F3).

## AP-F3 – Fahrzeugverwaltung: Liste, Detail, Stammdatenformular

Erste Oberfläche des Fahrzeugmoduls. Dritter Fachbereich unter `/#/fahrzeuge`, lazy
geladen, Einstieg über Hauptnavigation und Startseite.

- `src/app/fahrzeuge/services/fahrzeug-store.service.ts`: Signal-Zustand für Liste,
  Detailbearbeitung und Speichern. `entwurf` ist der bearbeitbare Stand, `basislinie` der
  zuletzt bekannte gespeicherte Stand – ihr Vergleich entscheidet
  `hatUngesicherteAenderungen()` und ist bei `VerlassenSchutz` registriert (nur
  `beforeunload`, wie beim bestehenden Editor auch keine In-App-Navigationssperre – kein
  neues Muster gegenüber dem Bestand). Speichern lädt nach dem Schreiben bewusst neu
  (`ladeFahrzeug` statt den PUT-Rückgabewert zu vertrauen), damit `geaendertAm`/
  `geaendertVon` immer vom Server stammen.
- `src/app/fahrzeuge/pages/fahrzeug-liste/`: Suche über Bezeichnung, Funkrufname und
  Kennzeichen, Filter nach Eigentümer, gemeinsame Leerzustands-/Fehlerklassen wie im
  bestehenden Einsatzplaner (`empty-state`, `empty-hint`, `error-hint`).
- `src/app/fahrzeuge/pages/fahrzeug-detail/`: eine Seite für Neuanlage (`/fahrzeuge/neu`)
  und Bearbeitung (`/fahrzeuge/<id>`), reagiert über `toSignal(route.paramMap)` auf einen
  Wechsel der Routen-id. Stammdatenformular mit Live-Prüfung der Fahrgestellnummer
  (`istGueltigeFin` aus AP-F1) und Anzeige des Jahressolls (`sollKmProJahr`) je
  Eigentümer. Wartungstermine inline verwaltbar (hinzufügen, Datum, Vorlauf, „Erledigt“,
  entfernen); die Ampel je Zeile nutzt `ermittleWartungsstatus` unverändert aus AP-F1. Eine
  zweite offene Hauptuntersuchung wird durch einen deaktivierten Button verhindert, ist
  aber nicht auf Fachvorschrift geprüft – reine Bedienhilfe.
- Konfliktfall (412): eigener Hinweisblock mit „Aktuellen Stand laden“, bestätigt über
  `DialogDienst`, lädt danach über `neuLadenNachKonflikt`. Der Entwurf bleibt bis zur
  Bestätigung unverändert erhalten.
- `app.html`/`kern/startseite`: dritter Navigationseintrag und Startseiten-Kachel
  „Fahrzeuge“, `app.spec.ts` entsprechend erweitert.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (324 Angular- und
  310 Worker-Tests) und `npm run format:check` – alle grün. Zusätzlich echte
  Browserprüfung: `ng serve` lokal gestartet, Liste, Neuanlage und ausgefülltes Formular
  mit Wartungsterminen per Playwright/Chromium bei 1280×900 und 390×844 (mobil)
  screenshotet und visuell geprüft – Navigation, Filter, Formular, Ampel-Farben und
  Button-Zustände (deaktivierte zweite HU, aktiviertes Speichern nach gültiger Eingabe)
  wie erwartet, responsive Umbrüche bei mobiler Breite korrekt. Kein Worker in dieser
  Prüfung angebunden, daher API-Fehleranzeige sichtbar – das ist der erwartete Zustand
  ohne Backend.

## AP-F4 – Kilometererfassung, QR-Codes und Druckbogen

- `qrcode` (MIT) als neue Abhängigkeit über `npx npm@11 install` ergänzt, Lockfile
  konsistent. `src/app/fahrzeuge/services/fahrzeug-qr.ts`: statischer Import darin,
  dynamisch von den Aufrufern geladen (analog `excel-lesen.ts`/`excel-schreiben.ts`).
  Ziel-URLs sind absolute `${origin}/f/<UUID>` bzw. `.../km` – dieselben Kurzpfade aus
  AP-F2, kein neues Routenschema.
- `PDF_FARBEN` aus `pdf-export.service.ts` exportiert statt einer zweiten Palette für den
  neuen Druckbogen; `FahrzeugDruckbogenService` (nicht als freie Funktion, sondern als
  Dienst wie `PdfExportService` – Angulars Testharness verbietet `vi.mock` auf relative
  Importe, ein injizierbarer Dienst bleibt dagegen wie gewohnt über `TestBed` ersetzbar)
  erzeugt ein A4-Blatt mit beiden QR-Codes als eingebettetem SVG (pdfmake `ContentSvg`,
  keine Rasterung nötig). Papierformat und Stückzahl je Blatt sind weiterhin offen (siehe
  Konzept, Abschnitt 9); dieser Bogen druckt einen Satz pro Fahrzeug.
- `ablesung-store.service.ts`: eigener, schlanker Store nur für Kilometerablesungen
  (Verlauf laden, eine Ablesung anhängen), getrennt von `fahrzeug-store.service.ts`, das
  ausschließlich Stammdaten und deren Bearbeitungszustand verwaltet.
- `/#/fahrzeuge/<UUID>/km`: eigene, bewusst minimale Erfassungsseite (großes Zahlenfeld,
  Datum, optionale Bemerkung, letzter bekannter Stand als Kontext). Die Quelle einer
  Ablesung (`qr` vs. `formular`) wird ehrlich unterschieden: der Worker-Kurzlink hängt
  `?quelle=qr` an die Weiterleitung an (`worker/src/fahrzeuge.ts`,
  `kurzlinkWeiterleitung`), die Seite fällt ohne diesen Parameter auf `formular` zurück.
  Ein Plausibilitätshinweis (Rückschritt/großer Sprung, aus AP-F1) warnt, blockiert das
  Speichern aber nicht.
- `fahrzeug-detail`: neue Abschnitte „Kilometerstand“ (Jahresbilanz aus
  `berechneJahresbilanz`, Verlauf, Korrekturweg – ein neuer Datensatz mit `quelle:
'korrektur'` und Verweis über `korrigiert`, nie ein Update einer bestehenden Ablesung)
  und „QR-Codes“ (Bildschirmvorschau als PNG-Data-URL, Druckbogen-Download); beide nur für
  bereits gespeicherte Fahrzeuge sichtbar.
- **Echten Fehler in `ApiFahrzeugStorage.ladeFahrzeug` bei der Browserprüfung gefunden und
  behoben**: die Methode las den Antwortkörper direkt mit `.json()`, ohne vorher den
  Content-Type zu prüfen (anders als `WorkerClient.json()`). Ohne Worker beziehungsweise
  bei einer unerwarteten HTML-Antwort erschien ein roher `Unexpected token '<' … is not
valid JSON` statt einer verständlichen Fehlermeldung. Jetzt dieselbe Prüfung wie im
  gemeinsamen Client, mit Test.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (341 Angular- und
  310 Worker-Tests), `npm run format:check` – alle grün. Echte Browserprüfung mit
  `ng serve` und Playwright/Chromium: Erfassungsseite und Detailseite eines neuen
  Fahrzeugs bei 390×844 und 1280×900 geprüft, inklusive der beschriebenen Fehlerkorrektur
  (Screenshot vorher/nachher). Die QR-/Kilometerabschnitte selbst ließen sich ohne
  angebundenen Worker nicht mit echten Daten befüllen und damit nicht im Browser
  fotografieren – ihre Erzeugung ist stattdessen durch Unit-Tests abgesichert (echte
  `qrcode`-PNG-Data-URLs, kein Mock). Das bleibt für eine spätere Runde mit echtem Backend
  offen.

## AP-F5 – Fuhrpark-Dashboard

Umsetzung der im Konzept vorgesehenen Routenaufteilung: das Dashboard ist jetzt die
Startseite des Moduls, die bisherige Liste ist auf `/fahrzeuge/liste` gewandert.
`fahrzeug-detail`s Zurück-Pfeil verweist entsprechend auf `/fahrzeuge/liste` statt auf das
Dashboard. Diese Umstellung war unkritisch, weil das Modul noch nicht produktiv läuft.

- `fahrzeuge.routes.ts`: `''` → `FahrzeugDashboard`, `'liste'` → `FahrzeugListe`
  (unverändert), `'neu'`/`':id/km'`/`':id'` wie zuvor.
- `fahrzeug-dashboard`: „Nächste Wartungen“ sammelt alle offenen (nicht erledigten)
  Wartungstermine über alle Fahrzeuge mit `ermittleWartungsstatus` (unverändert aus AP-F1)
  und sortiert nach Fälligkeit. „Kilometerbilanz“ lädt je Fahrzeug die Ablesungshistorie
  und berechnet `berechneJahresbilanz`; da es keinen zentralen Ablesungs-Endpunkt über
  alle Fahrzeuge gibt (bewusst, siehe Konzept), sind das so viele Anfragen wie Fahrzeuge –
  bei der erwarteten Fuhrparkgröße unproblematisch. `Promise.allSettled` statt
  `Promise.all`: ein einzelnes fehlgeschlagenes Fahrzeug blockiert nicht die Bilanzen der
  übrigen, meldet aber einen Sammel­hinweis.
- Fahrzeuge ohne Ablesung seit über 30 Tagen (`hatAbleseLuecke`, unverändert aus AP-F1)
  werden in der Kilometerliste gesondert markiert.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (346 Angular- und
  310 Worker-Tests), `npm run format:check` – alle grün. Browserprüfung mit `ng serve` und
  Playwright/Chromium bei 1280×900 und 390×844: Dashboard und die verschobene Liste unter
  `/fahrzeuge/liste` laden und brechen nicht um, Fehleranzeige ohne Worker wie erwartet.
  Die befüllten Wartungs-/Kilometerabschnitte selbst konnten mangels Backend nicht mit
  echten Daten fotografiert werden; ihre Berechnung ist durch Unit-Tests mit mehreren
  Fahrzeugen und einem gezielt fehlschlagenden Ablesungsabruf abgesichert.

## AP-F6 – Integration in den Einsatzplaner

Der Einsatzplaner bezieht Fahrzeuge jetzt aus dem Fahrzeugmodul statt aus der leeren
Konstante `einsatz/data/fahrzeuge.ts` (entfernt). Die Einsatzmodelle bleiben dabei
unverändert – wie im Konzept (Abschnitt 2 „Verhältnis zum Bestand“) festgelegt.

- Neuer `einsatz/services/fahrzeuge-quelle.service.ts`: schmaler, schreibgeschützter
  Übersetzer von `Fahrzeugstamm` (Fahrzeugmodul) auf das bestehende `Fahrzeug`
  (Einsatzmodell, `{ seriennummer, funkruf, hiorgId }`). Keine Vereinheitlichung der
  beiden Fachmodelle: `funkrufname` → `funkruf`, die optionale `fahrgestellnummer` → die
  bislang ungenutzte `seriennummer` (fachlich dieselbe Fahrzeugkennung), `hiorgId` bleibt
  leer, weil das Fahrzeugmodul keine HiOrg-Kennung führt – eine spätere Übernahme aus EFS
  braucht zuerst einen fachlichen Nachweis (Konzept, Abschnitt 9).
- `efs-api.service.ts` (`matchFahrzeug`) und `planning-editor.ts` (`filteredFahrzeuge`)
  lesen jetzt über diesen Dienst statt der statischen `FAHRZEUGE`-Liste.
  `sicherstellenGeladen()` löst das Laden beim ersten Zugriff aus, spätere Aufrufe sind
  ein günstiger No-op.
- **Eine echte Regression beim Umbau vermieden**: mit echten Fahrgestellnummern in der
  Liste hätte `matchFahrzeug`s bisheriger Vergleich `v.hiorgId === em.fugcode` bei einem
  leeren `fugcode` aus EFS auf eine leere `hiorgId` (jetzt immer `''`) treffen und
  fälschlich das erste Fahrzeug der Liste zurückgeben können. Beide Vergleichspfade prüfen
  jetzt zuerst, dass der EFS-Wert selbst nicht leer ist, mit Test.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (351 Angular- und
  310 Worker-Tests), `npm run format:check`, `npm run deploy:dry-run` – alle grün.
  Browserprüfung mit `ng serve`/Playwright: neue Planung angelegt, Posten erstellt, das
  Fahrzeugfeld im Editor geöffnet – keine Konsolenfehler, leere Trefferliste wie erwartet
  ohne angebundenen Worker.

## Nachtrag – Jahresanfangsstand nachtragen, Material-Eingabefelder, Detailseite

Nachbesserung an der Kilometerbilanz und den Eingabeformularen des Fahrzeugmoduls, ohne
dass diese ein eigenes AP-Kürzel bekommen hätten:

- `kilometer-soll.ts` (`ermittleJahresstartstand`): eine ersatzweise verwendete erste
  Ablesung des Jahres gilt jetzt genau dann als vollwertiger Jahresstartstand (nicht mehr
  `unvollstaendig`), wenn sie exakt auf den 1.1. datiert ist. Ohne diese Lockerung ließ
  sich der Jahresvergleich nie „vollständig" bekommen, sobald ein Fahrzeug erst im
  laufenden Jahr erfasst wurde – der Warnhinweis blieb trotz bewusst nachgetragenem
  Startwert stehen.
- `fahrzeug-detail`: neuer Button „Jahresanfang nachtragen" im Abschnitt
  „Kilometerstand" öffnet ein Formular mit auf den 1.1. des laufenden Jahres vorbelegtem,
  aber änderbarem Datum, Stand und Bemerkung; speichert über den bestehenden
  `AblesungStoreService.erfassen()` mit `quelle: 'formular'`. Bewusst nicht durch
  `pruefeAblesungPlausibilitaet` geführt, da ein rückwirkend nachgetragenes Datum sonst
  fälschlich als „Rückschritt" gegenüber der jüngsten Ablesung gewertet würde – eine
  eigene Plausibilitätsprüfung für rückwirkende Nachträge ist eine spätere, hier bewusst
  nicht mitgelöste Erweiterung.
- Alle bisher rohen `<input>`-Felder in `fahrzeug-detail` (Wartungstermin-Bezeichnung,
  -Fälligkeit, -Vorlauf; Korrektur- und das neue Nachtrag-Formular) sind jetzt echte
  Material-Formularfelder (`mat-form-field`/`matInput`). Datumsfelder verwenden
  `MatDatepicker` mit `MAT_DATE_LOCALE: 'de-DE'` (gleiches Muster wie in
  `planning-editor.ts`) statt des nativen, browserabhängig formatierten `type="date"` –
  Eingabe und Kalender zeigen jetzt durchgehend das deutsche Format (`TT.MM.JJJJ`).
- `km-erfassung` (mobile QR-Erfassung): Funkrufname und Kennzeichen erscheinen jetzt als
  `tag-chip`-Chips unter der Fahrzeugbezeichnung (gemeinsame, bereits global definierte
  Chip-Klasse aus `styles.less`, keine neue Komponente); der bisherige, aus zwei Feldern
  zusammengesetzte Fließtext ist entfallen. Der Hinweis auf die letzte Ablesung ist von
  „Letzter bekannter Stand: X km am Datum" auf „Kilometerstand: X km" gekürzt. Das native
  `type="date"`-Feld dieser Seite bleibt bewusst unverändert: es ist die mobile
  QR-Erfassung, für die der native Gerätepicker (der die Systemsprache respektiert) der
  bessere Touch-Bedienweg bleibt.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (355 Angular- und
  310 Worker-Tests, u. a. neue Fälle für `ermittleJahresstartstand` und die drei neuen
  `nachtrag*`-Methoden), `npm run format:check` – alle grün. Browserprüfung mit
  `ng serve`/Playwright bei 1280×900: neues Wartungstermin-Datumsfeld zeigt
  `TT.MM.JJJJ`-Format und ein Kalender mit deutschen Monats-/Wochentagsnamen, keine
  Konsolenfehler. Die Nachtragen-Fläche selbst (nur sichtbar für ein bereits gespeichertes
  Fahrzeug) ließ sich mangels angebundenem Worker nicht zusätzlich fotografieren; ihr
  Verhalten ist durch die neuen Komponenten-Tests abgesichert.

## Nachtrag – Kilometerablesungen löschen

Fachlicher Wunsch: einzelne Kilometerablesungen sollen sich wieder löschen lassen. Das
widerspricht der ursprünglichen Konzeptentscheidung „Kilometerstände sind unveränderlich"
(Begründung: nachträgliche Beschönigung der Pflichtkilometer soll erkennbar bleiben). Auf
Nachfrage lautete die fachliche Antwort: **nur Administratoren** sollen künftig löschen
(bzw. korrigieren) dürfen – eine Rolle, die es im Modul noch nicht gibt (bestehende
Entscheidung „Rechte vorerst alle, Rollen später"). Bis zu einer Rollenprüfung steht die
Funktion deshalb jeder geprüften Identität offen; `docs/konzept-fahrzeuge.md` (Abschnitt 8)
und die API-Tabelle in `CLAUDE.md` dokumentieren das ausdrücklich als Übergangszustand.

- Neuer Endpunkt `DELETE /api/fahrzeuge/<UUID>/ablesungen/<UUID>`
  (`worker/src/fahrzeuge.ts`, `loescheAblesung`): löscht endgültig, sperrt aber, solange
  eine andere Ablesung per `korrigiert` auf diese verweist (409 `ABLESUNG_HAT_KORREKTUR`)
  – sonst zeigte eine bestehende Korrektur ins Leere. 404, wenn die Ablesung für dieses
  Fahrzeug nicht existiert. Der Migrationskommentar in
  `worker/migrations/0001_fahrzeuge.sql` ist entsprechend angepasst (keine Schemaänderung
  nötig).
- `FahrzeugStorage.loescheAblesung()` ergänzt den gemeinsamen Vertrag; neue
  `AblesungHatKorrekturFehler`-Fehlerklasse neben der bestehenden
  `FahrzeugKonfliktFehler`. `ApiFahrzeugStorage` übersetzt HTTP 409 entsprechend,
  `InMemoryFahrzeugStorage` bildet dieselbe Regel lokal für Tests nach.
  `AblesungStoreService.loeschen(fahrzeugId, ablesungId)` entfernt die Ablesung optimistisch
  erst nach erfolgreicher Serverantwort aus der lokalen Liste.
- `fahrzeug-detail`: neuer Löschen-Button je Ablesungszeile, mit Bestätigungsdialog über
  `DialogDienst` („endgültig, nicht wiederherstellbar"). Ein clientseitiges `hatKorrektur()`
  deaktiviert den Button bereits vorab für korrigierte Ablesungen (mit Tooltip) – der Server
  bleibt die verbindliche Prüfung, das ist nur eine vorweggenommene Fehlermeldung.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (364 Angular- und
  314 Worker-Tests, u. a. neue Fälle für den DELETE-Endpunkt, beide Storage-Adapter, den
  Store und die Komponente), `npm run format:check`, `npm run deploy:dry-run` – alle grün.
  Browserprüfung mit `ng serve`/Playwright bei 1280×900 auf `/fahrzeuge/neu` und
  `/fahrzeuge/liste`: keine Konsolenfehler. Der Löschen-Button selbst (nur sichtbar für ein
  bereits gespeichertes Fahrzeug mit Ablesungen) ließ sich mangels angebundenem Worker nicht
  zusätzlich fotografieren; sein Verhalten ist durch die neuen Tests auf allen Schichten
  (Worker, beide Storage-Adapter, Store, Komponente) abgesichert.

## Nachtrag – Fuhrpark-Seite als Dashboard mit Tabs, Kilometerbilanz als Fortschrittsbalken

Fachlicher Wunsch: `/fahrzeuge` stärker als Dashboard aufbauen, mit zusätzlichen Tabs
„Liste Fahrzeuge" und „Liste Wartungen", und die Kilometerbilanz visuell als
Fortschrittsbalken mit Restwert statt als reinem Fließtext.

- `fahrzeug-dashboard` bekommt einen `mat-tab-group` mit drei Tabs: **Übersicht** (bisheriger
  Dashboardinhalt, jetzt als Kartenraster: „Nächste Wartungen" zeigt nur noch die fünf
  dringendsten Termine mit einem „Alle anzeigen"-Link in den Wartungen-Tab; „Kilometerbilanz"
  zeigt je Fahrzeug eine kleine Karte mit Fortschrittsbalken), **Liste Fahrzeuge** (die
  bestehende `FahrzeugListe` eingebettet) und **Liste Wartungen** (neue, vollständige Liste
  aller Wartungstermine über alle Fahrzeuge, mit Umschalter für bereits erledigte Termine).
- `FahrzeugListe` bekommt ein `eingebettet`-Eingabesignal: blendet die eigene Kopfleiste aus
  und lädt die Liste nicht erneut (das Dashboard hat `store.fahrzeuge()` bereits gefüllt) –
  die eigenständige Route `/fahrzeuge/liste` bleibt unverändert bestehen (z. B. als
  Rücksprungziel von der Detailseite), verhält sich dort wie zuvor.
- Neue Komponente `fahrzeuge/components/kilometer-bilanz`: stellt eine
  `KilometerJahresbilanz` als `mat-progress-bar` (gefahren/Soll) mit Restwert dar, grün
  hervorgehoben bei erreichtem Jahresziel. Von Dashboard (je Fahrzeug in der
  Kilometerbilanz-Karte) und `fahrzeug-detail` (Kilometerstand-Abschnitt) gemeinsam genutzt,
  damit beide Stellen dieselbe Darstellung zeigen statt zweier gepflegter Textvarianten.
- Neue Komponente `fahrzeuge/components/wartungen-liste`: vollständige, filterbare
  Wartungsliste über alle Fahrzeuge (Standard: nur offene Termine), als eigener Dashboard-Tab.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (373 Angular- und
  314 Worker-Tests, u. a. neue Spezifikationen für beide neuen Komponenten und die
  Dashboard-Tab-Logik), `npm run format:check`, `npm run deploy:dry-run` – alle grün.
  Browserprüfung mit `ng serve`/Playwright bei 1280×900 und 390×844: `/api/fahrzeuge` und
  `/api/fahrzeuge/*/ablesungen` über Playwrights Netzwerk-Mocking mit Testdaten beantwortet
  (kein echter Worker nötig), alle drei Tabs, der Fortschrittsbalken in beiden Zuständen
  (Rest offen/rot, Jahresziel erreicht/grün) und der Erledigt-Umschalter der Wartungsliste
  visuell geprüft; mobile Tableiste nutzt Material-eigene Scroll-Pfeile, Karten brechen
  einspaltig um. Keine Konsolenfehler.

### Nachtrag – Ablese-Lücke als Datum statt Textfloskel

„seit über 30 Tagen keine Ablesung" ersetzt durch einen Chip mit dem tatsächlichen Datum der
letzten Ablesung („Letzte Ablesung 01.06.2026"), ohne Ablesung „Keine Ablesung" – konkreter
als die vage Zeitangabe und ohne zusätzliche Rechnung in der Vorlage.
`BilanzMitFahrzeug` führt dafür `letzteAblesungAm` mit; Test ergänzt.

## Nachtrag – Expansion Panels und Änderungsprotokoll auf der Fahrzeugdetailseite

Zwei fachliche Wünsche: die Abschnitte der Fahrzeugdetailseite sollen aufklappbar sein statt
starr untereinanderzustehen, und am Ende soll ein neuer Abschnitt „Änderungsprotokoll" jede
Änderung am Fahrzeug samt Persistenz zeigen.

- `fahrzeug-detail`: alle Abschnitte (Stammdaten, Wartungstermine, Kilometerstand, QR-Codes)
  sind jetzt `mat-expansion-panel`s in einem `mat-accordion` mit `multi` (mehrere gleichzeitig
  offen). Stammdaten ist vorbelegt geöffnet, die übrigen starten eingeklappt. Aktionsleisten
  (z. B. „Weiterer Termin", „Kilometerstand erfassen"), die vorher neben der Überschrift
  standen, sind an den Anfang des jeweiligen Panelinhalts gewandert – ein Klick darauf soll
  nicht zugleich das Panel zu- oder aufklappen.
- Neuer Abschnitt **Änderungsprotokoll** am Ende, nur für bereits gespeicherte Fahrzeuge:
  zeigt jeden protokollierten Eintrag mit Zeitpunkt, wer und einer (bei mehreren Feldern
  mehrzeiligen) Beschreibung.
- **Protokollierung inklusive Persistenz**, vollständig serverseitig:
  - Neue Tabelle `fahrzeug_aenderungen` (`worker/migrations/0002_fahrzeug_aenderungen.sql`),
    direkt auf der echten D1-Datenbank angelegt. Ausschließlich lesend über
    `GET /api/fahrzeuge/<UUID>/aenderungen` erreichbar; kein Endpunkt, über den ein Client
    selbst einen Eintrag schreiben könnte.
  - `worker/src/fahrzeuge.ts`: `protokolliereAenderung()` schreibt einen Eintrag als
    Nebeneffekt von Fahrzeuganlage, Stammdaten-/Wartungsänderung (`diffFahrzeug` /
    `diffWartungstermine` vergleichen alten und neuen Stand feldweise; kein Eintrag ohne
    echte Änderung), Kilometererfassung und Kilometerlöschung. `beschreibung` entsteht immer
    aus dem tatsächlichen Unterschied, nie aus einer Clienteingabe.
  - `FahrzeugStorage.ladeAenderungen()` im gemeinsamen Vertrag ergänzt; `ApiFahrzeugStorage`
    liest darüber, `InMemoryFahrzeugStorage` bildet eine vereinfachte Version derselben Regel
    für Fachtests nach. Neuer `AenderungsprotokollStoreService` (analog
    `AblesungStoreService`) lädt die Liste in `fahrzeug-detail`.
  - `docs/konzept-fahrzeuge.md` (neuer Unterabschnitt „Änderungsprotokoll (Nachtrag)"),
    `CLAUDE.md` und `worker/README.md` entsprechend ergänzt.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (382 Angular- und
  321 Worker-Tests, u. a. neue Fälle für den diffbasierten Protokolleintrag bei Anlage,
  Stammdaten-, Wartungs-, Ablesungsänderungen in Worker- und In-Memory-Adapter),
  `npm run format:check`, `npm run deploy:dry-run` – alle grün. Browserprüfung mit
  `ng serve`/Playwright bei 1280×1100 und 390×844 gegen gemocktes `/api/fahrzeuge/<id>`,
  `/ablesungen` und `/aenderungen`: Stammdaten startet geöffnet, übrige Panels lassen sich
  unabhängig auf-/zuklappen, das Änderungsprotokoll zeigt eine mehrzeilige Beschreibung
  korrekt als Liste, mobile Ansicht bricht sauber um. Keine Konsolenfehler.

## HiOrg-Kalender: beide Zeitrichtungen statt fester Konfiguration

Die HiOrg-API kann pro Abruf nur in eine Richtung schauen: `monate` in der konfigurierten
Feed-URL zählt ab heute entweder vorwärts (positiv) oder zurück (negativ), nie beides. Bei
fest im Secret konfigurierter Richtung blieb deshalb eine Zeitrichtung im Jahresplan immer
unerreichbar – je nachdem, ob `HIORGSERVER_CALENDER_FEED` mit positivem oder negativem
`monate` eingerichtet ist.

- `verarbeiteHiorgKalender()` (`worker/src/hiorg-kalender.ts`) erlaubt jetzt genau einen
  optionalen Anfrageparameter `monat=JJJJ-MM` – der im Jahresplan gerade angeschaute Monat.
  Der Worker berechnet daraus den Abstand zum heutigen Monat (`Intl.DateTimeFormat` mit
  `timeZone: 'Europe/Berlin'`, nie eine reine UTC-Rechnung) und setzt `monate` mit dem
  passenden Vorzeichen und ausreichend Vorlauf (`Abstand + 1` vorwärts, `Abstand - 1`
  zurück). Ein fehlendes `monat` gilt wie der laufende Monat (`monate=1`). Ein falsches
  Format oder ein zusätzlicher Parameter liefert `400 / HIORG_KALENDER_ANFRAGE_UNGUELTIG`.
- **Zweite, tiefergehende Korrektur in derselben Runde:** `HIORGSERVER_CALENDER_FEED` war
  bisher die vollständige Feed-URL; das Secret enthält jetzt nur noch den `lab`-Tokenwert.
  Host (`www.hiorg-server.de`), Pfad (`/termine.php`) und die übrigen Anfrageparameter
  (`ov=biel`, `termin=1`, `dienst=1`, `auchint=1`, `zr_dienst=1`, `json=1`) sind als
  `FEED_URL_BASIS`/`FESTE_FEED_PARAMETER` fest im Worker hinterlegt und werden serverseitig
  ergänzt – dasselbe Muster wie `apikey`/`version`/`action` beim EFS-Ziel. `ov=biel` stand
  als Pflichtparameter der Ereignis-Detaillinks (`hiorg-kalender.model.ts`) ohnehin schon
  unverschlüsselt im Repository. Wer das Secret zuvor auf die vollständige URL gesetzt
  hatte, muss es auf den reinen `lab`-Wert umstellen, sonst antwortet der Worker mit
  `503 / HIORG_KALENDER_KONFIGURATION_FEHLT`.
- `HiorgKalenderService.lade()` (`src/app/ausbildung/services/hiorg-kalender.service.ts`)
  nimmt jetzt ein Optionsobjekt `{ monat?, erzwingen? }` statt eines einzelnen
  `erzwingen`-Flags entgegen und lädt bei einem Monatswechsel automatisch neu, auch ohne
  `erzwingen`.
- `Jahresplan` (`src/app/ausbildung/pages/jahresplan/jahresplan.ts`) übergibt bei jedem
  Wechsel von Jahr oder angeschautem Monat den Monat als `JJJJ-MM`; bei „Ganzes Jahr" gilt
  dieselbe Auswahl wie beim bestehenden automatischen Zurücksetzen des Monats: laufender
  Monat im laufenden Jahr, sonst Januar.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm run worker:test` (288
Worker-Tests) und `npm run format:check` – alle grün. Kein Abruf gegen den echten
HiOrg-Feed (Secret liegt in dieser Umgebung nicht vor) und keine Browserprüfung in dieser
Runde.

## Verwaltungsbereich mit CSV-Stammdatenimport für Fahrzeuge

Fachlicher Anlass: das Fahrzeugmodul zwang bis hierher dazu, jedes Fahrzeug einzeln über
`/fahrzeuge/neu` anzulegen — eine Übernahme aus HiOrg ist mangels nachgewiesener
EFS-Aktion weiterhin blockiert (Konzept Abschnitt 9). Zugleich fehlte ein Ort für
Aufgaben, die ganze Stammdatenbestände betreffen.

- **Neuer Bereich Verwaltung** (`/verwaltung`, `src/app/verwaltung/`) als vierter
  Navigationspunkt in `app.html` und als vierte Kachel auf der Startseite. Er enthält nur
  den Einstieg; erste Aufgabe ist der Fahrzeugimport. Der Bereich hat **kein
  Rollenmodell** und ist kein Zugriffsschutz — jede geprüfte Anmeldung sieht ihn, was auf
  der Seite selbst so benannt wird. Er ist der Andockpunkt für eine spätere Admin-Rolle.
- **CSV-Leser** `src/app/kern/text/csv.ts` (`leseCsv`, `schreibeCsv`): reine Funktionen
  ohne Bibliothek, mit Byte-Order-Mark, Trennererkennung (`;`, `,`, Tabulator),
  RFC-4180-Anführungszeichen, eingebetteten Umbrüchen und CRLF.
- **Importfachlogik** `src/app/fahrzeuge/services/fahrzeug-import.ts`: Spaltenvertrag mit
  Pflichtspalten `bezeichnung` und `kennzeichen`, allem Weiteren optional, `eigentuemer`
  mit Vorgabe „Organisation", HU-Fälligkeit in `JJJJ-MM-TT` oder `TT.MM.JJJJ`. Geprüft
  wird über die bestehenden Guards aus `fahrzeug-pruefung.ts`, nicht über eine zweite
  Prüfschicht. Nur die HU wird als Prüftermin übernommen.
- **Einmaligkeit je Kennzeichen**: tolerant normalisierter Vergleich (Großschreibung ohne
  Leerzeichen, Bindestriche, Punkte) gegen den Bestand und gegen die bereits gelesenen
  Zeilen derselben Datei. Vor dem Schreiben liest
  `fahrzeug-import-store.service.ts` den Bestand erneut und bewertet die Vorschau neu.
  Ein abgeschlossener Lauf sperrt den Startknopf, bis eine Datei neu gewählt wird.
- **Keine neue API-Oberfläche, keine Migration**: der Import ruft je Zeile
  `speichereFahrzeug(fahrzeug, null)` und damit `POST /api/fahrzeuge` mit
  `If-None-Match: *`. `worker/` bleibt unangetastet; jede angelegte Zeile erzeugt
  serverseitig den Protokolleintrag „Fahrzeug angelegt".
- **Oberfläche** `src/app/fahrzeuge/pages/fahrzeug-import/`: Mustervorlage herunterladen,
  Datei wählen, Vorschau mit Befund je Zeile, Bestätigungsdialog über `DialogDienst`,
  Fortschrittsbalken, Bericht mit CSV-Download.

**Bewusst offen geblieben:** Der Import ist nicht transaktional — ein Abbruch mittendrin
lässt die bereits angelegten Fahrzeuge stehen.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (427 Angular-Tests,
329 Worker-Tests) und `npm run format:check` — alle grün. `npm run worker:test`,
`npm run test:spa` und `npm run deploy:dry-run` in dieser Runde nicht nötig beziehungsweise
nicht ausgeführt, weil weder `worker/` noch die Migrationen berührt wurden; `test:spa`
bleibt wie zuvor dokumentiert blockiert.

Browserprüfung mit `ng serve`/Playwright bei 1440×1000 und 400×850 gegen gemocktes
`GET`/`POST /api/fahrzeuge`: Mustervorlage lädt mit Byte-Order-Mark und Semikolon
herunter; eine Testdatei mit vier Zeilen (vollständig, nur Pflichtfelder, ungültige FIN,
Schreibvariante eines bereits gelesenen Kennzeichens) wird als „2 werden angelegt,
1 doppelt in der Datei, 1 fehlerhaft" bewertet; der Import legt genau zwei Fahrzeuge an;
derselbe zweite Lauf weist alle vier Zeilen ab und legt nichts hinzu, der Startknopf
bleibt gesperrt. Mobile Ansicht bricht sauber um, keine Konsolenfehler. Kein Lauf gegen
den echten Worker mit D1 und keine realen Fahrzeugdaten.

### Nachtrag in derselben Runde: Kennzeichen wird in der Datenbank eindeutig

Die Einmaligkeit sollte auf Wunsch nicht nur im Import gelten, sondern für jedes
Kennzeichen im Bestand. Sie ist damit keine Regel der Oberfläche mehr, sondern eine Zusage
der Datenbank.

- Neue Migration `worker/migrations/0003_kennzeichen_eindeutig.sql`: eindeutiger Index auf
  der Vergleichsform `upper(replace(replace(replace(kennzeichen,' ',''),'-',''),'.',''))`.
  Bewusst **partiell** (`WHERE ... <> ''`), damit ein leeres Kennzeichen weiterhin erlaubt
  und mehrfach möglich bleibt — das Datenmodell lässt es zu.
- `worker/src/fahrzeuge.ts` prüft in `kennzeichenVergeben()` vor Anlage **und** Änderung
  und antwortet mit `409 / FAHRZEUG_KENNZEICHEN_VERGEBEN`. Verliert die Prüfung das Rennen
  gegen eine gleichzeitige Anfrage, wird die Indexverletzung aus `INSERT`/`UPDATE` in
  dieselbe Antwort übersetzt statt in das bisherige pauschale `412` beziehungsweise einen
  generischen `502`. Der Versionskonflikt bleibt unverändert bei `412`.
- Die Fachschicht bekommt einen eigenen `KennzeichenVergebenFehler` neben dem
  `FahrzeugKonfliktFehler`: Neuladen hilft hier nicht, das Kennzeichen selbst muss geändert
  werden. `FahrzeugStoreService` setzt deshalb bewusst **kein** `speicherKonflikt`, sodass
  die Detailseite eine schlichte Fehlermeldung zeigt statt des Banners „neu laden und
  zusammenführen".
- Die Vergleichsform liegt jetzt in `src/app/fahrzeuge/services/kennzeichen.ts` (aus der
  Importlogik herausgelöst) und existiert bewusst dreifach: Index, SQL-Ausdruck im Worker,
  TypeScript für Anzeige und Vorschau. Der Unterschied zwischen SQLites ASCII-`upper()`
  und `toUpperCase()` ist notiert: die Oberfläche warnt eher zu früh als zu spät.
- `InMemoryFahrzeugStorage` und `FakeFahrzeugeDb` bilden den Index nach; im Fake sind
  Indexzugriff (`indexTreffer`) und Vorabprüfung (`vorabTreffer`) getrennt, damit ein Test
  das Rennen zwischen beiden nachstellen kann.

Geprüft: `npm run build`, `npm test` (434 Angular-Tests, 336 Worker-Tests),
`npm run format:check`, `npm run worker:check`, `npm run worker:test` und
`npm run deploy:dry-run` — alle grün. `npm run test:spa` scheitert weiterhin am bekannten
Bestandsfehler (`MiniflareCoreError [ERR_VALIDATION]`, `workers: undefined` in
`worker/tests/spa-routing.mjs`); das ist unverändert und nicht durch diese Änderung
verursacht.

Browserprüfung mit `ng serve`/Playwright bei 1440×1000 gegen ein `/api/fahrzeuge`, das wie
der geänderte Worker antwortet: Die Importvorschau hält bei leerer Bestandsliste beide
Zeilen für frei, der Server weist eine davon mit 409 ab, und der Bericht nennt den Grund
„Zu diesem Kennzeichen ist bereits ein Fahrzeug angelegt." Dieselbe Abweisung erscheint
bei manueller Anlage über `/fahrzeuge/neu` mit der Schreibvariante `xy te 123` als
Fehlerhinweis über dem Formular, ohne Konfliktbanner. Keine Anwendungsfehler in der
Konsole (die beiden Meldungen dort sind die 409-Antworten selbst).

**Offen und ausdrücklich nicht erledigt:** Die Migration ist **nicht** auf die produktive
D1-Datenbank angewendet. Das muss vor dem Ausrollen geschehen und scheitert, solange dort
Doubletten liegen — die Prüfabfrage steht als Kommentar in der Migrationsdatei, der Befehl
in `worker/README.md`. Solange die Migration fehlt, greift nur die Vorabprüfung des
Workers; ein Rennen zwischen zwei gleichzeitigen Anfragen bliebe dann ungeschützt.

## Benutzerverwaltung: Anmeldungen einsehen und Rollen zuweisen

Fachlicher Anlass: Cloudflare Access entscheidet bereits, wer sich anmelden darf, aber die
App selbst kannte weder eine Liste der bekannten Personen noch irgendeine Rollenzuordnung.
Ziel war zunächst nur Einsehen und Rollenvergabe, kein Anlegen von Zugängen — das bleibt
Sache der Access-Zugriffsliste außerhalb dieser App.

- **Neue eigene D1-Datenbank `BENUTZER_DB`** (`stationwizard-benutzer`,
  `worker/migrations/0004_benutzer.sql`), getrennt von `FAHRZEUGE_DB`, damit die
  Fachdomänen getrennt bleiben. Tabelle `benutzer`: `email` als Primärschlüssel, `rolle`
  (höchstens eine Hauptrolle oder `NULL`), `sonderrollen` als JSON-Array (aktuell nur
  `verwaltungshelfer`, absichtlich als Array für künftige weitere Sonderrollen ohne
  Schemaänderung), sowie erster/letzter Zugriff und wer die Rolle zuletzt geändert hat.
- **Sechs Hauptrollen** wie vom Auftraggeber benannt: Zugführung, Gruppenführung Sanität,
  Gruppenführung Betreuung, Gruppenführung TeSi, Gruppenführung Führung, Helfer. Die
  Sonderrolle Verwaltungshelfer ist unabhängig von der Hauptrolle kombinierbar.

  **Nachtrag 16.09.2026, hier bisher nicht festgehalten:** inzwischen gibt es eine siebte
  Hauptrolle `gruppenfuehrung-verpflegung` und eine zweite Sonderrolle `sanitaetsdienste`
  (für die Einsatzplanung/PEP). Für Verpflegung sind fachlich keine Fahrzeuge vorgesehen —
  diese Gruppenführung kann deshalb keine Kilometermeldung freigeben (siehe AP-Ö).
  Ebenfalls nachgetragen: Fahrzeuge haben seit `worker/migrations/0006_fahrzeug_gruppe.sql`
  ein Pflichtfeld `gruppe` (Betreuung, TeSi, Führung, Sanität, Vorgabe Führung). Es ist die
  Grundlage dafür, dass eine Gruppenführung genau die Fahrzeuge ihrer Gruppe freigeben kann.

- **`worker/src/benutzer.ts`**: `registriereZugriff()` merkt eine Anmeldung vor (erster
  Zugriff legt die Zeile an, jeder weitere aktualisiert nur den Zeitstempel) und wird
  best-effort aus dem bestehenden `GET /api/benutzer` aufgerufen — die Shell ruft diesen
  Endpunkt ohnehin einmal je Sitzungsstart ab, ein zusätzlicher Aufruf war nicht nötig. Ein
  Fehler dabei verhindert nicht die eigentliche Antwort. Neue Endpunkte
  `GET /api/benutzerverwaltung` (Liste) und `PUT /api/benutzerverwaltung/<E-Mail>` (Rolle
  setzen, 404 ohne vorherige Anmeldung).
- **Rollenvergabe ist vorerst jeder geprüften Identität möglich** — dieselbe
  Übergangslösung wie beim Löschen einer Ablesung im Fahrzeugmodul („Rechte vorerst alle,
  Rollen später"): es gibt noch keine Rolle, die eine Berechtigung dafür prüfen könnte,
  bevor diese Tabelle überhaupt existiert. Eine spätere Admin-Rolle soll dies einschränken.
- **Oberfläche** `src/app/benutzerverwaltung/pages/benutzer-liste/`, verlinkt als neue
  Kachel unter `/verwaltung/benutzer`: Liste aller bekannten Anmeldungen mit letztem
  Zugriff, Rollenauswahl und Sonderrollen-Checkbox je Person, Änderungen speichern sofort.
  Domäne (`src/app/benutzerverwaltung/models/`) und Persistenz
  (`storage/api-benutzerverwaltung-storage.ts`) strikt getrennt, analog zum Fahrzeugmodul.

**Offen und ausdrücklich nicht erledigt:** `BENUTZER_DB` in `worker/wrangler.toml` trägt
noch eine Platzhalter-`database_id`; die echte Datenbank ist **nicht** angelegt und die
Migration **nicht** angewendet (Befehle in `worker/README.md`, Abschnitt „Benutzerverwaltung
(D1)"). Ohne diesen Schritt liefert `/api/benutzerverwaltung*` bewusst 503 statt eines
Absturzes, und `/api/benutzer` funktioniert unverändert weiter, merkt sich den Zugriff aber
nicht vor.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (463 Angular-Tests,
351 Worker-Tests), `npm run format:check`, `npm run worker:test` und
`npm run deploy:dry-run` — alle grün; `deploy:dry-run` bestätigt das neue `BENUTZER_DB`-
Binding. `npm run test:spa` in dieser Runde nicht ausgeführt, weil unverändert wie zuvor
dokumentiert blockiert. Keine Browserprüfung in dieser Runde — die neue Seite wurde nicht
in `ng serve` gegen einen echten oder gemockten Worker geöffnet.

### Nachtrag in derselben Runde: echte D1-Datenbank angelegt

Der reale Deploy-Versuch (Cloudflare Workers Builds auf dem Feature-Branch) scheiterte
erwartungsgemäß mit `D1 binding 'BENUTZER_DB' references database
'00000000-0000-0000-0000-000000000000' which was not found` — die Platzhalter-`database_id`
existiert naturgemäß nicht. `deploy:dry-run` prüft das nicht, weil er nur lokal gegen die
Konfiguration validiert, nicht gegen das tatsächliche Cloudflare-Konto.

Die Datenbank wurde daraufhin angelegt (`stationwizard-benutzer`, `database_id`
`8d57d55d-8bd2-4701-bbbe-f25a4ee34fa9`), die Migration `0004_benutzer.sql` darauf
angewendet und `worker/wrangler.toml` mit der echten `database_id` aktualisiert. Kein
Bestand vorher, also keine Doubletten- oder Datenübernahmeprobleme. `worker/README.md`
entsprechend nachgezogen: der Abschnitt „Benutzerverwaltung (D1)" beschreibt jetzt den
erledigten Stand statt eines TODOs.

Nicht erneut ausgeführt in diesem Nachtrag: `npm test`/`build` (unverändert seit der
vorherigen Prüfung in dieser Runde, da nur `wrangler.toml`- und Dokumentationstext
geändert wurden) und keine erneute Browserprüfung.

## HiOrg-Kalender: vollständige Freigabe-URL wieder als Secret zugelassen

**Befund aus dem Betrieb.** `GET /api/hiorg/kalender?monat=2026-09` beantwortet der Worker
produktiv mit `502 / HIORG_KALENDER_ANTWORT_UNGUELTIG`. Das mit
„HiOrg-Kalender: Status/Content-Type/Content-Length bei unlesbarer Antwort loggen"
ergänzte Betreiberlog benennt die Ursache genau: HiOrg antwortet mit **Status 200 und
`Content-Type: text/html; charset=UTF-8`** – also mit einer Seite statt mit dem
JSON-Feed. Der anschließend mitgeschickte browsertypische `User-Agent` hat daran nichts
geändert; der Fehler blieb bestehen.

**Ursache.** Mit „HiOrg-Kalender: beide Zeitrichtungen statt fester Konfiguration" wurde
`HIORGSERVER_CALENDER_FEED` von der vollständigen Freigabe-URL auf den reinen
`lab`-Tokenwert umgestellt; Host, Pfad und die Parameterliste (`ov`, `termin`, `dienst`,
`auchint`, `zr_dienst`, `json`) baut der Worker seither selbst. Diese Liste ist aus einer
einzelnen Freigabe abgeleitet und durch keine HiOrg-Dokumentation belegt, und der Umbau
wurde nie gegen den echten Feed geprüft (das Secret liegt in der Entwicklungsumgebung
nicht vor). Passt die selbst gebaute Adresse nicht zur Einrichtung – oder steht im Secret
weiterhin die vollständige URL, die `pruefeLabToken()` mangels Steuerzeichen anstandslos
durchwinkte und als `lab`-Wert in die Adresse setzte –, liefert HiOrg genau die
beobachtete HTML-Seite. Die für die Umstellung dokumentierte Sperre
(`503 / HIORG_KALENDER_KONFIGURATION_FEHLT` bei einem URL-Secret) trat dabei nie ein.

**Korrektur.** `pruefeFeedZugang()` (`worker/src/hiorg-kalender.ts`) ersetzt
`pruefeLabToken()` und nimmt beide Formen an, erkannt an der Gestalt des Wertes:

- **Vollständige Freigabe-URL** (führend): der Worker ruft genau diese Adresse ab und
  ersetzt darin ausschließlich `monate`. Die je Anfrage passende Zeitrichtung aus der
  vorherigen Runde bleibt damit erhalten. Die URL muss `https:` sein, auf
  `hiorg-server.de` zeigen und darf weder Zugangsdaten im Ursprung noch ein Fragment
  tragen; sonst sperrt `503 / HIORG_KALENDER_KONFIGURATION_FEHLT` wie zuvor.
- **Reiner `lab`-Tokenwert**: unverändertes Verhalten über `FEED_URL_BASIS` und
  `FESTE_FEED_PARAMETER`.

Geheim sind der Tokenwert beziehungsweise die vollständige URL samt ihrer Query-Werte ab
`MIN_GEHEIM_LAENGE` (8 Zeichen). Kurze Schaltwerte (`1`, `biel`) bleiben bewusst außen
vor: sie stehen ohnehin in den öffentlichen Ereignis-Detaillinks und würden als
„Geheimnis" jeden Termin verwerfen, dessen Bezeichnung eine `1` enthält – dieselbe Klasse
Falsch-Positiv wie bei der früheren Prüfung der gesamten Antworthülle.

Das Betreiberlog zu `HIORG_KALENDER_ANTWORT_UNGUELTIG` nennt jetzt zusätzlich die
**Gestalt** des Secrets (`vollständige Freigabe-URL` / `lab-Tokenwert`, nie den Wert) und
weist bei `text/html` ausdrücklich darauf hin, dass HiOrg eine Seite statt JSON liefert.

`CLAUDE.md`, `worker/README.md` und `docs/einrichtung.md` beschreiben wieder beide
zulässigen Secret-Formen; die feste Parameterliste ist dort ausdrücklich als nicht
nachgewiesen gekennzeichnet.

**Bewusst offen geblieben:** Ohne Zugriff auf den echten Feed lässt sich hier nicht
entscheiden, welcher der beiden möglichen Auslöser produktiv zutrifft (URL noch im Secret
oder abweichende Feed-Parameter). Beide führen auf denselben Weg: die vollständige
Freigabe-URL ins Secret eintragen. Ein Abruf gegen `www.hiorg-server.de` ist aus dieser
Umgebung netzseitig gesperrt (`connect_rejected`), ein Nachweis am echten Feed steht
deshalb weiterhin aus.

Geprüft: `npm run worker:check`, `npm run worker:test` (361 Worker-Tests, darunter neun
neue Fälle für die URL-Form: exakte Zieladresse mit ersetztem `monate`, keine Ergänzung
der festen Parameter, Sperre bei fremdem Host/fehlendem TLS/Zugangsdaten im
Ursprung/unlesbarer Adresse, gespiegelter Tokenwert, kurze Schaltwerte als Falsch-Positiv),
`npm run build`, `npm test` (478 Angular-Tests, 361 Worker-Tests),
`npm run format:check` und `npm run deploy:dry-run` – alle grün. Keine Browserprüfung: die
Änderung liegt vollständig im Worker und ändert die Client-Antwort nicht.
`npm run test:spa` bleibt wie zuvor dokumentiert blockiert.

### Nachtrag: Adresse zeichengenau übernehmen, Einfügefehler abfangen, Ziel benennen

Rückmeldung aus dem Betrieb nach dem Deploy der vorstehenden Runde: **unverändert**. Der
Abgleich gegen den ausgelieferten Worker bestätigt, dass die Korrektur live ist (das
Bundle enthält `pruefeFeedZugang()`, `benenneZugang()` und `istHtml()`); die HTML-Antwort
kommt also weiterhin. Die erneute Prüfung der eigenen Umsetzung fand drei Wege, auf denen
sie eine technisch gültige, fachlich aber falsche Adresse erzeugt – jeweils mit genau
diesem Symptom:

- **Neuserialisierung der Freigabe-URL.** `baueZielUrl()` schrieb `monate` über
  `URLSearchParams.set()`. Dieser Schreibvorgang serialisiert den **gesamten**
  Anfrage-String neu: `~` wird zu `%7E`, `/` und `=` in Werten werden kodiert, ein
  Leerzeichen wird zu `+`. Bei einer Adresse, die selbst das Zugangsdatum ist, darf nur
  geändert werden, was geändert werden muss. `setzeMonate()` ersetzt jetzt textuell genau
  das Paar `monate=…` (und hängt es nur an, wenn die Adresse es nicht führt); außerdem
  merkt sich `pruefeFeedZugang()` die unveränderte Zeichenfolge statt `url.href`.
- **HTML-maskiert eingefügter Link.** `…?ov=biel&amp;lab=…` ist eine gültige URL – mit den
  Parametern `ov` und `amp;lab`, also **ohne** `lab`. Da HiOrg Adressen escaped ausgibt
  (der Feed selbst liefert `&amp;` in den Ereignis-Links, siehe `bereinigeEreignisUrl()`),
  ist das ein naheliegender Einfügefehler. Die Entitätendekodierung ist jetzt eine
  gemeinsame Hilfe und läuft auch über die konfigurierte Adresse – nicht über einen reinen
  Tokenwert, der dadurch verfälscht würde.
- **Umschließende Leerzeichen/Zeilenumbrüche** aus der Zwischenablage sperrten den Zugang
  mit 503 statt benutzt zu werden; sie werden jetzt entfernt. Steuerzeichen **innerhalb**
  des Wertes sperren weiterhin.

Damit die nächste Fehlermeldung die Ursache selbst benennt, nennt das Betreiberlog bei
unlesbarer Antwort zusätzlich **Host, Pfad und die Namen der gesendeten Parameter** (nie
deren Werte; Namen stehen ohnehin im Quellcode). Fehlt dort ein Parameter der Freigabe –
etwa `lab` –, steht eine unvollständige Adresse im Secret; stimmt die Liste und HiOrg
antwortet trotzdem mit HTML, bleiben nur noch eine abgelaufene oder zurückgezogene Freigabe
beziehungsweise eine Abweisung des Worker-Abrufs durch HiOrg.

**Weiterhin offen und ehrlich zu benennen:** Keiner dieser drei Wege ist belegt, sondern
nur möglich – ein Abruf gegen den echten Feed ist aus dieser Umgebung netzseitig gesperrt
(`connect_rejected`), und die Logzeile aus dem Betrieb stammt noch aus der Fassung **vor**
der Korrektur. Die entscheidende Auskunft liefert die nächste Zeile zu
`HIORG_KALENDER_ANTWORT_UNGUELTIG`: sie nennt jetzt die Gestalt des Secrets und die
tatsächlich gesendeten Parameternamen.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (478 Angular-Tests,
366 Worker-Tests, darunter fünf neue Fälle: zeichengenaue Adresse mit `+ / = ~ ( ) '` im
Tokenwert, `monate` nur angehängt wenn nicht vorhanden, HTML-maskierte Adresse, Secret mit
umschließenden Leerzeichen, Ziel-/Parameternamen im Log ohne Werte), `npm run worker:test`,
`npm run format:check` und `npm run deploy:dry-run` – alle grün. Keine Browserprüfung
(reine Worker-Änderung, Client-Antwort unverändert); `npm run test:spa` bleibt wie zuvor
dokumentiert blockiert.

## Wochenraster: Tageszellen gedeckelt, HiOrg-Ebene verdichtet

**Ausgangslage:** Eine Kalenderwoche ist **eine** Gitterzeile
(`grid-auto-rows: minmax(72px, 1fr)`, `align-items: stretch`). Ihre Höhe richtete sich
nach dem vollsten Tag, und die Zahl der Karten pro Tag war nach oben offen: Plantermine
und die vollständige HiOrg-Ebene stapelten sich ungedeckelt übereinander. Ein Tag mit
zehn Diensten zog die ganze Woche auf mehrere hundert Pixel, und weil die Zellen
mitwuchsen, spannten Lücken- und Abweichungsmarkierung ihre Farbflächen über die volle
Zeilenhöhe – sechs leere Nachbartage erschienen als große farbige Blöcke.

**Deckelung je Tag.** `services/tages-inhalt.ts` stellt die Karten einer Tageszelle
zusammen und begrenzt sie auf `MAX_KARTEN_PRO_TAG` (3). Ist mehr da, bleiben zwei Karten
stehen und der Rest steckt hinter „+N weitere". Gekürzt wird nach Rang, nicht nach
Reihenfolge: mehrtägige Plantermine zuerst (ein fehlendes Segment risse den Balken mitten
in der Woche ab), dann eintägige Plantermine, dann HiOrg-Einträge mit Namensabweichung,
zuletzt die übrigen HiOrg-Einträge. Die _Anzeige_ behält die Tagesreihenfolge; nur die
Auswahl richtet sich nach dem Rang.

**Tagesdetail.** `components/tag-detail/` zeigt den ganzen Tag in voller Kartenbreite –
ohne Sammelkarte und ohne Deckelung, mit denselben Aktionen wie im Raster. Erreichbar über
„+N weitere", über die HiOrg-Sammelkarte und über ein Symbol in der Tageszeile. Der Dialog
führt nichts selbst aus, sondern gibt die gewählte Aktion als `TagDetailErgebnis` zurück;
Store, Rückgängig, Bestätigungen und Meldungen bleiben im Jahresplan.

**HiOrg-Ebene verdichtet.** Ein Schalter in der Plan-Kopfzeile stellt die Ebene auf
`einzeln`, `gesammelt` (Voreinstellung) oder `aus`. Gesammelt fasst die unauffälligen
Einträge eines Tages zu einer Karte „HiOrg · N Einträge" zusammen, die das Tagesdetail
öffnet; ab zwei Einträgen lohnt das, für einen einzelnen bleibt die normale Karte.
Einträge mit Namensabweichung werden **nie** eingesammelt – sie sind die
Handlungsaufforderung. Das entspricht der Rollenverteilung: Excel ist die führende
Ausbildungsquelle, der Kalenderfeed bleibt Anzeige- und Abgleichquelle. Die Einstellung
gilt nur für die Sitzung und wird nirgends persistiert.

**Markierungen am Inhalt statt an der Zelle.** Lücke und HiOrg-Abweichung sitzen jetzt auf
einem inneren `.tag-inhalt`, der den Inhalt umschließt, statt auf der gestreckten Zelle.
Zwei weitere Layoutfehler derselben Gegend sind mitbehoben: die Leerzustands-Klasse `.leer`
des Rasters heißt jetzt `.raster-leer`, weil die leere Ablagefläche einer Tageszelle
dieselbe Klasse trug und deren großes Polster erbte (tote Fläche über jeder HiOrg-Karte);
und diese Ablagefläche steht jetzt **unter** den Karten, weil sie ohne Feiertag oder Lücke
nur ein Hover-„+" ist und die Karten sonst von der Tageszahl wegschob. Auf schmalen
Displays zeigt die Sammelkarte nur Wolkensymbol und Zahl, sonst bliebe in einer
64px-Spalte nur ein Ellipsenrest.

Gemessen im Browser (Testdaten, September 2026 mit einem Tag zu zehn Einträgen):
Zeilenhöhe vorher vom vollsten Tag getrieben, nachher gleichmäßig 156 px bei einem
maximalen Zellinhalt von 154 px; kein waagerechter Seitenscroll auf 1600 px und 390 px.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm test`, `npm run format:check`
– alle grün, dazu zwölf neue Tests (neun für die Deckelungs- und Sammellogik in
`tages-inhalt.spec.ts`, drei für den Tagesinhalt im Jahresplan). Browserprüfung mit
Chromium über Playwright auf **Desktop (1600×1000)** und **Mobil (390×844)** tatsächlich
ausgeführt: Deckelung, Sammelkarte, Tagesdetail, Ebenenschalter und Zellhöhen wie
beschrieben, keine Konsolenfehler außer den erwarteten 503ern der abgeschalteten
API-Routen. Der HiOrg-Feed kam dabei aus der abgefangenen Route mit
`public/testdaten/hiorg-kalender-mock.json`; ein Lauf gegen echte HiOrg-/Nextcloud-Daten
hat **nicht** stattgefunden. Worker und Routing sind unverändert, deshalb kein neuer
`test:spa`-/`deploy:dry-run`-Lauf; `test:spa` bleibt wie zuvor dokumentiert blockiert.

**Dabei aufgefallen, nicht behoben:** Im Entwicklungsbuild überschreibt die fehlschlagende
echte Feed-Abfrage die über „HiOrg-Testdaten laden" geladenen Einträge wieder (Status
springt auf „HiOrg-Fehler", das Raster bleibt leer). Das besteht unabhängig von dieser
Änderung – der Ausgangsstand verhält sich identisch – und betrifft nur den Testdatenweg.

## Rückweg aus der Kilometererfassung

Die Kilometererfassung (`src/app/fahrzeuge/pages/km-erfassung/`) war die einzige
Fahrzeugseite ohne sichtbaren Rückweg: Wer sie über Fahrzeugliste oder Fahrzeugdetail
öffnete, kam nur über die Browser-Zurück-Taste wieder heraus; nach dem Speichern bot der
Erfolgszustand ausschließlich „Weitere Ablesung erfassen" an.

Sie hat jetzt dieselbe Kopfleiste wie `fahrzeug-detail` und `fahrzeug-import`
(`mat-toolbar` mit `.kopfleiste-basis()` aus `kern/kopfleiste.less`): links ein
`arrow_back`-Icon-Link mit `aria-label="Zurück zur Fahrzeugliste"` auf
`/fahrzeuge/liste`, daneben der Titel „Kilometerstand erfassen". Die Leiste steht
außerhalb der Lade-/Fehlerverzweigung, der Rückweg besteht also auch dann, wenn das
Fahrzeug gar nicht geladen werden konnte. Zusätzlich führt im Erfolgszustand ein
„Zurück zur Fahrzeugliste"-Link neben „Weitere Ablesung erfassen" dorthin – der
übliche Abschluss nach einer QR-Erfassung. Keine Route, kein Vertrag und kein
Speicherpfad wurden geändert.

Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (492 Angular- und
385 Worker-Tests) und `npm run format:check` – alle grün. Browserprüfung mit Chromium
über Playwright gegen `ng serve` tatsächlich ausgeführt, auf **Desktop (1280×900)** und
**Mobil (390×844)**: Kopfleiste und Rückpfeil erscheinen in beiden Breiten, ein Klick
darauf landet auf `#/fahrzeuge/liste`, und der Erfolgszustand zeigt beide Schaltflächen
untereinander. Die Fahrzeug- und Ablesungsantworten kamen dabei aus abgefangenen Routen
mit erfundenen Testdaten; ein Lauf gegen echte Nextcloud-/HiOrg-Daten oder eine
produktive Google-Sitzung hat **nicht** stattgefunden. Worker und Routing sind
unverändert, deshalb kein neuer `test:spa`-/`deploy:dry-run`-Lauf; `test:spa` bleibt wie
zuvor dokumentiert blockiert.

## Fahrzeug-QR-Übersichtsbogen für die Zugführung

Fachlicher Wunsch: ein druckbarer Übersichtsbogen mit dem Kilometererfassungs-QR-Code
jedes Fahrzeugs (zwei je Zeile, Funkrufname und Kennzeichen als Text daneben), erreichbar
aus dem Verwaltungsbereich und nur für die Rolle Zugführung sichtbar.

- `FahrzeugDruckbogenService.erzeugeUndSpeichereUebersicht()` (neue Methode neben dem
  bestehenden `erzeugeUndSpeichere()` für den Einzelbogen): sortiert die übergebene
  Fahrzeugliste nach Bezeichnung, erzeugt für jedes Fahrzeug nur den
  Erfassungs-QR-Code (`.../km`, nicht den Übersichts-Code – hier zählt der schnelle Weg
  zum Formular), und baut daraus eine pdfmake-Tabelle mit zwei Spalten
  (`layout: 'lightHorizontalLines'` als Zeilentrennung), ungerade Fahrzeuganzahl bekommt
  eine leere Schlusszelle. Die gemeinsame `ladePdfMake()`-Hilfsfunktion (dynamischer
  Import von `pdfmake` und `vfs_fonts`) ist aus dem Einzelbogen herausgezogen, damit
  beide Methoden sie teilen.
- **Bewusst kein Kennzeichen im QR-Inhalt selbst**, obwohl fachlich gewünscht: der
  QR-Code bleibt die reine Ziel-URL ohne zusätzliche Kennung (siehe Konzept, Abschnitt 4,
  „kein Token im Code“) – ein eingebettetes Kennzeichen hätte den gedruckten Code aus
  einem reinen Weiterleitungsaufkleber in einen Träger echter Fachdaten verwandelt, ohne
  dass die Erfassungsseite ihn bräuchte (sie kennt das Fahrzeug schon über die UUID in der
  Ziel-URL). Kennzeichen und Funkrufname stehen stattdessen als Text über jedem Code.
- **Erste UI-Sichtbarkeitsprüfung nach Rolle im Verwaltungsbereich.** Der Bereich hatte
  bisher ausdrücklich kein Rollenmodell (siehe Abschnitt „Verwaltungsbereich mit
  CSV-Stammdatenimport“ oben). Für dieses eine Feature reicht das nicht: es soll nur die
  Zugführung sehen. Dafür `BenutzerverwaltungStoreService.eigeneRolle` /
  `.istZugfuehrung` ergänzt – ein `computed()`, das die bereits geladene Benutzerliste
  (`GET /api/benutzerverwaltung`, ohnehin für jede angemeldete Person abrufbar) mit der
  eigenen, über `Benutzerkontext.email()` geprüften Access-Identität abgleicht.
  **Ausdrücklich kein Zugriffsschutz**, nur eine Einblendregel: es gibt keine
  serverseitige Durchsetzung, der Aufruf bleibt technisch für jede angemeldete Person
  möglich. Das deckt sich mit der bestehenden Aussage in CLAUDE.md „Rechte vorerst alle,
  Rollen später“ – eine echte Durchsetzung ist damit weiterhin offen.
- `VerwaltungStartseite` lädt beim Aufbau `BenutzerverwaltungStoreService.listeLaden()`
  und blendet bei `istZugfuehrung()` eine dritte Kachel ein (als `<button>` statt `<a>`,
  da sie direkt herunterlädt statt zu navigieren – `.aufgabe`-Klasse wiederverwendet,
  Browser-Default `text-align: center` für `<button>` explizit auf `left` zurückgesetzt).
  Klick lädt bei Bedarf die Fahrzeugliste (`FahrzeugStoreService.listeLaden()`) und ruft
  den neuen Druckbogendienst auf; „keine Fahrzeuge vorhanden“ und ein fehlgeschlagener
  PDF-Aufbau werden als Fehlertext in der Kachel angezeigt, kein stiller Fehlschlag.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (499 Angular- und
  385 Worker-Tests, unverändert da kein Worker-Code betroffen) und `npm run format:check`
  – alle grün. Browserprüfung mit Chromium über Playwright gegen `ng serve` tatsächlich
  ausgeführt, auf **Desktop (1280×900)** und **Mobil (390×844)**: ohne erreichbaren
  Worker bleibt `istZugfuehrung()` `false` (Liste lädt nicht), die neue Kachel blieb
  dabei korrekt ausgeblendet und die Seite fehlerfrei (keine Konsolenfehler). Um das
  eingeblendete Aussehen, die Textausrichtung und den Fehlerzustand zu prüfen, wurde
  `istZugfuehrung` lokal vorübergehend hart auf `true` gesetzt, fotografiert (Kachel
  erscheint layoutgleich zu den bestehenden, Klick zeigt „Es sind keine Fahrzeuge
  vorhanden.“ in Rot) und die Änderung danach vollständig rückgängig gemacht – nicht
  Teil des Commits. Ein Lauf mit echter Cloudflare-Access-Sitzung und echten
  Fahrzeugdaten (tatsächlich sichtbarer QR-Bogen mit realen Kennzeichen) hat **nicht**
  stattgefunden; das bleibt für eine Prüfung mit angebundenem Worker offen.

## Nachtrag – Kennzeichen-Chip in der Kilometerbilanz

Fachlicher Wunsch: In der Kilometerbilanz auf dem Fuhrpark-Dashboard soll neben der
Bezeichnung auch das Kennzeichen sichtbar sein.

- `fahrzeug-dashboard.html`: Der Kopf jeder Bilanzkarte fasst Bezeichnung und Kennzeichen in
  `.bilanz-karte-titel` zusammen; das Kennzeichen erscheint als `tag-chip tag-zusatz`, also
  in derselben Chipform wie schon auf der QR-Erfassungsseite, statt einer zweiten
  Darstellungsvariante. Ein leeres Kennzeichen (weiterhin zulässig, siehe partieller
  eindeutiger Index) blendet den Chip aus, es entsteht kein leerer Chip.
- `fahrzeug-dashboard.less`: `.bilanz-karte-titel` bricht bei schmalen Karten um
  (`flex-wrap`), damit der Chip in der 240px-Rasterspalte unter die Bezeichnung rutscht statt
  sie zu quetschen; der Kartenkopf richtet seine Teile jetzt oben aus (`flex-start`), sonst
  hing das Eigentümer-Abzeichen bei umgebrochenem Titel auf halber Höhe.
- Die Detailseite bleibt unverändert: Dort steht das Kennzeichen bereits im Stammdatenblock
  direkt über der Bilanz. Die gemeinsame Komponente `kilometer-bilanz` kennt weiterhin nur die
  `KilometerJahresbilanz` und kein Fahrzeug.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test` (492 Angular- und
  385 Worker-Tests), `npm run format:check`, `npm run deploy:dry-run` – alle grün. Keine neuen
  Tests: die Änderung ist rein darstellend, die Bilanzlogik selbst ist unverändert.
  Browserprüfung mit Chromium über Playwright auf **Desktop (1280×900)** und
  **Mobil (390×844)** tatsächlich ausgeführt, `ng serve` mit abgefangenen `/api/*`-Routen und
  erfundenen Testfahrzeugen: Chip erscheint bei gesetztem Kennzeichen, fehlt beim Fahrzeug
  ohne Kennzeichen, Umbruch und Ausrichtung wie beschrieben. Ein Lauf gegen echte
  Nextcloud-/HiOrg-Daten oder eine produktive Google-Sitzung hat **nicht** stattgefunden.
  Worker und Routing sind unverändert, deshalb kein neuer `test:spa`-Lauf; dieser bleibt wie
  zuvor dokumentiert blockiert.

## AP-S1 – Systemkonfiguration und Kilometerstandsbericht per E-Mail

Neuer Verwaltungspunkt **Systemkonfiguration** (`/verwaltung/systemkonfiguration`) und ein
Kilometerstandsbericht, der von dort aus per E-Mail verschickt wird.

- **Systemkonfiguration** ist ein Schlüssel-Wert-Speicher in `BENUTZER_DB`
  (`worker/migrations/0005_systemkonfiguration.sql`) hinter `GET/PUT /api/systemkonfiguration`.
  Der Vertrag steckt nicht in der Tabelle, sondern in der festen Liste `EINSTELLUNGEN` in
  `worker/src/systemkonfiguration.ts`: ein unbekannter Schlüssel wird abgelehnt, nie
  gespeichert. Es stehen dort **keine Zugangsdaten** – alles in der Tabelle ist über die API
  lesbar. Ein gespeicherter Wert, der heute nicht mehr gültig ist, fällt beim Lesen auf den
  Standard zurück.
- **Mailversand** (`worker/src/mail-versand.ts`) ist ein Vertrag mit zwei Adaptern, wie
  abgestimmt: `email-routing` über das `send_email`-Binding und `resend` über einen festen
  HTTPS-Endpunkt. Keine konfigurierbare Ziel-URL. SMTP ist in Workers nicht möglich.
  `GET /api/systemkonfiguration` meldet je Weg nur ein Ja/Nein zur Verfügbarkeit, damit die
  Oberfläche einen nicht eingerichteten Weg benennen kann, statt den Versand erst beim
  Absenden scheitern zu lassen – keine Bindingliste, keine Secretnamen, keine Längen.
  Upstream-Antworten werden nie weitergereicht (`MAIL_VERSANDWEG_NICHT_EINGERICHTET`,
  `MAIL_VERSAND_FEHLGESCHLAGEN`); im Betreiberlog steht nur Status beziehungsweise
  Fehlername, nie Empfänger oder Token.
- **Bericht** (`worker/src/km-bericht.ts`, `GET /api/fahrzeuge/km-bericht` als Vorschau,
  `POST …/senden` als Versand). Je Fahrzeug: letzter gültiger Stand, Ablesedatum, Abstand
  zum Stichtag und Jahresbilanz gegen die Mindestlaufleistung. Korrigierte Ablesungen
  bleiben draußen, wie im Fahrzeugdetail. Der Stichtag ist ein Berliner Kalendertag, nie
  über UTC gerechnet. Mail und Vorschau zeigen dieselben Zahlen, weil beide aus derselben
  Berechnung stammen; die Oberfläche rechnet nichts nach.
- **Bewusst kein Zeitplan**: der Versand wird nur von Hand ausgelöst. Damit gibt es auch
  keinen Cron-Trigger und keinen Pfad, der am Access-Gate vorbeiliefe.
- Der Versand verlangt einen Bestätigungsdialog mit der konkreten Adresse und bezieht sich
  ausschließlich auf den **gespeicherten** Stand – ein ungespeicherter Entwurf wirkt nicht.
  Ungespeicherte Eingaben melden sich am gemeinsamen `VerlassenSchutz`; ein erneutes Laden
  überschreibt sie nicht.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test`
  (**536 Angular-Tests in 67 Dateien**, **421 Worker-Tests in 10 Dateien**),
  `npm run format:check` und `npm run deploy:dry-run` – alle grün.
- **Browserprüfung durchgeführt** (Chromium über Playwright gegen `ng serve`, alle
  `/api/*`-Antworten lokal abgefangen mit ausschließlich erfundenen Fahrzeugen; kein echter
  Worker und kein echter Mailversand). Desktop 1440×900 und Mobil 390×844: Speichern ist
  gesperrt, solange nichts geändert wurde, „Verwerfen" setzt das Feld zurück, der
  Bestätigungsdialog erscheint und ein Abbruch löst keinen Versand aus, die Bestätigung
  genau einen; danach steht die Quittung auf der Seite. Kein waagerechter Seitenscroll in
  beiden Breiten, die Berichtstabelle scrollt mobil in ihrem eigenen Bereich, keine
  Konsolenfehler. Zwei Darstellungsfehler kamen dabei ans Licht und wurden behoben (der
  dreizeilige Hinweis unter „Versandweg" überlappte die Knöpfe – fehlendes
  `subscriptSizing="dynamic"`; Zahlen und Daten standen unformatiert statt wie im Mailtext).

### Offene Abnahmegrenzen von AP-S1

- **Ein echter erfolgreicher Mailversand über Resend steht noch aus.** `MAIL_ABSENDER` und
  `MAIL_API_TOKEN` sind inzwischen im Secrets Store angelegt und die zugehörigen
  `[[secrets_store_secrets]]`-Blöcke in `worker/wrangler.toml` aktiviert (`deploy:dry-run`
  bestätigt, dass beide Bindings aufgelöst werden). Ein erster echter Versandversuch über den
  Reiter „Kilometerübersicht" endete jedoch mit `502 / MAIL_VERSAND_FEHLGESCHLAGEN` („Der
  Mailanbieter war nicht erreichbar."). Der `fetch()`-Catch in `ResendVersand.sende()`
  (`worker/src/mail-versand.ts`) protokollierte dabei nichts, sodass sich eine echte
  Nichterreichbarkeit nicht von einem ungültigen `Authorization`-Header unterscheiden ließ –
  etwa durch ein aus dem Cloudflare-Dashboard kopiertes Token mit angehängtem Zeilenumbruch,
  was `fetch()` mit einem `TypeError` scheitern lässt, bevor überhaupt eine Verbindung
  aufgebaut wird. Behoben: `MAIL_API_TOKEN` wird jetzt wie `MAIL_ABSENDER` getrimmt, und der
  Catch loggt Fehlerklasse und -text redigiert über `ursachenText()`/`redigiere()` (gleiches
  Muster wie `efs.ts`/`nextcloud.ts`), siehe `worker/tests/mail-versand.spec.ts`. Ob damit
  bereits die tatsächliche Ursache behoben ist oder der nächste Versuch eine andere,
  jetzt sichtbare Fehlerursache zeigt, ist nach diesem Fix noch nicht erneut geprüft.
- Email Routing (`send_email`) bleibt weiterhin auskommentiert ausgeliefert, da nicht
  eingerichtet (keine bestätigte Zieladresse in Cloudflare Email Routing). Der
  Einrichtungsweg (erst Secret anlegen beziehungsweise Email Routing einrichten und die
  Zieladresse bestätigen, dann den Block aktivieren, dann deployen) steht in
  [Einrichtung](einrichtung.md) und im [Worker-README](../worker/README.md). Ein Binding auf
  ein im Store nicht vorhandenes Secret bricht `wrangler deploy` ab und hätte das Deployment
  des gesamten Workers an eine noch nicht bestehende Einrichtung gekoppelt – deshalb bleibt
  ungenutzten Wegen ihr Block auskommentiert, bis die Einrichtung nachgeholt ist.
- Die Migration `0005_systemkonfiguration.sql` wurde am 2026-09-15 auf der produktiven
  `stationwizard-benutzer`-Datenbank angewendet (`CREATE TABLE systemkonfiguration`
  verifiziert); zuvor antwortete die Seite mit `SYSTEMKONFIGURATION_DB_FEHLER`.
- Die Kennzahlenlogik liegt doppelt vor: `worker/src/km-bericht.ts` bildet
  `src/app/fahrzeuge/services/kilometer-soll.ts` nach, weil das Worker-Bundle bewusst keine
  Anwendungsquellen zieht. `worker/tests/km-bericht.spec.ts` spiegelt die Fälle der dortigen
  Tests; die beiden Fassungen sind gemeinsam zu ändern.
- Rollenprüfung fehlt weiterhin: jede geprüfte Identität kann Einstellungen ändern und den
  Bericht versenden („Rechte vorerst alle, Rollen später").
- `npm run test:spa` bleibt wie zuvor dokumentiert blockiert.
- Node 24 stand nicht zur Verfügung; alle Läufe erfolgten unter Node 22.22.2 mit npm 11.

### Nachtrag – Versand in eigenen Reiter, Einstellungen ins Email-Versand-Menü

Vorschau und Versand standen bisher zusammen mit den Versandeinstellungen auf der
Systemkonfigurationsseite; das war fachlich nicht gewollt (Versand ist eine
Fahrzeug-Tagesaufgabe, keine Betriebseinstellung). Aufgeteilt:

- Neuer Reiter **„Kilometerübersicht"** im Fahrzeug-Dashboard (`KilometerUebersicht`,
  `src/app/fahrzeuge/pages/kilometer-uebersicht/`) übernimmt Vorschau, Sendebestätigung und
  den „Bericht jetzt senden"-Button. Er liest die gespeicherten Einstellungen nur noch
  (`SystemkonfigurationStoreService.gespeicherteEinstellungen`), ändert sie nicht.
- Die Systemkonfigurationsseite behält ausschließlich Empfänger, Betreff und Versandweg,
  jetzt unter einem Menü-Reiter **„Email Versand"** (`mat-tab-group` mit vorerst einem
  Eintrag, Platz für künftige weitere Einstellungsbereiche).

**Browserprüfung durchgeführt** (Chromium über Playwright gegen `ng serve`, alle `/api/*`-
Antworten lokal abgefangen mit ausschließlich erfundenen Fahrzeugen; kein echter Worker).
Desktop 1440×900 und Mobil 390×844: beide Reiter erreichbar, Tab-Leiste scrollt mobil
horizontal in ihrem eigenen Bereich (wie beim Wochenraster), die Berichtstabelle bleibt
lesbar, keine Konsolenfehler. Ein Darstellungsartefakt (sich überlappende Tab-Inhalte beim
Wechsel) erwies sich als Fehler im Testskript selbst (per `addInitScript` erzwungenes
Abschalten der Tab-Animation griff vor Angulars eigener Sichtbarkeitssteuerung) und nicht als
Anwendungsfehler – mit normaler Animation und ausreichender Wartezeit verschwand es.

## Mailversand: jede Fehlerursache mit eigenem Diagnosecode

Der Versand des Kilometerstandsberichts scheiterte im Betrieb mit
`{"code": "MAIL_VERSAND_FEHLGESCHLAGEN", "nachricht": "Der Mailanbieter war nicht
erreichbar."}`. Diese Meldung entstand im `catch` um `fetch()` im Resend-Adapter und traf
damit **vier völlig verschiedene Ursachen** gleichzeitig: eine tatsächlich nicht erreichbare
Gegenstelle, eine Zeitüberschreitung, eine Weiterleitung (wegen `redirect: 'error'`) und
einen ungültigen `Authorization`-Header, bei dem `fetch()` schon beim Bauen der Anfrage
scheitert. Welche davon vorlag, war ohne Zugriff auf die Worker-Logs nicht feststellbar.

- **Der Resend-Adapter folgt jetzt demselben Muster wie EFS, Nextcloud und der
  HiOrg-Kalender** (`worker/src/efs.ts` als Vorbild): eigener `AbortController` mit
  `setTimeout` statt `AbortSignal.timeout()` — nur so lässt sich nach dem Abbruch
  feststellen, ob das Zeitlimit zuschlug oder die Verbindung selbst scheiterte — und
  `redirect: 'manual'` mit `istUmleitung()` statt `redirect: 'error'`. Einer Weiterleitung
  wird weiterhin nicht gefolgt (das Token darf nie an ein fremdes Ziel gehen), sie ist aber
  keine ununterscheidbare Transportstörung mehr.
- **Jede Ursache hat einen eigenen festen Diagnosecode.** Das ist nötig, weil die Oberfläche
  vom `WorkerClient` nur HTTP-Status und `X-Stationwizard-Diagnose` angezeigt bekommt und
  den Meldungstext des Workers verwirft — ein schärferer Text allein wäre nie sichtbar
  geworden. Neu: `MAIL_VERSAND_ZEITLIMIT` (504), `MAIL_VERSAND_NICHT_ERREICHBAR`,
  `MAIL_VERSAND_UMLEITUNG`, `MAIL_VERSAND_ZUGANG_ABGELEHNT`, `MAIL_VERSAND_ABGELEHNT`
  (je 502). `MAIL_VERSAND_FEHLGESCHLAGEN` bleibt für Wege ohne HTTP-Antwort, also
  `email-routing`; der bestehende Test dazu gilt unverändert.
- **401 und 403 sind vom Rest getrennt** (`MAIL_VERSAND_ZUGANG_ABGELEHNT`), weil das der
  mit Abstand häufigste Einrichtungsfehler ist: Token ungültig oder Absenderdomain beim
  Anbieter nicht freigegeben. Weitergereicht wird davon nichts — im Log steht nur der
  Status, nie der Antwortkörper.
- **Ein nicht headertaugliches Token ist jetzt ein Konfigurationsfehler**, keine
  Anbieterstörung. Ein Wert mit Zeilenumbruch, Steuerzeichen oder Umlaut lässt `fetch()`
  scheitern, bevor eine Verbindung besteht. `versandwegVerfuegbar()` meldet den Weg
  deshalb als nicht eingerichtet, und `waehleVersand()` nennt den Grund konkret, statt den
  Versand erst beim Absenden scheitern zu lassen.
- Geprüft: `npm run build` (einschließlich `worker:check`), `npm test`,
  `npm run format:check` und `npm run deploy:dry-run`.

### Offene Abnahmegrenzen

- **Die eigentliche Ursache des gemeldeten Fehlers ist damit noch nicht bewiesen.** Diese
  Runde macht sie unterscheidbar; welche der vier Ursachen vorlag, zeigt erst der nächste
  Versuch am echten Worker (Diagnosecode in der Oberfläche) beziehungsweise die
  Logzeile `MAIL_VERSAND_NICHT_ERREICHBAR …` im Worker-Log. Ein echter Mailversand hat
  weiterhin nicht stattgefunden.
- Keine Browserprüfung; die Änderung betrifft ausschließlich den Worker und ist durch
  Worker-Tests belegt.

### Nachtrag – tatsächliche Ursache bestätigt, Branch auf den gemergten Fix rebasiert

Kurz nach dieser Runde bestätigten die Betreiberlogs die konkrete Ursache und PR #54 „Resend-
Mailversand reparieren: `redirect: 'error'` ist in workerd nicht implementiert" ging
direkt gegen `main`: `fetch()` mit `redirect: 'error'` wirft in Cloudflare Workers sofort
einen `TypeError`, noch bevor überhaupt eine Verbindung aufgebaut wird – der Resend-Versand
konnte dadurch nie erfolgreich sein, unabhängig von Token oder Absenderkonfiguration. Damit
ist die oben offen gelassene Frage „welche der vier Ursachen lag vor" beantwortet: keine
davon im engeren Sinn – der Fehler lag im Aufruf selbst, nicht bei Netzwerk, Zeitlimit oder
Zugangsdaten.

Dieser Branch stand zu dem Zeitpunkt bereits vor `main` (die vorige Runde hier hatte
unabhängig denselben Wechsel auf `redirect: 'manual'` mit `istUmleitung()` vorgenommen, nur
umfassender: eigener `AbortController` zur Trennung von Zeitlimit und Verbindungsfehler,
je Ursache ein eigener Diagnosecode, 401/403 getrennt ausgewiesen, Prüfung auf
headertaugliche Tokenwerte). Auf `main` rebasiert: ein echter Konflikt in
`worker/src/mail-versand.ts` (zugunsten der umfassenderen Fassung aufgelöst, die den
schlankeren Stand aus #54 als Sonderfall enthält) und ein inhaltlich überholter Testfall in
`worker/tests/mail-versand.spec.ts` (erwartete für eine Weiterleitung noch den alten
Sammelgrund `upstream`, der seit dieser Runde nur noch dem `email-routing`-Weg vorbehalten
ist – entfernt als Duplikat des vorhandenen, korrekten Tests). Geprüft nach dem Rebase:
`npm run build` (einschließlich `worker:check`), `npm test` (**558 Angular-Tests in
69 Dateien**, **441 Worker-Tests in 11 Dateien**), `npm run format:check` und
`npm run deploy:dry-run` – alle grün.

Weiterhin offen: ein echter Versand über den reparierten Resend-Weg wurde in dieser Umgebung
nicht ausgeführt; ob er jetzt tatsächlich ankommt, zeigt erst der Betrieb.

## Sparsamer Umgang mit dem Cloudflare-Free-Tier

Der Betrieb läuft auf dem kostenlosen Cloudflare-Tarif. Dort zählt jede einzelne Anfrage an
den Worker – wegen `run_worker_first = true` auch jede Asset-Anfrage – und jede D1-Schreibung
gegen ein Tageskontingent. Diese Runde senkt beides, ohne eine fachliche Regel, den
Zugangsschutz oder die Konfliktbehandlung zu lockern.

- **Fuhrpark-Übersicht: ein Aufruf statt einer je Fahrzeug.** Die Kilometerbilanzen kamen
  bisher aus einer eigenen Ablesungshistorie je Fahrzeug (`1 + N` Worker-Anfragen, `1 + 2N`
  D1-Abfragen je Aufruf der Seite). Sie kommen jetzt aus dem seit AP-S1 vorhandenen
  Kilometerstandsbericht (`GET /api/fahrzeuge/km-bericht`, zwei D1-Abfragen für den gesamten
  Fuhrpark). Bei 20 Fahrzeugen sind das 21 Anfragen weniger je Seitenaufruf. Fahrzeugliste
  und Bericht werden jetzt parallel geladen statt nacheinander.
  - Fachlicher Nebeneffekt: die Übersicht zeigt jetzt dieselben Zahlen wie Mail und
    Detailseite. Die frühere Fassung rechnete korrigierte Ablesungen mit, der Bericht lässt
    sie wie das Fahrzeugdetail draußen – die Übersicht war an dieser Stelle falsch.
  - Dafür führt `BerichtZeile` jetzt die Fahrzeug-`id`, damit die Übersicht ohne einen
    zweiten Abruf verlinken kann. Die Prüfung lehnt eine Zeile ohne ID ab.
- **Dauerhafte Zwischenspeicherung der gehashten Bundles.** `worker/src/index.ts` setzt für
  Dateinamen mit Inhalts-Hash (`main-UC6SXZZ6.js`, `media/…-LEZCGFVT.woff2`)
  `Cache-Control: private, max-age=31536000, immutable`. Ohne diese Kopfzeile fragt der
  Browser bei jedem Seitenaufruf alle Bundles erneut an, und jede dieser Rückfragen ist eine
  Worker-Anfrage – bei gut sechzig Chunks der mit Abstand größte Posten. `index.html` bleibt
  ungepuffert, ein Deployment bleibt dadurch nicht unbemerkt; die SPA-Ersatzantwort auf einen
  unbekannten Pfad wird ausdrücklich nicht dauerhaft gepuffert. `private`, weil die Antworten
  hinter Access liegen und in keinen gemeinsamen Zwischenspeicher gehören.
- **Kurzlebiger Lesepuffer im Client** (`src/app/kern/abruf-puffer.ts`,
  `src/app/fahrzeuge/storage/fahrzeug-abruf-puffer.ts`). Fahrzeugliste, Ablesungsverlauf und
  Bericht werden 60 Sekunden lang wiederverwendet, gleichzeitige Abrufe desselben Schlüssels
  zu einer Anfrage gebündelt. Jeder eigene Schreibzugriff verwirft alles; ein Ergebnis, das
  während eines Schreibzugriffs unterwegs war, wird nicht mehr übernommen. `ladeFahrzeug()`
  bleibt bewusst ungepuffert – dessen ETag ist die Bedingung des nächsten `If-Match`, ein
  gepufferter ETag führte zu einem vermeidbaren 412.
- **Änderungsprotokoll erst beim Aufklappen.** Der Bereich auf der Fahrzeugdetailseite ist
  zugeklappt und wurde trotzdem bei jedem Seitenaufruf geladen. Jetzt lädt er beim Öffnen –
  und dann jedes Mal neu, damit der angezeigte Stand nach eigenen Änderungen stimmt.
- **`letzter_zugriff_am` höchstens einmal je Person und Tag.** `registriereZugriff()`
  schreibt bei jedem `/api/benutzer` eine D1-Zeile. Die `WHERE`-Bedingung am Konfliktzweig
  lässt den Schreibvorgang aus, wenn der gespeicherte Wert schon von heute ist. Fachlich
  bleibt die Angabe tagesgenau – feiner war sie nie gemeint. Der D1-Fake in den Worker-Tests
  bildet die Regel nach.
- Der Bericht gruppiert die Ablesungen jetzt einmal nach Fahrzeug, statt je Fahrzeug erneut
  über alle zu filtern; das bleibt linear und hält ihn auch bei wachsendem Verlauf innerhalb
  der CPU-Grenze einer Worker-Anfrage.
- Geprüft nach der Übernahme auf den gemergten Stand (PR #52): `npm run build`
  (einschließlich `worker:check`), `npm test` (**558 Angular-Tests in 69 Dateien**,
  **440 Worker-Tests in 11 Dateien**), `npm run format:check` und
  `npm run deploy:dry-run` – alle grün. Die Übernahme hatte zwei Konflikte: die Importe
  des Fahrzeug-Dashboards (beide Seiten übernommen, der Reiter „Kilometerübersicht" aus
  #52 bleibt) und diese Datei. Beide Fassungen des Dashboards vertragen sich: Reiter und
  Übersicht beziehen den Bericht jetzt aus demselben `KmBerichtStoreService`, der Puffer
  bündelt das zu einem einzigen Abruf.

### Offene Abnahmegrenzen dieser Runde

- **Keine Browserprüfung durchgeführt.** Weder Desktop noch Mobil, weder die geänderte
  Fuhrpark-Übersicht noch das nachgeladene Änderungsprotokoll wurden im Browser angesehen.
  Die Änderungen sind nur durch Tests belegt. Das ist nach den Konventionen keine bestandene
  Sichtprüfung und vor der Abnahme nachzuholen.
- **Die Wirkung der Cache-Kopfzeile ist nicht am echten Worker gemessen.** Belegt ist nur,
  dass der Worker sie für gehashte Dateien setzt und für `index.html` nicht. Ob die
  Anfragezahl im Cloudflare-Dashboard tatsächlich fällt, zeigt erst der Betrieb.
- **Die Erkennung des Inhalts-Hashes hängt an der Namensform des Angular-Builds**
  (`-` plus acht Großbuchstaben/Ziffern vor der Endung). Ändert ein späteres Angular diese
  Form, greift die Zwischenspeicherung stillschweigend nicht mehr – sie wird dann nur
  wirkungslos, nie falsch.
- Der Lesepuffer bedeutet, dass eine Erfassung aus einem **anderen** Browser bis zu eine
  Minute später sichtbar wird. Eigene Änderungen wirken sofort.
- ~~`npm run test:spa` schlägt weiterhin fehl~~ – das galt für diesen Branch für sich
  genommen. AP-Ö (siehe unten) hat `worker/tests/spa-routing.mjs` unabhängig davon repariert
  (`convertV4MiniflareOptions`, Ausgabe unter `dist/`, `routerConfig.has_user_worker`); nach
  dem Zusammenführen beider Branches läuft `npm run test:spa` wieder erfolgreich gegen das
  echte workerd-Bundle (geprüft am 2026-09-20).

## AP-Ö – Öffentliche Kilometermeldung per QR-Code mit Freigabe

Auftrag: die Einstiegshürde für die Helferschaft senken. Wer den Kilometerstand am Fahrzeug
melden soll, musste bisher in der Cloudflare-Access-Zugriffsliste stehen. Konzept und
Begründung stehen in [Konzept Fahrzeuge](konzept-fahrzeuge.md), Abschnitt 10; Abschnitt 4
ist entsprechend umgeschrieben.

### Zuerst: `npm run test:spa` wieder lauffähig

Der Lauf war seit AP7 blockiert und damit als Nachweis wertlos. Da dieses Paket erstmals
eine Bypass-Regel am echten Bundle nachweisen muss, war das der erste Schritt. Drei
Ursachen, alle in der Testdatei, keine im Worker:

- Die installierte Miniflare-Fassung verlangt im Konstruktor die Mehr-Worker-Form. Statt
  deren interne Struktur nachzubauen, läuft die lesbare Ein-Worker-Schreibweise jetzt durch
  den dafür ausgelieferten, öffentlich exportierten Übersetzer `convertV4MiniflareOptions`.
- Das Testbundle lag im Systemtempverzeichnis; workerd löst Module relativ zur Projektwurzel
  auf und lehnt einen Pfad ab, der über sie hinausführt. Die Ausgabe liegt jetzt unter
  `dist/` und wird weiterhin aufgeräumt.
- Der Static-Assets-Weiterleitung fehlte `routerConfig.has_user_worker`. Ohne dieses
  Kennzeichen ruft sie den Worker überhaupt nicht auf – also genau das, was der Test
  nachweisen soll.

### Der eine Weg am Zugangsschutz vorbei

Drei feste Pfadmuster, kein Präfixabgleich: `/e/<token>`, `/oeffentlich/<datei>` und
`/api/oeffentlich/meldung/<token>`. Der Worker prüft sie unabhängig von Access noch einmal
selbst – eine zu weit gefasste Access-Regel macht die Anwendung deshalb trotzdem nicht
öffentlich. Die zugehörige Access-Regel steht vollständig in
[Einrichtung](einrichtung.md), einschließlich der Auflage, sie **nicht** auf `workers.dev`
und nicht auf Vorschau-URLs zu setzen.

Die Seite ist ein **zweites, sehr kleines Angular-Build-Ziel** (34 kB Übertragung) statt
einer Route der Hauptanwendung. Sonst hätte der Bypass „alles außer `/api/*`" lauten müssen,
weil die Bundle-Dateinamen je Build wechseln. Unter `/oeffentlich/` liefert der Worker nur
eine feste Erlaubnisliste aus und verwirft eine HTML-Antwort auf eine `.js`/`.css`-Anfrage,
damit die SPA-Rückfallebene nie die geschützte App-Hülle nach außen gibt; `npm run test:spa`
prüft die Liste gegen das echte Build-Ergebnis.

Die Tests behaupten nicht mehr, es gebe keinen Bypass, sondern sichern positiv ab, dass er
genau diese drei Muster trifft: dreizehn Beinahetreffer (`/e/`, `/e/<token>/extra`,
`/ef/<token>`, `/oeffentlich/unter/main.js` …) liefern weiterhin 401.

### Freigabe und erste durchgesetzte Rolle

Eine Meldung liegt in `ablesung_einreichungen` und ist **kein** Kilometerstand; erst die
Freigabe erzeugt eine Zeile in `ablesungen`. Die eigene Tabelle macht „noch nicht
freigegeben fließt nirgends ein" strukturell wahr, statt es an einen Filter zu binden, den
eine künftige Abfrage vergessen könnte.

`worker/src/rollen.ts` ist die erste Rollenprüfung des Projekts, die tatsächlich sperrt
(403) statt nur die Oberfläche zu steuern. Gegen das Rennen zweier Freigebender dient der
Statuswechsel selbst als Wächter; die zweite Anfrage bekommt 409 und es entsteht keine
zweite Ablesung.

Zwei Dinge, die ohne diese Arbeit unbemerkt geblieben wären:

- `quelle: 'oeffentlich'` war über `POST /api/fahrzeuge/<UUID>/ablesungen` einreichbar. Wäre
  das so geblieben, hätte jede angemeldete Person eine Freigabe fingieren können. Die
  Quellenmenge ist jetzt in „eingebbar" und „lesbar" geteilt, auf beiden Seiten; der
  Compiler hat daraufhin zwei Stellen gefunden, die den weiteren Typ benutzten.
- `WorkerClient` setzte bei 401 **und** 403 den Zustand `sitzung-abgelaufen`. Bis hierher kam
  403 nur vom Ursprungsschutz und ließ sich so zusammenfassen; für ein fachliches 403 aus der
  Rollenprüfung wäre „Sitzung abgelaufen" eine Falschmeldung gewesen. Nur noch 401 setzt den
  Zustand.

### Tatsächlich ausgeführte Prüfungen

- `npx npm@11 ci`, `npm run build`, `npm test` (569 Angular, 13 öffentliches Build-Ziel,
  508 Worker), `npm run format:check`, `npm run worker:check`, `npm run deploy:dry-run` –
  alle grün.
- **`npm run test:spa` läuft wieder** und weist am echten workerd-Bundle nach: Access vor
  allen Assets, die drei öffentlichen Muster ohne Anmeldung erreichbar, jeder Beinahetreffer
  gesperrt, die Erlaubnisliste deckt sich mit dem Build, und Richtlinie und HTML passen
  zusammen (siehe unten).
- **Echter Lauf gegen `wrangler dev --local`** mit workerd und lokaler D1. Migrationen
  0001–0003, 0006 und 0007 angewendet – **0007 läuft sauber gegen echtes SQLite**,
  einschließlich `lower(hex(randomblob(16)))` und des partiellen eindeutigen Index.
  Testfahrzeug mit ausschließlich erfundenen Daten. Ohne jede Anmeldung belegt: `/` und
  `/api/fahrzeuge` bleiben gesperrt, `/e/<token>` lädt; die Antwort nennt nur Bezeichnung,
  Funkrufname und Kennzeichen; eine Meldung landet in `ablesung_einreichungen` mit Status
  `offen` und `ablesungen` bleibt leer; `abgelesen_am` ist der Berliner Kalendertag; eine
  zweite Meldung sofort danach ergibt 429, ein fremder Ursprung 403, ein unbekanntes Token 404.
- **Browserprüfung der öffentlichen Seite** (Chromium, gegen denselben lokalen Worker).
  Mobil 390×844 und Desktop 1280×900: rendert fehlerfrei, Absenden ist gesperrt, solange
  Name oder Stand fehlen, die Dankeseite nennt die ausstehende Freigabe, der Name ist beim
  zweiten Besuch vorbelegt – und die Seite enthält **null** Verweise, es gibt keinen Weg
  zurück in die App.
- **Browserprüfung der App-Seiten** (Chromium gegen `ng serve`, `/api/*`-Antworten lokal
  abgefangen mit erfundenen Daten – kein echter Worker). Desktop 1280×900 und Mobil 390×844:
  Aufgabenübersicht und Freigabeseite rendern fehlerfrei, die Marke am Burger-Knopf zeigt
  die Zahl, ein Rückschritt wird als Warnung hervorgehoben, der gemeldete Name trägt überall
  den Zusatz „Selbstauskunft, nicht geprüft". Dabei kam nebenbei heraus, dass eine
  ausgefallene Aufgabenquelle korrekt benannt wird, statt als leere Liste zu erscheinen.

**Ein Fehler, den erst der Browser gefunden hat.** Die Seite blieb zunächst leer: die
Richtlinie `base-uri 'none'` verbot das `<base href="/oeffentlich/">` der Seite, sodass Stil
und Skript gegen `/e/` aufgelöst wurden; zusätzlich fügte Angular die Komponentenstile zur
Laufzeit als inline `<style>` ein, was `style-src 'self'` verbietet. Kein Einzeltest der
beiden Seiten konnte das bemerken. Behoben mit `base-uri 'self'` (erlaubt nur eine Basis
derselben Origin) und global statt komponentenweise gepflegten Stilen – die Richtlinie bleibt
damit ohne `unsafe-inline`. `npm run test:spa` hält Richtlinie und HTML jetzt zusammen; die
Gegenprobe wurde gemacht, mit `base-uri 'none'` schlägt der Lauf fehl.

### Offene Abnahmegrenzen von AP-Ö

- **Die Access-Bypass-Regel selbst ist ungeprüft.** Sie lässt sich nur in der produktiven
  Zero-Trust-Konfiguration einrichten und prüfen. Die Prüfliste dafür steht in
  [Einrichtung](einrichtung.md).
- ~~Migration 0007 ist nicht auf die produktive Datenbank angewendet~~ – **am
  2026-09-19 auf der produktiven `stationwizard-fahrzeuge`-Datenbank angewendet.** Eine
  Prüfabfrage vor dem Anwenden zeigte, dass 0001–0003 und 0006 dort bereits vorhanden
  waren (der Kennzeichen-Unique-Index aus 0003 existierte bereits); 0007 war die einzige
  noch offene Migration für `FAHRZEUGE_DB` (0005 betrifft die getrennte `BENUTZER_DB` und
  wurde am 2026-09-15 bereits angewendet, siehe AP-S1). Alle 23 vorhandenen Fahrzeuge haben
  jetzt ein `erfassung_token`, `ablesung_einreichungen` existiert (leer). Damit sind auf
  `FAHRZEUGE_DB` keine Migrationen mehr offen.
- **Kein Lauf mit echter Access-Sitzung und echten Fahrzeugdaten.** Die App-Seiten wurden
  gegen abgefangene Antworten geprüft, nicht gegen den produktiven Worker.
- **Kein echter Scan mit einem Telefon.** Geprüft wurde im Browser bei Telefonmaßen, nicht
  mit einer Kamera an einem Fahrzeug.
- **Die erzeugten PDFs wurden nicht ausgedruckt.** Papierformat und Stückzahl je Blatt
  bleiben die offene Fachfrage aus Konzept Abschnitt 9.
- **Die Rollenprüfung ist nur so stark wie die Rollenvergabe.**
  `PUT /api/benutzerverwaltung/<E-Mail>` steht weiterhin jeder geprüften Identität offen: wer
  sich selbst `zugfuehrung` setzt, darf anschließend freigeben. Das ist nach diesem Paket die
  auffälligste verbleibende Lücke.
- **Keine Benachrichtigung.** Der Auftrag nennt Mail und Popups als spätere Ausbaustufe; in
  diesem Paket entstand nur der Bereich „Offene Aufgaben" als Anschlusspunkt. Der
  Mailversand ist produktiv weiterhin nie gelaufen (siehe AP-S1).
- Node 24 stand nicht zur Verfügung; alle Läufe erfolgten unter Node 22.22.2 mit npm 11.

## AP-A1 – Angebotswesen: Preiskatalog, Angebote und Kalkulation

Neuer, eigenständiger Bereich `src/app/angebotswesen/` plus `worker/src/angebotswesen.ts`
und eine eigene D1-Datenbank `ANGEBOTSWESEN_DB` (Schema in
`worker/migrations/0008_angebotswesen.sql`). Zwei Fachressourcen:

- **Preiskatalog** (`preiskatalog_eintraege`): frei erweiterbare Liste (nicht die feste
  Systemkonfigurations-Schlüsselliste), vorbelegt mit den sieben in der Anfrage genannten
  Startwerten (Sanitätshelfer 12 €, RH/RS 25 €, RS/NFS/Einsatzleiter 35 €, Notarzt 50 € je
  Stunde; KTW/RTW 50 €, MTW 30 €, GW-San 50 € Pauschale je Schicht). Jede Zeile trägt ihre
  Version direkt als JSON-Feld statt nur im ETag einer Einzelabfrage – bewusste Abweichung
  vom Fahrzeuge-Muster, um bei vielen kleinen, inline editierbaren Zeilen keinen
  Ladevorgang je Zeile vor jeder Änderung zu brauchen (Sparsamkeitsregel).
- **Angebote** (`angebote`): serverseitig gespeicherte Liste (nicht nur ein
  Rechner ohne Persistenz). Ein Angebot hat mehrere Schichten (je ein Kalendertag mit
  `von`/`bis`; ein Dienst über Mitternacht wird bewusst als zwei Schichten erfasst, keine
  Tagesüberlauf-Sonderbehandlung) mit je mehreren Positionen. Jede Position speichert eine
  eigene editierbare Momentaufnahme von Bezeichnung/Preis statt live an den Katalog
  zurückzubinden – eine Anpassung bei der Kalkulation wirkt nie auf den Preiskatalog
  zurück, wie in der Anfrage gefordert.

Getroffene Designentscheidungen, die über die wörtliche Anfrage hinausgehen und hier
festgehalten werden:

- Geld durchgehend als Integer-Cent (DB, Worker-JSON, Angular-Modelle), nie
  Fließkomma-Euro, um Rundungsdrift bei vielen Positionen zu vermeiden;
  `src/app/angebotswesen/services/waehrung.ts` ist der einzige Umrechnungsweg.
- Bei einer Einsatzkraft-Position wird `stunden` beim Hinzufügen aus der Schichtdauer
  vorbelegt, bleibt danach aber unabhängig editierbar (z. B. wenn eine Kraft nur einen Teil
  der Schicht anwesend ist) – keine stille Nachführung bei späterer Änderung der
  Schichtzeit.
- `DELETE /api/angebotswesen/angebote/<UUID>` wurde ergänzt, obwohl die Anfrage nur
  Kalkulation und Kopieren nennt – Grundhygiene für abgebrochene/doppelte Angebote,
  analog zum übrigen CRUD.
- Kein neues Rollenmodell: dieselbe Übergangslösung „Rechte vorerst alle, Rollen später"
  wie ursprünglich bei Fahrzeugen/Benutzerverwaltung/Systemkonfiguration.
- Die Kalkulationslogik (`angebot-kalkulation.ts`: Stunden aus Schichtzeit,
  Positions-/Schicht-/Gesamtsumme, Pauschalpreis-Override) ist reine, DI-freie Fachlogik,
  von Bildschirmanzeige (`angebot-kalkulationstabelle`) und Word-Export
  (`angebot-word-export.ts`) gemeinsam genutzt, damit beide nie auseinanderlaufen.
- Kopieren nach Word (`tabellen-zwischenablage.ts`) ist komplett neuer Code – es gab bisher
  keine Zwischenablage-Funktion im Projekt. Die HTML-Tabelle wird aus derselben
  Kalkulationsstruktur wie die Bildschirmanzeige aufgebaut (nicht aus dem gerenderten DOM
  gelesen), mit Inline-`style` für Hervorhebungen, weil Word beim Einfügen keine extern
  verlinkten Komponentenstile übernimmt.

### Tatsächlich ausgeführte Prüfungen

```bash
npx npm@11 ci
npm run build
npm test
npm run format:check
npm run worker:check
npm run worker:test
npm run deploy:dry-run
npm run test:spa
```

Alle sieben Kommandos liefen in dieser Runde erfolgreich durch (Angular: 701 Tests, 91
Dateien; `oeffentlich`-Projekt: 13 Tests; Worker: 551 Tests, 17 Dateien; `deploy:dry-run`
zeigt `env.ANGEBOTSWESEN_DB` korrekt als gebundene D1-Ressource; `test:spa` lief in dieser
Umgebung anders als beim letzten Mal erfolgreich durch, siehe unten). Neue Tests decken
insbesondere die Kalkulationsmathematik gegen die Beispielzeilen aus der Anfrage ab
(12 € × 2 × 1 h = 24 €, 50 € Pauschale × 1 = 50 €), Bruchstunden-Rundung, gemischte
Positionsarten je Schicht, Versionskonflikte in beiden Ressourcen sowie die
Preiskatalog-/Angebots-Validierung im Worker (`worker/tests/angebotswesen.spec.ts`).

### Offene Abnahmegrenzen von AP-A1

- **Keine echte Browserprüfung.** Diese Umgebung hat keinen Browser; die Preiskatalog- und
  Angebot-Editor-Seiten wurden nicht tatsächlich angeklickt, weder auf Desktop noch auf
  Mobilgeräten. Das widerspricht der Regel „Ein blockierter Browserlauf ist keine bestandene
  Sichtprüfung" – vor Abnahme nachholen.
- **„Als Word-Tabelle kopieren" ist nicht gegen echtes Word geprüft.** Die HTML-Struktur ist
  durch Unit-Tests abgesichert, aber ob Word (Desktop und/oder Web) daraus tatsächlich eine
  formatierte Tabelle macht, ist aus dem Code allein nicht sicherzustellen und wurde in
  dieser Runde nicht getestet.
- **`ANGEBOTSWESEN_DB` ist noch nicht angelegt.** `wrangler.toml` trägt einen
  Platzhalter-`database_id` aus lauter Nullen; `wrangler d1 create
stationwizard-angebotswesen` und das Ausführen der Migration gegen die echte Datenbank
  (siehe `worker/README.md`, Abschnitt „Angebotswesen (D1)") stehen noch aus. Ohne das
  bleibt das Modul im produktiven Deployment mit 503 gesperrt.
- **Keine Rollenprüfung.** Wie bei Fahrzeugen/Benutzerverwaltung/Systemkonfiguration
  ursprünglich auch darf jede geprüfte Identität den Preiskatalog und alle Angebote lesen
  und schreiben.
- **Kein PDF-Export der Kalkulationstabelle.** Nur Bildschirmanzeige und
  Word-Kopieren wurden gebaut; ein Export über `pdfmake` (analog zum Fahrzeug-Druckbogen)
  ist ein möglicher, aber nicht umgesetzter Folgeschritt.
- **Keine echte Nextcloud-/HiOrg-/produktive Google-Sitzung.** Wie bei allen vorherigen
  Paketen gilt: nur tatsächlich ausgeführte Prüfungen oben gelten als geprüft.

### Nachtrag in derselben Runde: echte D1-Datenbank angelegt

Derselbe Ablauf wie bei AP-B1 („Nachtrag in derselben Runde: echte D1-Datenbank angelegt"):
ein realer Deploy-Versuch scheiterte erwartungsgemäß mit `D1 binding 'ANGEBOTSWESEN_DB'
references database '00000000-0000-0000-0000-000000000000' which was not found` – die
Platzhalter-`database_id` existiert naturgemäß nicht, und `deploy:dry-run` prüft das nicht,
weil er nur lokal gegen die Konfiguration validiert, nicht gegen das tatsächliche
Cloudflare-Konto.

Anders als bei den vorherigen Datenbanken stand dieser Sitzung dafür kein `wrangler
login` und kein `CLOUDFLARE_API_TOKEN` zur Verfügung (`wrangler whoami` meldete
„not authenticated"). Angelegt und migriert wurde stattdessen über die
Cloudflare-Developer-Platform-MCP-Anbindung dieser Sitzung
(`mcp__Cloudflare_Developer_Platform__d1_database_create`/`_query`) – ein anderer
Werkzeugweg zum selben Cloudflare-Konto, keine andere Zugriffsebene. `d1_databases_list`
bestätigte vorher dasselbe Konto (dieselben `database_id`s wie `FAHRZEUGE_DB`/`BENUTZER_DB`
in `wrangler.toml`) und dass `stationwizard-angebotswesen` noch nicht existierte.

Die Datenbank wurde angelegt (`stationwizard-angebotswesen`, `database_id`
`a5fc7cbd-ad5e-4f07-a42d-5a23173a526a`), das Schema aus
`worker/migrations/0008_angebotswesen.sql` einzeln ausgeführt (`CREATE TABLE
preiskatalog_eintraege`, die sieben Startwerte, `CREATE TABLE angebote`,
`CREATE INDEX idx_angebote_bezeichnung`) und per Abfrage bestätigt: `sqlite_master` zeigt
genau die drei erwarteten Objekte, und alle sieben Preiskatalog-Zeilen stehen mit den
richtigen Werten in der Tabelle. `worker/wrangler.toml` und `worker/README.md`, Abschnitt
„Angebotswesen (D1)", wurden mit der echten `database_id` aktualisiert;
`npm run deploy:dry-run` bestätigt das Binding erneut. Kein Bestand vorher, also keine
Doubletten- oder Datenübernahmeprobleme.

Nicht erneut ausgeführt in diesem Nachtrag: `npm test`/`build` (unverändert seit der
vorherigen Prüfung in dieser Runde, da nur `wrangler.toml`- und Dokumentationstext
geändert wurden) und keine erneute Browserprüfung.

### Nachtrag – Schicht duplizieren, Datepicker, Materialpauschale, klebende Kopfleiste

Vier kleine Ergänzungen aus derselben Runde, auf Zuruf während der laufenden Prüfung im
Browser (echte Access-Sitzung, siehe Screenshot mit „Deutsche Meisterschaften im
Trampolinturnen"):

- **Schicht duplizieren.** `SchichtEditor` emittiert ein neues `schichtDupliziert`-Ereignis
  (Button neben „Schicht entfernen"); `AngebotDetail.schichtDuplizieren()` fügt die Kopie
  direkt hinter dem Original ein, mit neuen Ids für die Schicht selbst und jede ihrer
  Positionen.
- **Datepicker statt nativem `type="date"`.** `SchichtEditor` verwendet jetzt
  `mat-datepicker`, wie der Rest der App (siehe Fahrzeugdetailseite). Die
  ISO-↔-`Date`-Umrechnung (`isoZuDatum`/`datumZuIso`) war bisher privat in
  `fahrzeug-detail.ts` dupliziert und wurde nach `kern/kalender/datum.ts` gezogen
  (`isoZuLokalesDatum`/`lokalesDatumZuIso`), damit beide Stellen dieselbe Funktion nutzen –
  `fahrzeug-detail.ts` entsprechend umgestellt, keine Verhaltensänderung dort.
- **Materialpauschale pro Dienst.** Neue Spalten `materialpauschale_aktiv`/
  `materialpauschale_cent` auf `angebote`, per `ALTER TABLE` ergänzt
  (`worker/migrations/0009_angebot_materialpauschale.sql`) und **auf der bereits am selben
  Tag angelegten Produktivdatenbank angewendet** (siehe Nachtrag oben, `database_id`
  `a5fc7cbd-ad5e-4f07-a42d-5a23173a526a` – über dieselbe Cloudflare-D1-API-Anbindung, aus
  demselben Grund kein `wrangler`-Login verfügbar). Anders als der bestehende Pauschalpreis
  ersetzt die Materialpauschale nichts, sondern ist eine zusätzliche, einmalige Position pro
  Angebot (nicht je Schicht), die immer in `angebotRechnerischGesamtCent()` einfließt – auch
  wenn ein aktiver Pauschalpreis danach die Gesamtsumme ersetzt. In der Kalkulationstabelle
  und im Word-Export erscheint dafür bei aktiver Pauschale eine eigene Zeile.
- **Klebende Kopfleiste.** `.kopfleiste-basis()` in `kern/kopfleiste.less` (gemeinsame
  Mixin aller Seiten-Werkzeugleisten) bekam `position: sticky; top: 0`, ausgelöst durch den
  Wunsch, Titel und Speichern-Button der Angebotsdetailseite beim Scrollen durch viele
  Schichten sichtbar zu halten. Wirkt sich auf alle Seiten aus, die die Mixin verwenden
  (Fahrzeuge, Angebotswesen, Verwaltung usw.), nicht nur auf diese eine Seite.

Geprüft: `npm run build` (inkl. `worker:check`), `npm test` (720 Angular-Tests, 91 Dateien;
13 `oeffentlich`-Tests; 553 Worker-Tests, 17 Dateien), `npm run format:check`,
`npm run worker:test`, `npm run deploy:dry-run` (bestätigt weiterhin `env.ANGEBOTSWESEN_DB`)
— alle grün. Die beiden `ALTER TABLE`-Anweisungen wurden gegen die echte Produktivdatenbank
ausgeführt und per `PRAGMA table_info(angebote)` bestätigt (zwölf Spalten inklusive der
beiden neuen). Keine erneute vollständige Browserprüfung dieser vier Änderungen durch diese
Sitzung selbst – der Anstoß kam aus einem Screenshot der produktiv laufenden Anwendung, was
nahelegt, dass der Nutzer selbst dort weiterprüft.

### Nachtrag – Timepicker für Von/Bis

Die nativen `<input type="time">`-Felder für Von/Bis in `SchichtEditor` sind durch
Angular Materials `mat-timepicker` ersetzt (`interval="15m"`), analog zum bereits
eingebauten `mat-datepicker` fürs Schichtdatum. Neue Helfer `zeitZuLokalesDatum`/
`lokalesDatumZuZeit` in `kern/kalender/datum.ts` (Gegenstück zu
`isoZuLokalesDatum`/`lokalesDatumZuIso`) rechnen `HH:MM` auf einen festen Bezugstag
(`2000-01-01`) und zurück, da `mat-timepicker` ein `Date` erwartet und nur die Uhrzeit
fachlich relevant ist.

Der Vollständigkeits-Build deckte dabei einen Fehler auf, statt ihn zu verschweigen:
`mat-timepicker`/`mat-datepicker` binden `value` intern als Modellsignal und melden auch
die _erste_ Zuweisung beim Rendern über `valueChange` zurück – unabhängig davon, ob sich
der Wert tatsächlich geändert hat. Ein reiner `equal`-Vergleich im `computed()` (stabile
`Date`-Referenz bei unverändertem Wert) löst nur das Problem neu erzeugter Objekte bei
jedem Re-Render, nicht den Phantom-Aufruf beim allerersten Rendern. Die eigentliche
Korrektur sitzt deshalb in `datumAktualisieren`/`vonAktualisieren`/`bisAktualisieren`
selbst: Der aus dem Ereignis berechnete Wert wird vor dem `schichtGeaendert`-Emit gegen
den aktuellen Wert der Schicht verglichen und bei Gleichheit verworfen. Das hat zwei
zunächst rot laufende Tests aufgedeckt (`schicht-editor.spec.ts`, „ignoriert ein
Datepicker-/Timepicker-Ereignis ohne Wert" – beim bloßen Rendern kamen zwei
Phantom-Emissionen von den Von/Bis-Feldern hinzu, obwohl der Test gar keine Interaktion
simuliert) und wurde vor dem Push behoben, nicht nur gemeldet.

Geprüft: `npm run build` (inkl. `worker:check`), `npm test` (725 Angular-Tests, 91
Dateien; 13 `oeffentlich`-Tests, 3 Dateien; 553 Worker-Tests, 17 Dateien), alle grün;
`npm run format:check`, `npm run worker:check`, `npm run worker:test`,
`npm run deploy:dry-run` sowie `npm run test:spa` (lief in dieser Sitzung erfolgreich
durch, anders als beim früher dokumentierten Abbruch mit „network approval was
cancelled"). Keine erneute Browserprüfung des Timepickers selbst durch diese Sitzung –
nur die automatisierte Testsuite.

### Nachtrag – Angebot löschen (UI) und Prüfung der gemeldeten 428-Fehlermeldung

Auf Zuruf gemeldet: ein 428/`ANGEBOTSWESEN_VORBEDINGUNG_FEHLT` beim Speichern
(„Zum Speichern zuerst laden und die aktuelle Version mitsenden.") sowie die fehlende
Möglichkeit, ein Angebot wieder zu löschen.

Zum Löschen: `DELETE /api/angebotswesen/angebote/<UUID>` existierte im Worker bereits
seit AP-A1, war aber nirgends aus der Oberfläche erreichbar – `AngebotStoreService` hatte
keine Löschmethode, `AngebotListe` keinen Löschknopf. Ergänzt: `angebotLoeschen(id)` in
`AngebotStoreService` (mirrors `PreiskatalogStoreService.eintragLoeschen()`, eigenes
`loeschtId`-Signal zum Sperren der betroffenen Zeile) sowie ein Löschknopf je Zeile in
`angebot-liste.html`, mit derselben Bestätigung über `DialogDienst.bestaetigen()` wie
beim bestehenden Preiskatalog-Löschen.

Zum gemeldeten 428: Worker (`aktualisiereAngebot`/`aktualisierePreiskatalogEintrag` in
`worker/src/angebotswesen.ts`), beide Storage-Adapter
(`api-angebot-storage.ts`/`api-preiskatalog-storage.ts`, `If-Match` korrekt aus der
zuletzt geladenen Version gebildet) und beide Store-Services wurden Zeile für Zeile
gegen den ETag-/`If-Match`-Vertrag geprüft – kein Codepfad im aktuellen Stand dieses
Branches (Commit `546c244` und neuer) liefert ein fehlendes oder leeres `If-Match` beim
Aktualisieren eines bereits geladenen Angebots oder Preiskatalogeintrags; die
bestehenden Tests (`angebot-store.service.spec.ts`, `api-angebot-storage.spec.ts`,
`preiskatalog.spec.ts`, `angebotswesen.spec.ts`) decken den Rundlauf ab und laufen grün.
Da `main` das Angebotswesen noch gar nicht enthält (Merge steht aus), lief die getestete
Live-Instanz vermutlich auf einem älteren Stand dieses Branches – möglich, aber aus dem
Code allein nicht bestätigt. **Nicht als behoben gemeldet, sondern als nicht
reproduzierbar dokumentiert:** Sollte der Fehler nach einem erneuten Deployment des
aktuellen Branch-Stands weiterhin auftreten, sind konkrete Reproduktionsschritte nötig
(neues oder bestehendes Angebot, welches Feld, Preiskatalog oder Angebot betroffen).

Geprüft: `npm run build` (inkl. `worker:check`), `npm test` (729 Angular-Tests, 91
Dateien; 13 `oeffentlich`-Tests, 3 Dateien; 553 Worker-Tests, 17 Dateien), alle grün;
`npm run format:check`, `npm run worker:check`, `npm run worker:test`. Keine
Browserprüfung des neuen Löschknopfs durch diese Sitzung – nur die automatisierte
Testsuite.

### Nachtrag – 428 empirisch geprüft und eine reale Race-Bedingung behoben

Konkretere Rückmeldung: „Ein grade angelegtes Angebot führt beim erneuten laden und
speichern zu [428]." Die reine Code-Durchsicht aus dem vorigen Nachtrag reichte nicht
aus, um das auszuschließen – deshalb diesmal ein empirischer Nachweis statt einer
weiteren Lektüre.

Mit demselben Werkzeug wie `test:spa` (workerd über Miniflare, der echte gebündelte
Worker aus `wrangler deploy --dry-run`) wurde diesmal zusätzlich eine **echte
D1-Datenbank** gebunden, die Migrationen `0008`/`0009` angewendet und der komplette
Rundlauf über HTTP nachgestellt: `POST` anlegen → `GET` neu laden → `PUT` mit dem
gelesenen `ETag` → nochmal `GET`/`PUT` → zwei parallele `GET`s auf dasselbe Angebot.
Alle Schritte liefen sauber durch, korrekt hochzählende `ETag`s, kein einziges 428 –
das schließt einen Fehler im Worker oder im D1-Zusammenspiel (z. B. eine verzögerte
Sichtbarkeit gerade geschriebener Zeilen) aus. Das Diagnoseskript war ein
Wegwerfskript außerhalb der Testsuite und wurde nach der Untersuchung wieder gelöscht.

Damit verlagerte sich der Verdacht endgültig auf die Client-Seite, und dort fand sich
eine echte, bisher übersehene Race-Bedingung: `AngebotDetail`s Konstruktor-`effect()`
reagiert auf `routenId()` (Routen-Parameter `:id`). Nach dem Anlegen navigiert
`speichern()` per `router.navigate(..., { replaceUrl: true })` von `'neu'` zur echten
Id, **ohne dass die Komponente neu erzeugt wird** (Angular behält sie bei einer
Parameteränderung derselben Route bei) – der `effect()` läuft dadurch ein zweites Mal
und löste bisher einen **zusätzlichen, unbeobachteten** `store.angebotLaden(id)`-Aufruf
aus, obwohl `store.speichern()` den frischen Stand (inklusive `ETag`) bereits selbst
nachgeladen und in `geladen`/`entwurf` übernommen hatte. Dieser zweite, überflüssige
GET-Aufruf lief nebenläufig zu allem, was der Nutzer direkt danach tat: löste er
verzögert aus (Netzwerk-Jitter, oder weil der Nutzer zwischenzeitlich bereits erneut
gespeichert hatte), überschrieb sein `uebernehmeStand()`-Callback `geladen`/`entwurf`
mit einem inzwischen veralteten Stand – genau im Zeitfenster kurz nach dem Anlegen, das
der Nutzer beschrieben hat. Das allein erklärt zwingend nur einen 412
(Versionskonflikt), nicht beweisbar den gemeldeten 428, aber es ist die einzige
tatsächlich nichtdeterministische Stelle in diesem Ablauf und verstößt außerdem gegen
das Sparsamkeitsgebot (ein überflüssiger Request pro Neuanlage).

Behoben: der `effect()` prüft jetzt zusätzlich, ob das angeforderte Angebot anhand
seiner Id bereits geladen ist (`this.store.geladen()?.daten.id !== id`), bevor er
`angebotLaden()` aufruft – der zweite, überflüssige Request entfällt vollständig, ohne
den normalen Ladepfad beim Aufruf einer noch unbekannten Id zu berühren.

Geprüft: dasselbe Miniflare+D1-Diagnoseskript (Wegwerfskript, gelöscht), `npm run build`
(inkl. `worker:check`), `npm test` (730 Angular-Tests, 91 Dateien; 13
`oeffentlich`-Tests, 3 Dateien; 553 Worker-Tests, 17 Dateien), alle grün;
`npm run format:check`, `npm run worker:check`, `npm run worker:test`. **Weiterhin nicht
bestätigt:** ob dies tatsächlich der Mechanismus hinter dem gemeldeten 428 war – dafür
fehlt der Beweis, nur die begründete Vermutung. Keine Browserprüfung dieser Sitzung.

### Nachtrag – Ursache des 428 gefunden: Cloudflare schwächt starke ETags ab

Der Fehler trat nach den beiden vorigen Nachträgen unverändert weiter auf. Beide dort
notierten Erklärungsversuche waren falsch und sind hiermit ausdrücklich zurückgezogen:
weder war die Live-Instanz zu alt, noch war die behobene Race-Bedingung beim Reload nach
der Neuanlage die Ursache. Der Fehler war deterministisch, nicht zeitabhängig.

**Ursache.** Der Worker gibt seine Version als _starken_ ETag aus (`"1"`). Cloudflare
wandelt einen starken ETag aber in einen _schwachen_ um (`W/"1"`), sobald es die Antwort
unterwegs verändert – der Normalfall dafür ist die automatische Komprimierung, und das
Abschalten dieser Umwandlung („Respect Strong ETags") ist eine Enterprise-Einstellung, die
diesem Betrieb auf dem kostenlosen Tarif gar nicht zur Verfügung steht. Der Browser liest
also `W/"1"`, legt das als Version ab und schickt genau das als `If-Match` zurück. Die
Prüfung `istStarkerEtag()` verlangte ein führendes `"` und lehnte deshalb **jedes**
Speichern eines zuvor geladenen Angebots mit 428 ab.

Das erklärt alle Beobachtungen widerspruchsfrei: deterministisch statt sporadisch;
Anlegen funktioniert (nutzt `If-None-Match: *`, keinen ETag), jedes spätere Speichern
nicht; in workerd/Miniflare nicht reproduzierbar, weil dort kein Cloudflare-Edge
dazwischenliegt; und in den Worker-Tests unsichtbar, weil die den ETag als `"1"` fest
notieren, statt ihn aus einer Antwort zu übernehmen. Dass schwache ETags real vorkommen,
war im Projekt übrigens schon bekannt – `nextcloud.ts` lässt sie beim Durchreichen einer
fremden Dateiversion ausdrücklich zu.

**Behoben** in der neuen gemeinsamen Datei `worker/src/etag.ts` (`starkesEtag()`,
`versionAusEtag()`), verwendet von `angebotswesen.ts` und `fahrzeuge.ts`. Ausgegeben wird
weiterhin immer ein starker ETag, angenommen werden beide Formen. Die optimistische Sperre
wird dadurch nicht schwächer: verglichen wird unverändert die exakte Versionsnummer
(`WHERE id = ? AND version = ?`), ein veralteter Stand bleibt 412. Zusätzlich sind die
beiden bisher zusammengefassten Ursachen getrennt, wie es die Regel „jede Fehlerursache
hat einen eigenen Code" ohnehin verlangt: fehlender Header weiterhin 428
(`…_VORBEDINGUNG_FEHLT`), vorhandener aber unlesbarer jetzt 400
(`…_VORBEDINGUNG_UNGUELTIG`). Genau diese Vermischung hatte die Ferndiagnose zuvor
unnötig erschwert.

**Das Fahrzeugmodul war identisch betroffen** (gleiche Prüfung, gleicher Client-Ablauf,
gleicher Edge): `PUT /api/fahrzeuge/<UUID>` für Stammdaten muss in Produktion ebenso
zuverlässig mit 428 gescheitert sein, nur hat es niemand gemeldet – vermutlich, weil
Stammdaten selten bearbeitet werden (Import und Kilometererfassung laufen über POST ohne
`If-Match`). Mitbehoben, nicht als getrennte Baustelle liegengelassen.

Geprüft: neue Tests `worker/tests/etag.spec.ts` sowie Fälle in `angebotswesen.spec.ts`
und `fahrzeuge.spec.ts` für `W/"1"` (200, Version erhöht), veraltetes `W/"99"` (weiterhin 412) und fehlendes `If-Match` (weiterhin 428). Zusätzlich am **echten gebündelten Worker**
mit echter D1 (Miniflare/workerd, Wegwerfskript, danach gelöscht) nachgestellt: Anlegen
201, Speichern mit `W/"1"` 200 mit ETag `"2"`, veraltetes `W/"1"` 412, ohne Header 428.
`npm run build` (inkl. `worker:check`), `npm test` (730 Angular-Tests; 13
`oeffentlich`-Tests; 563 Worker-Tests), `npm run format:check`, `npm run worker:check`,
`npm run worker:test`, `npm run test:spa`, `npm run deploy:dry-run` – alle grün.

**Offen:** Der direkte Nachweis am Produktiv-Edge fehlt, weil die Netzpolitik dieser
Umgebung `hiorg-wache.com` sperrt (Proxy antwortet mit 403 auf CONNECT). Die Diagnose
stützt sich daher auf das dokumentierte Cloudflare-Verhalten in Verbindung mit dem
kostenlosen Tarif und darauf, dass sie als einzige alle Beobachtungen erklärt. Ob der
Nextcloud-/PEP-Pfad dasselbe Problem hat, ist wahrscheinlich, aber ungeprüft: dort wird
`If-Match` an Nextcloud weitergereicht, weshalb ein bloßes Aufweichen der Prüfung dort
nicht ohne Test gegen echtes Nextcloud verantwortbar ist. Bewusst nicht mitgeändert.

## AP-M1 bis AP-M7 – Materialverwaltung mit Fahrzeugcheck

Neues viertes Fachmodul. Die Einheit prüfte den Bestand ihrer Notfallrucksäcke bisher mit
einer statischen HTML-Seite, die nichts speichert: ein Check war nach dem Schließen des Tabs
verloren, niemand wusste, wer wann was geprüft hatte, und die Soll-Liste stand im Quelltext.
Konzept, Begründungen und der Stand der offenen Punkte stehen in `docs/konzept-material.md`;
`CLAUDE.md` hat einen eigenen Modulabschnitt bekommen.

Sieben Arbeitspakete, jeweils eigener Commit auf `claude/funny-cannon-j35k2h`:

- **AP-M1** – Migration `0010_material.sql` mit fünf Tabellen in `FAHRZEUGE_DB`
  (`pruefvorlagen`, `behaelter`, `materialchecks`, `check_einreichungen`, `check_entwuerfe`),
  NFR-EE-Startbestand mit 11 Fächern und 125 Artikeln als ein `INSERT`, Vorlagen-Endpunkte
  im Worker, Angular-Gerüst und Vorlageneditor.
- **AP-M2/M3** – Behälter-Endpunkte, Behälterübersicht und -stammdaten, Materialdashboard,
  Hauptnavigation, Startseitenkachel, Abschnitt im Fahrzeugdetail.
- **AP-M4a/b** – Fahrzeugcheck: Prüfauftrag, Erfassung und Historie im Worker
  (`material-check.ts`), die Check-Oberfläche mit klebrigem Fortschritt, Fächern und
  Positionszeilen, Checkansicht, lokaler Zwischenstand.
- **AP-M5** – Berichte (Bestellschein, Mängelanzeige Land, Mängelanzeige SEG), Mailversand
  und die erste **Rollenschranke je Einstellungsschlüssel**.
- **AP-M6a/b/c** – Öffentlicher Check per QR-Code unter `/c/<TOKEN>` und die Mehrfachfreigabe
  der Einreichungen.
- **AP-M7** – QR-Anzeige auf der Behälterdetailseite und die Dokumentation.

### Drei Entscheidungen, die nicht selbsterklärend sind

**Material liegt in `FAHRZEUGE_DB`, nicht in einer eigenen Datenbank.** Die Konvention „eine
Datenbank je Fachdomäne" trägt hier nicht: ein Behälter hängt an `fahrzeuge.id`, die
Freigabeberechtigung ergibt sich aus `fahrzeuge.gruppe`, und die Behälterübersicht braucht in
einem Aufruf Behälter samt Fahrzeugangaben. Zwei Datenbanken kosteten den Fremdschlüssel und
verdoppelten jede Abfrage. Präzedenzfall ist `systemkonfiguration` in `BENUTZER_DB`.

**Die Berichtslogik steht nur serverseitig** – eine bewusste Abweichung vom genehmigten Plan,
der ein Frontend-Gegenstück vorsah und die Verdopplung selbst als Risiko benannte. Die
Vorschau holt denselben Text über den Berichtsendpunkt. Verdoppelt bleibt nur die reine
Statuslogik für die Rückmeldung beim Ausfüllen (`worker/src/material-check.ts` und
`src/app/material/services/check-status.ts`); sie ist ohne Serveraufruf je Tastendruck nicht
zu haben und in beiden Dateien als gemeinsam zu ändern gekennzeichnet.

**Die öffentliche Checkseite läuft im bestehenden Build-Ziel `oeffentlich` mit.** Ein drittes
Build-Ziel hätte neue Dateinamen gebracht und damit `OEFFENTLICHE_DATEIEN` angefasst – die
gefährlichste Stelle des Repositorys. Das Bündel wuchs dadurch von 145,65 kB auf 151,43 kB;
angehoben wurde deshalb nur die **Warnschwelle** in `angular.json` von 150 kB auf 200 kB, die
Fehlerschwelle blieb bei 250 kB. Der ursprüngliche Plan sah 250 kB/400 kB vor; das wäre mehr
gewesen als nötig.

### Zuerst: `npm run test:spa` läuft in dieser Umgebung wieder

`CLAUDE.md` und frühere Einträge notieren den Test als blockiert (`network approval was
cancelled before a decision was returned`). In dieser Runde lief er durch. Das ist wesentlich,
weil die Erweiterung von `istOeffentlicherPfad()` die sicherheitskritischste Änderung des
Repositorys ist und `test:spa` der einzige Nachweis am **echten Worker-Bündel in workerd**.
Die Notiz in `CLAUDE.md` bleibt trotzdem stehen: sie beschreibt eine Umgebung, nicht diesen
Lauf.

Dabei ist ein eigener Fehlgriff aufgefallen und behoben: ein `| tail -1` in meinem
Aufrufwrapper verdeckte den Exit-Code, sodass ein Lauf mit Exit 1 (`ENOENT` auf
`dist/.../oeffentlich`) wie ein Erfolg aussah. Ursache war, dass `npx ng build` allein das
zweite Build-Ziel aus `dist` entfernt; `test:spa` braucht den vollständigen
`npm run build` davor. Commit 80b41a2 wurde deswegen nachträglich korrigiert.

### Der zweite Weg am Zugangsschutz vorbei

`OEFFENTLICHE_MUSTER` führt jetzt **fünf** exakt verankerte Muster statt drei; `/c/<TOKEN>`
und `/api/oeffentlich/check/<TOKEN>` sind dazugekommen, weiterhin ohne Präfixabgleich.
`OEFFENTLICHE_DATEIEN` und die Inhaltstyp-Gegenprüfung sind unverändert.

Zwei Abweichungen vom Vorbild „öffentliche Kilometermeldung", beide im Konzept einzeln
begründet: die Körpergrenze liegt bei 256 KB statt 2 KB (ein Check mit hundert Positionen
passt nicht in 2 KB; Gegengewicht sind die behälterbezogenen Mengenbremsen und die
vollständige Prüfung gegen die gespeicherte Vorlage, bevor irgendetwas geschrieben wird), und
die Freigabe ist eine Sammelanfrage mit einem Ergebnis je Eintrag statt einer Einzelfreigabe.

`docs/einrichtung.md` beschreibt die Bypass-Anwendung jetzt mit vier Pfadmustern (`/e/*`,
`/c/*`, `/oeffentlich/*`, `/api/oeffentlich/*`) und hat eine Prüftabelle für die Abnahme
bekommen. Der Worker prüft dieselben Muster unabhängig davon noch einmal selbst.

### Die erste Rollenschranke je Einstellungsschlüssel

`Beschreibung.erfordertRolle` ist neu; die fünf Materialschlüssel der Systemkonfiguration
sind die ersten, die sie tragen (`zugfuehrung`, `gruppenfuehrung-sanitaet`). Dafür musste
`PUT /api/systemkonfiguration` auf einen **Teilkörper** umgestellt werden: fehlende Schlüssel
bleiben unverändert, geschrieben werden nur tatsächlich geänderte, und die Rolle wird nur
gelesen, wenn ein geschützter Schlüssel geändert wird. Die Kilometerschlüssel ändern ihr
Verhalten dadurch nicht.

### Tatsächlich ausgeführte Prüfungen

- `npm run build` (einschließlich `worker:check`) – erfolgreich.
- `npm test` – 809 Angular-Tests, 29 `oeffentlich`-Tests, 695 Worker-Tests, alle grün.
- `npm run format:check` – sauber.
- `npm run test:spa` – erfolgreich, Exit 0, nach vollständigem `npm run build`. Der Lauf
  bestätigt am echten Worker-Bündel in workerd: Access-Pflicht für die App, der eng begrenzte
  Bypass für Kilometermeldung **und Fahrzeugcheck**, JavaScript-Auslieferung unter
  `/oeffentlich/` und JSON-404 für unbekannte `/api/*`-Pfade.
- `npm run deploy:dry-run` – erfolgreich.
- **Alle zehn Migrationen gegen echtes SQLite** (`node:sqlite`, Wegwerfskript) angewendet und
  die riskanteste Abfrage (`BEHAELTER_UEBERSICHT` mit dem Unterabfrage-Join auf den neuesten
  Check je Behälter) dort ausgeführt. Der handgeschriebene D1-Doppelgänger in den
  Worker-Tests kann SQL-Fehler nicht finden; dieser Schritt kann es.
- **Sichtprüfung im echten Chromium** auf 1400×900 und 390×844 für jede neue Seite. Vier
  dabei gefundene Fehler wurden behoben: NG0950 im Vorlageneditor (der Router läuft ohne
  `withComponentInputBinding()`, `input.required()` wird deshalb nie gesetzt – nur im Browser
  sichtbar, in keinem Test), ein auf dem Telefon mitten im Wort abgeschnittener Titel, ein
  doppelt und irreführend grün angezeigtes „noch nie geprüft", und ein unter der Kopfleiste
  verschwundener klebriger Fortschrittsbalken. Zusätzlich zeigte der Fortschritt
  „Verfallsdaten ohne Befund", bevor überhaupt etwas erfasst war; er meldet jetzt neutral
  „Verfallsdaten offen".
- QR-Anzeige auf der Behälterdetailseite im Browser geprüft: anfangs verborgen, nach Klick
  sichtbar, 240×240, Ziel-URL `https://hiorg-wache.com/c/<token>`, keine Seitenfehler.

### Offene Abnahmegrenzen

- **„Zwischenstand speichern" fehlt.** Der Nutzer hat ausdrücklich einen Knopf verlangt, der
  den Zwischenstand **serverseitig** ablegt, damit ein Check auf einem anderen Gerät
  fortgesetzt werden kann. Umgesetzt ist bisher nur der automatische lokale Entwurf auf dem
  Gerät. Die Tabelle `check_entwuerfe` existiert, die Endpunkte `…/entwurf` nicht. Das ist
  der nächste fällige Schritt und keine Nebensache.
- **Kein Aufkleberbogen.** Der QR-Code eines Behälters ist auf der Detailseite sichtbar; ein Bogen über alle Behälter – analog `fahrzeug-druckbogen.service.ts` – fehlt.
- **Kein echtes Telefon.** Geprüft wurde im emulierten Chromium auf 390×844. Der öffentliche
  Weg findet zu 99 % auf Telefonen statt; eine Prüfung am echten Gerät mit einem echten
  QR-Scan steht aus.
- ~~**Kein Lauf gegen echtes D1 und den Produktiv-Edge.** Migration 0010 ist gegen SQLite
  und gegen den D1-Doppelgänger geprüft, aber nicht angewendet.~~ – **Migration am
  2026-09-22 angewendet**, siehe den Nachtrag am Ende dieses Dokuments. Der Produktiv-Edge
  bleibt ungeprüft: die Netzpolitik dieser Umgebung sperrt `hiorg-wache.com`.
- **Die Access-Bypass-Anwendung ist nicht erweitert.** `docs/einrichtung.md` beschreibt die
  vier Muster, gesetzt sind sie in Cloudflare Zero Trust noch nicht. Bis dahin verlangt
  `/c/<TOKEN>` eine Anmeldung – der Worker lässt den Pfad durch, Access davor nicht.
- **Die Rollenschranke bleibt so stark wie die Rollenvergabe.**
  `PUT /api/benutzerverwaltung/<E-Mail>` steht weiterhin jeder geprüften Identität offen: wer
  sich selbst `zugfuehrung` setzt, darf anschließend freigeben und die Mailempfänger ändern.
  Das ist die auffälligste verbleibende Lücke des Projekts und war es schon vor diesem Modul.
- **Verfallsdatumpflicht des Startbestands ist ungeprüft.** Welche der 125 NFR-EE-Artikel
  `verfallsdatumPflicht` tragen, habe ich nach bestem Wissen festgelegt. Die Liste ist in der
  Oberfläche korrigierbar und sollte vor dem ersten echten Check einmal durchgesehen werden.
- **Kein Bericht gegen die Textausgabe des Prototyps verglichen.** Aufbau und Wortlaut sind
  übernommen, ein zeichengenauer Abgleich mit einem echten Ausdruck steht aus.
- Vorlagen pflegen, Behälter anlegen und ändern steht weiterhin jeder geprüften Identität
  offen – dieselbe Übergangslösung „Rechte vorerst alle, Rollen später".

## AP-M8 – Zwischenstand eines Checks serverseitig sichern

Die letzte offene Anforderung aus dem ursprünglichen Auftrag. Auf die Rückfrage zum
Zwischenstand lautete die Antwort: „1 und eine Option ‚Zwischenstand Speichern', welche dann
serverseitig speichert". Umgesetzt war bisher nur der erste Teil – der automatische, auf dem
Gerät gesicherte Entwurf. Ein angefangener Check ließ sich damit nicht auf einem anderen
Gerät fortsetzen, also genau das nicht, wofür der Knopf gedacht war.

Die Tabelle `check_entwuerfe` stand seit Migration 0010 bereit; **eine Migration war nicht
nötig**. Dazugekommen sind `PUT` und `DELETE` auf
`/api/material/behaelter/<UUID>/entwurf`, `pruefeEntwurf()` in `material-check.ts`, die
beiden Portmethoden samt Adapter, der Zuwachs im `CheckStoreService` und der Knopf in der
Fußleiste.

### Drei Entscheidungen

**Kein `GET`.** Der Zwischenstand reist im bestehenden `GET …/pruefauftrag` mit. Ein eigener
Abruf wäre eine zweite Worker-Anfrage gegen das Tageskontingent für Daten, die immer
zusammen gebraucht werden – dieselbe Begründung, aus der der Prüfauftrag überhaupt ein
einzelner Aufruf ist. Ein Test hält fest, dass `GET …/entwurf` mit 405 und
`Allow: PUT, DELETE` antwortet.

**`pruefeEntwurf()` ist absichtlich laxer als `pruefePositionen()`.** Ein Entwurf ist
unfertig; Vollständigkeit zu verlangen hieße, ihn gar nicht speichern zu können. Streng
bleibt, was die Zuordnung sichert: jede Artikel-Id muss in der gespeicherten Vorlage
vorkommen, die Verfallsdatenliste muss zur Sollmenge passen, und ein Wert, dessen
`artikelId` dem Schlüssel widerspricht, wird abgewiesen statt stillschweigend geheilt. Eine
Momentaufnahme aus der Vorlage entsteht hier nicht – ein Entwurf ist Arbeitsstand, kein
Nachweis.

**Nur im angemeldeten Bereich.** Der ursprüngliche Plan sah auch
`/api/oeffentlich/check/<TOKEN>/entwurf` vor; dieser Endpunkt entfällt ersatzlos, nach
Rückfrage und Entscheidung des Nutzers. Auf der öffentlichen Seite wäre `inhaber` leer, der
Zwischenstand also je Behälter geteilt: jeder Scan des Aufklebers könnte den halbfertigen
Stand einer anderen Person lesen und überschreiben. Dazu wäre ein sechstes Muster im
Access-Bypass nötig gewesen und ein unangemeldeter D1-Schreibzugriff, der keine Einreichung
ist. **Der Bypass führt unverändert fünf Muster**; `npm run test:spa` bestätigt das.

Beim Wiedereinstieg kann es beide Fassungen geben. Übernommen wird die **neuere**, die
andere bleibt im Speicher und ist mit einem Knopf erreichbar – ohne weiteren Serveraufruf,
weil beide bereits geladen sind. „Entwurf verwerfen" löscht jetzt **beide** Fassungen; ein
Entwurf, der nur halb verschwindet, käme auf dem anderen Gerät wieder hoch. Das Abschließen
eines Checks räumt den serverseitigen Stand in derselben `db.batch()`-Folge weg, in der der
Check entsteht. Gespeichert wird nur, was sich seit dem letzten Sichern geändert hat.

### Zwei nebenbei gefundene Fehler, beide behoben

**Die Fußleiste war kein Antippziel.** `min-height: var(--tap-ziel)` stand nur am
Abschließen-Knopf; der neue Knopf kam mit 32 px heraus, gemessen im Browser. Jetzt gilt die
Mindesthöhe für alle Knöpfe der Leiste. Außerdem war auf 390 px der Sekundärknopf breiter
als die Hauptaktion (212 px gegen 138 px), weil seine Beschriftung länger ist – genau
verkehrt herum; auf dem Telefon teilen sich beide die Zeile jetzt zu gleichen Teilen
(176 px zu 174 px).

**Der Fortschritt behauptete „vollständig", bevor irgendetwas geprüft war.** Bei null
geprüften Positionen zeigte der klebende Kopf eine grüne Pille „vollständig" und darunter
„keine Abweichung" – eine Aussage über einen Check, der noch nicht stattgefunden hatte.
Jetzt steht dort neutral „noch nichts geprüft" beziehungsweise „noch keine Eingabe". Das ist
derselbe Fehler, der in dieser Reihe schon zweimal auftrat (beim Status „noch nie geprüft"
der Behälterübersicht und bei „Verfallsdaten ohne Befund"); er stammt aus AP-M4b und wurde
erst durch die Sichtprüfung dieser Runde sichtbar.

### Tatsächlich ausgeführte Prüfungen

- `npm run build` (einschließlich `worker:check`) – erfolgreich.
- `npm test` – 825 Angular-Tests, 29 `oeffentlich`-Tests, 712 Worker-Tests, alle grün.
  Neu: 16 Angular-Tests (Entwurfswahl, Wechsel, kein Schreiben ohne Änderung, Fehlerfall,
  Verwerfen beider Fassungen, `istServerEntwurfOderNull`) und 17 Worker-Tests.
- `npm run format:check`, `npm run test:spa` (Exit 0, fünf Bypass-Muster bestätigt) und
  `npm run deploy:dry-run` – alle erfolgreich.
- **Gegen echtes SQLite** (`node:sqlite`, Wegwerfskript): alle zehn Migrationen angewendet
  und die neuen Anweisungen ausgeführt. Bestätigt: `ON CONFLICT` ersetzt die Zeile statt sie
  zu verdoppeln (zwei Speichervorgänge derselben Person, eine Zeile), der Stand einer
  zweiten Person bleibt daneben unberührt, und `DELETE` ist idempotent (1 Zeile, dann 0).
  Der handgeschriebene D1-Doppelgänger in den Tests kann SQL-Fehler nicht finden; dieser
  Schritt kann es.
- **Sichtprüfung im echten Chromium** auf 1400×900 und 390×844, gegen einen
  Attrappen-Server: zwei Positionen abhaken → „2 von 5 geprüft"; „Zwischenstand speichern" →
  Statuszeile „Zwischenstand gesichert · … · auf jedem Gerät fortsetzbar"; `localStorage`
  leeren und neu laden → weiterhin „2 von 5 geprüft", Hinweis „… vom Server fortgesetzt";
  „Verwerfen" → „0 von 5 geprüft", nach erneutem Laden kein Hinweis mehr. Mit beiden
  Fassungen nebeneinander erscheint der Knopf auf die jeweils andere. Kein Querscroll, keine
  Seitenfehler.

### Offene Abnahmegrenzen

- **Kein echter zweiter Rechner.** „Auf einem anderen Gerät fortsetzen" wurde ersatzweise
  geprüft, indem der `localStorage` geleert und neu geladen wurde. Serverseitig ist das
  derselbe Weg, aber es ist kein Nachweis mit zwei Geräten und zwei Browsern.
- **Kein Lauf gegen echtes D1 und den Produktiv-Edge.** Die Sichtprüfung lief gegen einen
  Attrappen-Server, die Worker-Logik gegen Doppelgänger und SQLite. Die Netzpolitik dieser
  Umgebung sperrt `hiorg-wache.com`.
- **Kein echtes Telefon.** Emuliertes Chromium auf 390×844.
- Die übrigen Grenzen aus AP-M1 bis AP-M7 gelten unverändert weiter, darunter der fehlende
  Aufkleberbogen, die noch nicht erweiterte Access-Bypass-Anwendung, die ungeprüfte
  Verfallsdatumpflicht des Startbestands und die Lücke bei der Rollenvergabe.

## AP-M9 – Verfallsdatumpflicht des NFR-EE-Startbestands nach einheitlicher Regel

Der Betreiber hat die fachliche Festlegung durchgesehen, die im Arbeitsstand als offener
Punkt notiert war: welche der 125 NFR-EE-Artikel `verfallsdatumPflicht` tragen.

### Der Befund

Meine erste Fassung war nicht nur unsicher, sondern **in sich widersprüchlich**.
Verbandmaterial war fast vollständig markiert (Kompressen, Verbandpäckchen, Pflaster),
steril verpacktes Einmalmaterial dagegen fast gar nicht:

- **Alle 10 Endotrachealtuben und 3 Larynxtuben** trugen keine Pflicht.
- Ebenso Spritzen, Venenkatheter, Sicherheitsvenenverweilkanülen, Kanülen, Absaugkatheter,
  Guedeltuben, Einmalskalpell, Klimafilter, Beatmungsmasken.
- Gleichzeitig war „Pflaster für Venenkatheter" markiert – der Katheter daneben nicht.

Dazu eine sachlich falsche Markierung: die **Sauerstoffflasche mit Druckminderer** trägt
einen Prüftermin (Druckbehälterprüfung), kein Verfallsdatum. Das ist eine andere Art von
Fälligkeit und gehört fachlich zu den Wartungsterminen, die dieses Modul bewusst nicht
abbildet.

### Die Regel

Markiert ist, was ein **aufgedrucktes Verfalls- oder Haltbarkeitsdatum trägt und verbraucht
wird**: steriles Einmalmaterial, Flüssigkeiten und Chemikalien, unsteriles
Verbrauchsmaterial mit Haltbarkeitsangabe. Nicht markiert sind Geräte und
Mehrweginstrumente, Textilien ohne Sterilverpackung, Papier, Behälter und Beutel sowie
Schienenmaterial. Das ergibt **83 statt 34** der 125 Artikel: 50 kamen dazu, eine
(Sauerstoffflasche) fiel weg.

Vier Grenzfälle sind bewusst entschieden und im Migrationskommentar begründet: das
**Blutzuckermessgerät** bleibt markiert, weil die 15 Safety-Lanzetten derselben Zeile
verfallen (die Zeile wird nicht aufgeteilt, sie stammt so aus der Vorlage); die
**Blockerspritzen** der Tubensätze und der **Einmalrasierer** bleiben unmarkiert; die
**Beatmungsbeutel „ggf. Einweg"** werden markiert, weil bei der Mehrwegvariante das Feld
einfach leer bleibt.

### Was das den Check kostet

Die Zahl der einzelnen Monatsfelder steigt von **115 auf 222** – die Summe der Sollmengen
aller markierten Artikel. Das ist der ehrliche Preis der Konsistenz. Abgefedert ist er
dreifach, und keine dieser Abfederungen musste dafür geändert werden: eine Markierung
erzwingt **keine** Eingabe (ein nicht erfasstes Feld bleibt `null`, der Check lässt sich
trotzdem abschließen), der globale Schalter blendet die Verfallsdatenerfassung vollständig
aus, und je Artikel gibt es „für alle Stück übernehmen". Sichtbar wird die Änderung vor
allem in der Fortschrittspille, die künftig „n von 222 Verfallsdaten" nennt.

### Umsetzung

Migration 0010 war zu diesem Zeitpunkt noch nicht auf echtes D1 angewendet, der
Startbestand wurde deshalb **direkt geändert** – eine Nachtragsmigration hätte einen
Zustand korrigiert, den es nirgends gab. (Seit dem 2026-09-22 ist sie angewendet; dieser
Weg steht damit nicht mehr offen, siehe den Nachtrag am Ende.) Die Artikel-Ids laufen durch von `…000000000001` bis `…125`; geändert wurde
gezielt je Id, nicht durch Neuschreiben des JSON-Literals. Kein Code, kein Test und keine
Oberfläche war betroffen: `verfallsdatumPflicht` ist ein Datenfeld der Vorlage, und die
Worker-Tests bauen ihre eigene Vorlage statt den Startbestand zu lesen.

### Tatsächlich ausgeführte Prüfungen

- **Ergebnis zurückgelesen statt nachgezählt:** ein Wegwerfskript liest den Startbestand
  aus der Migration und zählt je Fach. Erwartet und bestätigt: 18 / 13 / 20 / 2 / 1 / 3 /
  2 / 0 / 0 / 9 / 15 = 83 Artikel, 222 Monatsfelder.
- **Gegen echtes SQLite** (`node:sqlite`): alle zehn Migrationen angewendet und die Vorlage
  aus der Datenbank zurückgelesen – 11 Fächer, 125 Artikel, 83 markiert, 222 Monatsfelder,
  Artikel-Ids eindeutig. Damit ist belegt, dass das geänderte JSON-Literal gültiges SQL und
  gültiges JSON geblieben ist; ein verunglücktes Anführungszeichen wäre sonst erst beim
  echten Anwenden aufgefallen. Stichproben aus dem Datenbankinhalt: Endotrachealtubus 7,0
  und Venenkatheter rosa markiert, Sauerstoffflasche, Magillzange und Dreiecktuch nicht.
- `npm run build`, `npm test`, `npm run format:check`, `npm run worker:check`,
  `npm run worker:test`, `npm run test:spa`, `npm run deploy:dry-run` – alle erfolgreich.
- **Sichtprüfung im echten Chromium** auf 1400×900 und 390×844.

### Offene Abnahmegrenzen

- **Die Regel ist abgestimmt, die Einzelfälle sind es nicht.** Der Betreiber hat die Regel
  gewählt, nicht jeden der 125 Artikel einzeln bestätigt. Wo ein Artikel in der Praxis
  anders gehandhabt wird, ist er in der Oberfläche zu korrigieren – dafür ist die
  Vorlagenpflege da.
- **Prüftermine sind kein Thema dieses Moduls.** Die Sauerstoffflasche hat ihre Markierung
  verloren, ohne dass ihre Druckbehälterprüfung irgendwo anders aufgehoben wäre. Fahrzeuge
  haben Wartungstermine, Behälter nicht; ob sie welche brauchen, ist fachlich zu klären.
- Die übrigen Grenzen aus AP-M1 bis AP-M8 gelten unverändert weiter.

## Migration 0010 auf die Produktivdatenbank angewendet – 2026-09-22

Die letzte offene Migration ist angewendet. Damit entfällt die Abnahmegrenze „Migration 0010
ist gegen SQLite und gegen den D1-Doppelgänger geprüft, aber nicht angewendet", die seit
AP-M1 im Arbeitsstand stand.

### Weg: Cloudflare-Connector statt `wrangler d1 execute`

`worker/README.md` nennt `npx wrangler d1 execute --remote --file` als den Weg, und so lief
auch Migration 0007 am 2026-09-19. **In dieser Umgebung ist Wrangler nicht angemeldet**
(`wrangler whoami` meldet „not authenticated"), und `wrangler login` braucht einen
interaktiven Browser, den der Container nicht hat. Angewendet wurde deshalb über den
Cloudflare-Connector (`d1_database_query`) gegen
`stationwizard-fahrzeuge` / `698facb9-4c99-45de-8879-d262c2144144` – dieselbe UUID, die in
`worker/wrangler.toml` steht. Der dokumentierte `d1 execute`-Weg bleibt der führende; dies
ist die Notiz eines zweiten Wegs, kein Ersatz.

**Kein `wrangler d1 migrations apply`**, und das ist keine Bequemlichkeit: die zehn Dateien
in `worker/migrations/` gehören zu **drei** Datenbanken (0004/0005 zu
`stationwizard-benutzer`, 0008/0009 zu `stationwizard-angebotswesen`, der Rest zu
`stationwizard-fahrzeuge`), und `wrangler.toml` setzt bewusst kein `migrations_dir`. Ein
`migrations apply` würde alle zehn Dateien auf eine einzige Datenbank werfen.

Angewendet wurde **Anweisung für Anweisung** (elf Stück), nicht die Datei am Stück: die
D1-Query-API führt mehrere Anweisungen sequenziell und nicht atomar aus, und 0010 ist nicht
idempotent (`CREATE TABLE` ohne `IF NOT EXISTS`, einfaches `INSERT`). Bei einem Abbruch in
der Mitte hätte sonst niemand sagen können, wo. Der Startbestand ging als **gebundener
Parameter** statt als SQL-Literal hinein, damit die Anführungszeichen-Maskierung keine
Fehlerquelle ist.

### Vorher geprüft

Vor dem ersten Schreibzugriff lesend erhoben: `stationwizard-fahrzeuge` trug `fahrzeuge`,
`ablesungen`, `fahrzeug_aenderungen` und `ablesung_einreichungen` samt Indizes und die
Spalte `gruppe` – also 0001, 0002, 0003, 0006 und 0007. **Keine** der fünf Tabellen aus 0010
existierte; 0010 war nachweislich offen und kein zweites Mal angewendet worden.

### Tatsächlich ausgeführte Prüfungen, nach dem Lauf

- **Objekte vollzählig:** `sqlite_master` listet `pruefvorlagen`, `behaelter`,
  `materialchecks`, `check_einreichungen`, `check_entwuerfe` sowie die vier neuen Indizes.
  Die vorher vorhandenen Tabellen und Indizes stehen unverändert daneben.
- **Startbestand korrekt angekommen:** eine Abfrage über `json_each` auf der echten
  Datenbank ergibt **11 Fächer, 125 Artikel, 125 eindeutige Artikel-Ids, 83 markiert,
  222 Monatsfelder**, `json_valid = 1`, `version = 1`, `geaendert_von = 'migration'`. Das
  sind genau die Zahlen, die in AP-M9 gegen lokales SQLite belegt wurden.
- **Übertragung unverfälscht:** das JSON wurde beim Senden neu getippt, deshalb zusätzlich
  `length(inhalt)` und drei `substr`-Stichproben (Position 1, 10 000 und 21 418) gegen die
  Datei im Repository verglichen – 21 477 Zeichen, alle drei Stichproben zeichengleich.
- **Bestand unberührt:** weiterhin 23 Fahrzeuge, 37 Ablesungen, 59 Protokolleinträge,
  0 offene Kilometermeldungen. Die vier neuen Folgetabellen sind erwartungsgemäß leer.

### Was sich dadurch ändert – und was nicht

- **Migration 0010 ist ab jetzt eingefroren.** Bis eben durfte die Datei geändert werden
  (AP-M9 hat genau das getan); ab jetzt läuft jede Korrektur am Startbestand über die
  Vorlagenpflege in der Oberfläche oder über eine weitere Migration. Die Regel für
  `verfallsdatumPflicht` ist mit dem Betreiber abgestimmt, die **einzelnen 125 Artikel** sind
  es nicht – Abweichungen sind künftig in der Oberfläche zu korrigieren.
- **Kein Deployment.** Der produktiv laufende Worker ist weiterhin der alte, ohne
  Materialmodul. Die Tabellen stehen bereit, ohne dass etwas sie benutzt. Das ist die
  richtige Reihenfolge (Schema vor Code), aber die Materialverwaltung ist dadurch **nicht**
  live.
- **Access unverändert.** Die Bypass-Anwendung für `/c/*` ist nicht eingerichtet; der
  öffentliche Fahrzeugcheck verlangt bis dahin eine Anmeldung.
- Die übrigen Abnahmegrenzen aus AP-M1 bis AP-M9 gelten unverändert weiter, darunter der
  fehlende Aufkleberbogen, der fehlende Test am echten Telefon und die Lücke bei der
  Rollenvergabe.

## NFR-EE-Daten aus dem Prototyp verifiziert, Beschreibung ergänzt, Behälter für die realen Fahrzeuge angelegt – 2026-09-22

Auftrag: „Migriere die Daten aus dem HTML in die App" – gemeint das ursprünglich
hochgeladene `11e72f8b-nfr-ee-checkliste.html`, dessen `DATA`-Array Grundlage des
NFR-EE-Startbestands war.

### Programmatischer Abgleich statt Vertrauen auf die Handarbeit von AP-M1

Das `DATA`-Array wurde per Node-Skript sicher aus der Original-HTML-Datei ausgewertet (kein
Browserkontext nötig, reine Array-Literale) und **Feld für Feld** – Bezeichnung, Sollmenge,
Einheit, Herkunft, über alle 125 Artikel – gegen die in Migration 0010 stehende und bereits
auf `stationwizard-fahrzeuge` angewendete Prüfvorlage verglichen. **Ergebnis: keine einzige
Abweichung.** Das war bisher nur einmal beim Bau der Migration von Hand geprüft; jetzt zum
ersten Mal automatisiert bestätigt.

### Eine Lücke gefunden und behoben: die Kopfzeile

Die gespeicherte `beschreibung` der Vorlage war gegenüber der HTML-Unterzeile gekürzt: Es
fehlte „— antippen zum Abhaken, Menge bei Bedarf korrigieren." Per `UPDATE` auf der
Produktivdatenbank ergänzt (optimistisch gegen `version = 1` geschrieben, `version` dabei
auf 2 erhöht). Rein kosmetischer Text ohne fachliche Wirkung, aber Teil dessen, was „im
HTML" stand und noch nicht vollständig übernommen war.

### Die zweite Datenquelle im Prototyp: die Rucksack-/Fahrzeugauswahl

Der Prototyp hat neben der Checkliste noch die `VEHICLES`-Liste für die Rucksackauswahl
(„KTW-B 01", „KTW-B 02", „GW SAN 01" … „GW SAN 10"). Diese Liste ist im Prototyp selbst
**irreführend benannt** – sie tut so, als gäbe es zehn verschiedene Fahrzeuge „GW SAN 01"
bis „GW SAN 10". Das war exakt das Missverständnis, das zu Beginn dieses Projekts geklärt
wurde: „GW SAN 03 ist der NFR 3 auf dem 72 GW SAN 01 (insgesamt hat der 10 Stück). Die
KTW-B haben jeweils einen NFR." Es gibt **ein** Fahrzeug GW SAN mit zehn Behältern (NFR 1–10)
und zwei KTW-B mit je einem Behälter – exakt das Datenmodell, das `behaelter.fahrzeug_id`
abbildet.

Ein Abgleich gegen die echten Fahrzeuge in `stationwizard-fahrzeuge` ergab einen
**eindeutigen, unambigen Treffer** für alle drei:

| Prototyp-Bezeichnung | Reales Fahrzeug    | Funkrufname        |
| -------------------- | ------------------ | ------------------ |
| GW SAN 01…10         | GW Sanintätsdienst | 72 GW-SAN 01       |
| KTW-B 01             | KTW-B Land         | JUH BI 72 KTW-B 01 |
| KTW-B 02             | KTW-B 02 Bund      | 72 KTW-B 02        |

Daraufhin wurden **12 Behälter** angelegt, alle mit `vorlage_id` der NFR-EE-Vorlage,
`check_token IS NULL` (kein Aufkleber-Token vergeben – das bleibt ein gesonderter Schritt
über die Oberfläche, sobald der Worker deployt ist), `bemerkung = ''`, `version = 1`:

- **GW Sanintätsdienst**: 10 Behälter „NFR 1" … „NFR 10".
- **KTW-B Land** und **KTW-B 02 Bund**: je 1 Behälter „NFR" (kein Suffix – es gibt nur
  einen, eine Nummerierung wäre eine erfundene Unterscheidung ohne Gegenstück).

Angelegt als **ein** `INSERT … VALUES` mit zwölf Wertetupeln über den
Cloudflare-Connector, gebundene Parameter statt SQL-Literale – dasselbe Vorgehen wie beim
Anwenden von Migration 0010.

### Tatsächlich ausgeführte Prüfungen

- Zurückgelesen: 12 Behälter, korrekt verteilt (10× GW Sanintätsdienst, je 1× beide KTW-B),
  alle mit der richtigen `vorlage_id`, alle `check_token IS NULL`, alle `version = 1`.
- Bestand unberührt: weiterhin 23 Fahrzeuge, 37 Ablesungen, 59 Protokolleinträge.
- Kein Code, kein Test, keine Migrationsdatei geändert – reine Produktivdaten.

### Was noch aussteht

- **Keine Prüftoken vergeben.** QR-Aufkleber für die zwölf Behälter sind ein gesonderter
  Schritt über die Oberfläche, sobald der Worker deployt ist.
- Alle übrigen Abnahmegrenzen aus AP-M1 bis AP-M9 gelten unverändert weiter.

## Fehlerbehebung – „Der Server hat eine ungültige Ablesung geliefert"

Beim Speichern eines neuen Kilometerstands meldete die Oberfläche „Der Server hat eine
ungültige Ablesung geliefert.", obwohl die Ablesung in D1 bereits gespeichert war.
Ursache: `POST /api/fahrzeuge/<UUID>/ablesungen` baute seine Antwort als eigenes Objekt
statt über `zuAblesungJson()`. Mit der öffentlichen Kilometermeldung (#53) kam
`gemeldetVonName` hinzu; die Liste lieferte das Feld, die POST-Antwort nicht, und
`istKilometerstand()` verlangt es. Die Antwort entsteht jetzt über `zuAblesungJson()`
(`gemeldetVonName` leer), damit beide Wege nicht wieder auseinanderlaufen.

Wer den Fehler gesehen und erneut gespeichert hat, hat die Ablesung wahrscheinlich
doppelt angelegt; im Verlauf des Fahrzeugs prüfen und die Dublette gegebenenfalls löschen.

Geprüft: neuer Fall in `worker/tests/fahrzeuge.spec.ts` (POST-Antwort gleich dem
Listeneintrag, `gemeldetVonName` vorhanden) – ohne die Änderung rot, mit ihr grün.
`npm run build` (inkl. `worker:check`), `npm test` (730 Angular-, 13 `oeffentlich`-,
564 Worker-Tests), `npm run format:check`, `npm run worker:test` – alle grün. Am
Produktivsystem nicht nachgeprüft.

## Kilometer-Ampel und Standardfilter in der Kilometerübersicht

Ampel je Fahrzeug (`gruen`/`gelb`/`rot`) für die Kilometerbilanz: Grundlage ist
`ermittleKilometerAmpel()` in `fahrzeuge/services/kilometer-soll.ts`. Grün bleibt es,
solange die Rest-km eines Fahrzeugs beim Mindesttempo seines Eigentümers über die
verbleibenden Monate des Bilanzjahres (`restmonateImJahr()`, Stichtagsmonat zählt noch
mit) noch aufholbar sind; darüber hinaus ein Schwellenwert-Puffer in Monaten, konfigurierbar
über zwei neue Systemkonfigurations-Werte `kmAmpelSchwellenwertGelbMonate`/
`kmAmpelSchwellenwertRotMonate` (Default 1 bzw. 3, eigener Tab „Kilometerübersicht" in der
Systemkonfigurationsseite). Die Ampel wird bewusst **client-seitig** berechnet (wie
`ermittleWartungsstatus()` für Wartungstermine) statt im Worker: sie ist eine reine
Darstellungsableitung aus den vom Bericht bereits gelieferten Kennzahlen
(`sollKm`/`istKm`/`restKm`) plus einem UI-Schwellenwert, keine neue Kennzahl, die Mail und
Vorschau übereinstimmend zeigen müssten. Angezeigt in der gemeinsamen `KilometerBilanz`
(neue `ampel`-Eingabe, ohne sie unverändert wie zuvor) – damit im Fuhrpark-Dashboard – sowie
zusätzlich mit eigenem Punkt in der Berichtstabelle der Kilometerübersicht.

Kilometerübersicht (Fuhrpark-Dashboard, Kilometerbilanz-Karten) und der Bericht
(Kilometerübersicht-Tab/Vorschau) filtern jetzt standardmäßig auf Fahrzeuge mit
vorgeschriebener Laufleistung (`sollKm > 0`, also nicht `organisation`); je eine eigene
Checkbox „Alle Fahrzeuge anzeigen" schaltet das ab. Bewusste Entscheidung, ohne
Rückfrage getroffen, weil die Aufgabenbeschreibung nicht eindeutig war: gefiltert wird nur
die **Anzeige** an beiden Stellen, nicht der tatsächlich versendete Bericht
(`POST /api/fahrzeuge/km-bericht/senden` bleibt unverändert – voller Fuhrpark). Der
Worker und `worker/src/km-bericht.ts` sind unverändert; nur `worker/src/systemkonfiguration.ts`
bekam die beiden neuen Schlüssel (`km_ampel_schwellenwert_gelb_monate`/`…_rot_monate`,
Ganzzahl 0–36, in der Text-Spalte gespeichert und beim Lesen sowohl als Zahl aus der
Eingabe-JSON als auch als aus D1 zurückgelesene Zeichenkette akzeptiert). Falls „der
Bericht" in der Aufgabe eigentlich den tatsächlichen Mailversand meinte, ist das noch
nachzuholen.

Geprüft: neue/angepasste Tests in `kilometer-soll.spec.ts` (Ampel- und
Restmonate-Berechnung), `kilometer-bilanz.spec.ts` (neue `ampel`-Eingabe ist optional, plus
neue DOM-Prüfung per TestBed/jsdom: kein Ampelpunkt ohne Eingabe, `.ampel-gruen`/`-gelb`/
`-rot` mit ihr – ein echter, wenn auch kopfloser Renderdurchlauf, kein reiner
Berechnungstest), `fahrzeug-dashboard.spec.ts` und `kilometer-uebersicht.spec.ts` (Filter,
Ampelberechnung mit injizierter Systemkonfiguration), `systemkonfiguration-pruefung.spec.ts`,
`systemkonfiguration-store.service.spec.ts`, `systemkonfiguration.spec.ts` (Seite),
`api-systemkonfiguration-storage.spec.ts`, `worker/tests/systemkonfiguration.spec.ts`
(neue Defaults und Validierungsfälle). `npm run build` (inkl. `worker:check`), `npm test`
(751 Angular-, 13 `oeffentlich`-, 567 Worker-Tests), `npm run format:check` – alle grün.
Keine echte Browserprüfung dieser Sitzung (reine Cloud-Sitzung ohne Zugriff auf einen
angemeldeten Worker-Backend-Stand für echte Fahrzeugdaten); die jsdom-Renderprüfung deckt
CSS-Klassenbindung und Sichtbarkeit ab, nicht Layout/Kontrast/mobile Darstellung im
tatsächlichen Browser.

### Nachtrag – Grün-Regel nachgeschärft: laufender Monat zählt nicht mit

Auf Rückfrage nachgeschärft: „Grün" bedeutete bisher, dass die Rest-km noch innerhalb des
Gelb-Puffers (`restMonate + gelbMonate`) liegen – der laufende Monat zählte dabei mit, und
ein Fahrzeug, das bereits einen vollen Puffer-Monat Rückstand hatte, erschien trotzdem
grün. Jetzt gilt für Grün eine eigene, strengere Grenze: `kmProMonat * max(0, restMonate -
1)`, also nur noch die Monate, die nach dem laufenden vollständig übrig sind – seine km
gelten schließlich noch nicht als „verpasst", solange der Monat läuft. Gelb und Rot bleiben
unverändert die Puffer-Grenzen auf dem ursprünglichen `restMonate` (den laufenden Monat
eingeschlossen).

Nebeneffekt, den ich nicht stillschweigend übergehen will: weil die neue Grün-Grenze
(`restMonate - 1`) bei den Standardwerten (Gelb-Puffer 1 Monat) immer kleiner ist als die
Gelb-Grenze (`restMonate + gelbMonate`), entscheidet praktisch nur noch die Grün-Grenze
darüber, wo Grün endet – der Gelb-Schwellenwert selbst wird für diesen Übergang
gegenstandslos, solange er nicht negativ sein darf (Validierung erlaubt nur 0–36). Er
bleibt aber weiterhin die Grenze zwischen Gelb und Rot zusammen mit dem Rot-Schwellenwert.
Nicht von mir aus geändert, da ausdrücklich nur die Grün-Regel angepasst werden sollte.

Geprüft: `kilometer-soll.spec.ts` komplett neu durchgerechnet (Grün-/Gelb-/Rot-Grenzen samt
Kappung bei `restMonate = 1`), Kommentare in `fahrzeug-dashboard.spec.ts` und
`kilometer-uebersicht.spec.ts` an die neue Rechnung angepasst (Testfälle selbst unverändert
grün, weil dort zufällig exakt auf der neuen Grenze). Beschreibungstext im
Systemkonfigurations-Tab „Kilometerübersicht" entsprechend umformuliert. `npm run build`
(inkl. `worker:check`), `npm test` (752 Angular-, 13 `oeffentlich`-, 567 Worker-Tests),
`npm run format:check` – alle grün. Weiterhin keine Browserprüfung.

## HiOrg-Server-API als zweiter Weg neben EFS

- Worker-Modul `worker/src/hiorg-api.ts`: OAuth2 Authorization Code gegen
  `api.hiorg-server.de` (Scopes `openid personal:read`), Anmeldung über die Seitenpfade
  `/hiorg/verbinden` und `/hiorg/rueckruf` (hinter Access, `state` als `__Host-`-Cookie),
  Token AES-GCM-verschlüsselt je Access-E-Mail in `hiorg_verbindungen` (Migration 0011,
  `BENUTZER_DB`), Erneuerung per Refresh-Token, `GET /api/hiorg/personal` mit fester
  Feldauswahl (Name, Gruppen, Qualifikationen, Handy).
- PEP-Editor: neuer Knopf „Personal aus HiOrg-Server übernehmen" mit Suche und Auswahl;
  Übernahme in den Helferpool wie bei EFS (Dubletten am Namen). Qualifikationen über das
  bestehende EFS-Mapping, jetzt gemeinsam in `qualifikation-zuordnung.ts`. Rückmeldung
  nach der Anmeldung auf der Planungsübersicht.
- **Blockierend offen:** Die bei HiOrg registrierte Redirect-URI ist die Cloudflare-Access-
  Callback-URI. Damit bekommt der Worker kein Token; `https://hiorg-wache.com/hiorg/rueckruf`
  muss bei HiOrg zusätzlich registriert werden (siehe docs/einrichtung.md). Außerdem
  Migration 0010 anwenden und klären, ob die beiden Secrets klassisch oder im Secrets Store
  liegen (Blöcke in `wrangler.toml` vorbereitet, auskommentiert).
- Nicht nachgewiesen gegen die echte API: Token-Endpunkt mit `client_secret_post`,
  Vollständigkeit von `/personal` ohne Paginierung, tatsächliche Form der
  Qualifikationsbezeichnungen. Kein Test mit echtem HiOrg-Konto ausgeführt.
- Geprüft: `npm run build` (inkl. `worker:check`), `npm test`, `npm run worker:test`,
  `npm run test:spa`, `npm run deploy:dry-run`, `npm run format:check`. Sichtprüfung im
  Headless-Chromium (Desktop 1400 px, Mobil 390 px) mit nachgebildeten API-Antworten:
  Rückmeldung auf der Übersicht, Dialog, Auswahl und Übernahme in den Helferpool.

## Modul Personal – Übersicht aus der HiOrg-Server-API

- Neues Modul `src/app/personal/` (Route `/personal`, Navigation und Startseite): Seite
  „Übersicht" ruft über `GET /api/hiorg/personal` das gesamte aktive Personal ab, das das
  verbundene HiOrg-Konto sehen darf, und zeigt Name, Gruppen, Qualifikationen (Liste:
  Bezeichnung (Kürzel)) und Handy als Tabelle mit Suche. Verbinden/Trennen direkt dort.
  Dient zugleich als Prüfstand für die Anbindung.
- `HiorgPersonalService` nach `src/app/kern/hiorg/` verschoben (von Einsatz und Personal
  genutzt). Der Worker führt nach der Anmeldung über `?ziel=` (feste Liste
  `einsatz`/`personal`, im HttpOnly-State-Cookie mitgeführt) ins startende Modul zurück.
- Keine Speicherung im Browser, ein Abruf je Öffnen bzw. „Aktualisieren".
- Geprüft: `npm run build`, `npm test`, `npm run worker:test`, `npm run test:spa`,
  `npm run format:check`; Sichtprüfung im Headless-Chromium Desktop (1400 px) und Mobil
  (390 px, Tabelle scrollt kontrolliert horizontal, Seite nicht) mit nachgebildeten
  API-Antworten. Gegen die echte HiOrg-API weiterhin nicht geprüft (Redirect-URI,
  Migration, Secrets siehe oben).

## Migration 0011 (HiOrg-Verbindungen) angewendet

- `worker/migrations/0011_hiorg_verbindungen.sql` am 2026-09-28 über die Cloudflare-D1-API
  auf `stationwizard-benutzer` (`BENUTZER_DB`) ausgeführt, wie die bisherigen Migrationen
  (keine `d1_migrations`-Buchführung in dieser Datenbank). Vorher geprüft: Tabelle fehlte;
  danach vorhanden mit dem Schema aus der Datei, leer. Bestehende Tabellen `benutzer` und
  `systemkonfiguration` unverändert.
- Weiterhin offen: Redirect-URI bei HiOrg, Erreichbarkeit der beiden Secrets am Worker,
  Deployment des Branches.

## HiOrg-Anmeldung über den Access-Callback (manueller Rückruf)

- Anlass: Bei HiOrg ist nur `https://damp-shape-13ee.cloudflareaccess.com/cdn-cgi/access/callback`
  registriert, und die Anwendungsdomain soll HiOrg nicht genannt werden. Cloudflare Access
  gibt IdP-Token laut Dokumentation nie an Anwendungen weiter; unter der Team-Domain läuft
  kein eigener Code.
- Umsetzung: Standard-Redirect-URI ist jetzt dieser Access-Callback (aus `ACCESS_TEAM_DOMAIN`).
  Die HiOrg-Anmeldung öffnet sich in einem neuen Tab, endet auf der Access-Fehlerseite, und
  die Person kopiert deren Adresse in die App. `POST /api/hiorg/verbindung/code` nimmt
  ausschließlich genau diese URI an, prüft `state` gegen das HttpOnly-Cookie (verbraucht es
  erst bei passendem `state`) und tauscht den Code. Der automatische Rückruf bleibt über
  `HIORG_SERVER_REDIRECT_URI` wählbar. Gemeinsamer Baustein `kern/hiorg/hiorg-verbinden/`
  für Personal und Einsatzplanung; `WorkerFehler` trägt jetzt den Diagnosecode.
- Ungeprüft gegen echte Systeme: dass Access den ihm unbekannten Code tatsächlich nicht
  einlöst und die Adresse sichtbar bleibt, wie lange HiOrg-Codes gültig sind, und das
  Zusammenspiel mit einem später eingetragenen HiOrg-Anmeldeweg in Access.
- Geprüft: `npm run build`, `npm test` (95 Angular-Testdateien, 600 Worker-Tests),
  `npm run test:spa`, `npm run format:check`; Sichtprüfung im Headless-Chromium Desktop
  und Mobil mit nachgebildeten API-Antworten (Schrittfolge, Fehlerhinweis bei falscher
  Adresse, Tabelle nach erfolgreicher Verbindung).

## Kalender – Ausbildungsplanung in D1, Excel-Übernahme, NextCloud-Arbeitsmappe entfernt – 2026-09-29

- **Umbenennung:** Das Modul heißt in der Oberfläche „Kalender“ (Navigation, Startseite,
  Kopfleiste, Seitentitel), Route `/kalender`; `/ausbildung` leitet dorthin weiter. Der Code
  bleibt unter `src/app/ausbildung/`.
- **Datenhaltung:** Neue D1-Datenbank `stationwizard-kalender` (`KALENDER_DB`, Region WEUR,
  am 2026-09-29 über den Cloudflare-Connector angelegt), Migration `worker/migrations/kalender/0012_kalender.sql` remote
  angewendet, in `d1_migrations` eingetragen (Buchführung wie bei den anderen drei
  Datenbanken) und per `sqlite_master` belegt (`kalender_ideen`, `kalender_jahre`, beide leer).
  Worker-Modul `worker/src/kalender-planung.ts` (der Name `kalender.ts` ist durch die
  Berliner Kalendertag-Hilfe belegt). Ein Lesezugriff liefert alle Jahre und die Ideen samt
  Versionen; gespeichert wird je geändertem Jahr bzw. für die Ideen, mit `If-Match`
  (schwaches ETag angenommen) bzw. `If-None-Match: *`. Der Worker prüft jeden Termin gegen
  die festen Wertelisten, verwirft unbekannte Felder und setzt `geaendert_von` selbst.
- **Frontend:** `KalenderDatenService` ersetzt `WorkbookService`; `PlanStore`, Undo und
  `VerlassenSchutz` bleiben. `QuelleDialog`, `NextcloudWorkerStorage`, `LokaleDateiStorage`
  und `WorkbookStorage` sind entfernt. Die Kopfleiste zeigt „Datenbank“ (verbunden, lädt,
  nicht eingerichtet, Fehler) neben „HiOrg“. Ein 412 bewahrt den lokalen Stand und bietet
  eine Excel-Kopie an; nichts wird automatisch wiederholt. „Excel-Kopie herunterladen“ im
  ⋮-Menü bleibt als Rettungsweg und markiert nichts als gespeichert.
- **Einmalige Übernahme:** _Verwaltung → Kalender aus Excel übernehmen_. Die Datei wird im
  Browser mit dem bisherigen Leser gelesen, als Vorschau gezeigt und nach Bestätigung in
  einer Anfrage übertragen; der Worker schreibt in einer `db.batch()` und nur in einen
  leeren Kalender (sonst 409 `KALENDER_BEREITS_BEFUELLT`). **Die echte Arbeitsmappe ist noch
  nicht übernommen** – das geschieht nach dem Deployment durch den Betreiber.
- **NextCloud:** `/api/nextcloud/arbeitsmappe` ist entfernt (404 `NEXTCLOUD_PFAD_UNGUELTIG`),
  ebenso die Bindings `NEXTCLOUD_SHARE_TOKEN`/`NEXTCLOUD_SHARE_PASSWORD`. Der PEP-Ordner ist
  unverändert. Offen für den Betreiber: nach der Übernahme das Secret im Store und die
  Excel-Freigabe in NextCloud löschen.
- **Exportschnittstelle, nur vorbereitet:** `src/app/ausbildung/export/kalender-export.ts`
  beschreibt `KalenderExportFormat`/`KalenderExportDaten`; `KALENDER_EXPORTFORMATE` ist leer,
  es gibt weder Endpunkt noch Menüpunkt. Offene Kandidaten: iCalendar (`.ics`), CSV, die
  Excel-Kopie als registriertes Format, ein Übertrag nach HiOrg-Server (erst nach Nachweis
  gegen die echte API).
- **Ansichtsentwürfe:** drei klickbare Mockups mit erfundenen Daten in
  `docs/entwuerfe/kalender-ansichten.html` – A Monatsraster mit Tagesagenda, B
  Jahresüberblick der Diensttage (Lückenfokus, Ideen direkt einplanen), C mobile
  Agenda-Liste mit Filtern und HiOrg-Abgleich am Eintrag. Noch nichts davon ist in der App.
- **Tatsächlich ausgeführte Prüfungen:** `npm run build`, `npm test` (Angular, öffentliches
  Ziel, Worker), `npm run format:check`, `npm run worker:check`, `npm run test:spa`
  (workerd, inklusive `/kalender`, `/ausbildung` und `/api/kalender` ohne Anmeldung
  gesperrt), `npm run deploy:dry-run` (Binding `KALENDER_DB` erkannt). Sichtprüfung im
  Headless-Chromium auf Desktop (1366 px) und Mobil (390 px) gegen den Produktionsbuild mit
  nachgebildeten API-Antworten: leerer Kalender mit Hinweis „Excel übernehmen“,
  Migrationsseite mit einer erfundenen Arbeitsmappe (Vorschau, Bestätigung, Übernahme),
  Kalender danach mit Daten und „Datenbank verbunden“, Weiterleitung `/ausbildung` →
  `/kalender`; kein horizontales Scrollen der Seite, keine Laufzeitfehler. Nicht geprüft:
  echter Worker gegen die echte D1-Datenbank, echte Arbeitsmappe, produktive Anmeldung.
- **Beobachtung, nicht geändert:** Auf Mobil sitzt die untere Navigation des Kalenders am
  Ende des scrollbaren Inhaltsbereichs statt fest am unteren Rand, weil `main` in der
  App-Hülle keine feste Höhe hat. Das bestand schon vor dieser Änderung; mit dem höheren
  Leerzustandshinweis wird es sichtbar (Navigation 38 px unter dem Bildschirmrand).

## Fuhrpark-Übersicht (Master/Detail): Mobilansicht nachgeprüft und zwei echte Umbruchfehler behoben

Auftrag: die neue Master/Detail-Seite unter „Übersicht" (`FuhrparkUebersicht`,
`fahrzeuge/components/fuhrpark-uebersicht/`) real im Browser auf mobile Tauglichkeit prüfen,
nicht nur die Unit-Tests als Nachweis nehmen (siehe CLAUDE.md, „Darstellung").

### Aufbau der Prüfung

Kein angemeldeter Worker-Backend-Stand verfügbar; deshalb wie bei früheren Sichtprüfungen
dieser Reihe ein **Attrappen-Server** (reines `node:http`, sechs Testfahrzeuge mit
unterschiedlichen Ampelfarben, Eigentümern, einem sehr langen Bezeichnungstext und einem
Fahrzeug ohne Laufleistungsvorgabe) hinter `ng serve --proxy-config`, angesteuert mit dem im
Image vorinstallierten Headless-Chromium über `playwright-core` auf 1400×900 (Desktop) und
390×844 (Mobil). Skripte und Attrappen-Server lagen außerhalb des Repositories und wurden
nach der Prüfung gelöscht; nichts davon ist Teil dieses Commits.

### Zwei echte Layoutfehler gefunden, nicht nur behauptet

1. **`.detail` sprengte auf Mobil die Bildschirmbreite.** `.split` (Desktop: Liste und Detail
   nebeneinander) setzt bewusst `align-items: flex-start`, damit beide Spalten nicht auf
   gleiche Höhe gezwungen werden. Die Mobil-Media-Query kippt `.split` auf
   `flex-direction: column`, wodurch dieselbe Eigenschaft plötzlich die **Querachse**
   (Breite) betrifft: `.detail` schrumpfte auf seine Inhaltsbreite statt auf volle Breite,
   nicht umbrechender Inhalt (die Kilometerzeile) sprengte diese Breite messbar über den
   sichtbaren Bereich hinaus, und `mat-tab-body-wrapper`s eigenes `overflow: hidden`
   schnitt den Überstand lautlos ab – sichtbar als abgeschnittenes „1200 km Res(t)" ganz
   ohne Fehlermeldung oder Layout-Bruch, der ohne genaues Hinsehen aufgefallen wäre. Fund
   per `getBoundingClientRect()` bestätigt (`.detail` rechter Rand bei 398 px auf 390 px
   Viewport), nicht nur vom Augenschein. Behoben durch `align-items: stretch` in der
   Mobil-Media-Query auf `.split`; das bisherige `.master { width: 100% }` war nur ein
   Teil-Pflaster dafür und ist jetzt überflüssig (entfernt).
2. **Termin- und Detailkopf-Zeile ohne Umbruch.** `.detail-kopf` (Titel + „Stammdaten
   bearbeiten") und `.termin-zeile` (Ampelpunkt, Bezeichnung, Fälligkeitstext, „Erledigt
   melden") hatten kein `flex-wrap`; bei langer Fahrzeugbezeichnung bzw. auf schmalem
   Bildschirm quetschte sich der Knopf in dieselbe Zeile und brach selbst zweizeilig um,
   statt komplett in die nächste Zeile zu rutschen. Beide Regeln erhalten jetzt
   `flex-wrap: wrap`; der Knopf bleibt über `flex-shrink: 0` und `white-space: nowrap`
   einzeilig und rutscht als Ganzes um.

Zusätzlich das Kilometer-Schnellformular-Label von „Neuer Kilometerstand" auf
„Kilometerstand" gekürzt (wie im bestehenden `km-erfassung.html`) – bei 160 px Feldbreite
kollidierte der lange Text mit dem `km`-Suffix zu „Kilometerkm".

### Tatsächlich ausgeführte Prüfungen

- Sichtprüfung im echten Headless-Chromium auf 1400×900 und 390×844, gegen den
  Attrappen-Server: Master/Detail-Auswahl, Eigentümer-Filter-Pillen, Fahrzeug ohne
  Laufleistungsvorgabe, sehr lange Fahrzeugbezeichnung. Kein horizontaler Seiten- oder
  `.detail`-Überlauf mehr (`scrollWidth`/`clientWidth` gleich, `.detail`-Randmessung
  innerhalb des Viewports) nach der Korrektur, vorher gemessen und belegt.
- Echte Interaktion gegen den Attrappen-Server (inklusive `PUT /api/fahrzeuge/<id>`, nicht
  nur optimistisches UI): Kilometerstand erfassen aktualisiert Bilanz und Bestätigungstext,
  „Erledigt melden" entfernt den Knopf der betroffenen Zeile, „Neuer Termin" fügt einen
  einsortierten Termin ein und leert danach beide Formularfelder – auf Desktop **und**
  Mobil gleich geprüft.
- `npm run build` (inkl. `worker:check`), `npm test` (864 Angular-, 29 `oeffentlich`-,
  752 Worker-Tests), `npm run format:check` – alle grün, keine Testanpassung nötig (reine
  CSS-/Label-Korrektur, kein Verhaltenswechsel).
- Weiterhin **kein Lauf gegen ein echtes Telefon**, nur emuliertes Chromium auf 390×844, und
  kein Lauf gegen den echten Worker/D1-Stand.

## Fuhrpark-Dashboard: Tabs entfernt, Master/Detail ist jetzt die Fahrzeugseite

Auftrag: „Übersicht wird zu 'Fahrzeuge', Übersicht kann dann weg, Wartungen und
Km-Übersicht können dann in der Form auch erstmal weg" – die bisherige Tab-Leiste
(„Übersicht"/„Liste Fahrzeuge"/„Liste Wartungen"/„Kilometerübersicht") entfällt.
`app-fuhrpark-uebersicht` (Master/Detail) ist jetzt unmittelbar der gesamte Inhalt der
Fahrzeugseite, ohne `mat-tab-group`-Umweg; die Kopfleiste sagt bereits „Fahrzeuge", ein
eigenes „Übersicht"-Label entfällt damit von selbst. `FahrzeugListe`, `WartungenListe` und
`KilometerUebersicht` bleiben als Komponenten und über ihre eigenen Routen
(`/fahrzeuge/liste` u. a.) erreichbar – nur ihre Einbettung als Tab hier entfällt erstmal,
kein Löschen von Funktionalität.

Zusätzlich `.split`/`.master`/`.detail` in `fuhrpark-uebersicht.less` von einem geschätzten
`max-height: 72vh` auf `align-items: stretch` umgestellt: Liste und Detail werden jetzt auf
gleiche Höhe gestreckt (die jeweils kürzere Seite füllt bis zur Höhe der längeren auf), statt
auf eine geratene Viewport-Prozentzahl gedeckelt zu sein – bei sehr langem Inhalt scrollt
die ganze Seite (wie bisher schon zuverlässig über `mat-sidenav-content`), nicht mehr ein
zusätzlicher innerer Rahmen. Nur auf Mobil bleibt `.master` bewusst auf `max-height: 40vh`
begrenzt, damit die Liste das Detail beim Öffnen nicht komplett aus dem Bildschirm schiebt.

**Zwischenstand zur Breite, nicht mehr aktuell:** Ein erster Durchgang hatte
`.dashboard-content` probeweise auf volle Bildschirmbreite gestellt (`max-width`/
`margin: auto` entfernt). Auf Rückfrage („nutze immer den vollen, verfügbaren Platz")
zurückgenommen: die Seite behält den bestehenden `--content-width`-Rahmen (1200 px,
zentriert) wie der Rest der Anwendung – Inhalte sollen so groß wie nötig sein, nicht auf
Zuruf bildschirmfüllend.

### Tatsächlich ausgeführte Prüfungen

- Sichtprüfung im echten Headless-Chromium auf 1920×1000, 1400×900 und 390×844 gegen
  denselben Attrappen-Server wie in der vorherigen Runde: keine `mat-tab-group` mehr im DOM,
  Seite beginnt sofort mit der Fahrzeugliste, „Fahrzeuge" bleibt einziger Titel. Mit
  probeweise entfernter Breitenbegrenzung gemessen, dass `.dashboard-content` tatsächlich
  auf 1920 px mitwuchs (`contentWidth === viewportWidth`), und nach der Rücknahme, dass es
  wieder korrekt bei 1200 px deckelt (`contentWidth: 1200` bei 1920 px Viewport).
- `npm run build` (inkl. `worker:check`), `npm test` (863 Angular-, 29 `oeffentlich`-,
  752 Worker-Tests – ein Test weniger als zuvor, weil der reine Tab-Index-Test mit den
  Tabs entfiel), `npm run format:check` – alle grün.
- Weiterhin kein Lauf gegen ein echtes Telefon oder den echten Worker/D1-Stand.

## Fuhrpark-Übersicht: Stammdaten direkt im Master/Detail bearbeitbar, nicht mehr über die alte Seite

Auftrag: der Knopf „Stammdaten bearbeiten" führte bisher weg auf die alte
Fahrzeugdetailseite (`/fahrzeuge/<id>`); er soll „Bearbeiten" heißen und die aktuelle
Master/Detail-Ansicht selbst bearbeitbar machen, ohne Navigation.

`FuhrparkUebersicht` bekommt ein neues Bearbeitungsmodus-Signal (`bearbeitungModus`). Im
Stammdaten-Abschnitt ersetzt ein Bearbeitungsmodus mit echten Formularfeldern (Bezeichnung,
Funkrufname, Kennzeichen, FIN mit derselben `istGueltigeFin()`-Prüfung, Eigentümer/Gruppe als
`mat-select`, Bemerkung) die bisherige reine Anzeige – dieselben Felder und Prüfungen wie auf
der Fahrzeugdetailseite (`fahrzeug-detail.ts`), nur eingebettet statt auf einer eigenen Route.
„Speichern" ruft `FahrzeugStoreService.speichern()` (dieselbe Methode, die Kilometererfassung
und Wartungstermine hier schon verwenden) und verlässt den Bearbeitungsmodus nur bei Erfolg;
„Abbrechen" verwirft lokale Änderungen, indem es das Fahrzeug einfach neu vom Server lädt
(`fahrzeugLaden()`), statt einen eigenen Entwurf-Rücksetzmechanismus nachzubauen. Ein Wechsel
der Auswahl in der Liste verlässt den Bearbeitungsmodus ebenfalls (`formularZuruecksetzen()`).
Die Kopfzeile ändert sich live mit, weil Titel und Chips direkt aus demselben `entwurf`-Signal
lesen, das das Formular beschreibt – kein zusätzlicher Zustand nötig.

Geprüft: fünf neue Tests in `fuhrpark-uebersicht.spec.ts` (Bearbeitungsmodus ein/aus,
Feldänderung im Entwurf, Speichern verlässt den Modus nur bei Erfolg, Abbrechen lädt neu und
verwirft, Wechsel der Auswahl verlässt den Modus, FIN-Prüfung sperrt „Speichern"). `npm run
build` (inkl. `worker:check`), `npm test` (868 Angular-, 29 `oeffentlich`-, 752
Worker-Tests), `npm run format:check` – alle grün. Sichtprüfung im echten Headless-Chromium
auf 1400×900 und 390×844 gegen den Attrappen-Server: Klick auf „Bearbeiten" öffnet das
Formular ohne Navigation (URL unverändert), Titel und Listeneintrag aktualisieren sich live
beim Tippen, „Speichern" verlässt den Modus und der neue Name bleibt nach Neuladen bestehen,
„Abbrechen" verwirft eine zusätzliche, noch ungespeicherte Änderung und stellt den zuletzt
gespeicherten Stand wieder her – auf beiden Bildschirmgrößen geprüft, kein horizontaler
Überlauf. Weiterhin kein Lauf gegen ein echtes Telefon oder den echten Worker/D1-Stand.

### Nachtrag – Stammdaten-Formular immer sichtbar statt umschaltender Ansicht

Auf Rückfrage nachgeschärft: Statt zwischen einer reinen Anzeige (`<dl>`) und einem
Formular umzuschalten, rendert der Stammdaten-Abschnitt jetzt immer dieselben Formularfelder
– im Ruhezustand mit `[readonly]` (Textfelder) bzw. `[disabled]` (`mat-select` für
Eigentümer/Gruppe), dezent abgesetzt über `background: var(--surface-secondary)` auf
`:read-only`-Feldern. Die Überschrift „Stammdaten" entfällt, weil das Formular selbst schon
zeigt, um welche Daten es geht. „Speichern"/„Abbrechen" stehen jetzt immer im DOM
(`justify-content: flex-end`), statt nur im Bearbeitungsmodus zu erscheinen, und sind
außerhalb des Bearbeitungsmodus über `[disabled]="!bearbeitungModus() || …"` gesperrt. Der
„Bearbeiten"-Knopf im Kopfbereich bleibt unverändert der einzige Weg, den Modus zu öffnen.
Keine Verhaltensänderung an Speichern/Abbrechen/Validierung selbst, nur an der Darstellung –
deshalb keine neuen Tests nötig, die bestehenden zum Bearbeitungsmodus decken das ab.

Geprüft: Sichtprüfung im echten Headless-Chromium auf 1400×900 und 390×844 gegen den
Attrappen-Server – vor „Bearbeiten" sind Textfelder `readonly`, beide Knöpfe `disabled`,
keine „Stammdaten"-Überschrift im DOM; nach „Bearbeiten" sind Felder editierbar und beide
Knöpfe aktiv; kein horizontaler Überlauf auf beiden Größen. `npm run build` (inkl.
`worker:check`), `npm test` (868 Angular-, 29 `oeffentlich`-, 752 Worker-Tests), `npm run
format:check` – alle grün.

### Nachtrag – „Bearbeiten"-Knopf bleibt sichtbar, kein grauer Feldhintergrund

Der „Bearbeiten"-Knopf wird im Bearbeitungsmodus nicht mehr ausgeblendet, sondern nur
deaktiviert (`[disabled]="bearbeitungModus()"`) – das Ausblenden ließ die Kopfzeile und damit
das Layout springen. Der dezente graue Hintergrund für `:read-only`-Felder entfällt wieder;
schreibgeschützte Textfelder unterscheiden sich damit nur noch durch fehlende Eingabe, die
`mat-select`-Felder weiterhin durch das Material-eigene Disabled-Aussehen. Reine
Darstellungsänderung, keine Testanpassung nötig. Keine erneute Browserprüfung dieser
Nachschärfung in dieser Sitzung.

## Migration 0012 (Führerschein-Vorlage) angewendet, migrations_dir je Datenbank eingeführt – 2026-09-29

- `worker/migrations/0012_fuehrerschein_vorlage.sql` über die Cloudflare-D1-API auf
  `stationwizard-benutzer` (`BENUTZER_DB`) ausgeführt: Vorher geprüft, dass die Tabelle
  fehlte; danach vorhanden mit dem Schema aus der Datei, leer. Bestehende Tabellen
  unverändert. Per BLOB-Rundlauf (`wrangler d1 execute --local`) zusätzlich geprüft, dass
  D1 den binären Dateiinhalt unverändert zurückgibt.
- Dabei aufgefallen: keine der drei Produktivdatenbanken trug bis dahin eine
  `d1_migrations`-Buchführungstabelle – konsistent mit der in „Migration 0010" und
  `worker/README.md` dokumentierten Entscheidung, `wrangler d1 migrations apply` bewusst
  nicht zu nutzen. Zunächst wurde diese Tabelle in allen drei Datenbanken nachträglich
  angelegt und zunächst mit allen zwölf Dateinamen befüllt (unabhängig davon, ob die Datei
  zu dieser Datenbank gehört) – als Schutz gegen ein versehentliches `migrations apply`, das
  sonst versucht hätte, fremde Migrationen nachzuholen.
- **Architekturentscheidung revidiert, auf ausdrücklichen Wunsch:** Die Begründung für „kein
  `migrations_dir`" war die gemeinsame Nutzung eines einzigen `worker/migrations/` durch
  drei Datenbanken. Das ist jetzt aufgelöst: die zwölf Dateien liegen unverändert benannt in
  `worker/migrations/fahrzeuge/`, `worker/migrations/benutzer/` beziehungsweise
  `worker/migrations/angebotswesen/`, und jeder `[[d1_databases]]`-Block in
  `worker/wrangler.toml` trägt ein eigenes `migrations_dir`. Lokal geprüft
  (`wrangler d1 migrations apply <BINDING> --local` für alle drei Bindings): jede Datenbank
  sieht jetzt ausschließlich die für sie bestimmten Dateien. Die produktive
  `d1_migrations`-Buchführung wurde anschließend wieder auf die tatsächlich zutreffenden
  Dateinamen je Datenbank gekürzt. `wrangler d1 migrations apply <BINDING> --remote` gilt ab
  jetzt als der empfohlene Weg für neue Migrationen; `d1 execute --file` beziehungsweise der
  Cloudflare-Connector bleiben Ausweichwege ohne Wrangler-Anmeldung.
- `worker/README.md` und die Pfadangaben in `CLAUDE.md`, `docs/konzept-fahrzeuge.md`,
  `docs/konzept-material.md`, `docs/einrichtung.md` sowie den betroffenen Quelltext-
  Kommentaren entsprechend nachgezogen. Historische Einträge weiter oben in dieser Datei
  bleiben unverändert – sie beschreiben den zum jeweiligen Zeitpunkt gültigen Pfad.
- Geprüft: `npm run build`, `npm test`, `npm run worker:test`, `npm run worker:check`,
  `npm run format:check`, `npm run deploy:dry-run`. `npm run test:spa` weiterhin nicht
  ausführbar (siehe oben, Netzwerkfreigabe).

### Nachtrag: Merge mit `main` (#63)

- `main` hat die Migrationen in `migrations/<datenbank>/` mit `migrations_dir` je Datenbank
  verschoben. Die Kalender-Migration liegt jetzt in `worker/migrations/kalender/` (Name und
  Inhalt unverändert), `wrangler.toml` trägt `migrations_dir = "migrations/kalender"`.
- Konflikt in `worker/src/nextcloud.ts`: `main` hat `leseBegrenzt` und Co. nach
  `binaer-lesen.ts` ausgelagert; übernommen, `istZip` dort nicht mehr importiert, weil die
  Excel-Prüfung entfallen ist. Konflikt in dieser Datei: beide Abschnitte behalten.
- Die remote-Datenbank `stationwizard-kalender` hat jetzt eine `d1_migrations`-Tabelle mit
  `0012_kalender.sql`, damit `migrations apply` die bereits angewendete Migration nicht erneut
  versucht.

## Kalender – Ansichten Monat und Liste statt Wochenraster – 2026-09-30

- **Umgesetzt** aus den Entwürfen A und C (`docs/entwuerfe/kalender-ansichten.html`, B bleibt
  offen). Das bisherige 7-Spalten-Wochenraster der Seite ist durch die **Monatsansicht**
  ersetzt: sie baut weiter auf `baueWochenraster()` auf (Zeile je Kalenderwoche mit KW-Spalte,
  Feiertage, Randtage, Lücken), zeigt aber den gewählten Monat und daneben eine Tagesagenda
  mit den ungekürzten Karten des gewählten Tages. Daneben steht die **Agendaliste** (nach
  Kalenderwochen, nur Tage mit Einträgen oder Lücken, Filter nach Kategorie und Typ).
- Umschalter Monat/Liste in der Plan-Kopfzeile; Start am Handy (bis 780 px) in der Liste, sonst im
  Monat. Ansicht und Filter gelten nur für die Sitzung, nichts wird gespeichert. Alle
  vorhandenen Filter (Lücken, Abweichungen, HiOrg-Ebene, Monat, Suche) wirken auf beide.
- Drag & Drop auf Tage und Karten, Bearbeiten, in die Ideen verschieben, Löschen, HiOrg-Namen
  übernehmen und HiOrg-Termin übernehmen laufen unverändert über die Handler im `Jahresplan`.
- Neu: „Auf nächste Lücke legen“ im Menü einer offenen Idee (`naechsteLuecke()`; ein leerer
  Platzhalter am Diensttag wird befüllt, sonst wird ein Termin angelegt; ohne Lücke bleibt die
  Idee liegen und es kommt eine Meldung).
- Entfernt: Dialog `TagDetail` (die Agenda ersetzt ihn), altes Raster im Template und seine
  Regeln in `jahresplan.less`.
- `app.less`: `main { height: 100% }`. Vorher wuchs der Kalender mit seinem Inhalt, die Seite
  scrollte und die untere Mobilnavigation lag weit unter dem Bildschirmrand.
- Monatsmarken tragen den Monat des Donnerstags (ISO-Regel), die Zeilenhöhe der Marken ist
  `auto`, die der Wochen gleich.
- **Geprüft:** Angular-Specs für beide Ansichten, `agenda.ts`, `naechsteLuecke`, den
  Umschalter samt Startansicht und die Idee-auf-Lücke-Aktion. Sichtprüfung im Headless-Chromium
  gegen den Produktionsbuild mit nachgebildeter API und erfundenen Daten: Desktop 1366 px
  (Monat, Liste, Tag wählen, Karte auf freien Tag ziehen, Idee auf Lücke legen) und Mobil
  390 px (Liste, Filter, Ideen-Menü, untere Navigation sichtbar, kein seitliches Scrollen).
- **Nicht geprüft:** Drag & Drop per Touch, dunkles Theme, echter Worker und echte
  Kalenderdaten. **Bekannte Grenze:** Die Monatsansicht ist bei 390 px eng (Karten brechen in
  schmalen Spalten um); am Handy ist die Liste die vorgesehene Ansicht.

### Kalender: HiOrg-Filter in den Agenda-Ansichten

- **Fehler:** Die HiOrg-Ebene (aus / gesammelt / einzeln) und „Nur Abweichungen“ / „Nur Lücken“
  wirkten auf die Agenda-Ansichten nicht. Ursache: Beide lasen `TagesInhalt.alle`, das die
  Ebene ignoriert, und die Liste filterte nur ganze Wochen statt einzelner Tage.
- **Korrektur:** `TagesInhalt` trägt zusätzlich `verdichtet` (nach Ebene, ohne Deckelung) und
  `eingesammelt`. `baueAgenda()` liest `verdichtet` und filtert tagesgenau nach `nurLuecken` und
  Abweichungstagen. Die Liste zeigt eine Sammelzeile „HiOrg · N Einträge“ zum Aufklappen, die
  Tagesagenda der Monatsansicht blendet bei Ebene „aus“ HiOrg aus.
- **Neu:** „Termin an diesem Tag“ in jeder Tageszeile der Liste.
- **Geprüft:** Specs (`agenda`, `tages-inhalt`), 934 Angular-Tests grün; Headless-Chromium mit
  nachgebildeter API und HiOrg-Testdaten (September): Liste gesammelt 13 Karten + 5 Sammelzeilen,
  einzeln 40 Karten, aus 0, Nur Abweichungen 3 Tage, Nur Lücken 1 Tag, „Termin an diesem Tag“
  öffnet den Dialog; Desktop 1366 px und Mobil 390 px ohne Laufzeitfehler.
- **Nachgezogen:** Specs für Aufklappen der Sammelzeile, „Termin an diesem Tag“, Nur Lücken/Abweichungen und Ebene „aus“ (940 Tests grün). **Nicht geprüft:** Touch, dunkles Theme, echter Worker.

### Kalender: Ansicht B „Jahr“ (Jahresüberblick)

- **Umgesetzt:** dritter Umschalter „Jahr“ im Kalender (`components/jahresueberblick/`,
  `services/jahresueberblick.ts`). Nur Diensttage des Jahres, zwölf Monatszeilen mit bis zu fünf
  Tagen, Kategoriefarbe, Lücken gestrichelt, HiOrg-Abweichung markiert, Kennzahlen (belegt,
  Lücken, Abweichungen, je Kategorie). Ein Klick öffnet den Monat in der Monatsansicht. Rein
  abgeleitet, nichts gespeichert; die Tabelle scrollt kontrolliert in ihrem Rahmen.
- Die Kopfzeilen-Chips brechen nicht mehr um (`white-space: nowrap`, die Zeile darf umbrechen).
- **Geprüft:** Specs (`jahresueberblick`, Komponente), 945 Angular-Tests grün; Headless-Chromium
  mit Mock-API, Desktop 1366 px und Mobil 390 px: 12 Zeilen, 52 Diensttage, 9 Lücken, kein
  seitliches Scrollen der Seite, Klick wechselt in die Monatsansicht.
- **Nicht geprüft:** dunkles Theme, Touch, echter Worker. Eine Lücke direkt aus den offenen
  Ideen füllen (Mockup-Idee) gibt es hier nicht; dafür bleibt „Auf nächste Lücke legen“.

## Fuhrpark-Übersicht: Zahleneingabe, scrollende Liste, Datepicker

- **Kilometerstand-Eingabe abgesichert** (`leseKilometerEingabe()` in
  `fahrzeuge/services/ablesung-pruefung.ts`): das Feld ist jetzt ein Textfeld mit
  `inputmode="numeric"` statt `type="number"`, weil `type="number"` in der deutschen
  Locale `12.345` als 12,345 und `12345,5` als 123455 lieferte. Akzeptiert werden ganze,
  nicht negative Zahlen; Punkt/Leerzeichen zählen nur als korrekt gruppierter
  Tausendertrenner (`12.345`, `1 234 567`). Nachkommastellen, Vorzeichen, Buchstaben und
  Werte über 9.999.999 (dieselbe Grenze wie die öffentliche Meldung) werden mit eigenem
  Hinweis abgelehnt, „Erfassen" bleibt dann deaktiviert. Rückschritt-/Sprung-Warnungen
  bleiben unverändert und blockieren nicht.
- **Fahrzeugliste scrollt in sich:** `.split` richtet die Spalten nicht mehr aneinander aus
  (`align-items: flex-start`); `.master` hat `max-height: calc(100dvh - 12rem)`, ist
  `sticky` und scrollt intern. Eine lange Liste vergrößert das Detail nicht mehr. Mobil
  bleibt die gestapelte Anordnung (Liste ≤ 40vh, Detail volle Breite) unverändert. Die
  Abzugshöhe (12rem für Kopfleiste, Filterzeile, Rand) ist eine Schätzung, kein
  gemessener Wert der App-Hülle.
- **Datepicker:** Kilometerdatum und „Fällig am" verwenden `mat-datepicker`
  (`MAT_DATE_LOCALE de-DE`, `isoZuLokalesDatum()`/`lokalesDatumZuIso()`), wie
  `fahrzeug-detail`; der lokale Kalendertag wird nicht über UTC verschoben.
- Geprüft: `npm run build`, `npm test` (Unit-Tests für Eingabeparser, Fehlermeldung,
  Datepicker-Übernahme), `npm run format:check`. Im Browser (Headless-Chromium, Desktop
  1400×900 und mobil 390×844, Mock-API mit 30 Fahrzeugen): Liste 708 px hoch bei 2070 px
  Inhalt und scrollt, Detail 662 px unabhängig davon; Kalender öffnet sich; `12345,5`
  und `-5` werden abgelehnt, `12.345` akzeptiert. Nicht geprüft: echte Access-Sitzung,
  Touch-Bedienung des Kalenders auf einem echten Gerät.

## Kalender: Ideen und KatS-Plan je Jahr, Jahresübernahme

- **Ideen je Jahr:** Die Offenen Ideen gehören jetzt wie die KatS-Themen zum Jahr
  (`Jahresblatt.ideen`, Spalte `kalender_jahre.ideen`, Migration `0013_ideen_je_jahr.sql`).
  Die Migration kopiert die bisherige gemeinsame Sammlung in das jüngste vorhandene Jahr;
  `kalender_ideen` bleibt ungenutzt als Rückfallebene. `PUT /api/kalender/ideen` entfällt.
  Ein neues Jahr startet mit leerer Ideensammlung und leerem KatS-Plan.
- **Excel:** `Offene Ideen <Jahr>` je Jahr; das alte Sammelblatt ohne Jahreszahl wird dem
  jüngsten Jahr zugeordnet, ein Ideen-Blatt zu einem Jahr ohne Jahresblatt wird gemeldet
  statt zugeordnet.
- **Jahresübernahme** (`/kalender/uebernahme`, Menü „Weitere Aktionen“): Quell-/Zieljahr,
  Einzelauswahl von Ideen und KatS-Themen, Kopien mit neuer Id, Themenverweise der Ideen auf
  die Kopie, Dublettenmarkierung. Ändert nur den Arbeitsstand (Rückgängig möglich).
- **Vor dem Deployment:** Migration `0013_ideen_je_jahr.sql` auf `KALENDER_DB` anwenden
  (`wrangler d1 migrations apply`); Worker und Frontend gemeinsam ausrollen, weil der alte
  Client die Ideen nicht mehr über `/api/kalender/ideen` schreiben kann.
- Geprüft: `npm run build`, `npm test` (Angular 1005 + 29, Worker 810 Tests), `npm run
worker:check`, `npm run format:check`. **Nicht geprüft:** Browsersicht der neuen Seite auf
  Desktop und Mobil, die Migration gegen die echte D1-Datenbank.

## Personal: Ehrungen

- **Neu:** Seite `/personal/ehrungen` (Button „Ehrungen“ in der Personalübersicht). Nachbildung der
  Tabelle „Ehrungen 2026“ mit Nach- und Vorname getrennt, Leistungsabzeichen (Bronze/Silber/Gold),
  Jubiläumszeichen (25/40/50/60), Ehrenzeichen (3 Stufen), „Besondere Verdienste“, Eintrittsdatum,
  „Zu vergeben“ je Gruppe (hervorgehoben, wenn noch nicht angehakt), Suche, Filter „Nur Fällige“,
  Excel-Export.
- **Daten:** Tabelle `ehrungen_personen` in `BENUTZER_DB` (Migration `0014_ehrungen.sql`), Worker
  `worker/src/ehrungen.ts` (`GET`, `PUT`/`DELETE <UUID>` mit `If-Match`, `POST /import`).
- **Stundenimport:** Text „Nachname, Vorname 6.546,98“ (auch Excel-Schreibweise `947.62`), Vorschau
  (neu/geändert/unverändert, Fehlerzeilen), Abgleich über Namen; fehlende Personen im Text bleiben
  unverändert. **Eintritt aus HiOrg:** Button holt `mitglied_seit` aus der Personal-Antwort.
- **Überarbeitung:** Vergabejahr je erhaltener Auszeichnung (Excel-Spalten zeigen das Jahr), Material-Tabelle
  mit Sortierung (Standard Stunden absteigend), farbige Chips (Bronze/Silber/Gold, Tokens in
  `tokens.less`), Suche und Filter (Auszeichnung, Erhalten/Fällig/Jahr fehlt), Vollbild.
- **Bewusst nicht übernommen:** das Blatt mit den Notizen der Arbeitstabelle. Die Excel-Datei enthält berechnete Werte statt der Formeln.
- **Vor dem Deployment:** Migration `0014_ehrungen.sql` auf `BENUTZER_DB` anwenden
  (`wrangler d1 migrations apply BENUTZER_DB`); Worker und Frontend gemeinsam ausrollen.
- Geprüft: `npm run build`, `npm test` (Angular 1024 + 29, Worker 830 Tests), `npm run format:check`.
  Im Browser (Headless-Chromium, Desktop 1400×900 und mobil 390×844, nachgebildete API mit zwei
  erfundenen Personen): Seite lädt, Häkchen ändern „Speichern (1)“, Importvorschau zählt neu/geändert
  und meldet die Fehlerzeile; kein horizontaler Seitenüberlauf, Tabelle scrollt im Rahmen.
  **Nicht geprüft:** echte D1-Migration, echter HiOrg-Abruf (Feld `mitglied_seit` nicht gegen die
  echte API bestätigt), Speichern/Import gegen den echten Worker, Touch-Bedienung am Gerät.
- **Abgleich:** Symbol vor jeder Zeile (Haken bzw. Warnung mit Erklärung), wenn die angehakten
  Leistungsabzeichen zum Anspruch aus den Stunden passen bzw. nicht passen. Im Browser mit drei
  erfundenen Personen (passt / fehlt / zu viel) geprüft; Jubiläum und Ehrenzeichen sind darin nicht enthalten.
- **Export „Zu Ehrende“:** Excel-Liste aller offenen Ehrungen (Auszeichnung, Gruppe, Name, Grundlage, bisher
  Erhaltenes), Knopf mit Anzahl in der Kopfleiste. Mit Test (Rücklesen der Datei) und im Browser auf
  Desktop und Mobil geprüft (Download löst aus, keine Seitenfehler); die Datei selbst wurde nicht in Excel geöffnet.
- **Ehrenzeichen nachgeschärft:** Ehrenzeichen ab 4, am Bande ab 6 Dienstjahren (jeweils mit „Besondere
  Verdienste“), Ehrennadel 12 Jahre nach Verleihung des Ehrenzeichens am Bande (Vergabejahr nötig). Zuvor
  galt „> 4/6/12 Mitgliedsjahre“ aus der Arbeitstabelle. Mit Unit-Tests abgesichert; nicht im Browser neu angesehen.
- **Performance der Ehrungen-Seite:** Gemessen am Produktionsbuild (Headless-Chromium, 150 Personen,
  erfundene Daten; absolute Zeiten dieser Umgebung, nur das Verhältnis zählt). Vorher: ca. 29.000
  DOM-Knoten, ein Häkchen kostete ca. 1,6 s, Sortieren 0,4–0,7 s. Ursachen: jede Änderung erzeugte neue
  Zeilenobjekte, die Tabelle baute dadurch **alle** Zeilen samt Chips, Datumsfeldern und Jahresfeldern
  neu auf, und alle Zeilen standen gleichzeitig im DOM. Jetzt: Zeilenobjekte bleiben für unveränderte
  Personen gleich, `trackBy` je Person, Seitenweise Anzeige (25/50/100, `mat-paginator`). Nachher: ca.
  5.100 Knoten, Häkchen ca. 0,2 s, Suche/Filter 0,13–0,34 s, unabhängig von der Personenzahl (600 Personen
  gemessen). Nicht gemessen: echtes Gerät (Handy), echte Netzlaufzeit des Workers.
- **Jubiläumsuhr:** neue Gruppe mit 30/40/50 Jahren (Spalte, Chips, Filter, Excel-Spalten, Eintrag in „Zu
  Ehrende“). Damen/Herren wird erst beim Export „Zu Ehrende“ aus der HiOrg-Anrede (`attributes.anrede`)
  bestimmt, wenn HiOrg verbunden ist; sonst steht „(Damen/Herren offen)“ in der Liste und die Seite meldet
  es. Unit-Tests für Regel, Anrede-Erkennung, Export und Worker-Feld; im Browser nicht erneut angesehen.
  **Nicht belegt:** die in HiOrg tatsächlich verwendeten Anrede-Werte und dass das Feld `anrede` im
  Personal-Abruf geliefert wird – gegen die echte API nicht geprüft.
- **Stunden nachtragen und Protokoll:** Neben der Importzahl gibt es einen manuellen Nachtrag je Person; für
  alle Berechnungen (Leistungsabzeichen, Abgleich, „Zu Ehrende“, Sortierung, Excel) zählt die größere Zahl. Die
  Spalte zeigt beide (Symbole Import/Manuell mit Tooltip, welche zählt). Jede Änderung einer Stundenzahl
  (Import, auch Erstanlage, und Nachtrag) steht im Änderungsprotokoll (`ehrungen_aenderungen`, Dialog je
  Zeile mit Zeitpunkt, Art, vorher/nachher, Benutzer). Mit Worker-Tests (Protokoll, Version/Rennen, Prüfung der
  Eingabe) und Browserlauf (Nachtrag, ungültige Eingabe, Dialog) auf Desktop und Mobil geprüft.
  **Migration `0015_ehrungen_stunden_manuell.sql`:** am 2026-10-07 auf `BENUTZER_DB` angewendet, nachdem der
  Ehrungsmanager mit neuem Worker-Code, aber ohne die Migration eine leere Liste zeigte (die Daten waren
  vorhanden, 109 Personen; der Client lehnte die Antwort ohne `stundenManuell` ab). Der Worker liefert
  `stundenManuell` jetzt auch ohne die Spalte als `null`. Reihenfolge künftig: Migration vor dem Ausrollen.
- **Navigation als Baum:** „Personal“ ist in der Sidenav ein aufklappbarer Zweig mit Übersicht, Führerscheine und
  Ehrungsmanager (`mat-tree`). Im Browser auf Desktop und Mobil geprüft (Aufklappen, Navigation, aktiver Zweig).
  Nicht geprüft: Bedienung per Tastatur/Screenreader über das Maß der Material-Standards hinaus.
- **Stand zu manuellen Stunden:** Jeder manuelle Nachtrag verlangt ein Jahr („Stand“, Pflichtfeld neben der
  Zahl; ohne Stand ist „Speichern“ gesperrt und der Worker antwortet 400). Der Stand steht im
  Änderungsprotokoll, auch eine reine Änderung des Stands wird protokolliert; Excel hat eine Spalte „Stand manuell
  (Jahr)“. Migration `0016_ehrungen_stunden_stand.sql` ist am 2026-10-07 **vor** dem Ausrollen auf `BENUTZER_DB`
  angewendet (109 Personen unverändert). Worker-Tests (Pflicht, Protokoll, Entfernen) und Browserlauf (Feld erscheint,
  Speichern gesperrt/frei, Stand im PUT) geprüft; Mobil für diese Änderung nicht erneut gesichtet.

- Ehrungsmanager, Staffelung: Gold nur nach Silber, Silber nur nach Bronze (ebenso Ehrenzeichen → am Bande → Ehrennadel).
  Chips gesperrt, „Zu vergeben“ zeigt die nächste Stufe, Warnungen in Zeile und Export (Spalten „Anspruch bis“/„Warnung“,
  Blatt „Warnungen“). Keine serverseitige Durchsetzung. Geprüft: Build, `npm test` (Client 1046, Worker 843),
  Formatprüfung, Desktop-Sichtprüfung im Browser mit erfundenen Daten; Mobilansicht nach dieser Änderung nicht erneut geprüft.

- Offene Ehrungen: neue Seite `/personal/offene-ehrungen` mit Haken „Abgestimmt OB“ und „Beantragt“ (sofort gespeichert,
  Tabelle `ehrungen_vorgaenge`, Migration `0017`, `GET …/ehrungen/vorgaenge`, `PUT …/<UUID>/vorgaenge/<Auszeichnung>`),
  Excel-Export samt Haken; ersetzt den Excel-Knopf „Zu Ehrende“ im Ehrungsmanager. **Migration 0017 vor dem Rollout des
  Workers anwenden**; ohne sie lädt die Seite die Liste, sperrt aber die Haken. Geprüft: Build, `npm test` (Client 1052,
  Worker 846), Formatprüfung, Browser (Desktop 1280 px und Mobil 390 px, Haken setzen gegen simulierte API mit erfundenen
  Daten). Nicht gegen die echte Datenbank oder echte HiOrg-Anreden geprüft; auf dem Handy scrollt die Tabelle horizontal.

- Offene Ehrungen, Zuständiger OV: Auswahl Bielefeld/Werther je Person (Spalte in der Tabelle und im Excel-Export),
  Tabelle `ehrungen_zustaendigkeit`, Migration `0018`, `PUT …/ehrungen/<UUID>/zustaendigkeit`; `GET …/vorgaenge` liefert
  die Zuordnungen als `zustaendigkeiten` mit. **Migration 0018 vor dem Rollout des Workers anwenden**; ohne sie schlägt
  das Laden des Bearbeitungsstands fehl und die Haken samt Auswahl sind gesperrt. Geprüft: Build, `npm test`
  (Client 1055, Worker 849), Formatprüfung. **Nicht** im Browser (Desktop/Mobil) und nicht gegen die echte Datenbank
  geprüft. Die OV-Liste ist fest (zwei Werte); weitere Ortsverbände brauchen eine Codeänderung in Worker und Client.

- Personal: Gruppenfilter und Ehrungsantrag (PR #70). Alle Personalmasken haben einen Mehrfachauswahl-Filter
  „Gruppen“ aus HiOrg `gruppen_namen` und eine Spalte „Gruppen“; Ehrungsmanager und Offene Ehrungen holen die
  Gruppen best effort über einen zusätzlichen `GET /api/hiorg/personal` und nennen den Grund, wenn keine
  vorliegen. In „Offene Ehrungen“ ersetzt der Knopf **Antrag** den Haken „Beantragt“: er füllt das PDF-Formular
  „Antrag auf Verleihung einer Auszeichnung“ (Rev. 3.2) im Browser (`pdf-lib`, Felder bleiben ausfüllbar) und
  vermerkt „zuletzt erstellt am“. Neue Spalte „Begründung“, Tätigkeit wird je Download abgefragt, LV/RV kommen
  aus den neuen Organisationsstammdaten der Systemkonfiguration (nur Zugführung). Straße, Wohnort,
  Geburtsdatum bleiben leer, weil Anschrift und Geburtsdaten den Worker nie verlassen. Formular im
  Verwaltungsbereich unter „Ehrungsantrag-Vorlage“ hochladen. **Migration `0019_ehrungsantrag.sql` vor dem
  Rollout des Workers auf `BENUTZER_DB` anwenden** (Spalten `begruendung`/`antrag_erstellt_am`, Tabelle
  `ehrungsantrag_vorlage`, Startbestand LV/RV). Die Migration ist am 2026-10-13 auf `BENUTZER_DB` angewendet und in
  `d1_migrations` eingetragen (Nummer 0019, weil 0018 durch `0018_ehrungen_zustaendigkeit.sql` belegt ist);
  Kontrollabfrage: beide Spalten, die Tabelle und LV/RV vorhanden. Geprüft: Build, `npm test` (Client 1060, Worker 854),
  `worker:check`, `test:spa`, `deploy:dry-run`, Formatprüfung; Browser (Desktop 1400 px, Mobil 390 px) gegen
  simulierte API mit erfundenen Daten: Begründung speichern, Tätigkeitsabfrage, Download und Inhalt des
  gefüllten PDFs (mit dem echten Formular, nur lokal), Systemkonfiguration und Vorlagenseite. Nicht geprüft:
  gegen die echte Datenbank, echte HiOrg-Gruppen und -Anreden, Öffnen des PDFs in Adobe Reader; am Handy
  scrollt die Tabelle horizontal.
  Nachtrag: „Offene Ehrungen“ nutzt die volle Seitenbreite (wie die Fahrzeugliste) mit engeren Zellabständen;
  im Browser bei 2000 px und 1280 px ohne Querscrollen und ohne abgeschnittenen Hinweis geprüft, bei 390 px
  scrollt die Tabelle weiterhin in ihrem Rahmen.
  Nachtrag: Straße, Wohnort und Geburtsdatum stehen jetzt im Antrag, auf Wunsch des Betreibers. Neuer Endpunkt
  `GET /api/hiorg/personal/<Id>/antragsdaten` gibt nur Anrede, `adresse`, `plz`, `ort` und `gebdat` genau einer
  Person heraus (nicht in der allgemeinen Liste, nie gespeichert); die Feldnamen stammen aus der offiziellen
  Beispielantwort, **gegen die echte API nicht geprüft**. Frau/Herr kommt aus derselben Antwort; war HiOrg beim
  Öffnen der Seite nicht verbunden, wird die Zuordnung beim Download nachgeladen (vorher blieb das Kästchen leer).
  Geprüft: Worker-Tests (Feldauswahl, eine Person, 404, Methode/Query), Client-Tests, Browser mit simulierter
  API (Abruf genau einmal je Antrag, PDF mit Straße, Wohnort, Geburtsdatum und Kreuz bei Frau).
  Merge mit `main` (#71, Zuständiger OV): beide Spalten nebeneinander, Excel-Export „Offene Ehrungen“ mit OV-Spalte
  und Filterauswahl. Spaltenbreiten nachgezogen; im Browser bei 2000 px und 1280 px ohne Querscrollen geprüft.
  Geprüft: Build, `npm test` (Client 1063, Worker 860), `worker:check`, Formatprüfung.

## Architekturreview – 2026-11-01

Durchgesehen: Modulgrenzen im Frontend, Konventionen aus CLAUDE.md (OnPush, getrennte
Templates/Styles, kein `any`, keine Farbliterale in LESS, `fetch` nur im `WorkerClient`
bzw. im Feiertagsabruf, `localStorage` nur in den aufgezählten Ausnahmen und für
Geräteeinstellungen/den öffentlichen Feiertagscache), Worker-Routing und Duplikate im Worker,
README und CLAUDE.md gegen den Code. Grundlage ist solide: Fachmodule sind lazy geladen,
`kern/` importiert kein Fachmodul, jede Route ist im Worker fest verankert, und die
bekannten Sicherheitsregeln sind eingehalten.

Behoben:

- **Querabhängigkeit Fahrzeuge → Einsatz:** der Druckbogen importierte `PDF_FARBEN` aus
  `einsatz/services/pdf-export.service.ts` und lud pdfmake mit einer eigenen Kopie. Beides
  liegt jetzt in `kern/pdf/pdf-bibliothek.ts` (`PDF_FARBEN` mit Verweis auf die
  `--ci-*`-Tokens, `ladePdfBibliothek()` mit einmaligem Laden und Wiederholung nach einem
  Ladefehler).
- **Aufgaben-Store in `kern/`:** `AufgabenStoreService` lag im Seitenmodul `aufgaben/`,
  obwohl Shell und Fahrzeugmodul ihn nutzen. Er liegt jetzt neben seinem Vertrag unter
  `kern/aufgaben/`.
- **Aufgabenmarke nach Material-Freigabe:** freigegebene oder abgelehnte Fahrzeugchecks
  blieben bis zum nächsten Neuladen in der Marke „Offene Aufgaben“ stehen; nur die
  Kilometermeldungen entfernten sich. `AufgabenStoreService.abgleichen()` gleicht nach
  jedem Laden der Freigabeseite die Quelle `material-fahrzeugcheck` mit dem offenen
  Bestand ab.
- **Worker-Duplikate:** fünf wortgleiche `lesePruefeKoerper()`-Kopien (nur die Fehlercodes
  unterschieden sich) und eine sechste Fassung ohne Zeitlimit in
  `material-einreichungen.ts` laufen jetzt über `leseJsonKoerper()` in `json-lesen.ts`; die
  Fehlercodes je Modul sind unverändert. Die Material-Einreichungen haben dadurch nun
  ebenfalls das 10-s-Zeitlimit. Das UUID-Muster stand siebenmal im Worker und steht jetzt
  einmal (`UUID_MUSTER`, `UUID_REGEX`). Neuer Test `worker/tests/json-lesen.spec.ts`.
- **Build-Warnungen:** die bekannten CommonJS-Bibliotheken (`qrcode`, pdfmake, `base64-js`,
  `pako`) stehen in `allowedCommonJsDependencies`; übrig bleibt nur die Budgetwarnung unten.
- **Versehentlich eingecheckt:** `undefined/dbg.png` (Debug-Screenshot mit erfundenem
  Namen, Pfad aus einem `undefined`-Verzeichnisnamen) entfernt.
- **Dokumentation:** CLAUDE.md nannte `src/styles.less` als Ort der Tokens; sie liegen in
  `src/tokens.less`. README-Tabellen (Fachbereiche, Architektur) um Personal, Material,
  Angebotswesen, Aufgaben, Verwaltung, `oeffentlich/` und Migrationen ergänzt; „genau ein
  Weg“ an Access vorbei auf die beiden öffentlichen Seiten korrigiert; die API-Tabelle
  verweist auf die vollständige Liste in CLAUDE.md; Mobilhinweis auf Monats-/Listenansicht
  aktualisiert. CLAUDE.md nennt die neuen gemeinsamen Bausteine.

Offen, bewusst nicht im Review geändert:

- ~~`planning-editor.less` über dem Komponentenbudget~~ und ~~große Dateien mit mehreren
  Verantwortungen~~ – erledigt im folgenden Abschnitt.
- `package.json` erlaubt `node >= 22.12`, `.node-version` und CLAUDE.md verlangen 24.
- Die Rollenvergabe (`PUT /api/benutzerverwaltung/<E-Mail>`) steht weiterhin jeder geprüften
  Identität offen; das bleibt die wichtigste fachliche Lücke (siehe CLAUDE.md).

### Tatsächlich ausgeführte Prüfungen

- `npm run build` erfolgreich (Node 22 in der Sitzung; einzige Warnung: Budget oben).
- `ng test`: 128 Dateien / 1067 Tests und `oeffentlich` 5 / 29 bestanden.
- `npm run worker:test`: 30 Dateien / 865 Tests bestanden.
- `npm run format:check` erfolgreich.
- Keine Browserprüfung: die Änderungen betreffen keine Darstellung; die Aufgabenmarke ist
  über den Store-Test abgesichert, nicht im Browser gesehen.

## Große Dateien zerlegt, kleine wiederverwendbare Bausteine – 2026-11-01

Auftrag: die großen Dateien angehen, grundsätzlich möglichst kleine wiederverwendbare
Komponenten. Reine Umstrukturierung; Pfade, Fehlercodes, Grenzen und Fachverhalten sind
unverändert, mit zwei benannten Ausnahmen unten.

**Worker** – fünf Module verteilen nur noch Pfade, je Ressource eine Datei, gemeinsame
Konfiguration in `<modul>-gemeinsam.ts`:

| Vorher                 | Nachher (Verteiler + Teile)                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `material.ts` 1 573    | 228 + `material-gemeinsam`, `-vorlagen`, `-behaelter`, `-checkablauf`, `-pruefcodes`, `-berichtsversand`                         |
| `hiorg-api.ts` 1 108   | 221 + `hiorg-gemeinsam`, `hiorg-oauth`, `hiorg-upstream`, `hiorg-tokenablage`, `hiorg-personal-felder`                           |
| `fahrzeuge.ts` 1 031   | 133 + `fahrzeuge-gemeinsam`, `-pruefung`, `-zeilen`, `-protokoll`, `-stammdaten`, `-ablesungen`, `-erfassungslinks`, `-kurzlink` |
| `ehrungen.ts` 815      | 93 + `ehrungen-gemeinsam`, `-personen`, `-import`, `-vorgaenge`, `-zustaendigkeit`                                               |
| `angebotswesen.ts` 690 | 113 + `angebotswesen-gemeinsam`, `-preiskatalog`, `-angebot-pruefung`, `-angebote`                                               |

Die größte Worker-Datei hat jetzt 571 Zeilen (`kalender-planung.ts`). Der einzige
Importzyklus (`oeffentliche-erfassung.ts` ↔ `oeffentlicher-check.ts`) ist über
`oeffentlich-schutz.ts` aufgelöst; der Worker hat keine Zyklen mehr.

**Frontend** – neue, rein darstellende Komponenten mit `input()`/`output()`:

- Einsatz: `PositionZeile` (eine Position samt Ablageziel), `AnforderungsAuswahl` (Chip mit
  Menü, für taktisch und medizinisch), `QualifikationsChips` (vorher viermal kopiert),
  `StaerkeBlock` (vorher zweimal), reine Stärkeberechnung `services/staerke.ts`. Entfernt:
  die wortgleiche Kopie der Abgleichlogik und der Bezeichnungslisten aus dem Editor (beides
  kommt aus dem `MatchService`). `planning-editor.less` liegt wieder im Budget.
- Personal: `AuszeichnungsGruppe`, `StundenZelle`, `StundenImport`; Tabellenlogik
  (`zeileBerechnen`, `passtZuFilter`, `sortiereZeilen`) in `pages/ehrungen/ehrungen-tabelle.ts`,
  Staffelsperre als `stufeGesperrt()` in `ehrungen-regeln.ts`.
- Kalender: `MonatsNavigation`, `HiorgEbenenAuswahl`.
- Kern: `Verbindungsstatus` (Einsatzplanung und Personalübersicht, vorher zweimal),
  `StatusChip` (Datenbank- und HiOrg-Chip des Kalenders), `marke.less` (Form der drei
  Marken der Plan-Kopfzeile), `.tag-chip--vf` global in `styles.less`.

Seitengrößen (TS/HTML/LESS): Editor 752/918/1 056 → 637/576/739, Ehrungsmanager
909/457/363 → 661/305/195, Jahresplan 870/473/428 → 847/393/341.

**Bewusste Abweichungen:** (1) `Verbindungsstatus` vereinheitlicht die beiden früheren
Fassungen; in der Einsatzplanung rücken Symbol und Text dadurch um wenige Pixel enger
(Abstand `--space-xs` statt `--space-sm`, 0,875 rem). (2) Der Verbandsführer-Chip trägt
seinen Rand jetzt auch in einer besetzten Position (vorher nur im Helferpool).

**Nebenbei gefunden und behoben:** Der Editor lud die Fahrzeugliste aus einer
Template-Funktion (`filteredFahrzeuge()`), schrieb dadurch beim Rendern in ein Signal und
warf NG0600 in der Konsole. Das Laden steht jetzt einmal im Konstruktor.

### Tatsächlich ausgeführte Prüfungen

- `npm run build` ohne Warnungen; `npm test`: App 135 Dateien / 1 086 Tests, öffentlich
  5 / 29, Worker 30 / 865 – alle bestanden; `npm run format:check`,
  `npm run deploy:dry-run` erfolgreich.
- `npm run test:spa` lief in dieser Umgebung **erfolgreich** durch (workerd mit echtem
  Bundle: SPA-Direkteinstiege, Access-Pflicht, Bypass der öffentlichen Seiten, API-404).
  Das Hash-Routing bleibt trotzdem, bis auch die Browserprüfung der Direkteinstiege gegen
  den echten Worker vorliegt.
- Sichtprüfung in Headless-Chromium auf 1400×900 und 390×844 gegen `ng serve` mit einem
  Attrappen-Server (erfundene Daten, außerhalb des Repositorys, danach gelöscht): Kalender,
  Ehrungsmanager, Personal, Einsatzliste, Editor mit geladener Planung. Pixelvergleich
  gegen den Stand vor dem Umbau (zweiter `ng serve` auf Commit `c744e0a`): Ehrungsmanager,
  Personal, Kalender und Editor gleich; Unterschied nur bei der Verbindungsanzeige der
  Einsatzplanung (siehe oben). Zwei dabei gefundene Abweichungen behoben: Polsterung des
  `StatusChip` (Material überdeckte die frühere Angabe; jetzt ausdrücklich der tatsächlich
  gezeichnete Wert) und 1,2 px Zeilenhöhe der unbesetzten Position (Host von
  `AnforderungsAuswahl` jetzt `inline-flex`). Bedienung geprüft: Anforderung per Menü
  ändern, Helfer aus dem Pool auf eine freie Position ziehen (Abgleich „passt“), Chip in
  der Staffel anhaken („Speichern (1)“), Monat blättern, HiOrg-Ebene wählen.
- Bestehend und nicht Teil dieses Umbaus: Im Ehrungsmanager überlappen bei schmalen
  Jahres-/Standfeldern ohne Wert Beschriftung und Warnsymbol – im alten Stand identisch.

## UI-Prüfung: Konsistenz, Material statt Eigenbau – 2026-11-01

Auftrag: UI auf Konsistenz, Bedienbarkeit und korrekte Darstellung prüfen; einheitliches
Design, möglichst Material-Komponenten statt eigener Entwicklungen. Ausgangspunkt war ein
Durchgang über alle 27 Routen auf 1400×900 und 390×844 (Attrappen-Server mit erfundenen
Daten, außerhalb des Repositorys).

**Befunde vorher:** 14 verschiedene Kopfleisten-Klassen bei 28 Toolbars; Zurück-Navigation auf
drei Arten (Pfeil links, Textknopf „Zurück zu …“ rechts, Pfeil-Knopf mit Text); zwei Seiten
ganz ohne Kopf (Offene Aufgaben, Kilometermeldungen freigeben) mit eigenem Aktualisieren-Knopf;
mindestens vier Optiken für Fehler (roter Text, Kasten mit Rand, `befund`-Absätze,
Konflikthinweise), drei für Leerzustände und Ladeanzeigen; vier Suchfeld-Varianten (Lupe vorn
oder hinten, Rahmen oder gefüllt, mit/ohne Löschknopf) und zwei native Suchfelder; eigene
Filter-„Pillen“ und Filter-Chips; 28 native Knöpfe, drei native Textfelder; fünf
Schreibweisen für Knöpfe (`mat-raised-button color="primary"`, `mat-flat-button`,
`matButton="filled"` …); sieben gleichrangige Knöpfe im Ehrungsmanager (mobil fünf Zeilen);
doppelte Titel (Personal „Übersicht“, Führerscheinliste); mobil abgeschnittene Titel und eine
abgeschnittene Filterleiste (Offene Ehrungen); überlappende Beschriftung und Warnsymbol in den
Jahres- und Standfeldern des Ehrungsmanagers.

**Umgesetzt:**

- `kern/seitenkopf/Seitenkopf` (`mat-toolbar`) auf allen Fachseiten außer Kalender und
  Einsatz-Editor: Zurück-Pfeil links, Symbol, Titel mit Kürzung, Aktionen rechts, mobil eine
  eigene Aktionszeile.
- `kern/zustand/`: `Meldung` (vier Arten, `alert`/`status`, Aktion rechts, bricht mobil um),
  `Leerzustand`, `Ladeanzeige`; überall statt der Eigenbauten, auch für Konflikthinweise
  („Aktuellen Stand laden“) und ausblendbare Rückmeldungen.
- `kern/suchfeld/Suchfeld` an elf Stellen.
- Filter: Eigentümer im Fuhrpark als `mat-button-toggle-group`, Agendaliste als zwei
  `mat-chip-listbox` (Kategorien mehrfach, Art einfach). Offene Aufgaben als `mat-nav-list`,
  Kilometermeldungen als `mat-card` mit `mat-card-actions`, Belegwahl im Berichtsdialog als
  `mat-action-list`, alle Textfelder als `mat-form-field`.
- Knöpfe einheitlich (`filled`/`outlined`/Text/`matIconButton`, kein `color`); im
  Ehrungsmanager Hauptaktion Speichern, sichtbar Stundenimport und Offene Ehrungen, Rest im
  Menü.
- Jahres-, Stand- und Nachtragsfelder mit dauerhaft oben stehender Beschriftung
  (`floatLabel="always"`) und Platzhalter, etwas breiter – keine Überlappung mehr.
- Doppelte Titel entfernt, Filterleiste der Offenen Ehrungen bricht mobil um.
- Rund 1 350 Zeilen tote Stile aus den Seiten-LESS-Dateien entfernt.

**Bewusst nicht umgestellt:** Kalender-Werkzeugleiste und Einsatz-Editor (dichte eigene
Werkzeugleisten mit Feldern), Kalenderzellen und Tagesnummern, Jahresüberblick-Zellen, die
Checkposition (große Tippflächen fürs Handy), die Inline-Felder des Editors, die Master-Liste
im Fuhrpark, die HTML-Tabellen der Kostenaufstellung (werden als Word-Tabelle kopiert) und
die kleinen Tabellen im Kilometerbericht und im Stundenverlauf. `matButton="tonal"` bleibt in
den dichten Kalenderleisten.

### Tatsächlich ausgeführte Prüfungen

- `npm run build` ohne Warnungen; `npm test`: App 136 Dateien / 1 088 Tests, öffentlich 5 / 29,
  Worker 30 / 865 – alle bestanden; `npm run format:check` erfolgreich.
- Sichtprüfung in Headless-Chromium auf 1400×900 und 390×844 über alle 27 Routen vor und nach
  der Umstellung, ohne Konsolenfehler und ohne horizontalen Überlauf; Vergrößerung der
  Jahresfelder im Ehrungsmanager. Gegen einen Attrappen-Server, nicht gegen den echten Worker;
  viele Seiten zeigten dabei ihren Fehlerzustand, weil die Attrappe nur wenige Endpunkte
  bedient – gerade diese Zustände waren Teil der Prüfung.
- Nicht geprüft: Dialoge im Einzelnen und Seiten, die nur mit echten Daten Inhalt zeigen
  (Fahrzeugdetail mit Ablesungen, Behälter-Check, Angebotseditor).

## Meldungen als Material-Snackbar – 2026-11-01

Auftrag: alle Warnungen, Hinweise und Fehler als Material-Snackbar ausgeben.

- `MeldungsDienst` (`kern/zustand/meldungs-dienst.ts`) ist die einzige Ausgabestelle:
  `MatSnackBar.openFromComponent()` mit eigenem Inhalt `MeldungSnackbar` (Symbol, Text,
  optionale Aktion über `matSnackBarAction`, Schließen-Knopf). Eine Snackbar zeigt immer nur
  eine Meldung, deshalb eine Warteschlange: weitere Meldungen folgen nacheinander, eine noch
  wartende verschwindet, wenn ihr Anlass entfällt. Dauer: Erfolg/Hinweis 5 s,
  Warnung/Fehler 10 s, mit Aktion („Erneut versuchen“) bleiben sie stehen. Fehler und
  Warnungen werden `assertive` angesagt. Farben über `--mat-snack-bar-*` in `styles.less`;
  die Warnfläche ist abgedunkelt, weil Weiß auf `--status-warn` nur 3,8:1 Kontrast hatte (jetzt
  5,5:1; Fehler 5,6, Erfolg 5,1, Hinweis 18,8).
- `<app-meldung>` bleibt in den 33 Templates stehen, zeigt aber selbst nichts mehr an, sondern
  ist eine unsichtbare Brücke: Erscheint das Element, öffnet sich die Snackbar; ändert sich
  der Text, wird sie ersetzt; verschwindet es (Zustand behoben, Seite verlassen), schließt
  sie sich. Eine `meldungAktion`-Schaltfläche wird zur Snackbar-Aktion und wird beim Klick
  ausgelöst; `(geschlossen)` ersetzt die früheren Ausblenden-Knöpfe der Rückmeldungen.
- Zusätzlich umgestellt: Sitzung abgelaufen und Benutzerfehler in der App-Hülle, EFS- und
  Nextcloud-Status im Einsatz-Editor (der Konflikthinweis verweist auf „JSON herunterladen“ in
  der Werkzeugleiste, weil eine Snackbar nur eine Aktion trägt), Gruppenhinweise der
  Ehrungsseiten, fehlende Führerschein-Vorlage (Aktion „Hochladen“), „nur lesbar“ in der
  Systemkonfiguration, Entwurf und Sicherung beim Fahrzeugcheck (zweite Wahl „anderen Stand
  verwenden“ als eigene Meldung), Erfolg der Kilometererfassung sowie die bisherigen direkten
  `MatSnackBar.open()`-Aufrufe in Kalender und Jahresübernahme.
- Bewusst an ihrem Ort geblieben: Feldfehler (`mat-error`), die Fehlerliste der
  Stundenimport-Vorschau, Staffelhinweise je Tabellenzeile, „Name weicht ab“ an HiOrg-Karten,
  Zähler („3 von 3 Personen“), Fortschritts- und Ladeanzeigen.
- Folge, die ehrlich zu benennen ist: Schlägt das erste Laden einer Seite fehl, bleibt deren
  Inhaltsbereich leer, sobald die Fehler-Snackbar geschlossen ist (vorher stand der Fehler samt
  „Erneut versuchen“ dauerhaft auf der Seite). Mit Aktion bleibt die Snackbar bis zum Schließen
  stehen; „Neu laden“ in den Seitenköpfen bleibt der zweite Weg.

### Tatsächlich ausgeführte Prüfungen

- Neue Tests: `meldungs-dienst.spec.ts` (Warteschlange, Dauer, Aktion, Herausnehmen,
  Schließen durch die Person), `zustand.spec.ts` (Brücke: Text und Aktion, Ersetzen,
  Schließen beim Verschwinden), `app.spec.ts` prüft die echte Snackbar bei abgelaufener
  Sitzung.
- Headless-Chromium auf 1400×900 und 390×844 gegen den Attrappen-Server: Fehler mit
  „Erneut versuchen“ (Personal), zwei Fehler nacheinander (Offene Aufgaben), Warnung
  (Ehrungsmanager), Hinweis mit Aktion „Zum Kalender“ (Kalender-Übernahme), keine Snackbar
  ohne Anlass (Kalender), keine verwaiste Snackbar nach Seitenwechsel.

## Kalender: UI-Review und Überarbeitung

Anlass war ein Review der Kalenderoberfläche auf Bedienbarkeit, Inkonsistenzen und Lücken.
Umgesetzt (alles unter `src/app/ausbildung/`):

- **Kurzbefehle:** Strg+Z/Y gelten nicht in Textfeldern, keiner der Kurzbefehle bei offenem
  Dialog. Der Termin-Dialog fragt bei Esc, Hintergrundklick und „Abbrechen“ nach, wenn Eingaben
  offen sind.
- **Rückgängig in Meldungen:** `services/rueckgaengig-dienst.ts` meldet Löschen, Verschieben,
  Einplanen und „Thema aus HiOrg übernehmen“ mit der Snackbar-Aktion „Rückgängig“; sie greift nur,
  wenn seither nichts anderes geändert wurde. `services/termin-loeschen.ts` baut darauf auf.
- **Karte:** Klick oder Enter öffnen den Termin (Doppelklick entfällt), Menüpunkt
  „Verschieben nach Datum …“ als Alternative zum Ziehen (belegter Tag: Tausch wie beim Ziehen),
  Löschen abgesetzt. Touch: „+“ und Menü ohne Hover sichtbar, größere Trefferflächen.
- **Lesbarkeit:** keine Schrift unter 12 px (Ausnahme KW-Datumsbereich 11 px, mobil ausgeblendet),
  Randtage Deckkraft 0.75, Tageszahl mindestens 24 × 24 px.
- **Kopfzeile:** Filtermarken sind `mat-chip-option`, die Plan-Suche `app-suchfeld`; die
  Jahresansicht blendet Filter, Ebene, Monatsnavigation und Suche aus. Rückgängig/Wiederholen
  liegen mobil im Menü. Das Mehr-Menü ist gegliedert (Einstellungen, Datenbank und Excel, HiOrg).
- **Begriffe:** „Rolle“ (nicht „Kategorie“), „HiOrg-Termine“, „Ausbildungsthema noch offen“,
  mobile Navigation „Ideen & Auswertung“.
- **Dialog:** „Weitere Angaben“ einklappbar (offen, wenn dort schon etwas steht), mobil
  Vollbild mit einer Spalte, „Neues Jahr“ mit Rückfrage.
- Weitere Kleinigkeiten: „+N weitere“ ist ein Knopf, Liste springt auf die heutige Woche,
  Legende im Jahresüberblick, Plural „Namensabweichung(en)“, `aria-label` an Symbolknöpfen.

Geprüft: `npm run build`, `npm test`, `npm run format:check`. Sichtprüfung mit Playwright
(Desktop 1366 px, Handy 390 px, Touch-Emulation) gegen eine **Attrappe** des Workers mit erfundenen
Daten; keine echte Anmeldung, kein echtes Gerät. Kontrastwerte wurden nicht gemessen.

Bewusst offen:

- **Jahr löschen oder umbenennen** gibt es nicht; dafür fehlt ein Worker-Endpunkt, und die
  erlaubte API-Oberfläche kennt keinen. Mitigation: das Jahresmenü fragt vor dem Anlegen nach.
- Drag & Drop selbst bleibt mausorientiert; die Tastatur- und Touch-Alternative ist
  „Verschieben nach Datum …“.
- Die Rasterkarten bleiben am Handy eng; der Rollenchip ist dort ausgeblendet (der Streifen
  trägt die Farbe), die Liste ist die gedachte Handyansicht.

### Kalender: Monatsfarben, Wochenenden, KatS-Ansicht

- Monat und Liste: jeder zweite Monat ist getönt (`--monat-ungerade-bg`), Samstag und Sonntag
  tragen einen leichten Rotton (`--wochenende-bg`, über der Monatsfläche). Der Jahresüberblick
  hat ohnehin eine Zeile je Monat und bleibt unverändert.
- Jahresüberblick: freie Diensttage (ohne Feiertag) haben ein „+“, das den Termin-Dialog für diesen
  Tag öffnet. Neue Einträge und neue Ideen sind jetzt standardmäßig vom Typ „Termin“ (vorher
  „Dienst“); ein Dienst wird bewusst gewählt. Bestehende Daten bleiben unverändert.
- Neue Ansicht „KatS“ (Umschalter neben Monat, Liste, Jahr): alle KatS-Ausbildungen des gewählten
  Jahres nach Monat, dazu „Themen ohne Termin“ (Pflichtthemen zuerst). Als KatS-Ausbildung gilt ein
  datierter Termin mit verknüpftem KatS-Thema, Pflichtmarkierung oder KatS-Titel.
- **Nachweisgruppen ausgeblendet:** Dialogabschnitt „Nachweise“, die Chips auf den Karten und der
  Abschnitt „Nachweise & Unterweisungen“ in der Auswertung sind aus der Oberfläche entfernt. Datenmodell
  (`Termin.nachweise`, `NACHWEISE`), Excel-Rundlauf, Worker (`kalender-planung.ts`) und
  Jahresübernahme sind unverändert, damit nichts verloren geht. **Offen für das Backend:** klären, ob
  die Gruppen fachlich sinnvoll sind, und sie dann entweder neu fassen oder samt Spalte, Wertelisten
  (`plan.model.ts` **und** `kalender-planung.ts`) und Excel-Schema entfernen.
- Geprüft: Build, `npm test`, Prettier; Sichtprüfung gegen die Worker-Attrappe (Desktop). Nicht
  gesondert am Handy geprüft: Monats-/Wochenendfarben und die KatS-Ansicht.

### Kalender: Reihenfolge im Termin-Dialog

Gewählt wurde der Vorschlag „Thema zuerst“: Thema (zuerst fokussiert), Rolle und Ausbilder, Art
(Dienst/Termin), „Wann“ (Datum, Von, Bis), dann die einklappbaren Bereiche „Mehrtägig“,
„KatS-Ausbildungsplan“ und „Weitere Angaben“ (jetzt mit dem Hinweisfeld). Jeder Bereich fasst seinen
Inhalt in einer Zeile zusammen und steht offen, wenn dort schon etwas erfasst ist. Eine Idee ohne
Datum zeigt weder Datum noch „Mehrtägig“. Gesichtet gegen die Worker-Attrappe auf Desktop und
Handy-Breite.

## Einsatzplanung mit Vorbereitung (VB)

Umgesetzt nach `docs/konzept-einsatzplanung-vb.md` (Abschnitt 9 ist der verbindliche
Datenvertrag zwischen Worker und Frontend).

- Bereich „Einsatz“ heißt durchgängig „Einsatzplanung“: Route `/einsatzplanung`, `/einsatz`
  und `/einsatz/editor` leiten weiter, Navigation als Zweig mit „Einsätze“ (die VB-Vorlagen liegen in der Verwaltung, s. u.).
  Code bleibt unter `src/app/einsatz/`. Der Worker leitet nach HiOrg-Verbinden weiter auf
  `#/einsatz`; das landet über die Weiterleitung richtig.
- Verwaltung „Einsatz-Vorlagen“ (`/verwaltung/einsatz-vorlagen`, Seite
  `einsatz/pages/einsatz-vorlagen/`, Kachel auf der Verwaltungs-Startseite) löst die frühere
  Seite „VB-Vorlagen“ ab (Seite und Navigationseintrag entfernt, Bausteine als
  `VbVorlageAnsicht` übernommen). Reiter **PEP** und **VB** (`PepVorlagenReiter`,
  `VbVorlagenReiter`, je lazy beim Öffnen): Liste links, Ansicht rechts (ungepuffert beim
  Auswählen), „Hochladen“, „Neue Vorlage“, „Bearbeiten“, Menü mit „Umbenennen“ (If-Match),
  „Löschen“ und bei VB „Drucken“. **Upload PEP:** `.pep.json`/`.json` über `lesePepDatei`
  (Versionswarnung) und `planungZuPepVorlageInhalt`, Vorschau mit editierbarem Titel und
  Hinweis, dass Einsatzkräfte, Zuordnungen und Einsatzleitung entfallen. **Upload VB:** erstes
  Blatt einer Excel-Packliste (`services/vb-excel-import.ts`, `@e965/xlsx` dynamisch): Spalten
  über Kopfnamen (Anzahl, Material, Lagerort, Transport mit, Ansprechpartner; `LdfNr`/`erl.`
  ignoriert), Abschnitt je „Transport mit“, Laufzettel je Lagerort, Zeilen ohne Lagerort als
  letzter Laufzettel „Zum Schluss: beladene Wagen verladen“; Auffälligkeiten
  (Platzhalter „???“, fehlendes Material, zu volle Laufzettel, unbekannte Spalten) stehen in der
  Vorschau, Speichern nur ohne `vbInhaltProbleme`. Eine um eine Spalte rechts versetzte
  Datenlage unter der Kopfzeile wird am Inhalt erkannt (Materialspalte muss gefüllt sein) und
  gemeldet; nach links versetzte Daten werden nicht erkannt. Das Spaltenverhalten ist nur mit
  erfundenen Tabellen geprüft, **nicht** mit der echten Packliste. Geprüft: Vitest (ganze
  Suite 1467 Tests grün); keine Sichtprüfung im Browser (Desktop/Mobil) ausgeführt.
- Worker: eigene D1-Datenbank `EINSATZPLANUNG_DB` (Migration `0020_einsatzplanung.sql` mit der
  Startvorlage „Weihnachtsmarkt Ummeln“ mit dem Inhalt der Packliste 2025, gruppiert nach Transportziel und Lagerort: 5 Abschnitte, 22 Laufzettel, 64 Positionen), Endpunkte
  für Einsätze, Vorbereitung je Einsatz und VB-Vorlagen, Anlage nur mit `If-None-Match: *`,
  Änderungen nur mit `If-Match`. Datenbank am 05.11.2026 angelegt und Migration `0020`
  eingespielt (siehe `docs/einrichtung.md`); wirksam wird sie mit dem nächsten Deployment.
- Einsatzübersicht statt Einsatzseite (Wunsch des Betreibers: direkt in VB und PEP springen
  bzw. sie anlegen, keine Zwischen-UI): Die frühere Seite `/einsatzplanung/einsatz/:id` ist
  entfernt und leitet auf `/einsatzplanung` weiter. In jeder Veranstaltungszeile (anstehend,
  vergangen) und jeder Zeile „Einsätze ohne HiOrg“ stehen „PEP öffnen/anlegen“ und „VB
  öffnen/anlegen“ (`EinsatzAktionenDienst`, `EinsatzKnoepfe`); der Zeilenklick ist entfernt.
  Ohne Einsatz wird er beim ersten Klick still angelegt; „VB anlegen“ öffnet den Vorlage-Wahl-
  Dialog (neu: „Leer beginnen“). Der Zurück-Pfeil der VB führt zur Übersicht. „Einsatz anlegen“
  bleibt in der Liste. Eine über die Übersicht geöffnete PEP wird beim Speichern in Nextcloud
  mit dem Einsatz verknüpft (`pepId` = UUID der Planung, einmalig geschrieben). Entfallen ist
  der „Drucken“-Knopf der alten Karte (Druck bleibt im VB-Editor). Am Handy (bis 780 px)
  entfallen in der Veranstaltungstabelle die Spalten Ende und Ort, die Mindestbreite der
  Tabelle wird aufgehoben, und die Knöpfe stehen als „PEP“/„VB“ untereinander, damit sie ohne
  seitliches Scrollen sichtbar sind. Geprüft in Headless-Chromium mit nachgebildeter API auf
  1440×900 und Pixel 7 (Knöpfe je Stand, Vorlage-Wahl-Dialog mit „Leer beginnen“); der Sprung
  in den PEP-Editor und das Anlegen der VB bis in den Editor sind nur durch Tests belegt.
- Einsatzübersicht überarbeitet (vom Betreiber abgenommen, ohne Kennzahlenleiste): Seitenkopf mit
  Aktualisieren, Hauptaktion „Einsatz anlegen“ und `more_vert`-Menü („Datei öffnen“,
  „Einsatz-Vorlagen“); Werkzeugzeile mit `app-suchfeld`, Umschalter „Anstehend | Vergangen (n)“
  (ersetzt das Expansion-Panel) und Chips „PEP fehlt“/„VB fehlt“/„ohne HiOrg“; Karten nach Monat
  gruppiert („Ohne Datum“ zuletzt); Abstandshinweis an anstehenden Karten, gelb bei höchstens
  14 Tagen und fehlendem PEP oder fehlender VB. Reine Funktionen `filtereEinsaetze()`,
  `gruppiereNachMonat()`, `mitAbstand()` (`einsatz-liste.ts`) und `abstandInTagen()`,
  `istDringend()` (`einsatz-anzeige.ts`) mit Tests; Filterzustand nur in der Sitzung. Geprüft:
  ganze Vitest-Suite (1517 Tests grün), `tsc` für App und Spec, Headless-Chromium mit
  nachgebildeter API auf 1440×900 und Pixel 7 (Kopfaktionen samt Menü, Monatsgruppen,
  Abstandshinweis grau/gelb, Filter „PEP fehlt“, Werkzeugzeile am Handy umgebrochen).
- Einsatzübersicht als Karten (Variante B „Karten mit Datumsblock“, vom Betreiber gewählt):
  ein gemeinsamer Abschnitt „Anstehende Einsätze“ mit HiOrg-Veranstaltungen und Einsätzen ohne
  HiOrg nach Beginn (ohne Beginn zuletzt), „Vergangene Einsätze (n)“ als zugeklapptes
  `mat-expansion-panel`; „Einsatz ohne HiOrg“ in der Kopfzeile. Neue Komponente
  `components/einsatz-karte/` ersetzt `EinsatzKnoepfe` und die beiden Tabellen; Zusammenführung
  und Sortierung in `services/einsatz-liste.ts`, Datumsblock über `lokalerBeginn()`/`datumsblock()`
  in `einsatz-anzeige.ts` (kein UTC-Versatz). Die Kacheln „PEP“/„VB“ sind `matButton="outlined"`
  mit eigenem Inhalt (Material-Tokens `--mat-button-outlined-*`, Randart und Statusstreifen
  direkt), neue Tokens `--radius-karte-gross`, `--einsatz-datum-breite`, `--einsatz-kachel-breite`,
  `--einsatz-kachel-streifen`. Am Handy stehen Datumsblock und Titel in einer Zeile, die Kacheln
  darunter je halbe Breite; dort entfallen „Anlegen“ (der gestrichelte Rahmen zeigt es) und die
  Positionszahl, Untertitel brechen nicht um. Geprüft: Angular-Tests, `tsc` für App und Spec,
  Headless-Chromium mit nachgebildeter API auf 1440×900 und Pixel 7 (gestrichelter Rand und
  Statusstreifen am Material-Knopf greifen). Vergangene Einsätze im Panel nicht im Browser
  gesehen, nur durch Tests belegt.
- VB-Editor (`…/einsatz/:id/vb`, gleiche Seite für Vorlagen unter `/einsatzplanung/vb-vorlagen/:id`):
  Abschnitte mit Farbe und Fachgruppe, Laufzettel per Ziehen sortierbar, Platzanzeige je
  Laufzettel (23 Materialzeilen à 38 Zeichen) mit Warnung und „In zwei Laufzettel aufteilen“,
  Allgemeine Anweisungen, Rückgängig, „Auf Vorlage anwenden…“ mit Auswahl je Änderung.
  Abschnitte lassen sich einzeln (Pfeil im Abschnittskopf) oder alle gemeinsam ein- und
  aufklappen; der Zustand gilt nur für die Sitzung. Beim Suchen ist alles aufgeklappt, und
  ein neu angelegter Laufzettel klappt seinen Abschnitt auf. In einen eingeklappten Abschnitt
  lässt sich nicht hineinziehen.
- PDF-Druck (pdfmake): Anweisungsblatt A4 quer, danach drei Laufzettel je A4-Querseite mit
  Klemmrand, Farbband, Fachgruppe, 23-Zeilen-Raster und Fortsetzungsstreifen bei zu vollen
  Laufzetteln.

- Nachtrag nach Rückmeldung des Betreibers: Laufzettel sind nach „was wohin“ gegliedert, nicht
  nach Ansprechpartner. Abschnitt = Transportziel, Laufzettel = Lagerort; auf Laufzettel,
  Karte und im Editor stehen „Von“ (Lagerort) und „Auf / In“ (Transport mit) vorn, „Rückfragen
  an“ klein am Fuß. Startvorlage entsprechend umgebaut und mit der Packliste 2025 gefüllt (5 Abschnitte, 22 Laufzettel). Erneut
  geprüft: Build, alle Tests (Angular 1318), Formatprüfung, Probedruck in Node (Fußzeile mit
  mindestens 19 pt Reserve im Grenzfall) und Editor im Headless-Chromium.

### Tatsächlich ausgeführte Prüfungen

- `npm run build`, `npm test` (Angular 165 Dateien/1317 Tests, öffentliche Seite 29 Tests,
  Worker 31 Dateien/905 Tests), `npm run format:check` und `npm run deploy:dry-run` grün.
- Druck in Node mit pdfmake gerendert und als Bild geprüft: Startvorlage plus Laufzettel mit
  23 Zeilen à 38 Zeichen bleiben je Streifen auf der Seite, Überlauf erzeugt
  Fortsetzungsstreifen.
- Headless-Chromium mit Attrappen-API auf 1440×900 und Pixel 7: Einsatzseite, Liste, VB-Editor
  (inklusive zu vollem Laufzettel, Abschnitts- und Abgleichsdialog) und VB-Vorlagen. Dabei
  behoben: Das Bearbeitungsfeld scrollte bei weit unten gewählten Laufzetteln aus dem Bild.
- Nicht geprüft: echte D1-Datenbank (nur Fake), Drag & Drop auf Touch-Geräten, Ausdruck auf
  echtem Drucker (Farbband und Schnittlinien laufen bis zum Papierrand).

### PEP-Editor in der Datenbank (Frontend)

- `PepEditorOeffnenDienst` ist umgesetzt: `oeffnen(einsatz)` lädt die PEP und legt sie mit
  `pepInhaltZuPlanung()` in den `PlanungStoreService`; `anlegen(einsatz, gruppe)` fragt über den
  verallgemeinerten Dialog „Vorlage wählen“ (`VorlageWahlDialog`, Dialogdaten `{ art: 'pep' | 'vb' }`,
  Hilfsfunktion `vorlageWaehlen()`) nach Vorlage oder leerem Anfang, baut bei HiOrg eine Basis aus
  EFS (`PlanungOeffnenDienst.planungAusEfsBauen()`, öffnet nichts) und ruft
  `PepStoreService.ausVorlageAnlegen()`. „Veranstaltung nicht im EFS-Abruf“ warnt und legt ohne
  Basis an; ein Fehler des EFS-Abrufs bricht ab, ohne etwas anzulegen.
- Entscheidungen: Planungs-Id im Editor = Einsatz-Id (stabil, eine PEP je Einsatz). Titel und
  Zeitraum kommen aus dem Einsatz (`YYYY-MM-DDTHH:mm` lokal wird als lokale Zeit zu einem ISO-Zeitpunkt,
  wie ihn der Editor führt, ohne UTC-Verschiebung der Uhrzeit) und sind im Einsatzmodus gesperrt, weil
  die PEP sie nicht speichert. Der Speicherort steht im `PepEditorKontext`.
- Speichern (`PepEditorSpeichernDienst`): PEP des Einsatzes mit `If-Match`; Datei ohne Einsatz →
  Dialog „Einem Einsatz zuordnen“ (nur Einsätze ohne PEP), Anlegen mit `If-None-Match`, danach neu
  aus der Datenbank geöffnet; Menü „Als Vorlage speichern“; Modus Vorlage (`pep-vorlagen/:id`,
  `pep-vorlagen/neu`) ohne Helferpool, Zeitraum und Einsatzleitung. Bei 412 bleibt der lokale Stand;
  „Neu laden“ lädt den gespeicherten Stand erst nach Bestätigung und lädt den lokalen vorher als JSON
  herunter. `PlanungStoreService.hatUngesichertes` vergleicht mit dem zuletzt gespeicherten Stand
  (Datenbank, Vorlage oder Datei); der Router-Schutz `planungVerlassenGuard` und `VerlassenSchutz`
  nutzen es.
- Entfernt: `PlanungCloudService`, `cloudOeffnen`, Abschnitte „Gespeicherte Einsatzpläne“ und „Lokale
  Planungen“, Knopf „Neue Planung“, Nextcloud-Texte; `fast-xml-parser` (nirgends mehr importiert).
  `/einsatzplanung/vb-vorlagen` leitet auf `/verwaltung/einsatz-vorlagen` um. Die Einsatzkarte zeigt
  „n / m besetzt“ aus den Kennzahlen der Einsatzliste.
- Geprüft: `npm run build`, `npm test` (Angular 1494, öffentliche Seite 29 + 29, Worker 852),
  Formatprüfung, `deploy:dry-run` (keine Nextcloud-Bindings mehr). Headless-Chromium mit
  nachgebildeter API auf 1440×900: Einsatzkarte mit „1 / 3 besetzt“, PEP-Editor aus der
  Datenbank geöffnet (Zuordnung und Einsatzleitung über die Ids korrekt aufgelöst, Kopf
  gesperrt), Admin-Seite mit beiden Reitern, Excel-Upload der echten Packliste 2025 (verschobene
  Kopfzeile erkannt, 5 Abschnitte, 23 Laufzettel, vier Auffälligkeiten). Nicht geprüft:
  Speichern gegen die echte Datenbank, PEP-Upload und Editor im Vorlagenmodus im Browser, Handy.
- Datenbank: `0021_pep.sql` und – nach dem Deployment (Worker vom 05.11.2026, 13:15 UTC, ohne
  `pep_id`-Zugriff geprüft) – `0022_einsaetze_pep_id_entfernen.sql` sind eingespielt. Bestand
  danach: ein Einsatz mit VB, noch keine PEP.
- Offen: `StorageArt` in `kern/storage/datei-storage.ts` kennt noch `'nextcloud'`; die
  Nextcloud-Secrets können in Cloudflare gelöscht werden (Betreibersache).

### Kalender: Datumsblock in Liste, KatS, Jahr und Monat

Nach dem Vorbild der Einsatzübersicht (`einsatz-karte`) tragen jetzt alle Ansichten dieselbe
Datumssprache. Gebaut und geprüft (Build, Tests, Prettier, Sichtprüfung mit Playwright gegen die
Worker-Attrappe auf Desktop und Handy-Breite; keine echten Daten, kein echtes Gerät):

- **Baustein** `kern/datumsblock/` (rein darstellend) und `ausbildung/services/datum-anzeige.ts`
  (Abstand zu heute, Zeit nur bei Abweichung, Blockzeile, Monatstexte) mit eigenen Tests.
- **Liste und KatS:** Block mit Monat, Tag und „Mo · 19:00“, Monatstrenner, Abstandspille für die
  nächsten 14 Tage (gelb bei einer bald anstehenden Lücke); die Karte wiederholt Datum und Beginn
  nicht („bis 22:30“, Mehrtägiges als „2 Tage · bis So 08.03.“). Die Kalenderwoche bleibt als kleine
  Zeile über dem Tag stehen.
- **Jahr:** Monatsblock mit Belegung „3/5“ (Diensttage ohne Feiertag; die Kennzahl oben zählt
  Feiertage mit, beide Zahlen sind bewusst nicht dieselbe), große Tageszahl, Rollenstreifen links,
  Abstand zu heute, abweichende Uhrzeit, laufender Monat umrandet, am Handy ein Streifen je Monat
  mit zwei Spalten statt seitlichem Scrollen.
- **Monat:** Tageszahl 16 px fett, „1. APR“ am Monatsersten, heute als blaues Oval mit Pille (am
  Handy nur das Oval), Karte ohne Symbol und ohne Standardzeit, Lücke gestrichelt mit „+“, KW nur als
  Nummer, Agenda mit Datumsblock im Kopf und Karte ohne doppeltes Datum.
- **Einsatzkarte:** `einsatz-karte` nutzt jetzt denselben `app-datumsblock` statt eines eigenen Blocks
  (gleiche Maße, Monat/Tag/Wochentag·Zeit; ohne Beginn ein Block mit „–“). Per Test abgesichert, im
  Browser nicht gesondert geprüft.
- **Offen:** Die Zählung je Rolle im Kennzahlenblock des Jahres bleibt vorerst bestehen.

### Einsatzübersicht: Kalenderfeed statt EFS

- Die Einsatzübersicht liest Dienste und Veranstaltungen aus `GET /api/hiorg/kalender` (zwei
  Abrufe: zwölf Monate voraus, sechs zurück) statt aus den EFS-Aktionen. Neuer Umschalter
  „Alle / Dienste / Veranstaltungen“; die Karte nennt die Art.
- Entfallen im Client: `EfsApiService`, „Einsatzkräfte aus EFS aktualisieren“ im PEP-Editor, die
  Fahrzeugzuordnung aus Einsatzmitteln, `hiorgZeitAlsLokal()`. Bleiben: der Worker-Endpunkt
  `/api/efs/*` samt `HIORGSERVER_EFS_API_TOKEN` (Stilllegung ist Betreibersache) und das
  Qualifikations-Mapping.
- Folgen, die fachlich zu bewerten sind: Der Feed enthält **alle** Dienste des Verbands
  (auch Dienstabende); der Umschalter ist die Gegenmaßnahme, ersetzt aber keine fachliche
  Abgrenzung, was ein „Einsatz“ ist. Neue Einsätze tragen `dienst-<id>`/`termin-<id>`; bestehende
  mit EFS-Id bleiben sichtbar (als gespeicherter Einsatz, ohne Art). Der Feed liefert keinen Ort
  (neue Einsätze haben `ort = null`) und keine Einsatzkräfte.
- Geprüft: Typprüfung, 1542 + 29 Angular-Tests (neu: Gruppierung, Quelle, Art-Filter, Rückfall für
  Einsätze außerhalb des Feeds), Produktionsbuild, Prettier. **Nicht geprüft:** echter Feed (das
  Zeitfenster von `monate` ist nur aus der Worker-Logik abgeleitet), Sichtprüfung im Browser auf
  Desktop und Mobil.

## Laufzettel: 3 bis 6 Streifen je Seite

- Der VB-Editor wählt über eine Umschaltgruppe 3, 4, 5 oder 6 Streifen je A4-Querseite
  (Vorgabe 6, nur Sitzungszustand, `LaufzettelLayoutWahl`). Platzanzeige, „zu voll“, „In zwei
  Laufzettel aufteilen“, Excel-Importhinweise und Druck lesen dieselbe Wahl;
  `laufzettelMasse()` leitet die Zeichen je Zeile aus der Streifenbreite ab.
- Das Limit bleibt 23 Zeilen je Zettel; auf schmalen Streifen belegt ein Eintrag mehr Zeilen. Ab
  fünf Streifen setzt der Druck ein schmales Layout (Fachgruppe unter „AUFTRAG“, kleinere
  Nummer, gestapelte „Durchgeführt“-Zeile, kurzer Seitenfuß).
- Geprüft: Build der Tests (Vitest, alle grün) und PDF-Ausgabe über pdfmake in Node für 3 bis 6
  Streifen (Sicht auf gerenderte Seiten, keine Folgeseite durch Überlauf). **Nicht** geprüft:
  Ausdruck auf Papier und Passung an die Klemmleiste der Wache; die Zeichenzahlen je Zeile sind
  nicht am gedruckten Blatt geeicht. Die Wahl wird nicht mit der VB gespeichert.

- Alle PDF-Ausgaben laufen über den zentralen Dienst `kern/pdf/pdf-ausgabe.ts` (`PdfAusgabe`):
  `drucken()` öffnet direkt den Druckdialog des Browsers (PDF in einem unsichtbaren Rahmen),
  `herunterladen()` speichert die Datei; verweigert der Browser den Druck, wird heruntergeladen
  und das gemeldet. Genutzt von VB-Druck (`VbDruckDienst`, Editor und Vorlagenübersicht, dort
  „Als PDF herunterladen“ im Menü), Einsatzplan (`PdfExportService`, Symbole „Drucken“ und „PDF
  herunterladen“) und den QR-Bögen der Fahrzeuge (`FahrzeugDruckbogenService`: Druckbogen im
  Fahrzeug, Übersichtsbögen in der Verwaltung, beide drucken direkt). Nicht betroffen sind
  Dateien zum Weiterbearbeiten (Ehrungsantrag-PDF, Word-Führerscheinliste, Excel, JSON, CSV).
  Die Einheitstests mocken den Browserdruck; **nicht** geprüft ist der echte Druckdialog in
  Chrome, Firefox, Safari und am Handy (Rahmen-Druck von PDF ist dort unterschiedlich
  zuverlässig).

## Benutzerkürzel der Einsatzkräfte (Vorbereitung für die Avatare im PEP-Editor)

- Das HiOrg-Personal liefert `attributes.kuerzel` jetzt als `kuerzel` mit durch (`leseKuerzel()`
  in `hiorg-personal-felder.ts`: höchstens 20 Zeichen, ohne Steuerzeichen; Unbrauchbares gilt als
  nicht erfasst, ohne die Antwort zu verwerfen). `Einsatzkraft.kuerzel` und
  `PepEinsatzkraft.kuerzel` sind optional, damit gespeicherte PEPs und Dateien gültig bleiben;
  der Worker prüft es mit `PEP_KUERZEL_MAX = 20`. Die Übernahme aus HiOrg
  (`ImportService.mapHiorgPerson()`) setzt es.
- Der Feldname `kuerzel` stammt vom Betreiber und ist **nicht** gegen die offizielle
  Feldbeschreibung oder eine echte API-Antwort belegt; Länge und Schreibweise der echten Werte
  sind unbekannt.
- Der Avatar (`KuerzelAvatar`) zeigt das Kürzel, ohne Kürzel die Namensinitialen. Bereits
  übernommene Einsatzkräfte erhalten ihr Kürzel erst bei erneuter Übernahme aus HiOrg.
- Geprüft: Worker-Typprüfung, `npm test` (Angular und Worker, alle grün), Formatprüfung.

## PEP-Editor: Umbau nach Entwurf B „Posten im Fokus“

- Aufbau: `PostenSchiene` (links, Farbstreifen aus `--abschnitt-*`, Ring mit Besetzungsstand) |
  gewählter Posten (Name, Fahrzeug, Positionen) | `Helferpool` (rechts, Verfügbar/Eingeteilt,
  Suche, Qualifikationsfilter, Hinweis „Passt: …“ bzw. Platz der Eingeteilten) und darüber das
  `BesetzungsBand` (Datumsblock, Stärke, offene Anforderungen; rot, wenn niemand Verfügbares
  passt). Freie Positionen zeigen bis zu drei Vorschläge (`vorschlaege.ts`, nutzt
  `MatchService.matchLevel`, keine neue Qualifikationshierarchie) und teilen per Klick zu.
  Ziehen aus dem Helferpool auf eine Position, Kontextmenüs und Rückgängig bleiben.
- Entfallen sind Akkordeon und einklappbarer Helferpool. Der gewählte Posten ist nur
  Sitzungszustand (Vorgabe: erster Posten, ein neuer Posten wird sofort gewählt).
- Geprüft: `npm test` und Formatprüfung, Build, Sicht im Chromium (Playwright gegen den Build
  mit gemockter API und erfundenen Daten) auf 1440×900, 1024×768 und 390×844 ohne horizontalen
  Seitenüberlauf. **Nicht** geprüft: Ziehen mit der Maus im echten Browser, Bedienung per
  Tastatur und Screenreader, Betrieb gegen den echten Worker. Auf kleinen Bildschirmen bleibt
  der Editor eine Desktop-Darstellung (Hinweis oben, Bereiche scrollen seitlich).
- Das Ziehen auf einen _anderen_ Posten braucht einen Wechsel in der Schiene oder den
  Klick-Vorschlag; ein Ablegen auf einen Posten in der Schiene gibt es nicht.

## EFS-Abgleich der Einsatzübersicht (Personal aus EFS)

- Hintergrund: Der Kalenderfeed liefert kein Personal (die `personal_*`-Felder bleiben bewusst
  draußen); EFS liefert es auch für Termine. Die Übersicht gleicht deshalb jede Karte über den Titel
  mit EFS ab und macht das Ergebnis kenntlich.
- Regel (`gleicheMitEfsAb()`): Treffer = genau eine EFS-Veranstaltung mit gleichem normalisiertem
  Titel (Groß-/Kleinschreibung, Umlaute, Satzzeichen egal), an deren Kalendertagen der Beginn liegt.
  „Bitte prüfen“ = mehrere solche oder nur ähnliche Titel (mindestens die Hälfte gemeinsamer Wörter)
  am selben Tag. Ein gleicher Titel an anderem Tag zählt nicht (Serien). Der Feed kennt keinen Ort,
  er geht nicht ein.
- Oberfläche: Karte mit EFS-Zeile (gefunden / mögliche Treffer / nicht in EFS), Status „EFS
  verbunden“ in der Kopfleiste, Filter „ohne EFS-Treffer“, `EfsTrefferDialog` mit Kandidaten und
  Personalvorschau, beim Anlegen der PEP das EFS-Personal im Helferpool (`mitEfsPersonal()`), im
  Editor „Personal mit EFS abgleichen“ (neu / nicht mehr in EFS / unverändert, übernommen wird nur
  das Neue, nichts wird entfernt).
- Abrufe: eine Liste je Sitzung (Aktualisieren holt sie neu), Personal nur beim Anlegen bzw. auf
  Knopfdruck, ein Aufruf je EFS-Schicht, in der Sitzung gepuffert.
- **Grenzen:** Die Wahl bei mehrdeutigem Treffer wird nicht gespeichert (kein neues Feld am Einsatz,
  keine Migration); der Abgleich im Editor findet den EFS-Einsatz über Titel und Beginn des
  Einsatzes erneut. Eine Personenzuordnung läuft nur über den Namen („Nachname Vorname“), keine
  Id. Einsatzmittel aus EFS werden nicht übernommen. Die echte EFS-Antwort (Felder, Datumsformat,
  Titel zu HiOrg-Einträgen) ist **nicht** geprüft; getestet ist mit erfundenen Antworten.
- Geprüft: Tests (Abgleich, API-Dienst, Quelle, Personalvergleich, Karte, Helferpool, Editor,
  PEP-Anlage), Build, Sicht im Chromium mit gemockter API auf 1440×900. Nicht geprüft: mobile
  Ansicht dieser Zeile, echter EFS-Abruf.

## Abschnittsschild nach der Vorlage „Kistenbezeichnung“

- Das Kennzeichnungsschild je VB-Abschnitt folgt jetzt der Word-Vorlage „Kistenbezeichnung“
  (`.dotx`): **A5 quer, zwei Schilder untereinander auf einem A4-Hochformatblatt**
  (`schild()`/`schildSeiten()` in `einsatz/services/vb-pdf-definition.ts`). Das frühere
  A4-Querschild entfällt. Der Rahmen (Kopfband, Fußband mit Johanniter- und NRW-Logo) ist das Bild der Vorlage (`image1.png`; das Kästchen „Material zur Ausgabe an Laien?“ des zweiten Vorlagenbilds ist bewusst weggelassen), verkleinert in
  `einsatz/services/abschnittsschild-rahmen.ts` (Base64, ~43 KB); alle Texte liegen als pdfmake-Text
  darüber.
- Zuordnung der Vorlagenfelder: _Kistenbezeichnung_ = Abschnittstitel im Kopfband (Schrift nach Länge), _Inhalt_ = alle Laufzettel des Abschnitts als „Nr n · Überschrift · Lager“ (bis 12 einspaltig,
  darüber zweispaltig bis 28, Rest als „… und n weitere“), _Beschriftung_ = Fachgruppe neben „Inhalt:“,
  Fußband links (Platz von „Geräteanhänger NRW 04“) = der **Einsatz** groß und fett, darunter klein der Zeitraum; das Ziel steht oben im Kopfband, „Abschnitt n von m“ entfällt.
  _Gewicht_ bleibt eine
  Zeile zum handschriftlichen Eintragen: die App kennt kein Istgewicht (in der Vorlage ein
  Serienbrieffeld `Gewicht_IST`). Das Verladungsfoto steht rechts, bis 180 × 232 pt.
- Die Vorlagenschrift „Maven Johanniter“ ist nicht eingebunden; das PDF nutzt Roboto.
- Geprüft: Tests (Aufteilung, Lage des zweiten Schilds, Inhaltsliste, Titelschrift), Sicht im
  erzeugten PDF (Seite 1 mit zwei Schildern, kurzer und langer Titel, 5/12/40 Laufzettel). Nicht
  geprüft: Druck auf Papier und Zuschnitt (Ränder 0, die Rahmenlinie liegt direkt am A5-Rand; die
  meisten Drucker lassen 3–5 mm Rand unbedruckt).

## Schild und Laufzettel arbeiten zusammen

- Fachlich (vom Betreiber beschrieben): Das **Schild** ist das Ziel, auf das verladen wird, und bleibt
  dort. Der **Laufzettel** ist ein Aushang: Material im Lager zusammensuchen, beim Schild abliefern.
  Ein Laufzettel hat ein Lager und ein Ziel; mehrere Laufzettel je Lager und je Ziel sind möglich.
- Schild: Liste „Nr n · Überschrift · Lager“ statt bloßer Überschriften (`schildInhaltZeilen()`),
  keine Gruppierung, kein eigener Haken.
- Laufzettel: ein einziger Haken „Erledigt“ statt „Durchgeführt ☐ Ja ☐ nicht möglich“; „Grund“
  heißt jetzt „Bemerkung“. „Auf / In“ nimmt den Abschnitt, wenn „Transport mit“ leer ist
  (`baueLaufzettelStreifen()`, auch bei der Platzberechnung), der Fuß nennt „Schild n von m“.
- Aushang nach Lager sortierbar (`nachLagerSortiert()`, Umschalter im VB-Editor, Vorgabe „Nach
  Lager“, nur Sitzung). LfdNr bleiben unverändert.
- Grenzen: Die Editorwarnung „zu voll“ rechnet weiter mit dem eigenen „Transport mit“, nicht mit dem
  Abschnittsnamen als Ersatz (nur der Druck setzt ihn ein, die Platzberechnung des Drucks nutzt ihn).
  Ein Wechsel der Lager-Schreibweise („Lager nord“ gegenüber „Lager Nord“) sortiert zusammen, die
  Anzeige bleibt wie erfasst. Nicht geprüft: Papierdruck und der Umschalter im Browser.
- Plan und Mocks: Artifact „Schild und Laufzettel“. Zurückgestellt: Inhaltsart „Material
  zusammengezählt“ auf dem Schild und ein Vorschlag im Editor, Laufzettel nach Lager aufzuteilen.
- Nachtrag: Die Fachgruppe (Sanität, Betreuung, TeSi …) ist im **Druck** zurückgebaut, auf Laufzettel
  und Schild. Es zählt die Abschnittsfarbe: Auf dem Laufzettel steht sie nur noch als **Farbband** links
  über die ganze Länge (Balken an der Überschrift und Farbpunkt am Klemmrand entfallen; der Abschnittsname
  bleibt am Klemmrand als Text), auf dem Schild als Rahmen ums Foto.
  Das Feld `fachgruppe` in Datenmodell, Worker und Editor bleibt unverändert; ob es dort ebenfalls
  ausgeblendet wird, ist offen. Zwischen den beiden Schildern eines Blatts verläuft eine gestrichelte
  Schnittlinie (zwischen den Laufzettelstreifen gab es sie schon).
- Nachtrag Schild: Die Abschnittsfarbe steht dort als **Rahmen ums Verladungsfoto** (5 pt), der Balken
  im Kopfband entfällt. Ohne Foto bleibt ein leerer Rahmen in derselben Größe des Fotofelds. Der Rahmen
  liegt eng am Bild: Breite und Höhe liest `jpeg-masse.ts` aus dem JPEG (Start-of-Frame), bei
  unlesbaren Maßen gilt das ganze Feld. Auf dem Laufzettel ist das Farbband der einzige
  Farbhinweis.

## VB-Editor: Fachgruppe raus, Lager mit Vorschlägen, „Lager → Ziel“

- **Fachgruppe ausgeblendet** (Karte, Abschnittskopf, Abschnittsdialog samt „Auf alle Laufzettel
  übertragen“, Bearbeitung, Vorlagenansicht). Die Daten bleiben unverändert: das Feld `fachgruppe` an
  Abschnitt und Laufzettel, der Worker und `fachgruppeAufLaufzettelUebertragen()` im Store bestehen
  weiter, der Abschnittsdialog reicht den vorhandenen Wert unverändert durch. Die Methode ist
  derzeit von der Oberfläche aus nicht erreichbar. Entscheidung offen, ob das Feld ganz entfällt.
- **Lager mit Vorschlägen:** `Von (Lagerort)` ist ein `mat-autocomplete` über den schon erfassten
  Lagern (`lagerVorschlaege()` in `einsatz/services/lager.ts`, je Vergleichsform einmal, alphabetisch).
  Freie Eingabe bleibt möglich. `lagerSchluessel()` ist dieselbe Vergleichsform wie beim Sortieren des
  Aushangs.
- **Karte „Lager → Ziel“:** Das Ziel ist „Auf / In“, sonst der Abschnitt (dann grau und kursiv);
  fehlt das Lager, steht „Kein Lager“ in Warnfarbe. In der Bearbeitung nennt ein Hinweis unter
  „Auf / In“ den Abschnitt als Ersatz.
- Geprüft: Tests (Karte, Bearbeitung, Dialog, `lager.ts`), Build, Sicht im Chromium mit gemockter API
  an einer neuen Vorlage auf 1300 und 400 px Breite (Lager anlegen, Vorschlag wählen, Karte). Nicht
  geprüft: der Abschnittsdialog im Browser, ein echter Einsatz mit gespeicherten Daten.

## Packeinheiten, Stufe 1: Lager und Artikel

- Umgesetzt wie in `docs/konzept-packeinheiten.md`, Abschnitt 7, Stufe 1: Migration
  `0023_lager_artikel.sql`, Worker-Module für Lager und Artikel (Endpunkte in der Tabelle der
  `CLAUDE.md`), Frontend-Schicht (Modell, Prüffunktionen, Storage-Vertrag mit API- und
  In-Memory-Adapter, Store), Seite `/verwaltung/einsatz-stammdaten` mit den Reitern „Lager“ und
  „Artikel“ und die Karte in der Verwaltung.
- Entscheidungen: Lager und Artikel tragen je Zeile eine Version (wie der Preiskatalog). Die
  Reihenfolge der Lager setzt ein eigener Aufruf ohne Version (`PUT …/lager/reihenfolge`) in **einem**
  `db.batch()` und schreibt nur geänderte Zeilen; weicht die Menge der Lager ab, antwortet er mit 412.
  Der Store prüft doppelte Namen, volle Listen und das Löschen eines genutzten Lagers vorab, damit kein
  Schreibzugriff ohne Aussicht auf Erfolg entsteht; verbindlich bleibt der Worker (und die Indizes).
- Geprüft: Worker-Tests (Prüfung, Vorbedingungen, Konflikte, Namenskollision, Löschschutz, Grenzen,
  Reihenfolge mit einem Batch, Großbuchstaben im Pfad; 904 Tests insgesamt), die Migration gegen echtes
  SQLite (Eindeutigkeit, Fremdschlüssel, Löschsperre), Frontend-Tests für Adapter, Store, beide
  Komponenten und die Seite, Build, Sicht im Chromium mit zustandsbehafteter API-Attrappe auf 1300
  und 400 px (anlegen, Pfeil, Heimatlager, Löschsperre, Löschen mit Rückfrage).
- **Nicht geprüft:** der echte Worker mit D1 (Migration am 10.11.2026 eingespielt, aber noch kein Zugriff durch den deployten Worker, siehe
  `docs/einrichtung.md`), Ziehen mit der Maus (nur die Pfeile im Browser bedient), eine Liste mit
  Hunderten Artikeln im Browser. Mobil scrollt die Artikeltabelle innerhalb ihres Rahmens
  waagerecht; sie bleibt eine Desktop-Darstellung.
- Noch nicht umgesetzt aus Stufe 1: Das Lager im VB-Editor schlägt weiter nur die schon in der
  Vorbereitung genutzten Lager vor; die Stammdaten-Lager fließen dort noch nicht ein.
- Hinweis: `planning-list.spec.ts` hat zwei zeitabhängige Fälle („in 7 Tagen“, „in 30 Tagen“), die
  abends fehlschlagen. Sie fielen auch ohne die Änderungen dieser Stufe durch und sind nicht Teil davon.

## Packeinheiten, Stufe 2: Kisten

- Entscheidungen des Betreibers zu den früher offenen Fragen sind in `docs/konzept-packeinheiten.md`,
  Abschnitt 9, festgehalten (alle wie vorgeschlagen). Stufe 2 ist umgesetzt wie in Abschnitt 7 beschrieben.
- Neu: Migration `0024_kisten.sql`, Worker `einsatzplanung-kisten.ts` (Endpunkte in der Tabelle der
  `CLAUDE.md`), Löschschutz für Artikel in Kisten und Lager mit Kisten, Frontend-Schicht (Modell,
  Prüfung, Storage-Erweiterung, Store), Reiter „Kisten“ in der Stammdatenseite, Kistenschild und Kistenzettel
  als PDF (`kisten-pdf-definition.ts`, `KistenDruckDienst`). Aus `vb-pdf-definition.ts` sind
  `laufzettelAbschnitt()` und `schnittlinie()` herausgelöst und werden von beiden Drucken genutzt.
- Entscheidungen: Eine Kiste wird mit „Speichern“ in einem Schreibvorgang gesichert (Free-Tier: nie je
  Zeile). Gedruckt wird der gespeicherte Stand; bei ungespeicherten Änderungen ist „Drucken“ gesperrt.
  Der Artikel einer Kistenzeile wird aus einer Auswahlliste gewählt (Tippen springt zum Eintrag); bei
  mehreren hundert Artikeln wäre eine Suche im Auswahlfeld besser, das ist noch nicht gebaut.
- Geprüft: Worker-Tests (935 insgesamt: Prüfung des Inhalts, Mengen, Verweise, Namen, Konflikte, Grenzen,
  Löschschutz in beide Richtungen), die Migration gegen echtes SQLite (Eindeutigkeit, Fremdschlüssel,
  `LIKE`-Suche), Frontend-Tests für Adapter, Store, `KisteListe`, `KisteEditor`, Seite und beide PDF-
  Definitionen, Build, Sicht im Chromium mit zustandsbehafteter Attrappe (Kiste anlegen, Artikel und Menge
  erfassen, speichern, Wechsel mit ungespeicherten Änderungen, Druckmenü) und echte PDFs: Kistenschild mit
  4 und mit 40 Positionen, Kistenzettel mit Fortsetzungsstreifen.
- **Nicht geprüft:** der echte Worker mit D1 (Migrationen `0023` und `0024` am 10.11.2026 eingespielt, Worker mit den Endpunkten noch nicht deployt), ein Papierdruck
  und der Zuschnitt der Schilder, die Kistenseite am Handy (Tabelle scrollt waagerecht in ihrem Rahmen, sie
  bleibt eine Desktop-Darstellung).
- Hinweis: Die zwei zeitabhängigen Tests in `planning-list.spec.ts` schlagen weiter abends fehl (siehe
  oben), unabhängig von dieser Stufe.

## Packeinheiten, Stufe 3: Aufbau

- Mock des Aufbau-Editors vom Betreiber abgenommen („Passt“). Umgesetzt sind Worker, Frontend, Editor,
  Vorlagenliste und Druck. **Noch offen:** Abbau von VB-Editor und -Endpunkten (Konzept Abschnitt 7), weil
  die Einsatzübersicht, die Vorlagenverwaltung und die Einsatzliste noch auf der VB aufbauen; das ist ein
  eigener, größerer Schritt und braucht zuerst die Abnahme des Aufbaus im Betrieb.
- **Worker:** Migration `0025_aufbau.sql` (`aufbauten`, `aufbau_vorlagen`), `einsatzplanung-aufbauten.ts`,
  `-aufbau-vorlagen.ts`, `-aufbau-pruefung.ts`, `-aufbau-verweise.ts`, Endpunkte in der Tabelle der
  `CLAUDE.md`, Löschschutz für Artikel und Lager, auf die ein Aufbau verweist.
- **Frontend:** `models/aufbau.model.ts`, `services/aufbau-pruefung.ts` (Serverantworten),
  `aufbau-bearbeiten.ts` (reine Änderungen), `aufbau-zettel.ts` (`leiteZettelAb()`, `sortiereAushang()`),
  `aufbau-abgleich.ts` (`pruefeAufbau()`, `kisteWeichtAb()`), `aufbau-editor-store.service.ts` (Entwurf,
  Rückgängig, Speichern mit Version), `AufbauVorlagenStoreService`, Adapter `ApiAufbauStorage` und
  `ApiAufbauVorlagenStorage`. Bausteine `AufbauBaum`, `EinheitDetail`, `ZettelVorschau` (später entfernt, siehe Nachtrag),
  `AufbauVorlagenReiter`; Seite `AufbauEditor` unter `einsatz/:id/aufbau` und `aufbau-vorlagen/:id`
  (mit `verlassenGuard`). Einstieg: dritte Kachel „Aufbau“ der Einsatzkarte, Reiter „Aufbau“ in
  _Verwaltung → Einsatz-Vorlagen_.
- **Druck:** `aufbau-druck.ts` bringt die abgeleiteten Zettel in die Form der VB (`aufbauAlsVbInhalt()`: je
  oberste Einheit ein Abschnitt mit Farbe und Foto, je Zettel ein Laufzettel, ein Lagertrenner ist eine
  Hinweiszeile „!“) und nutzt den vorhandenen, geprüften Druck (Anweisungsseite, Streifen mit
  Fortsetzungsstreifen, Schilder). Der Dateiname beginnt deshalb noch mit „VB“.
- Abweichungen vom Konzept: Ein Kisteneintrag trägt zusätzlich `name` und `lagerId` (Momentaufnahme); ein
  Wagen ist in das Fahrzeug eingebettet; die Einsatzkarte zeigt für den Aufbau keine Kennzahlen, weil die
  Einsatzliste sie noch nicht liefert (die Seite fragt selbst, ob es einen Aufbau gibt).
- **Bekannte Grenzen:** Die Anweisung je Einheit (`anweisung`) und die Bemerkung werden gespeichert, aber
  noch nicht gedruckt. Kistenschilder und Kistenzettel aus dem Aufbau (mit Zielfarbe und Einsatz) gibt es
  noch nicht; der Druck der Kisten läuft weiter über die Stammdaten. Das Schild einer Einheit listet ihre
  Zettel („Nr · Überschrift · Lager“), nicht den Soll-Inhalt. Phase („zuerst“/„zum Schluss“) lässt sich im
  Modell, aber noch nicht in der Oberfläche setzen. Das Zettelraster zählt eine Zeile je Eintrag; der
  Druck bricht lange Texte um und gibt bei Bedarf Fortsetzungsstreifen aus, die Platzanzeige im Editor kennt
  den Umbruch nicht.
- **Geprüft:** Worker 957 Tests (22 neu), Migration gegen echtes SQLite, Frontend `src/app/einsatz` 791 Tests
  (u. a. `aufbau-zettel`, `aufbau-abgleich`, `aufbau-bearbeiten`, `aufbau-pruefung`, Store, Seite, Bausteine,
  Druckadapter), `npm run build`, Sicht im Chromium mit API-Attrappe auf 1300 und 400 px (leer beginnen,
  Fahrzeug, Wagen im Fahrzeug, Kiste und Artikel, Speichern; kein waagerechtes Scrollen) und ein echtes PDF
  (zwei Streifen, Schild mit Farbrahmen).
- **Nicht geprüft:** der echte Worker mit D1. Die Migration `0025` ist am 10.11.2026 eingespielt, der Worker
  danach per Merge automatisch deployt; ein Test gegen den laufenden Betrieb steht aus. Papierdruck und Zuschnitt;
  Foto im Schild mit echtem Bild; Handy-Nutzung der Bearbeitung (die Tabelle scrollt im Rahmen).

### Nachtrag: Aufbau ohne Stammdaten, Kisteninhalt, Kistenschilder und -zettel

Auf Wunsch des Betreibers ist der Aufbau von Lager- und Artikelfeature getrennt vollständig in der Maske
erstellbar (vier aufeinanderfolgende Änderungen, Branch `claude/great-bell-h981ji`):

- **Freie Artikel und freie Kisten:** neuer Eintrag `art: 'frei'` (Name, Einheit, Menge, Bemerkung, Phase) und
  eine Kiste ohne Stammdaten-Kiste. Worker (`pruefeEintrag()`) und Frontend (`istEintrag()`) prüfen sie streng;
  Zettel führt sie unter „Weitere Artikel“.
- **Kisteninhalt in der Maske:** „Inhalt bearbeiten“ je Kiste im `EinheitDetail`; Positionen sind
  Katalogartikel oder frei (`artikelId: null` mit Name und Einheit). Bereits gespeicherte Aufbauten bleiben
  gültig (Katalogposition unverändert in drei Feldern). Doppelte Katalogartikel in einer Kiste addieren die
  Menge, freie Positionen dürfen doppelt vorkommen.
- **Kistenschilder und Kistenzettel aus dem Aufbau:** Menü „Weitere Aktionen“, ein Exemplar je physischer
  Kiste (`anzahl`), Inhalt aus der Momentaufnahme, Rahmen beziehungsweise Farbband in der Zielfarbe, „Auf / In“
  beim Zettel die Zieleinheit. Neue Dateien `aufbau-kistenschilder.ts` (mit Test); `kisten-pdf-definition.ts`
  wurde in wiederverwendbare Bausteine zerlegt, der Druck der Stammdaten-Kisten bleibt unverändert.
- **Zettelvorschau entfernt:** Auf Wunsch des Betreibers („nicht hilfreich“) zeigt der Aufbau-Editor die
  Zettelvorschau nicht mehr; der Baustein `ZettelVorschau` ist gelöscht. Prüfung, Reihenfolge am Aushang und
  Anweisungen stehen unverändert unter der Packliste; die Zettel entstehen weiter über `leiteZettelAb()` für
  Aushang, Prüfung und Druck.
- **Druck „Drucken“ erweitert:** Packzettel je physischer Kiste (Abschnitt „Packzettel“) und ein Aushang je
  Fahrzeug und je Wagen (auch Wagen im Fahrzeug) mit Soll-Inhalt statt der Zettelliste. **Packliste als Baum bis
  zur Kistenebene**, **Prüfung in einklappbarer Seitenleiste**. Im Browser mit Attrappen-Server und einem echten
  PDF (Fahrzeug mit Kiste, Wagen mit Kiste: zwei Packzettel, zwei Aushänge) geprüft; Desktop und 400 px ohne
  waagerechtes Scrollen. Nicht geprüft: Papierdruck, sehr volle Aushänge (mehr als 28 Zeilen enden mit
  „… und n weitere“, nur im Unit-Test von `schildSpalten()` nicht eigens abgesichert), Kistenzettel mit
  Fortsetzungsstreifen.
- **Quelllager für freie Artikel:** `lagerId` am freien Artikel (Worker und Frontend, nullbar, geprüft gegen die Lager,
  Löschschutz für das Lager), Auswahl beim Anlegen und in der Tabelle (auch für Kisten), Zettelgruppe nach Lager, Fehler
  „ohne Quelllager“ in der Prüfung, Übernahme in den Katalog nimmt es als Heimatlager. Die frühere Gruppe „Weitere
  Artikel“ entfällt. Im Browser geprüft (Anlegen, Zuweisen, Hinweis verschwindet, Speichern). Alte Stände ohne `lagerId`
  gibt es nicht (Änderung noch nicht gemergt).
- **UI-Review, Nachbesserung:** Packliste per Tastatur bedienbar (Alt+Pfeile, Fokus bleibt, im Browser geprüft), Ziehen per
  Touch mit echten Touch-Ereignissen (Chromium-CDP) geprüft, Kistenname als `mat-form-field`, „Neue Position“ mit Name
  über die volle Breite. Offen: Touch am echten Gerät und mit Screenreader, die Snackbar über dem Inhalt (Material-Verhalten).
- **UI-Review des Aufbau-Editors** (Desktop 1300 px, Handy 400 px, mit Fahrzeug, Wagen in anderer Farbe, Kisten mit und ohne
  Inhalt, offener Seitenleiste): kein waagerechtes Scrollen, Tokens statt Literalen, Meldungen nur über den
  `MeldungsDienst`. Behoben: Seitenleiste steht am Handy oben statt unten, Fokusrahmen an Mengen- und Kistennamenfeldern.
  Offen: Ziehen per Tastatur und Touch (nicht geprüft), die Eingabezeile „Neue Position“ bricht in schmaler Spalte
  auf zwei Zeilen um.
- **Packzettel ohne Soll-Inhalt:** Eine Kiste ohne Inhalt druckt „Kein Soll-Inhalt hinterlegt“ (Hinweiszeile), der Editor
  markiert sie („ohne Inhalt“) und die Prüfung meldet sie als Fehler. Im PDF geprüft. Offen bleibt, ob der Inhalt einer
  Kiste mit Stammdatenbezug automatisch aus den Stammdaten kommen soll, wenn die Momentaufnahme leer ist (heute nicht).
- **Laufende Nummern im Hauptdruck:** Die Packzettel setzen die Nummern der Laufzettel fort (Laufzettel 1–2, Packzettel
  3–4, „Nr. n/4“ in beiden Abschnitten); vorher begannen beide bei 1. Im PDF geprüft.
- **Farbcodierung je Wagen:** Farbe und Foto lassen sich für jede Einheit setzen, auch für einen Wagen im Fahrzeug
  (zuvor erbte er die Fahrzeugfarbe). Laufzettel, Packzettel, Aushang und Kistenschild tragen die eigene Farbe; im
  Browser und im PDF geprüft (Wagen magenta, Fahrzeug orange, Kistenschild magenta). **Hinweis:** bereits gespeicherte
  Wagen im Fahrzeug haben irgendeine früher vergebene Farbe, die bisher nicht sichtbar war und jetzt gedruckt wird.
- **Hauptdruck vollständig:** Anweisungen, Laufzettel je Fahrzeug und Wagen, Packzettel je Kiste, Aushang je Fahrzeug
  und Wagen, zuletzt Kistenschilder je Kiste (ein PDF, im Browser mit Fahrzeug, Wagen und zwei Kisten geprüft: vier
  Seiten in dieser Reihenfolge).
- **Drag and drop, Nachtrag:** freier Wagen per seitlichem Ziehen in ein Fahrzeug einrücken und wieder herausnehmen;
  im Browser alle vier Gesten (Wagen ein/aus, Kiste ins Fahrzeug, Kiste in den Wagen) mit der Maus geprüft.
- **Drag and drop in der Packliste:** Kisten zwischen Fahrzeug und Wagen, Wagen zwischen Fahrzeugen, Fahrzeuge und
  freie Wagen umsortieren (`verschiebeImBaum()` mit Unit-Tests, Komponententest für das Ablegen). Im Browser mit Maus
  am Griff geprüft (Kiste vom Fahrzeug in den Wagen, Speichern). **Nicht geprüft:** Ziehen per Touch am echten
  Gerät, Tastaturbedienung (gibt es nicht), Ziehen eines ganzen Fahrzeugs im Browser (nur Unit-Test; die Vorschau
  zeigt nur die Zeile, nicht den Inhalt).
- **Übernahme in den Katalog:** Knopf „In den Artikelkatalog übernehmen“ an freien Artikeln und freien
  Kistenpositionen (Anlegen mit Rückfrage oder Verknüpfen mit gleichnamigem Katalogartikel). Im Browser mit
  Attrappen-Server geprüft (Anlegen, Verknüpfen, gespeicherter JSON); freie Kistenposition nur im Unit-Test. Der
  Katalog wird sofort geschrieben, der Aufbau erst beim Speichern.
- Damit ist die oben genannte Grenze „Kistenschilder und Kistenzettel aus dem Aufbau gibt es noch nicht“
  aufgehoben; ein Eintrag der Anweisung je Einheit im Druck fehlt weiterhin.
- **Geprüft:** `npm test` (Frontend 209 Dateien, 1709 Tests), `npm run worker:test` (942 Tests), `npm run build`,
  `npm run worker:check`, Prettier für die geänderten Dateien. **Sicht im Chromium** gegen den gebauten
  Stand mit einem Attrappen-Server (statische App plus Test-API, außerhalb des Repositories) auf 1300 und
  400 px: Fahrzeug anlegen, freien Artikel und freie Kiste anlegen, „Inhalt bearbeiten“ mit zwei freien
  Positionen und einem Katalogartikel, Kiste aus Stammdaten, Speichern (gespeicherter JSON enthält `frei`,
  `kisteId: null` und `artikelId: null` wie vorgesehen), kein waagerechtes Scrollen am Handy, aufgeklappte
  Kiste ohne zusätzlichen Überlauf der Tabelle. **Echte PDFs** beider Druckarten (Download, mit pdftoppm
  gerendert): Kistenschild mit Zielfarbrahmen, Inhaltsliste und Heimatlager (leer als „–“ bei freier Kiste),
  Kistenzettel mit Zieleinheit bei „Auf / In“, Farbband, „<Kiste> packen“ und Positionen.
- **Nicht geprüft:** der echte Worker mit D1 (die Attrappe prüft keine Verträge), Papierdruck und Zuschnitt,
  der Druckdialog des Browsers (headless fällt auf den Download zurück), ein Wagen im Fahrzeug im Zettel
  (nur im Unit-Test), Bedienung per Touch am echten Gerät. `format:check` meldet `aufbau.model.ts`; das war
  schon vor diesen Änderungen so.

## Vorbereitung (VB) entfernt

- Auf Entscheidung des Betreibers ist die VB vollständig zurückgenommen: Worker-Endpunkte `…/vb` und
  `…/vb-vorlagen` samt Prüfung und Tests, VB-Editor, Laufzettel-/Abschnitts-Komponenten, VB-Vorlagen-Reiter,
  Excel-Import der Packliste, Abgleich mit der Vorlage und die VB-Kachel der Einsatzkarte. Die alten Adressen
  `einsatz/:id/vb` und `vb-vorlagen/:id` leiten auf Aufbau beziehungsweise Vorlagenverwaltung um.
- Die Einsatzliste liefert statt `vb` jetzt `aufbau` (`einheiten`, `kisten`, `positionen`); die Kachel „Aufbau“
  zeigt sie, der Filter heißt „Aufbau fehlt“. `ApiAufbauStorage` verwirft beim Schreiben die gepufferte Liste.
- Die Druckkette bleibt, ist aber umbenannt: `Vb…` → `Druck…`/`Zettel…` (`druck.model.ts`,
  `zettel-druck.ts`, `zettel-pdf-definition.ts`, `ZettelDruckDienst`). PDF-Dateien heißen „Aufbau <Titel> <Datum>.pdf“.
- `vb-pruefung.ts` ist zu `einsatz-pruefung.ts` geworden (gemeinsame Prüfprimitive, Einsatz, Kennzahlen).
- Die Tabellen `vorbereitungen` und `vb_vorlagen` samt Startvorlage bleiben ungenutzt in der Datenbank (keine
  Migration zum Löschen); Bestandsdaten wurden nicht übernommen.
- Geprüft: Worker 941 Tests (neu: die alten VB-Pfade antworten mit JSON-404), Frontend 1704 Tests, Build,
  `worker:check`, Prettier. **Nicht geprüft:** der Betrieb gegen die echte Datenbank nach dem Deployment;
  Browser-Sichtprüfung der Einsatzübersicht mit der neuen Kachel steht aus.

## Plätze je Lager

Ein Lager führt eine feste Liste von Plätzen (`lager.plaetze`, Migration `0026_lager_plaetze.sql`); Artikel, Kisten und
Aufbau-Einträge können einen Platz ihres Lagers wählen (`platz_id` beziehungsweise `platzId`). Der Worker prüft, dass der
Platz zum Lager gehört, und sperrt das Entfernen eines verwendeten Platzes. Zettel ordnen Zeilen nach Platz und nennen ihn.

Ausgeführte Prüfungen: `npm run worker:check`, `npm run worker:test` (950 Tests, darunter neue für Plätze an Lager, Artikel,
Kiste und Aufbau), `npx ng test --no-watch` (1746 Tests). **Nicht ausgeführt:** Sichtprüfung im Browser auf Desktop und Mobil
(Lagerliste mit Plätzen, Platzauswahl in Artikeltabelle, Kisteneditor und Aufbau) und das Einspielen der Migration `0026`
gegen eine echte D1-Datenbank. Die Migration muss vor dem Deployment des Workers eingespielt sein, weil der Worker die neuen
Spalten liest und schreibt.

## Packlisten-Import

Einmalige Übernahme einer Excel-Packliste als Aufbau-Vorlage (`/verwaltung/packliste-import`). Die Zuordnung nach „Transport mit“ ist
gegen eine echte Packliste des Betreibers durchgespielt (2 Fahrzeuge, 5 Wagen, 9 Kisten, 36 lose Artikel, 26 Kistenpositionen, nach
Korrektur dreier Tippfehler ohne Warnung), die Tests arbeiten mit erfundenen Zeilen. Ausgeführte Prüfungen: `npx ng test --no-watch`
(1759 Tests, darunter Plan, Aufbau-Inhalt gegen `istAufbauInhalt()`, Store-Methode und die Seite mit ersetztem Dateileser).
**Nicht ausgeführt:** die Seite im Browser mit einer echten Excel-Datei (der Dateileser `lesePackliste()` ist nur über den Dienst
ersetzt getestet), das Anlegen gegen den echten Worker und die Sichtprüfung auf Desktop und Mobil.

## Fahrzeugakte, Vorgänge, Schadensmeldung und Postfach

Umgesetzt nach `docs/konzept-vorgaenge.md` in acht Arbeitspaketen: Fahrzeugakte mit Reitern und Ampelchips (V1), hinterlegte
Unterschrift im Benutzerkonto (V2), Vorgang „Fahrzeug/Material defekt“ mit sechs Stufen und Schadens- und Verlustmeldung
(V3), Unterschriftsanfragen über den Aufgabenbereich (V4), Befüllung des PDF-Formulars Anlage 5 im Browser (V5), Mailversand
und Einreichen (V6), Postfach mit Mailempfang, Fahrzeugadressen und Zuordnung von Angeboten (V7).

Ausgeführte Prüfungen: Worker-Tests (1042, darunter echte Migrationen gegen SQLite über `worker/tests/sqlite-d1.ts`),
Frontend-Tests (1908), Produktionsbuild, Prettier, `tsc` für App, Spec und Worker. Das Befüllen wurde mit dem echten Formular
Anlage 5 erzeugt und das Ergebnis als Bild geprüft (einschließlich Beiblatt).

Abweichungen vom Konzept: kein Endpunkt `GET /api/fahrzeuge/<id>/vorgaenge` (die Liste kommt über `GET /api/vorgaenge`, der
Reiter filtert); die Adressen je Fahrzeug liegen in `postfach_adressen` mit Kürzel; die Notiz zu einem Angebot hat höchstens
2000 statt 5000 Zeichen; die Beiblatt-Schwelle (550 Zeichen Sachverhalt) ist geschätzt.

**Nicht ausgeführt / offen:** R2 ist aktiviert, der private Bucket `stationwizard-vorgaenge` angelegt und das Binding in `wrangler.toml` aktiv (noch nicht deployt, Zugriff aus dem Worker nicht live erprobt); Email Routing
und der Catch-all sind nicht eingerichtet (nichts in Cloudflare geändert, nur lesend geprüft); der `email()`-Handler und seine
CPU-Zeit im Free-Tarif sind nicht gegen echte Mails gemessen; der Versand mit PDF-Anhang über Resend ist nicht live erprobt;
die Migrationen 0027 bis 0030 sind am 2026-11-24 über die D1-API in beide Datenbanken eingespielt und in `d1_migrations` eingetragen (Kommentarzeilen weggelassen, sonst unverändert); Sichtprüfung im Browser auf Desktop und
Mobil steht aus; die serverseitige Durchsetzung der Rollen bleibt bei „Rechte vorerst alle, Rollen später“, soweit nicht in
`rollen.ts` geregelt.

## Postfachadressen aus Kennzeichen und Funkrufname

Je Fahrzeug gibt es zwei Adressen, abgeleitet statt gespeichert (`leiteAdressenAb()`): Kennzeichen (`NRW 8-2082` → `nrw-8-2082@`) und Funkrufname
ohne führende „72“ beziehungsweise „JUH BI 72“ (`72 GW-TECH 01` → `gw-tech-01@`); Umlaute werden aufgelöst. Ungültige, reservierte und
mehreren Fahrzeugen zustehende Adressen entfallen. Der Eingang schlägt die Adresse bei jeder Mail gegen die Fahrzeugliste nach (eine
Abfrage, rund 25 Zeilen); `PUT /api/postfach/adressen/<UUID>` und die gespeicherten Kürzel entfallen, die Tabelle `postfach_adressen`
bleibt ungenutzt bestehen (keine Migration). Die alten Kürzel (`gw-technik@` usw.) gelten nicht mehr, Mails dorthin landen im
Sammelpostfach. Systemkonfiguration → Vorgänge lädt alle Adressen (mit Sammelpostfach) als Outlook-CSV oder vCard herunter.

Geprüft: Worker-Tests, Frontend-Tests (1912), `tsc`, Prettier. **Nicht geprüft:** der Kontaktimport in echtem Outlook, eine Testmail an die
neuen Adressen, Sichtprüfung im Browser.

## Kalender: Jahresansicht „Alle Termine“

Die Jahresansicht hat einen Umschalter „Montage | Alle Termine“ (`jahresUmfang`, Standard „Alle Termine“, nur Sitzung). „Montage“ ist der bisherige
Jahresüberblick der Diensttage unverändert (inklusive Ideen per Drag & Drop). „Alle Termine“ ist das neue Jahresraster
(`components/jahresraster/`, `services/jahresraster.ts`): zwölf Monate nebeneinander, 31 Tage untereinander, je Tag bis zu zwei Einträge, der
Rest im Tooltip. Gezeigt werden Plantermine mit Kategoriepunkt, Lücken, HiOrg-Dienste, HiOrg-Veranstaltungen und Feiertage; ein HiOrg-Eintrag mit
exakt gleichem Namen wie ein Plantermin erscheint nicht doppelt, eine Namensabweichung bleibt markiert. Mehrtägige Einträge stehen an jedem Tag
(Folgetage „↳“). Filterchips blenden Arten ein und aus (Sitzungszustand). Neu: `--hiorg-veranstaltung-*` in `tokens.less`.

Der HiOrg-Feed schaut je Abruf nur von heute aus in eine Richtung. `HiorgKalenderService.ladeJahr()` ruft deshalb für das laufende Jahr zwei
Fenster ab (bis Dezember und bis Januar), für künftige beziehungsweise vergangene Jahre eines, und führt sie über den Schlüssel zusammen.

Geprüft: neue Specs (Berechnung, Komponente, Jahresabruf), 314 Angular-Tests im Bereich Ausbildung grün, `ng build`, Prettier; Sichtprüfung in
Headless-Chromium auf Desktop und Mobil mit gestubbten API-Antworten (Testdaten aus `public/testdaten/`). **Nicht geprüft:** echter HiOrg-Feed,
Verhalten mit sehr vielen Einträgen je Tag. Eine Markierung „Überschneidung mit Dienstabend“ aus dem Mockup ist bewusst nicht umgesetzt.

### Jahresplan-Druck (PDF)

Im Jahresraster „Alle Termine“ gibt es einen Druckknopf (Menü: Drucken, Als PDF herunterladen). Das PDF folgt der Word-Vorlage
„Interne Information, Blattvorlage quer, einspaltig“: A4 quer, Ränder 15 / 14,5 / 22 / 32,5 mm, Johanniter-Logo fest oben rechts auf jeder Seite,
Headline in Dunkelblau, Subheadline in Rot, Fußzeile „Seite / Aus Liebe zum Leben“. Ein Monat je Seite, die Tage in zwei Hälften; ein Tag mit Eintrag
bekommt zwei Zeilen je Eintrag (längere Titel werden mit „…“ gekürzt), ein leerer Tag eine; passt ein Monat nicht, sinkt die Schrift stufenweise
(bis 6,5 pt) statt eine zweite Seite zu beginnen. Gedruckt wird immer alles, unabhängig vom Filter am Bildschirm; keine Quellenangabe, keine
Farbpunkte. Code: `services/jahresplan-druck-modell.ts`, `jahresplan-pdf-definition.ts`, `jahresplan-druck.service.ts`;
Schrift und Logo in `kern/pdf/pdf-ci-assets.ts`.

Schrift: **Maven Pro** (Regular, Medium, Bold) aus `@expo-google-fonts/maven-pro` 0.4.1 (SIL Open Font License, Lizenz neben den Dateien in
`public/schriften/maven-pro/`), geladen erst beim ersten Export. Die in der Vorlage genannte „Maven Johanniter“ liegt nicht vor; Maven Pro hat
keine Kursivschnitte (Feiertage deshalb grau statt kursiv). Das Logo (`public/pdf/johanniter-logo.svg`) ist aus der EMF-Grafik der Vorlage
abgeleitet und bereinigt (ohne Klippfade, sonst zeichnet pdfmake nichts).

Geprüft: Specs (Seitenmodell, Kürzung, Schriftanpassung, Definition), Build; PDF mit erfundenen Daten in Node gerendert und angesehen (12 Seiten,
Logo und Schrift eingebettet). **Nicht geprüft:** der Druckdialog im Browser, Ausdruck auf Papier, Darstellung mit echten HiOrg-Daten,
Textumbruch bei sehr langen Titeln (Zeilenbreite ist geschätzt, nicht gemessen).

### Typographie: Maven Pro für die ganze App

Die Anwendung setzt Maven Pro (400, 500, 600, 700) statt Roboto: `@fontsource/maven-pro` 5.3.0 (SIL Open Font License, selbst ausgeliefert, kein
Fremdabruf) in `styles.less`, Familie als Token `--font-familie` in `tokens.less`, Material-Typografie über die Familien- und Gewichtsangaben in
`theme.scss`. `@fontsource/roboto` ist entfernt. Dieselbe Familie nutzt der Jahresplan-PDF-Export (TTF unter `public/schriften/maven-pro/`).
Ausgenommen: die öffentlichen Erfassungsseiten (`oeffentlich/`) behalten die Systemschrift, weil ihre Dateiliste am Zugangsschutz fest
vorgegeben ist; die älteren PDFs (Aufbau, Fahrzeugbogen) nutzen weiter die pdfmake-Standardschrift; die Unterschriftsschriften bleiben.
Geprüft: Build, Specs, Chromium (Schrift geladen, Kalender-Jahresraster auf Desktop und Mobil). **Nicht geprüft:** alle übrigen Seiten einzeln
auf Umbrüche (Maven Pro ist etwas breiter als Roboto).

### Erkenntnisse aus Coffeediary: Zahlenfelder, Ladefehler, doppeltes Speichern

Das Frontend-Review der Schwester-App Coffeediary wurde gegen Stationwizard geprüft. Übernommen ist, was hier ebenfalls zutraf:

- **Dezimalkomma:** In `type="number"` verschluckt Chromium das Komma (nachgemessen: „12,50“ → 1250, „7,5“ → 75), „84.500“ las die App als
  84,5. Preise, Pauschalen, Stunden und Anzahl im Angebotswesen, Mengen in Kisten und alle Kilometerstände (auch die öffentliche Meldeseite)
  nutzen jetzt Textfelder mit deutscher Schreibweise (`kern/zahlfeld/`). Unverändert `type="number"`: Jahreszahlen, Vorlauf in Tagen,
  Ampelmonate, Stückzahlen in Prüfvorlagen und Checks.
- **Ladefehler:** Freigaben (Kilometer, Checks), offene Aufgaben, Angebote, Preiskatalog, Ehrungen, Lager und Artikel, PEP-Vorlagen, zwei
  Auswahldialoge sowie Ablesungen und Verlauf am Fahrzeug zeigten nach einem Fehler „Keine …“. Jetzt `app-ladefehler` mit „Erneut versuchen“.
- **Doppelte Ablesungen:** Nachtrag und Korrektur am Fahrzeug ließen sich während des Speicherns erneut auslösen; ein leerer Nachtrag wurde als
  0 km gespeichert. Beides ist gesperrt.
- **Bildschirmtastatur:** `interactive-widget=resizes-content`, damit Aktionsleisten unter Android über der Tastatur bleiben.

Bestehende Daten sind nicht geprüft oder korrigiert: Preise und Stände, die um den Faktor 10, 100 oder 1000 abweichen, können vorhanden sein.

Geprüft: Angular-, Worker- und öffentliche Tests, beide Builds, Prettier; in Headless-Chromium (375 px, gestubbte API) Preiseingabe sowie der
Ladefehler in Preiskatalog, Angeboten, Aufgaben und Ehrungen. **Nicht geprüft:** echte Geräte und Bildschirmtastatur, Safari, die übrigen
umgestellten Seiten im Browser.

## Bedienung am Handy – 2026-12-28

Umsetzung aller drei Pakete der UI-Prüfung.

**Überall:** Kopfzeile bleibt beim Scrollen stehen, Titel und Aktionen teilen sich am Handy eine Zeile, Snackbars
verdecken keine Aktionsleiste, größere Tippflächen, kräftigere Text- und Statusfarben, `theme-color`. Filter liegen
am Handy hinter einem Knopf mit Zähler, breite Tabellen (Personal, Führerscheine, Ehrungsmanager, Offene
Ehrungen, Aufbau) werden Karten.

**Wege:** neue Startseite mit Schnellaktionen, Offenem und nächsten Diensten; der Bereichsname im Menü öffnet die
Seite; ein Tipp auf ein Fahrzeug öffnet am Handy die Akte, „Zurück“ führt an den Ausgangspunkt; Anruf direkt
aus der Personalliste; Fahrzeugcheck kompakter mit „Rest vollständig“ (angemeldet und öffentlich).

**Editoren:** PEP mit eigener Adresse, bis 1023 px einspaltig und ohne Ziehen bedienbar; Angebotspositionen am
Handy einklappbar mit stets sichtbarer Summe; Vorgangsstufen mit Kurzfassung.

**Geprüft:** Produktionsbuild; App-, öffentliche und Worker-Tests; Formatprüfung. Browserlauf mit Chromium gegen
den gebauten Stand und den echten Worker in Miniflare mit erfundenen Daten: 39 Seiten bei 390, 360 und 1400 px
ohne seitliches Überlaufen und ohne Skriptfehler. Durchgespielt am Handyformat: Position per Tipp besetzen,
speichern, neu laden; „Rest vollständig“ und Zurücknehmen. `npm run test:spa` lief in dieser
Umgebung vollständig durch; dafür wurde nur die veraltete Erwartung an `/api/benutzer` um `anzeigename` ergänzt.

**Nicht geprüft:** echte Geräte, Safari auf dem iPhone, Bildschirmtastatur, Vorlesehilfen, echte HiOrg- und
EFS-Daten, Produktivumgebung.

**Offen:** axe meldet noch Einzelnes: Knöpfe, deren Vorlesename anders beginnt als der sichtbare Text (Kacheln der
Einsatzkarte, Statusanzeigen im Kalender), und schwachen Kontrast einzelner Kategorie-Marken in der Monatsansicht.
Bei 1400 px bricht der Speichern-Knopf der PEP in eine zweite Kopfzeile um.
Die Farbwahl der Hauptknöpfe (Rot) ist unverändert; das ist eine Entscheidung zum Erscheinungsbild.

## Führerscheinliste: ausstellende Behörde – 2026-12-31

HiOrg liefert den Ausstellungsort nicht. Er wird jetzt je HiOrg-Id in `fuehrerschein_angaben` (`BENUTZER_DB`) gehalten, auf
der Führerscheinliste erfasst (Vorschläge aus vorhandenen Werten, Filter „Ohne Behörde“) und in die Ortsspalte des
Word-Dokuments eingetragen. Abhaken und Unterschrift bleiben auf dem Papier (`docs/konzept-fuehrerscheinkontrolle.md`).

**Migration `0032_fuehrerschein_angaben.sql` vor dem Deployment einspielen** (`wrangler d1 migrations apply BENUTZER_DB`);
am 2026-12-31 auf der Produktionsdatenbank angewendet und in `d1_migrations` eingetragen. Ohne sie bleibt die Liste nutzbar, die Behördenfelder sind gesperrt.

**Geprüft:** Produktionsbuild, App-, öffentliche und Worker-Tests (echtes SQLite mit den Migrationen), Formatprüfung,
`test:spa`, Deployment-Trockenlauf; Chromium bei 1400 und 390 px mit gestubbter API und erfundenen Daten: Vorschlag
wählen, Tab, Tipp daneben, Leeren, Filter. **Nicht geprüft:** die echte Word-Vorlage (nicht im Repository; laut
Testabbild ist die Ortsspalte kein Formularfeld), echte HiOrg-Daten, echte Geräte.

## Testseite Kamera-Erkennung – 2026-12-31

Machbarkeitstest ohne Menüpunkt, Einstieg über die Führerscheinliste (`docs/konzept-fuehrerscheinkontrolle.md`, Abschnitt „Kamera-Erkennung“). In Chromium
mit künstlichem Kamerabild erfundener Karten: sauber sowie schräg, verrauscht und kontrastarm jeweils in unter einer
Sekunde gefunden, eine unbekannte Nummer nicht zugeordnet, kein Fremdabruf. **Nicht geprüft:** echte Karten, echte
Handykameras, Safari.

## Führerscheinkontrolle auf der Startseite – 2026-12-31

Vierte Schnellaktion „Führerscheine kontrollieren“ öffnet die Führerscheinliste; dort führte ein Link zum Kameratest.

## Kamera-Suche in der Führerscheinliste – 2026-12-31

Der Betreiber meldet den Test der Testseite als erfolgreich (Kartenzahl und Geräte sind nicht festgehalten). Die Erkennung
ist jetzt als `NummerScanner` Teil der Führerscheinliste, Testseite und Route sind entfernt. In Chromium mit künstlichem
Kamerabild erfundener Karten geprüft. **Nicht selbst geprüft:** echte Karten, echte Handykameras, Safari.

## Ausstellende Behörde per Kamera – 2026-12-31

Der Scanner liest nach dem Nummerntreffer auch Feld 4c und trägt die fehlende Behörde nach (zusätzlich
`@tesseract.js-data/deu`, 1,3 MB, selbst ausgeliefert). In Chromium mit künstlichem Kamerabild erfundener Karten geprüft:
„Stadt Bielefeld“, „Kreis Gütersloh“ (schräg, verrauscht) und zweizeilig „Landratsamt Musterhausen“ richtig gelesen, je ein
Schreibvorgang. **Nicht geprüft:** echte Karten; Anordnung und Schrift von Feld 4c sind nur nachgestellt.

**Nachtrag:** Die gelesene oder getippte Behörde wird nicht mehr automatisch gespeichert, sondern erst mit „Übernehmen und
weiter“; „Weiter ohne Behörde“ und „Zurück zur Liste“ verwerfen sie. Im selben Aufbau in Chromium geprüft.

## Teilnehmendenliste und Alarmierungsnachweis – 2027-01-01

Neue Seite „Teilnehmendenliste“ unter Personal mit Export als PDF und wahlweise Word. **Migration
`0033_teilnehmendenliste_vorlagen.sql` vor dem Deployment einspielen** (`wrangler d1 migrations apply BENUTZER_DB`), danach
beide Word-Formulare in der Verwaltung hochladen; bis dahin ist der Export gesperrt. In Chromium (Desktop und 390 px) mit den
Originalformularen und 103 erfundenen Personen geprüft: PDF und Word-Datei haben je 7 Seiten mit gleicher Aufteilung, die
Word-Datei wurde in LibreOffice geöffnet. Titel und Überschrift der Zeitspalte („Uhrzeit“, in der neuen Fassung
„Eintreffzeit“) übernimmt das PDF aus dem Formular. **Nicht geprüft:** Microsoft Word, echtes HiOrg-Personal und die genaue Schreibweise
der Gruppe „OV Bielefeld“ und der beiden ausgeschlossenen Einträge dort.

### Dokumentvorlagen auf einer Seite – 2027-01-01

Die fünf Einzelseiten der Verwaltung sind zu `/verwaltung/dokumentvorlagen` zusammengelegt: eine Karte je Formular mit
Stand, Hochladen und Herunterladen. Gespeichert wird direkt nach der Dateiauswahl, vor dem Ersetzen mit Rückfrage. Neu ist
`GET /api/vorlagen` (Stand aller Vorlagen, eine Abfrage); die Tabellen und Endpunkte je Vorlage sind unverändert, eine
Migration ist nicht nötig. Die früheren Adressen leiten um. In Chromium am Desktop und mit 390 px geprüft.

## Anwenderdokumentation und Hilfe je Seite

- Anleitung mit 38 Kapiteln in neun Bereichen (`src/app/kern/hilfe/inhalt/`), vollständig lesbar und
  durchsuchbar unter `/hilfe`, erreichbar über das Menü und die Startseite.
- Fragezeichen im Seitenkopf jeder Fachseite, dazu in Kalender und PEP-Editor (am Handy dort im Menü). Es
  öffnet das Kapitel als Panel über der Seite, Eingaben bleiben erhalten. Fahrzeugakte, Systemkonfiguration
  und „Lager und Artikel“ springen zum Abschnitt des sichtbaren Reiters.
- Lange Erklärtexte auf rund 30 Seiten gekürzt oder entfernt; Warnungen zu Unwiderruflichem und zu
  QR-Codes als Zugangsmerkmal bleiben in Kurzform stehen.
- Beim Schreiben aufgefallen: `KilometerUebersicht` (Vorschau und Versand des Kilometerberichts) hatte keine
  Route. Sie ist jetzt als `/fahrzeuge/kilometer` eingebunden (Menü und Seitenkopf der Fahrzeugübersicht), am
  Handy als Karten; der Versand ist gegen einen zweiten Tipp gesperrt. Ein echter Mailversand wurde nicht geprüft.
- Weiter offen: `WartungenListe` ist nirgends eingebunden.
  Zu einem abgeschlossenen Check führt nur der Weg direkt nach dem Abschluss, eine Liste früherer
  Checks gibt es nicht. Die Anleitung beschreibt beides deshalb nicht als Funktion.
- Geprüft: Build, Angular- und Worker-Tests, `test:spa`, Deployment-Trockenlauf und Formatprüfung; im Browser
  (Chromium, 1400 px und 390 px) Leseseite, Suche, Sprungziele, Panel samt Fokusrückgabe und die Seitenköpfe
  von zwölf Seiten ohne horizontalen Überlauf.
- Nicht geprüft: gekürzte Texte mit gefüllten Echtdaten (die Testantworten waren überwiegend leer oder
  Fehlerantworten), Bedienung mit Screenreader, echte Telefone.

## Kamera-Suche prüft das Ausstellungsdatum – 2027-01-02

Nach dem Fund einer Person vergleicht der Scanner Feld 4a der Karte mit dem Führerscheindatum aus HiOrg, auch wenn die
Behörde schon erfasst ist (`docs/konzept-fuehrerscheinkontrolle.md`, Abschnitt „Kamera-Erkennung“). Reine Anzeige, keine
Migration. In Chromium (1280 und 390 px) mit künstlichem Kamerabild erfundener Karten und echter Texterkennung geprüft:
Übereinstimmung (gerade und schräg), Abweichung, fehlendes HiOrg-Datum, gleichzeitig gelesene Behörde. **Nicht geprüft:**
echte Karten, echte Handykameras, Safari.

## Führerscheine scannen und als geprüft erfassen – 2027-01-02

Schnellaktion „Führerschein(e) prüfen“, automatische Erfassung beim Scannen, Spalten „Zuletzt erfasst“ und „Letzte
Dokumentation (HiOrg-Server)“, Filter nach Prüftag, Versand der Kontrollliste (`docs/konzept-fuehrerscheinkontrolle.md`,
Abschnitt „Erfasste Prüfungen“). Migration `0034_fuehrerschein_pruefungen.sql` (`BENUTZER_DB`)
ist seit 2027-01-02 produktiv eingespielt. Den Empfänger trägt die Zugführung in
der Systemkonfiguration ein.

In Chromium (1400 und 390 px) mit erfundenen Daten, künstlichem Kamerabild und echter Texterkennung geprüft: automatische
Erfassung, keine Erfassung bei unsicherer Nummer, Filter, Versanddialog, Einstellungen. Die Serverantworten waren dabei
nachgestellt. **Nicht geprüft:** der echte HiOrg-Abruf der Überprüfungen (Scope und Bezeichnung unbelegt), echter
Mailversand, echte Karten und Handykameras, Safari.

## Datumsvergleich beim Scannen beschleunigt – 2027-01-02

Ausstellungsdatum und Behörde liest der Scanner zuerst aus demselben Kamerabild wie die Nummer; die deutsche Texterkennung
lädt beim Kamerastart (`docs/konzept-fuehrerscheinkontrolle.md`, „Tempo“). In Chromium mit künstlichem Kamerabild
und verzögert gelieferten Sprachdaten geprüft: Wird die Karte direkt nach dem Treffer weggenommen, war das Datum vorher „nicht lesbar“, jetzt
stimmt der Vergleich. **Nicht geprüft:** Tempo auf echten Handys, echte Karten.

## Scanner-Knöpfe am Handy fest am unteren Rand – 2027-01-02

„Nächste Karte“, „Übernehmen und weiter“ und „Zurück zur Liste“ liegen bis 780 px fest am unteren Rand. In Chromium (360, 412
und 1280 px) mit künstlichem Kamerabild geprüft. Der Betreiber hat Scan, Datumsvergleich und Erfassung mit
echter Karte auf einem Pixel 9 (installierte App) bestätigt; die fest stehenden Knöpfe dort sind noch **nicht geprüft**.

## E-Mail-Einstellungen als Karten – 2027-01-02

Der Reiter „E-Mail“ der Systemkonfiguration zeigt je E-Mail-Art eine Karte wie die Dokumentvorlagen (gemeinsame Gestaltung
`kern/eintragskarte.less`): Empfänger, Betreff und Versandweg auf einen Blick, fehlende Angaben rot, Felder erst nach
„Bearbeiten“. Gespeichert wird weiterhin gemeinsam, die Leiste mit „Speichern“ bleibt am unteren Rand sichtbar. Behoben:
Meldungen nicht sichtbarer Reiter („… nur lesbar“) verdeckten am Handy den Knopf „Speichern“. Worker und Datenvertrag sind
unverändert. In Chromium (1400 und 390 px) mit nachgestellten Serverantworten geprüft; kein echter Mailversand.

## Kalenderliste am Handy – 2027-01-02

Kategorie und Typ stehen am Handy hinter „Filter“ und zählen dort mit, die Ansichten sind beschriftet, Symbolknöpfe sind quadratisch,
das Plus je Tag sitzt unter dem Datum. Behoben: Das Menü einer Terminkarte mit langer Kopfzeile war am Handy aus der Karte
geschoben und damit unerreichbar; lange KatS-Themen enden mit „…“. Auch am Desktop steht der Monat jetzt über der
Kalenderwoche, mit der er beginnt. In Chromium (1400, 412 und 320 px) mit erfundenen Daten und nachgestellten Serverantworten
geprüft. **Nicht geprüft:** echte Handys, Safari. Bei 320 px ragt die Kopfzeile der App-Hülle weiterhin 9 px über den Rand.
