import { pruefeAnmeldung, type AccessKonfiguration } from './anmeldung';
import { verarbeiteAngebotswesen } from './angebotswesen';
import { verarbeiteEinsatzplanung } from './einsatzplanung';
import type { EinsatzplanungKonfiguration } from './einsatzplanung-gemeinsam';
import type { AngebotswesenKonfiguration } from './angebotswesen-gemeinsam';
import { fehlerAntwort, jsonAntwort } from './antwort';
import {
  registriereZugriff,
  verarbeiteBenutzerverwaltung,
  type BenutzerverwaltungKonfiguration,
} from './benutzer';
import {
  UNTERSCHRIFT_PFAD,
  verarbeiteBenutzerUnterschrift,
  type BenutzerUnterschriftKonfiguration,
} from './benutzer-unterschrift';
import { ANZEIGENAME_PFAD, leseAnzeigename, verarbeiteAnzeigename } from './anzeigename';
import { EHRUNGEN_PFAD, verarbeiteEhrungen } from './ehrungen';
import type { EhrungenKonfiguration } from './ehrungen-gemeinsam';
import { verarbeiteEfs, type EfsKonfiguration } from './efs';
import { EINREICHUNGEN_PFAD, verarbeiteEinreichungen } from './einreichungen';
import { verarbeiteFahrzeuge } from './fahrzeuge';
import { POSTFACH_PFAD, verarbeitePostfach } from './postfach';
import { verarbeiteEingehendeMail } from './postfach-eingang';
import { VORGAENGE_PFAD, verarbeiteVorgaenge } from './vorgaenge';
import type { VorgaengeKonfiguration } from './vorgaenge-gemeinsam';
import type { FahrzeugeKonfiguration } from './fahrzeuge-gemeinsam';
import { kurzlinkWeiterleitung } from './fahrzeuge-kurzlink';
import {
  EHRUNGSANTRAG_VORLAGE_DATEI_PFAD,
  EHRUNGSANTRAG_VORLAGE_PFAD,
  verarbeiteEhrungsantragVorlage,
} from './ehrungsantrag-vorlage';
import {
  FUEHRERSCHEIN_ANGABEN_PFAD,
  verarbeiteFuehrerscheinAngaben,
} from './fuehrerschein-angaben';
import {
  FUEHRERSCHEIN_VORLAGE_DATEI_PFAD,
  FUEHRERSCHEIN_VORLAGE_PFAD,
  verarbeiteFuehrerscheinVorlage,
  type FuehrerscheinVorlageKonfiguration,
} from './fuehrerschein-vorlage';
import {
  SCHADENSMELDUNG_VORLAGE_DATEI_PFAD,
  SCHADENSMELDUNG_VORLAGE_PFAD,
  verarbeiteSchadensmeldungVorlage,
} from './schadensmeldung-vorlage';
import {
  teilnehmendenlisteVorlage,
  verarbeiteTeilnehmendenlisteVorlage,
} from './teilnehmendenliste-vorlagen';
import { VORLAGEN_UEBERSICHT_PFAD, verarbeiteVorlagenUebersicht } from './vorlagen-uebersicht';
import {
  FUEHRERSCHEIN_LISTE_SENDEN_PFAD,
  verarbeiteFuehrerscheinListeSenden,
} from './fuehrerschein-liste-versand';
import { verarbeiteHiorgApi } from './hiorg-api';
import { verarbeiteHiorgUeberpruefungen } from './hiorg-ueberpruefungen';
import {
  HIORG_ANTRAGSDATEN_MUSTER,
  HIORG_CODE_PFAD,
  HIORG_PERSONAL_PFAD,
  HIORG_RUECKRUF_PFAD,
  HIORG_UEBERPRUEFUNGEN_PFAD,
  HIORG_VERBINDEN_PFAD,
  HIORG_VERBINDUNG_PFAD,
  type HiorgApiKonfiguration,
} from './hiorg-gemeinsam';
import { verarbeiteHiorgRueckruf, verarbeiteHiorgVerbinden } from './hiorg-oauth';
import { verarbeiteHiorgKalender, type HiorgKalenderKonfiguration } from './hiorg-kalender';
import { KALENDER_PFAD, verarbeiteKalender, type KalenderKonfiguration } from './kalender-planung';
import {
  KM_BERICHT_PFAD,
  KM_BERICHT_SENDEN_PFAD,
  verarbeiteKmBericht,
  type KmBerichtKonfiguration,
} from './km-bericht';
import { verarbeiteMaterial } from './material';
import type { MaterialKonfiguration } from './material-gemeinsam';
import {
  MATERIAL_EINREICHUNGEN_PFAD,
  verarbeiteMaterialEinreichungen,
  type MaterialEinreichungenKonfiguration,
} from './material-einreichungen';
import {
  istOeffentlicherPfad,
  verarbeiteOeffentlicheErfassung,
  type OeffentlicheErfassungKonfiguration,
} from './oeffentliche-erfassung';
import { PROFILBILD_PFAD, verarbeiteProfilbild } from './profilbild';
import {
  SYSTEMKONFIGURATION_PFAD,
  verarbeiteSystemkonfiguration,
  type SystemkonfigurationKonfiguration,
} from './systemkonfiguration';

