import { type Benutzer } from './anmeldung';
import { fehlerAntwort, jsonAntwort } from './antwort';
import { gueltigesToken } from './hiorg-api';
import { HIORG_ID_MUSTER, type HiorgApiKonfiguration, leseZugang } from './hiorg-gemeinsam';
import { leseMitgliedSeit as leseDatum } from './hiorg-personal-felder';
import { type HiorgAbruf, ueberpruefungenAnfordern } from './hiorg-upstream';
import { istObjekt, istText, leseJsonKoerper } from './json-lesen';

/**
 * Datum der letzten in HiOrg dokumentierten Führerscheinüberprüfung
 * (`GET /personal/<Id>/ueberpruefungen`, offizielle Beschreibung: nur lesend und nur je Person).
 *
 * Dieselbe HiOrg-Antwort enthält auch ärztliche Untersuchungen samt Ergebnis und Einschränkungen.
 * Den Worker verlässt ausschließlich `letzte_pruefung` der Überprüfung, deren Bezeichnung
 * „Führerscheinüberprüfung“ enthält; gespeichert oder protokolliert wird nichts davon.
 */

/** Unter den 50 ausgehenden Aufrufen, die der kostenlose Tarif je Anfrage erlaubt. */
export const MAX_PERSONEN_JE_ABRUF = 30;
/** Ein Worker hält höchstens sechs ausgehende Verbindungen gleichzeitig offen. */
const GLEICHZEITIG = 5;

/** Vergleichsform: ohne Groß-/Kleinschreibung, Trennzeichen und Umlautschreibweise. */
function vergleichsform(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replaceAll('ü', 'ue')
    .replace(/[^a-z]/g, '');
}

const GESUCHT = vergleichsform('Führerscheinüberprüfung');

/** `undefined` bei unerwarteter Form, `null` ohne dokumentierte Führerscheinüberprüfung. */
export function letzteFuehrerscheinpruefung(inhalt: unknown): string | null | undefined {
  if (!istObjekt(inhalt) || !Array.isArray(inhalt['data'])) return undefined;
  let letzte: string | null = null;
  for (const eintrag of inhalt['data']) {
    if (!istObjekt(eintrag) || !istObjekt(eintrag['attributes'])) return undefined;
    const { bezeichnung, letzte_pruefung } = eintrag['attributes'];
    if (!istText(bezeichnung) || !vergleichsform(bezeichnung).includes(GESUCHT)) continue;
    const datum = leseDatum(letzte_pruefung);
    if (datum && (letzte === null || datum > letzte)) letzte = datum;
  }
  return letzte;
}

function pruefeIds(inhalt: unknown): string[] | null {
  if (!istObjekt(inhalt) || Object.keys(inhalt).join() !== 'ids') return null;
  const ids = inhalt['ids'];
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_PERSONEN_JE_ABRUF) return null;
  if (!ids.every((id): id is string => istText(id) && HIORG_ID_MUSTER.test(id))) return null;
  return [...new Set(ids)];
}

function fehlerZu(art: Exclude<HiorgAbruf['art'], 'erfolg'>): Response {
  switch (art) {
    // Ob `personal:read` hier genügt, nennt die Beschreibung nicht. Eine Ablehnung trennt deshalb
    // die HiOrg-Verbindung nicht, die für das Personal weiter gilt.
    case 'nicht-autorisiert':
    case 'verboten':
      return fehlerAntwort(
        'HIORG_UEBERPRUEFUNGEN_NICHT_ERLAUBT',
        'Das verbundene HiOrg-Konto darf die Überprüfungen nicht abrufen.',
        403,
      );
    case 'gesperrt':
      return fehlerAntwort(
        'HIORG_API_FUNKTION_GESPERRT',
        'Die Überprüfungen sind in der HiOrg-Lizenz nicht freigeschaltet.',
        502,
      );
    default:
      return fehlerAntwort(
        'HIORG_UEBERPRUEFUNGEN_FEHLGESCHLAGEN',
        'HiOrg hat keine Überprüfungen geliefert.',
        502,
      );
  }
}

/**
 * `POST` mit `{ "ids": [...] }`, weil die Ids nicht in eine Adresse passen; der Aufruf ändert
 * nichts. Personen, die HiOrg nicht beantwortet, fehlen in `ueberpruefungen`.
 */
export async function verarbeiteHiorgUeberpruefungen(
  anfrage: Request,
  umgebung: HiorgApiKonfiguration,
  benutzer: Benutzer,
): Promise<Response> {
  if (anfrage.method !== 'POST') {
    return fehlerAntwort('METHODE_NICHT_ERLAUBT', 'Methode nicht erlaubt.', 405, { Allow: 'POST' });
  }
  if (new URL(anfrage.url).search !== '') {
    return fehlerAntwort('HIORG_ANFRAGE_UNGUELTIG', 'Keine URL-Parameter erlaubt.', 400);
  }
  const koerper = await leseJsonKoerper(anfrage, 8 * 1024, {
    inhaltstyp: 'HIORG_INHALTSTYP_UNGUELTIG',
    zuGross: 'HIORG_ANFRAGE_ZU_GROSS',
    unlesbar: 'HIORG_ANFRAGE_UNGUELTIG',
  });
  if (koerper instanceof Response) return koerper;
  const ids = pruefeIds(koerper.inhalt);
  if (!ids) return fehlerAntwort('HIORG_ANFRAGE_UNGUELTIG', 'Ungültige Personenauswahl.', 400);

  const zugang = await leseZugang(umgebung, anfrage);
  if (!zugang) {
    return fehlerAntwort(
      'HIORG_API_KONFIGURATION_FEHLT',
      'Die HiOrg-Server-API ist noch nicht eingerichtet.',
      503,
    );
  }
  const stand = await gueltigesToken(zugang, benutzer.email);
  if (stand instanceof Response) return stand;

  const ueberpruefungen: { hiorgId: string; letztePruefung: string | null }[] = [];
  let fehler: Exclude<HiorgAbruf['art'], 'erfolg'> | null = null;
  let abbrechen = false;
  const offen = [...ids];
  const arbeiten = async (): Promise<void> => {
    for (let id = offen.shift(); id !== undefined && !abbrechen; id = offen.shift()) {
      const abruf = await ueberpruefungenAnfordern(stand.token.zugang, id);
      if (abruf.art !== 'erfolg') {
        fehler = abruf.art;
        // Eine fehlende Berechtigung gilt für alle; weitere Aufrufe wären vergeblich.
        abbrechen ||= ['nicht-autorisiert', 'verboten', 'gesperrt'].includes(abruf.art);
        continue;
      }
      const letztePruefung = letzteFuehrerscheinpruefung(abruf.inhalt);
      if (letztePruefung === undefined) fehler = 'ungueltig';
      else ueberpruefungen.push({ hiorgId: id, letztePruefung });
    }
  };
  await Promise.all(Array.from({ length: GLEICHZEITIG }, arbeiten));
  if (fehler && (abbrechen || ueberpruefungen.length === 0)) return fehlerZu(fehler);
  return jsonAntwort({ ueberpruefungen });
}
