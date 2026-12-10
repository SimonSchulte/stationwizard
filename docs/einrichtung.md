# stationwizard einrichten

Die App ist eingerichtet und läuft produktiv. Diese Seite dient als Referenz für eine
erneute Einrichtung (z. B. neue Umgebung, neuer Worker) und für den Wechsel von
Zugangsdaten. Die laufende Betriebsreferenz (Secrets, API-Verträge, Fehlercodes) steht im
[Worker-README](../worker/README.md). Den geprüften Entwicklungsstand dokumentiert
[Arbeitsstand](arbeitsstand.md).

## Voraussetzungen

| Angabe     | Herkunft                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------- |
| Domain/DNS | Cloudflare-Zone mit aktiver DNS-Verwaltung.                                                                   |
| Cloudflare | Konto mit Secrets Store (`36762a3b5aa547bea7f547b1d66c30ee`), Zero-Trust-Teamdomain und Application Audience. |
| Google     | OAuth-Client (Web application) als Cloudflare-Access-Identitätsanbieter.                                      |
| HiOrg      | Gültiger EFS-API-Token und die HiOrg-Kalenderfeed-URL.                                                        |

API-Tokens und Freigabepasswörter ausschließlich in den jeweiligen Verwaltungsoberflächen
eintragen; sie gehören weder in GitHub noch in die App oder einen Chat.

## HiOrg-Freigaben

- **Nextcloud entfällt vollständig.** Die PEP liegt in der Einsatzplanung-Datenbank (siehe
  unten), die Excel-Arbeitsmappe des Kalenders in D1. Der Worker liest keine `NEXTCLOUD_*`-
  Werte mehr und kennt keine `/api/nextcloud/*`-Pfade. **Nicht mehr benötigt** und vom
  Betreiber in Cloudflare zu löschen (Secrets Store beziehungsweise Worker-Secrets):
  `NEXTCLOUD_BASE_URL`, `NEXTCLOUD_PEP_SHARE_TOKEN`, `NEXTCLOUD_PEP_SHARE_PASSWORD` sowie die
  früheren `NEXTCLOUD_SHARE_TOKEN`/`NEXTCLOUD_SHARE_PASSWORD`; die Link-Freigaben in Nextcloud
  aufheben. Die Bindings sind aus `worker/wrangler.toml` entfernt.