export interface Env
  extends
    AccessKonfiguration,
    BenutzerUnterschriftKonfiguration,
    EfsKonfiguration,
    HiorgKalenderKonfiguration,
    HiorgApiKonfiguration,
    FahrzeugeKonfiguration,
    VorgaengeKonfiguration,
    BenutzerverwaltungKonfiguration,
    SystemkonfigurationKonfiguration,
    KmBerichtKonfiguration,
    OeffentlicheErfassungKonfiguration,
    AngebotswesenKonfiguration,
    EinsatzplanungKonfiguration,
    KalenderKonfiguration,
    MaterialKonfiguration,
    MaterialEinreichungenKonfiguration,
    FuehrerscheinVorlageKonfiguration,
    EhrungenKonfiguration {
  ASSETS: Fetcher;
}

const LESENDE_METHODEN = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Dateiname mit Inhalts-Hash aus dem Angular-Build (`outputHashing: "all"`),
 * etwa `main-UC6SXZZ6.js`, `styles-VKJXXVPW.css` oder
 * `media/material-icons-LEZCGFVT.woff2`. Ändert sich der Inhalt, ändert sich
 * der Name - solche Antworten dürfen dauerhaft im Browser bleiben.
 */
const GEHASHTER_DATEINAME = /\/[^/]+-[A-Z0-9]{8}\.[a-z0-9]+$/;

/**
 * `run_worker_first = true` bedeutet, dass jede einzelne Asset-Anfrage eine
 * Worker-Anfrage ist - auch jede bloße Rückfrage "hat sich das geändert?".
 * Ohne diese Kopfzeile fragt der Browser bei jedem Seitenaufruf alle Bundles
 * erneut an; bei gut sechzig Chunks ist das der mit Abstand größte
 * Verbrauchsposten. Für Dateien mit Inhalts-Hash entfällt die Rückfrage
 * vollständig, ohne dass ein neues Deployment unbemerkt bleiben könnte: eine
 * neue Fassung hat einen neuen Namen, und `index.html` selbst bleibt
 * ungepuffert.
 *
 * Bewusst `private`: die Antworten liegen hinter Access und gehören in keinen
 * gemeinsam genutzten Zwischenspeicher. Und bewusst nur für echte Dateien -
 * unbekannte Pfade beantwortet Static Assets wegen
 * `not_found_handling = "single-page-application"` mit `index.html`, das nie
 * dauerhaft gepuffert werden darf.
 */
async function assetAntwort(anfrage: Request, umgebung: Env, pfad: string): Promise<Response> {
  const antwort = await umgebung.ASSETS.fetch(anfrage);
  const istHtml = antwort.headers.get('Content-Type')?.includes('text/html') ?? false;
  if (!antwort.ok || istHtml || !GEHASHTER_DATEINAME.test(pfad)) {
    return antwort;
  }
  const kopfzeilen = new Headers(antwort.headers);
  kopfzeilen.set('Cache-Control', 'private, max-age=31536000, immutable');
  return new Response(antwort.body, {
    status: antwort.status,
    statusText: antwort.statusText,
    headers: kopfzeilen,
  });
}