- **HiOrg EFS:** Die vollständige, bestehende EFS-Endpunkt-URL kommt in
  `HIORGSERVER_BASE_URL` (bei `hiorg-server.de` **mit** abschließendem `/`, siehe
  [Worker-README](../worker/README.md#fünf-verpflichtende-secrets-store-bindings)), der
  Token in `HIORGSERVER_EFS_API_TOKEN`.
- **HiOrg-Kalenderfeed:** In `HIORGSERVER_CALENDER_FEED` gehört die **vollständige
  Freigabe-URL** aus HiOrg (empfohlen, weil HiOrg sie genau so ausgibt); der Worker ruft
  genau diese Adresse ab und ersetzt darin nur `monate`. Ersatzweise genügt der reine
  `lab`-Tokenwert (der Wert hinter `lab=` im Freigabelink); dann baut der Worker Host, Pfad
  und die Parameter (`ov`, `termin`, `dienst`, `auchint`, `zr_dienst`, `json`) selbst – das
  passt aber nur zu einer Freigabe mit genau diesen Parametern und führt sonst zu
  `HIORG_KALENDER_ANTWORT_UNGUELTIG` (HiOrg antwortet dann mit einer HTML-Seite statt mit
  JSON). Die Adresse beziehungsweise der Tokenwert wird wie ein Passwort behandelt – nicht
  in Tickets, Chats oder Repositorys einfügen. Umschließende Leerzeichen und ein aus einer
  HTML-Seite kopierter Link mit `&amp;` statt `&` werden beim Lesen abgefangen; die Adresse
  muss aber vollständig sein (mit `lab=`) und darf nicht gekürzt werden.

## Kalender-Datenbank

Die Kalenderdaten (früher Ausbildungsplanung) liegen in der D1-Datenbank
`stationwizard-kalender` (Binding `KALENDER_DB`). Sie wurde am 2026-09-29 angelegt
(Region WEUR, ID in `worker/wrangler.toml`) und `worker/migrations/kalender/0012_kalender.sql`
ist remote angewendet und in `d1_migrations` eingetragen; beide Tabellen sind leer. Eine Neueinrichtung geht so:

1. D1-Datenbank anlegen und die ID in `wrangler.toml` eintragen.
2. `npx wrangler d1 migrations apply KALENDER_DB --remote --config worker/wrangler.toml`
   (danach auch `0013_ideen_je_jahr.sql`; oder dieselben Anweisungen über den Cloudflare-D1-Connector, dann `INSERT INTO
d1_migrations (name) VALUES ('0012_kalender.sql')` ergänzen).
3. Worker deployen.
4. Die bisherige Arbeitsmappe aus der NextCloud-Freigabe **herunterladen** und in der App
   unter _Verwaltung → Kalender aus Excel übernehmen_ hochladen. Die Seite zeigt vor der
   Übernahme Jahre, Einträge und Ideen; übernommen wird in einem Schritt und nur in einen
   leeren Kalender.
5. Danach die Excel-Freigabe und ihre Secrets entfernen (siehe oben).

Alle fünf Werte werden im Cloudflare **Secrets Store** mit Permission scope **Workers**
angelegt; Bindingname und Secret-Name sind identisch. Details und das vollständige
Fehlercode-Mapping stehen im [Worker-README](../worker/README.md).

## Einsatzplanung-Datenbank

Einsätze, PEP, Aufbau sowie PEP- und Aufbau-Vorlagen liegen (die frühere VB ist entfallen, ihre Tabellen bleiben ungenutzt) in in der D1-Datenbank
`stationwizard-einsatzplanung` (Binding `EINSATZPLANUNG_DB`, Schema und Startvorlage
„Weihnachtsmarkt Ummeln“ der früheren VB in `worker/migrations/einsatzplanung/0020_einsatzplanung.sql`).
**Eingerichtet am 05.11.2026:** Datenbank in WEUR angelegt
(`database_id` `c70551e7-5c6e-40ef-b453-822f7e194b89`, in `worker/wrangler.toml` eingetragen),
Migration `0020_einsatzplanung.sql` über den Cloudflare-D1-Connector eingespielt und in
`d1_migrations` vermerkt. Fehlt das Binding, antworten die Endpunkte mit 503
`EINSATZPLANUNG_KONFIGURATION_FEHLT`. Einrichtung (für eine neue Umgebung):

1. `npx wrangler d1 create stationwizard-einsatzplanung` (Region wie die übrigen
   Datenbanken, WEUR) und die ausgegebene `database_id` in `worker/wrangler.toml` eintragen;
   den Kommentar vor dem Block entfernen.
2. `npx wrangler d1 migrations apply EINSATZPLANUNG_DB --remote --config worker/wrangler.toml`
   (oder dieselben Anweisungen über den Cloudflare-D1-Connector, dann
   `INSERT INTO d1_migrations (name) VALUES ('0020_einsatzplanung.sql')` ergänzen).
   Danach folgen `0021_pep.sql` (Tabellen `peps` und `pep_vorlagen`, ohne Startbestand) und
   `0022_einsaetze_pep_id_entfernen.sql` (entfernt die frühere Nextcloud-Verknüpfung
   `einsaetze.pep_id`). Alte Nextcloud-Einsatzpläne werden nicht übernommen.
   **Stand der bestehenden Datenbank:** `0020`, `0021` und `0022` sind eingespielt und in
   `d1_migrations` vermerkt (`0022` am 05.11.2026 nach dem Deployment des Workers mit der PEP in
   der Datenbank).
3. Worker deployen, danach `0022` einspielen. Die Startvorlage erscheint unter
   _Verwaltung → Einsatz-Vorlagen_.
4. **Lager und Artikel (Stufe 1 der Packeinheiten):** `0023_lager_artikel.sql` einspielen (Tabellen
   `lager` und `artikel`, ohne Startbestand), **bevor** die Seite _Verwaltung → Lager und Artikel_
   benutzt wird; ohne die Tabellen antworten die Endpunkte mit 502 `EINSATZPLANUNG_DB_FEHLER`.
   **Eingespielt am 10.11.2026** über den Cloudflare-D1-Connector (vor dem Worker-Deployment; die
   Tabellen sind rein additiv, der bisherige Worker kennt sie nicht) und in `d1_migrations` vermerkt.
   Reihenfolge für eine neue Umgebung: Worker deployen, Migration einspielen, `d1_migrations` vermerken.
   5a. **Beladung:** `0032_beladung.sql` (Tabellen `beladungen` und `beladung_fahrzeuge`, ohne Startbestand, setzt
   `0024` voraus) **vor** dem Deployment des Workers einspielen, der sie kennt: das Löschen einer Kiste liest
   `beladungen` und antwortet ohne die Tabelle mit 502 `EINSATZPLANUNG_DB_FEHLER`. Die Tabellen sind rein additiv.
   **Eingespielt am 02.12.2026** über den Cloudflare-D1-Connector (vor dem Worker-Deployment; die Tabellen sind rein
   additiv, der bisherige Worker kennt sie nicht) und in `d1_migrations` vermerkt.
5. **Kisten (Stufe 2):** danach `0024_kisten.sql` (Tabelle `kisten`, setzt `0023` voraus). Ohne sie antwortet
   `GET /api/einsatzplanung/kisten` mit 502 `EINSATZPLANUNG_DB_FEHLER`, und die Stammdatenseite meldet einen
   Ladefehler, weil sie alle drei Listen gemeinsam lädt. Ebenfalls am 10.11.2026 eingespielt und vermerkt.
6. **Aufbau (Stufe 3):** danach `0025_aufbau.sql` (Tabellen `aufbauten` und `aufbau_vorlagen`). **Vor** dem
   Deployment des Workers einspielen: das Löschen von Artikeln und Lagern liest die neuen Tabellen. **Eingespielt am 10.11.2026**
   über den Cloudflare-D1-Connector (vor dem Deployment) und in `d1_migrations` vermerkt.

## HiOrg-Server-API (OAuth, optional)

Zweiter HiOrg-Weg neben EFS: die HiOrg-Server-API (`api.hiorg-server.de`) mit
OAuth2 Authorization Code. Jede Person verbindet ihr **eigenes** HiOrg-Konto; die
Personalliste im PEP-Editor („Personal aus HiOrg-Server übernehmen") zeigt dann genau das
Personal, das dieses HiOrg-Konto sehen darf. Ohne Einrichtung meldet der Dialog das
ehrlich; EFS bleibt davon unberührt.

1. **Redirect-URI:** Standard ist die bereits bei HiOrg registrierte Access-Callback-URI
   `https://damp-shape-13ee.cloudflareaccess.com/cdn-cgi/access/callback` (abgeleitet aus
   `ACCESS_TEAM_DOMAIN`, keine weitere Einstellung). Die Anwendungsdomain wird HiOrg damit
   nicht genannt. Ablauf („manuell"): In der App „HiOrg-Anmeldung in neuem Tab öffnen", bei
   HiOrg anmelden; der Tab endet auf einer Fehlerseite von Cloudflare Access – das ist
   erwartet, Access kennt diese Anmeldung nicht und löst den Code nicht ein. Die komplette
   Adresse aus der Adresszeile (`…/cdn-cgi/access/callback?code=…&state=…`) zügig in das
   Feld der App kopieren; der Worker prüft `state` und tauscht den Code. Danach erneuert der
   Worker das Token selbst, das Kopieren ist nur beim ersten Verbinden bzw. nach Ablauf des
   Refresh-Tokens nötig.
   Optional („automatisch"): `https://<Domain>/hiorg/rueckruf` zusätzlich bei HiOrg
   registrieren und genau diesen Wert als Laufzeitvariable `HIORG_SERVER_REDIRECT_URI` am
   Worker setzen; dann leitet HiOrg direkt zur App zurück. Jede andere Adresse gilt als nicht
   eingerichtet.
   Wird HiOrg später **zusätzlich** als Anmeldeweg in Cloudflare Access eingetragen, teilt
   sich dieser dieselbe Callback-URI; ob Access dann fremde Codes weiterhin unangetastet
   lässt, ist ungeprüft.
2. **Scopes:** `openid personal:read` – genau die freigegebenen; mehr fordert der Worker nicht an.
3. **Secrets:** `HIORG_SERVER_CLIENTID` und `HIORG_SERVER_CLIENTSECRET`. Als klassische
   Worker-Secrets (`wrangler secret put …`) gesetzt, braucht es keine weitere Zeile; liegen
   sie im Secrets Store, die beiden vorbereiteten Blöcke in `worker/wrangler.toml`
   einkommentieren (erst anlegen, dann einkommentieren, sonst scheitert der Deploy). Ein
   neues Client-Secret macht alle gespeicherten Verbindungen unlesbar; sie werden beim
   nächsten Abruf verworfen und müssen neu hergestellt werden.
4. **D1-Migration** `worker/migrations/benutzer/0011_hiorg_verbindungen.sql` auf `BENUTZER_DB`
   anwenden (`wrangler d1 migrations apply stationwizard-benutzer --remote`, oder die Datei
   über die D1-Konsole ausführen).

Zugriffs- und Refresh-Token liegen ausschließlich AES-GCM-verschlüsselt in D1, an die
geprüfte Access-E-Mail gebunden. HiOrg dokumentiert keinen Widerrufsendpunkt; „Verbindung
trennen" verwirft das Token nur im Worker. Den Zugriff endgültig entzieht man in HiOrg.

## Mailversand des Kilometerstandsberichts (optional)

Der Versand ist erst möglich, wenn ein Versandweg eingerichtet ist; alle zugehörigen Blöcke
in `worker/wrangler.toml` sind **auskommentiert ausgeliefert**. Das ist Absicht: ein Binding
auf ein nicht vorhandenes Secret bricht `wrangler deploy` ab und würde das Deployment des
gesamten Workers an eine noch nicht bestehende Einrichtung koppeln. Ohne Einrichtung läuft
alles Übrige unverändert, und die Systemkonfiguration meldet den Weg ehrlich als nicht
eingerichtet.

1. `MAIL_ABSENDER` im Secrets Store anlegen (Absenderadresse, für **beide** Wege nötig; die
   Domain muss im Cloudflare-Konto für den Versand belegt sein) und den Block aktivieren.
2. Für **Cloudflare Email Routing**: Email Routing für die Zone aktivieren, die
   Berichtsadresse dort als **Zieladresse bestätigen** und den `[[send_email]]`-Block
   aktivieren, mit `destination_address` auf genau diese Adresse. Ohne die Bestätigung lehnt
   Cloudflare den Versand ab – eine Eigenschaft von Email Routing, keine Einstellung dieser
   Anwendung.
3. Für die **Mail-API (Resend)**: `MAIL_API_TOKEN` im Secrets Store anlegen und den Block
   aktivieren.
4. Optional den Anzeigename des Absenders als Laufzeitvariable `MAIL_ABSENDER_NAME` setzen;
   das ist kein Geheimnis.

Empfänger, Betreff und Versandweg werden anschließend in der Anwendung unter
**Verwaltung → Systemkonfiguration** gesetzt, nicht im Dashboard.

## Vorgänge und Postfach

Der Vorgang „Fahrzeug/Material defekt“ (Schadensmeldung, Unterschriften, Angebote, Einreichen) und das
gemeinsame Postfach für Angebote brauchen Migrationen, einen Dateispeicher und – für den Mailempfang –
Cloudflare Email Routing. Alle Blöcke sind **auskommentiert beziehungsweise optional ausgeliefert**; ohne
Einrichtung läuft der Rest der Anwendung unverändert.

1. **Migrationen vor dem Deployment einspielen** (der Worker liest die neuen Tabellen):
   `worker/migrations/benutzer/0028_benutzer_unterschriften.sql`, `0029_schadensmeldung_vorlage.sql` (`BENUTZER_DB`),
   `worker/migrations/fahrzeuge/0027_vorgaenge.sql`, `0030_postfach.sql` (`FAHRZEUGE_DB`).
2. **R2 aktivieren (erledigt)** (Cloudflare-Dashboard → R2; der Tarif verlangt dafür eine Zahlungsmethode, das Kontingent des
   Free-Tarifs genügt) und den Bucket `stationwizard-vorgaenge` anlegen. Danach den `[[r2_buckets]]`-Block in
   `worker/wrangler.toml` aktivieren. Der Bucket bleibt privat; es gibt keinen öffentlichen Zugriff.
3. **Email Routing** für die Zone `hiorg-wache.com` aktivieren und einen **Catch-all** mit der Aktion „Send to a
   Worker“ auf den Worker `stationwizard` setzen. Der Worker nimmt die Mail im `email()`-Handler an; es gibt
   dafür **keinen HTTP-Pfad und keinen Eintrag in `OEFFENTLICHE_MUSTER`**, der Access-Bypass bleibt unverändert.
   Cloudflare setzt die MX-Einträge der Zone; vorhandene Einträge des Mailversands über Resend
   (`send.`, `rsend.`, `resend._domainkey`) bleiben unberührt. Vorher prüfen, dass an der Zone kein anderer
   MX-Eintrag hängt, der Post für `@hiorg-wache.com` empfängt.
4. Optional die Laufzeitvariable `POSTFACH_DOMAIN` setzen, wenn die Adressen nicht auf dem Hostnamen der
   Anwendung enden sollen (Standard: Hostname der Anfrage).
5. In der Anwendung: **Verwaltung → Schadensmeldung-Vorlage** das PDF „Anlage 5“ hochladen und unter
   **Systemkonfiguration → Vorgänge** Einheit (Standard „BI EE 04“), Empfänger, Versandweg und Betreff setzen.
   Der Versand mit Anhang läuft über die Mail-API (Resend); `email-routing` unterstützt keine Anhänge und
   antwortet mit `MAIL_VERSAND_ANHANG_NICHT_UNTERSTUETZT`.

Adressen: `angebote@<Domain>` ist das Sammelpostfach (nur Zugführung sieht es), je Fahrzeug gibt es zwei Adressen, abgeleitet aus
Kennzeichen und Funkrufname ohne „72“ (zum Beispiel `bi-ju-7260@` und `gw-tech-01@`, nichts davon ist gespeichert, ein neues
Kennzeichen ändert die Adresse). Die Liste lässt sich unter Systemkonfiguration → Vorgänge als Kontakte (Outlook-CSV, vCard) laden. Mails an unbekannte Adressen landen im
Sammelpostfach. Offene Mails löscht der Worker nach 30 Tagen; nach der Zuordnung wird die Mail gelöscht und nur
das Angebot samt Notiz bleibt am Vorgang.

## Zero Trust, Google-Anmeldung und Access

1. In **Zero Trust → Settings → Team name and domain** die Teamdomain ablesen
   (`https://<teamname>.cloudflareaccess.com`).
2. In der Google Cloud Console einen OAuth-Client vom Typ **Web application** anlegen mit
   Authorized JavaScript origin `https://<teamname>.cloudflareaccess.com` und Authorized
   redirect URI `https://<teamname>.cloudflareaccess.com/cdn-cgi/access/callback`. Client
   ID/Secret unter **Zero Trust → Integrations → Identity providers → Google** eintragen.
3. Am Worker **Access → Protect this Worker behind Access → All traffic** wählen, damit
   Produktion, `workers.dev` und Vorschauen geschützt sind. In der erzeugten
   Access-Anwendung eine Allow-Regel mit den konkret freigegebenen Google-Adressen und
   Google als erforderlicher Login-Methode setzen – kein `Everyone` und kein `Bypass`.
4. `ACCESS_TEAM_DOMAIN` (mit `https://`, ohne Schrägstrich am Ende) und `ACCESS_AUD`
   (Application Audience Tag der Access-Anwendung) als **Text-Laufzeitvariablen** am Worker
   setzen (**Settings → Variables and Secrets**, außerhalb von **Build**).

Ohne diese Laufzeitvariablen antwortet der Worker bewusst mit
`503 / ACCESS_KONFIGURATION_FEHLT`; es gibt keinen produktiven Anmeldungs-Bypass für die
Anwendung. Die einzige Ausnahme ist die öffentliche Kilometermeldung – sie ist im nächsten
Abschnitt vollständig beschrieben und ausdrücklich nicht still.

## Access-Bypass für die öffentlichen Erfassungsseiten

Damit Helferinnen und Helfer ohne Google-Konto am Fahrzeug melden können, brauchen genau
zwei Wege eine Ausnahme vom Access-Gate: die **Kilometermeldung** (siehe
`docs/konzept-fahrzeuge.md`, Abschnitt 10) und der **Fahrzeugcheck** (siehe
`docs/konzept-material.md`). Beide sind eng, benannt und an ein unerratbares Token
gebunden – je Fahrzeug beziehungsweise je Behälter.

**Freizugeben sind ausschließlich diese vier Pfadmuster:**

```
/e/*
/c/*
/oeffentlich/*
/api/oeffentlich/*
```

`/api/oeffentlich/*` deckt beide Datenendpunkte ab; gegenüber der reinen Kilometermeldung
kommt also **genau ein** Muster hinzu: `/c/*`.

Einrichtung:

1. In **Zero Trust → Access → Applications** eine **zusätzliche** Self-hosted-Anwendung
   anlegen, die genau diese vier Pfade der produktiven Domain umfasst, und ihr eine
   **Bypass**-Richtlinie (`Everyone`) geben.
2. Diese Anwendung muss in der Liste **vor** der All-traffic-Anwendung stehen; Access
   wertet die erste passende Anwendung aus. Steht sie dahinter, greift sie nicht.
3. **Nur die produktive Domain**, ausdrücklich **nicht** `<worker>.workers.dev` und
   **nicht** Vorschau-URLs. `workers_dev = true` und `preview_urls = true` stehen in
   `worker/wrangler.toml`; ein Bypass dort machte Vorschaustände öffentlich adressierbar.
4. Die All-traffic-Anwendung bleibt unverändert. Sie schützt weiterhin die App-Hülle, alle
   übrigen Assets und alle anderen `/api/*`-Pfade.

Der Worker prüft unabhängig von Access noch einmal selbst, und zwar strenger: er kennt
**fünf** exakt verankerte Muster (`OEFFENTLICHE_MUSTER` in
`worker/src/oeffentliche-erfassung.ts`), weil `/api/oeffentlich/*` dort in die beiden
konkreten Endpunkte mit jeweils 32-stelligem Hex-Token zerfällt. Eine versehentlich zu weit
gefasste Bypass-Regel macht die Anwendung deshalb nicht öffentlich – sie bliebe trotzdem
hinter der JWT-Prüfung des Workers. Ein Test in
`worker/tests/oeffentliche-erfassung.spec.ts` hält die Anzahl fest: wer ein sechstes Muster
ergänzt, muss ihn anfassen und damit auch diesen Abschnitt.

**Prüfliste nach der Einrichtung** (privates Fenster, nicht angemeldet):

| Aufruf                              | Erwartung                        |
| ----------------------------------- | -------------------------------- |
| `/`                                 | Access-Anmeldung erscheint       |
| `/e/<gültiges Token>`               | Meldeseite lädt                  |
| `/c/<gültiges Token>`               | Checkseite lädt                  |
| `/c/<erfundenes Token>`             | „Dieser Code funktioniert nicht" |
| `/c/` und `/c/<31 Zeichen>`         | Access-Anmeldung erscheint       |
| `/oeffentlich/main.js`              | liefert JavaScript, niemals HTML |
| `/oeffentlich/3rdpartylicenses.txt` | 404                              |

Reihenfolge der Inbetriebnahme:

1. ~~Migration 0007 anwenden~~ – **erledigt am 2026-09-19.** Eine Prüfabfrage vor dem
   Anwenden zeigte, dass 0001–0003 und 0006 auf `stationwizard-fahrzeuge` bereits vorhanden
   waren (0005 betrifft die getrennte `stationwizard-benutzer`-Datenbank und ist dort
   bereits angewendet); 0007 war die einzige noch offene Migration und wurde angewendet:
   `npx wrangler d1 execute stationwizard-fahrzeuge --remote --file worker/migrations/fahrzeuge/0007_oeffentliche_meldung.sql`
2. ~~Migration 0010 anwenden~~ (Materialverwaltung) – **erledigt am 2026-09-22.** Eine
   Prüfabfrage vorab zeigte, dass keine der fünf Tabellen aus 0010 bestand. Angewendet über
   den Cloudflare-Connector statt über Wrangler, weil Wrangler in der Arbeitsumgebung nicht
   angemeldet ist; Einzelheiten und die Nachprüfungen stehen im Arbeitsstand. Danach: 11
   Fächer, 125 Artikel, 83 mit Verfallsdatumpflicht; Fahrzeuge, Ablesungen und
   Änderungsprotokoll unverändert.
3. Worker deployen (`npm run build && npm run deploy`).
4. Bypass-Anwendung wie oben anlegen.
5. Prüfliste unten abarbeiten.
6. Erst danach Aufkleber drucken.

Prüfliste, jeweils in einem privaten Fenster **ohne** Anmeldung:

| Aufruf                              | Erwartetes Ergebnis                                         |
| ----------------------------------- | ----------------------------------------------------------- |
| `/`                                 | Access verlangt die Anmeldung                               |
| `/main-<hash>.js`                   | Access verlangt die Anmeldung                               |
| `/api/fahrzeuge`                    | Access verlangt die Anmeldung                               |
| `/e/`                               | Access verlangt die Anmeldung                               |
| `/e/<gültiges Token>`               | Meldeseite lädt, ohne Anmeldung                             |
| `/e/<erfundenes Token>`             | Meldeseite lädt und meldet „Dieser Code funktioniert nicht" |
| `/oeffentlich/3rdpartylicenses.txt` | 404, keinesfalls die App-Hülle                              |

Geht ein Token verloren oder wird ein Aufkleber missbraucht, erneuert die Zug- oder
Gruppenführung den Code auf der Fahrzeugdetailseite. Alle bereits gedruckten Aufkleber
dieses Fahrzeugs sind damit sofort ungültig.

## Workers Builds und Custom Domain

Git-Integration: Repository `SimonSchulte/stationwizard`, Produktionsbranch `main`, Root
directory `/`.

| Einstellung           | Wert                                                                 |
| --------------------- | -------------------------------------------------------------------- |
| Build-Variablen       | `NODE_VERSION=24`, `SKIP_DEPENDENCY_INSTALL=true`                    |
| Build command         | `npx npm@11 ci && npm run format:check && npm test && npm run build` |
| Deploy command        | `npm run deploy`                                                     |
| Non-production branch | `npx wrangler versions upload --config worker/wrangler.toml`         |

Eine Custom Domain wird unter **Settings → Domains & Routes → Add → Custom Domain**
verbunden und danach reproduzierbar als `[[routes]]`-Eintrag in `worker/wrangler.toml`
ergänzt. Der Access-Schutz für **All traffic** gilt automatisch auch für die neue Domain.

## Abnahme nach Änderungen

Nach Infrastruktur- oder Zugangsdatenänderungen prüfen:

| Prüfung                 | Erwartetes Ergebnis                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| Ohne Anmeldung          | Privates Fenster → App und `/api/status`: Access verlangt Anmeldung.                               |
| Öffentliche Meldung     | Privates Fenster → `/e/<Token>` lädt ohne Anmeldung; `/` verlangt weiterhin eine.                  |
| Freigabe                | Meldung erscheint unter „Offene Aufgaben" und zählt erst nach der Freigabe.                        |
| Erlaubte/fremde Adresse | Freigegebenes Google-Konto kommt durch, ein anderes wird abgelehnt.                                |
| `/api/benutzer`         | Enthält die eigene E-Mail-Adresse.                                                                 |
| Kalender                | Excel einmalig übernehmen; Änderung speichern, neu laden – Änderung bleibt.                        |
| Einsatz                 | Dienste/Veranstaltungen aus dem Kalenderfeed sehen und filtern; PEP anlegen, speichern, neu laden. |
| HiOrg-Kalender          | Termine erscheinen im Jahresplan als gekennzeichnete Fremdquelle.                                  |
| Abmeldung               | `/cdn-cgi/access/logout`; geschützte URL verlangt danach erneut eine Anmeldung.                    |

Bei einem Speicherkonflikt (HTTP 412) bleiben lokale Änderungen erhalten: zuerst
lokal sichern, dann den aktuellen Stand laden und zusammenführen – kein blindes
Überschreiben.

## Häufige Fehler

| Beobachtung                          | Nächster Schritt                                                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Build scheitert beim Installieren    | `SKIP_DEPENDENCY_INSTALL=true` und `npx npm@11 ci` im Build command prüfen.                                                                 |
| `ACCESS_KONFIGURATION_FEHLT`         | `ACCESS_TEAM_DOMAIN`/`ACCESS_AUD` als Laufzeitvariablen (nicht Build-Variablen) prüfen.                                                     |
| `ACCESS_TOKEN_UNGUELTIG`             | Richtige Access-Anwendung/Audience kontrollieren; ab-/neu anmelden.                                                                         |
| `EFS_UMLEITUNG`                      | `HIORGSERVER_BASE_URL` braucht den abschließenden `/` (`https://www.hiorg-server.de/api/efs/`).                                             |
| `HIORG_KALENDER_KONFIGURATION_FEHLT` | `HIORGSERVER_CALENDER_FEED` fehlt, ist leer, enthält Steuerzeichen/Backslash oder ist eine URL ohne HTTPS beziehungsweise ohne HiOrg-Ziel.  |
| `?hiorg=nicht-eingerichtet`          | `HIORG_SERVER_CLIENTID`/`HIORG_SERVER_CLIENTSECRET` oder `BENUTZER_DB` fehlen am Worker.                                                    |
| `HIORG_CODE_ABGELEHNT`               | Anmeldecode abgelaufen oder schon benutzt: Anmeldung erneut öffnen und die Adresse zügig einfügen.                                          |
| HiOrg lehnt die Anmeldung ab         | Die verwendete Redirect-URI ist bei HiOrg nicht registriert; `HIORG_SERVER_REDIRECT_URI` weglassen, um den Access-Callback zu nutzen.       |
| `MAIL_VERSANDWEG_NICHT_EINGERICHTET` | Kein `MAIL_ABSENDER`, kein `send_email`-Binding beziehungsweise kein `MAIL_API_TOKEN` für den gewählten Weg.                                |
| `MAIL_VERSAND_FEHLGESCHLAGEN`        | Der Anbieter hat abgelehnt – bei Email Routing meist eine nicht bestätigte Zieladresse. Details stehen nur im Betreiberlog.                 |
| `KM_BERICHT_EMPFAENGER_FEHLT`        | Unter Verwaltung → Systemkonfiguration ist keine Empfängeradresse gespeichert.                                                              |
| Secret vorhanden, trotzdem Fehler    | Unter **Bindings** kontrollieren, ob genau dieser Worker das Secret nutzt – ein Eintrag unter **Build Variables and Secrets** genügt nicht. |

Der vollständige Fehlercode-Katalog mit HTTP-Status steht im
[Worker-README](../worker/README.md#schutzgrenzen-und-diagnose).

## Offene Punkte

- `npm run test:spa` und die zugehörige Browserprüfung der Direkteinstiege waren zuletzt
  nicht erfolgreich (siehe [Arbeitsstand](arbeitsstand.md)). Bis zu einem erfolgreichen
  Lauf bleibt Hash-Routing (`/#/…`) bestehen; es wird nicht vorab entfernt.
- Die beiden ursprünglichen Altrepositorys sind erst nach bestätigter Abnahme zu
  archivieren, siehe [README](../README.md#herkunft).