/** Eine Origin für SPA und APIs; Access wird auch auf direkten Worker-Aufrufen geprüft. */
export default {
  async fetch(anfrage: Request, umgebung: Env): Promise<Response> {
    const url = new URL(anfrage.url);

    // Die einzige Ausnahme vom Access-Gate, fachlich beauftragt und bewusst
    // eng: drei feste Pfadmuster der öffentlichen Kilometermeldung, jede
    // Fachanfrage an ein unerratbares Zufallstoken je Fahrzeug gebunden
    // (docs/konzept-fahrzeuge.md, Abschnitt 10; die zugehörige
    // Access-Bypass-Regel steht in docs/einrichtung.md).
    //
    // Kein Entwicklungsschalter, kein festes Testtoken, kein Vertrauen in einen
    // Header: die App-Hülle, sämtliche übrigen Assets und alle anderen
    // /api/*-Pfade bleiben vollständig hinter der Anmeldung. Der Worker prüft
    // das Muster unabhängig von Access – eine zu weit gefasste Access-Regel
    // macht die Anwendung deshalb trotzdem nicht öffentlich.
    if (istOeffentlicherPfad(url.pathname)) {
      return verarbeiteOeffentlicheErfassung(anfrage, umgebung, url);
    }

    const benutzer = await pruefeAnmeldung(anfrage, umgebung);
    if (benutzer instanceof Response) {
      return benutzer;
    }

    if (!LESENDE_METHODEN.has(anfrage.method)) {
      const ursprung = anfrage.headers.get('Origin');
      if (
        (ursprung !== null && ursprung !== url.origin) ||
        anfrage.headers.get('Sec-Fetch-Site') === 'cross-site'
      ) {
        return fehlerAntwort(
          'ANFRAGE_URSPRUNG_UNGUELTIG',
          'Schreibzugriffe sind nur aus dieser Anwendung erlaubt.',
          403,
        );
      }
    }

    if (url.pathname === '/api/benutzer' || url.pathname === '/api/status') {
      if (anfrage.method !== 'GET') {
        return fehlerAntwort('METHODE_NICHT_ERLAUBT', 'Methode nicht erlaubt.', 405, {
          Allow: 'GET',
        });
      }
      let anzeigename: string | null = null;
      if (url.pathname === '/api/benutzer' && umgebung.BENUTZER_DB) {
        // Die Shell ruft diesen Endpunkt einmal je Sitzungsstart ab; das
        // genügt, um "letzter Zugriff" aktuell zu halten. Ein Fehler hier
        // darf die eigentliche Antwort nicht verhindern.
        try {
          await registriereZugriff(umgebung.BENUTZER_DB, benutzer.email);
          anzeigename = await leseAnzeigename(umgebung.BENUTZER_DB, benutzer.email);
        } catch (ursache) {
          console.error('BENUTZER_DB_FEHLER', ursache instanceof Error ? ursache.message : ursache);
        }
      }
      return jsonAntwort(
        url.pathname === '/api/benutzer' ? { ...benutzer, anzeigename } : { status: 'erreichbar' },
      );
    }

    if (url.pathname === POSTFACH_PFAD || url.pathname.startsWith(`${POSTFACH_PFAD}/`)) {
      return verarbeitePostfach(anfrage, umgebung, benutzer);
    }

    if (url.pathname === VORGAENGE_PFAD || url.pathname.startsWith(`${VORGAENGE_PFAD}/`)) {
      return verarbeiteVorgaenge(anfrage, umgebung, benutzer);
    }

    if (
      url.pathname === SCHADENSMELDUNG_VORLAGE_PFAD ||
      url.pathname === SCHADENSMELDUNG_VORLAGE_DATEI_PFAD
    ) {
      return verarbeiteSchadensmeldungVorlage(anfrage, umgebung, benutzer);
    }

    if (url.pathname === ANZEIGENAME_PFAD) {
      return verarbeiteAnzeigename(anfrage, umgebung, benutzer);
    }

    if (url.pathname === UNTERSCHRIFT_PFAD) {
      return verarbeiteBenutzerUnterschrift(anfrage, umgebung, benutzer);
    }

    if (url.pathname === PROFILBILD_PFAD) {
      return verarbeiteProfilbild(anfrage);
    }

    if (
      url.pathname === '/api/benutzerverwaltung' ||
      url.pathname.startsWith('/api/benutzerverwaltung/')
    ) {
      return verarbeiteBenutzerverwaltung(anfrage, umgebung, benutzer);
    }

    if (url.pathname === SYSTEMKONFIGURATION_PFAD) {
      return verarbeiteSystemkonfiguration(anfrage, umgebung, benutzer);
    }

    if (url.pathname.startsWith('/api/efs/')) {
      return verarbeiteEfs(anfrage, umgebung);
    }

    // HiOrg-Server-API (OAuth) vor dem Kalenderfeed, der alle übrigen
    // /api/hiorg/-Pfade als unbekannt beantwortet.
    if (
      url.pathname === HIORG_VERBINDUNG_PFAD ||
      url.pathname === HIORG_CODE_PFAD ||
      url.pathname === HIORG_PERSONAL_PFAD ||
      HIORG_ANTRAGSDATEN_MUSTER.test(url.pathname)
    ) {
      return verarbeiteHiorgApi(anfrage, umgebung, benutzer);
    }

    if (url.pathname === HIORG_UEBERPRUEFUNGEN_PFAD) {
      return verarbeiteHiorgUeberpruefungen(anfrage, umgebung, benutzer);
    }

    if (url.pathname.startsWith('/api/hiorg/')) {
      return verarbeiteHiorgKalender(anfrage, umgebung);
    }

    if (
      url.pathname === FUEHRERSCHEIN_VORLAGE_PFAD ||
      url.pathname === FUEHRERSCHEIN_VORLAGE_DATEI_PFAD
    ) {
      return verarbeiteFuehrerscheinVorlage(anfrage, umgebung, benutzer);
    }

    if (
      url.pathname === FUEHRERSCHEIN_ANGABEN_PFAD ||
      url.pathname.startsWith(`${FUEHRERSCHEIN_ANGABEN_PFAD}/`)
    ) {
      return verarbeiteFuehrerscheinAngaben(anfrage, umgebung, benutzer);
    }

    if (url.pathname === FUEHRERSCHEIN_LISTE_SENDEN_PFAD) {
      return verarbeiteFuehrerscheinListeSenden(anfrage, umgebung, benutzer);
    }

    if (
      url.pathname === EHRUNGSANTRAG_VORLAGE_PFAD ||
      url.pathname === EHRUNGSANTRAG_VORLAGE_DATEI_PFAD
    ) {
      return verarbeiteEhrungsantragVorlage(anfrage, umgebung, benutzer);
    }

    if (url.pathname === VORLAGEN_UEBERSICHT_PFAD) {
      return verarbeiteVorlagenUebersicht(anfrage, umgebung);
    }

    const listenVorlage = teilnehmendenlisteVorlage(url.pathname);
    if (listenVorlage) {
      return verarbeiteTeilnehmendenlisteVorlage(listenVorlage, anfrage, umgebung, benutzer);
    }

    if (url.pathname === EHRUNGEN_PFAD || url.pathname.startsWith(`${EHRUNGEN_PFAD}/`)) {
      return verarbeiteEhrungen(anfrage, umgebung, benutzer);
    }

    // Vor der Fahrzeugverarbeitung, weil der Bericht kein einzelnes Fahrzeug
    // adressiert und deren UUID-Pfade ihn sonst als unbekannt abwiesen.
    if (url.pathname === KM_BERICHT_PFAD || url.pathname === KM_BERICHT_SENDEN_PFAD) {
      return verarbeiteKmBericht(anfrage, umgebung, benutzer);
    }

    // Wie beim Kilometerstandsbericht vor der Fahrzeugverarbeitung: deren
    // UUID-Pfade wiesen "einreichungen" sonst als unbekannt ab.
    if (url.pathname === EINREICHUNGEN_PFAD || url.pathname.startsWith(`${EINREICHUNGEN_PFAD}/`)) {
      return verarbeiteEinreichungen(anfrage, umgebung, benutzer);
    }

    if (url.pathname === '/api/fahrzeuge' || url.pathname.startsWith('/api/fahrzeuge/')) {
      return verarbeiteFahrzeuge(anfrage, umgebung, benutzer);
    }

    // Wie bei den Fahrzeugen vor der Materialverarbeitung: deren UUID-Pfade
    // wiesen "einreichungen" sonst als unbekannt ab.
    if (
      url.pathname === MATERIAL_EINREICHUNGEN_PFAD ||
      url.pathname.startsWith(`${MATERIAL_EINREICHUNGEN_PFAD}/`)
    ) {
      return verarbeiteMaterialEinreichungen(anfrage, umgebung, benutzer);
    }

    if (url.pathname === '/api/material' || url.pathname.startsWith('/api/material/')) {
      return verarbeiteMaterial(anfrage, umgebung, benutzer);
    }

    if (url.pathname === '/api/angebotswesen' || url.pathname.startsWith('/api/angebotswesen/')) {
      return verarbeiteAngebotswesen(anfrage, umgebung, benutzer);
    }

    if (url.pathname === '/api/einsatzplanung' || url.pathname.startsWith('/api/einsatzplanung/')) {
      return verarbeiteEinsatzplanung(anfrage, umgebung, benutzer);
    }

    if (url.pathname === KALENDER_PFAD || url.pathname.startsWith(`${KALENDER_PFAD}/`)) {
      return verarbeiteKalender(anfrage, umgebung, benutzer);
    }

    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return fehlerAntwort('API_NICHT_GEFUNDEN', 'API-Endpunkt nicht gefunden.', 404);
    }

    // Gedruckte QR-Codes zeigen auf feste Kurzpfade statt auf die Hash-Route,
    // damit sie eine spätere Routenumstellung überleben (siehe
    // docs/konzept-fahrzeuge.md, Abschnitt 4). Access ist bereits geprüft.
    if (anfrage.method === 'GET' && url.pathname.startsWith('/f/')) {
      const weiterleitung = kurzlinkWeiterleitung(url.pathname);
      if (weiterleitung) return weiterleitung;
      return fehlerAntwort('FAHRZEUGE_KURZLINK_UNGUELTIG', 'Unbekannter Kurzlink.', 404);
    }

    // OAuth-Anmeldung bei HiOrg: beides sind Seitenaufrufe (Weiterleitungen),
    // keine API-Aufrufe, und liegen deshalb außerhalb von /api/. Access ist
    // bereits geprüft; die Token bleiben vollständig im Worker (hiorg-api.ts).
    if (url.pathname === HIORG_VERBINDEN_PFAD) {
      return verarbeiteHiorgVerbinden(anfrage, umgebung);
    }
    if (url.pathname === HIORG_RUECKRUF_PFAD) {
      return verarbeiteHiorgRueckruf(anfrage, umgebung, benutzer);
    }

    if (anfrage.method !== 'GET' && anfrage.method !== 'HEAD') {
      return fehlerAntwort('METHODE_NICHT_ERLAUBT', 'Methode nicht erlaubt.', 405, {
        Allow: 'GET, HEAD',
      });
    }

    return assetAntwort(anfrage, umgebung, url.pathname);
  },
  /**
   * Eingehende Mail des Postfachs (Email Routing, Catch-all → Worker). Kein HTTP-Pfad und damit kein
   * Eintrag in `OEFFENTLICHE_MUSTER`: der Zugriff ist die Einrichtung von Email Routing im Konto.
   */
  async email(nachricht: ForwardableEmailMessage, umgebung: Env): Promise<void> {
    await verarbeiteEingehendeMail(nachricht, umgebung);
  },
} satisfies ExportedHandler<Env>;
