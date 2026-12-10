import { ermittleAnzeigename } from './anzeigename';
import { fehlerAntwort, jsonAntwort } from './antwort';
import {
  type FahrzeugeKonfiguration,
  type GeprueftesBenutzerkonto,
  lesePruefeKoerper,
} from './fahrzeuge-gemeinsam';
import { protokolliereAenderung } from './fahrzeuge-protokoll';
import { istObjekt } from './json-lesen';
import { MAIL_FARBEN, maskiere } from './mail-format';
import { VERSANDFEHLER_ANTWORTEN, VersandFehler, waehleVersand } from './mail-versand';
import { type Einstellungen, leseEinstellungen } from './systemkonfiguration';

/**
 * An- und Abmeldung eines Fahrzeugs: der Worker verschickt die Mail an die in der
 * Systemkonfiguration hinterlegten Stellen und vermerkt den Vorgang im Änderungsprotokoll. Der
 * Körper trägt nur die Art und einen kurzen Grund, nie einen Mailtext
 * oder Empfänger: ein vom Client gelieferter Text wäre ein Versandrelais unter fremder Absenderadresse.
 * Der Fahrzeugstatus selbst (Funk, Status 1, 2 und 6) wird außerhalb der Anwendung gegeben; sie
 * führt dort hin (Checkliste) und hält den Versand fest. Die Entscheidung „kritisches Fahrzeug,
 * telefonische Meldung an die LvD gGmbH“ folgt in der Checkliste erst nach dem Versand und ist
 * deshalb weder Teil der Mail noch dieses Vertrags.
 */

export const MELDUNG_ARTEN = ['abmeldung', 'anmeldung'] as const;
export type MeldungsArt = (typeof MELDUNG_ARTEN)[number];

const KOERPER_GRENZE = 2 * 1024;
const GRUND_GRENZE = 200;

interface Eingabe {
  art: MeldungsArt;
  grund: string;
}

function istMeldungsart(wert: unknown): wert is MeldungsArt {
  return typeof wert === 'string' && (MELDUNG_ARTEN as readonly string[]).includes(wert);
}

function enthaeltSteuerzeichen(wert: string): boolean {
  for (const zeichen of wert) {
    const code = zeichen.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

function pruefeEingabe(wert: unknown): Eingabe | null {
  if (!istObjekt(wert)) return null;
  if (Object.keys(wert).some((k) => !['art', 'grund'].includes(k))) return null;
  const art = wert['art'];
  if (!istMeldungsart(art)) return null;

  const grund = wert['grund'] ?? '';
  if (typeof grund !== 'string') return null;
  const getrimmt = grund.trim();
  if (getrimmt.length > GRUND_GRENZE || enthaeltSteuerzeichen(getrimmt)) return null;

  return { art, grund: getrimmt };
}

export interface MeldungStelle {
  name: string;
  adressen: string[];
}

/** Die Stellen in der Reihenfolge, in der sie benannt werden; fehlende Adressen bleiben leer. */
export function meldungsStellen(einstellungen: Einstellungen): MeldungStelle[] {
  const liste = (wert: string): string[] =>
    wert
      .split(',')
      .map((a) => a.trim())
      .filter((a) => a !== '');
  return [
    { name: 'Amt für Bevölkerungsschutz', adressen: liste(einstellungen.meldungAmtEmpfaenger) },
    { name: 'Leitstelle Bielefeld', adressen: liste(einstellungen.meldungLeitstelleEmpfaenger) },
    { name: 'LvD gGmbH', adressen: liste(einstellungen.meldungLvdEmpfaenger) },
    { name: 'ASB Einsatzzentrale', adressen: liste(einstellungen.meldungAsbEmpfaenger) },
  ];
}

interface FahrzeugKopf {
  bezeichnung: string;
  funkrufname: string;
  kennzeichen: string;
}

function berlinerZeit(zeitpunkt: Date): string {
  return new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(zeitpunkt);
}

/** Bezeichnung für Betreff und Text: Funkrufname, wenn vorhanden, sonst die Bezeichnung. */
function fahrzeugName(f: FahrzeugKopf): string {
  const rufname = f.funkrufname.trim();
  return rufname !== '' ? rufname : f.bezeichnung;
}

export function baueMeldungNachricht(
  eingabe: Eingabe,
  fahrzeug: FahrzeugKopf,
  betreffVorlage: string,
  absender: string,
  zeitpunkt: Date,
  kontakt: string,
): { betreff: string; zeilen: string[] } {
  const name = fahrzeugName(fahrzeug);
  const kennzeichen = fahrzeug.kennzeichen.trim();
  const kennung = kennzeichen !== '' ? `${name} (${kennzeichen})` : name;
  const zeilen: string[] = [];
  if (eingabe.art === 'abmeldung') {
    zeilen.push(
      `Das Fahrzeug ${kennung} ist seit ${berlinerZeit(zeitpunkt)} Uhr abgemeldet (Status 6, nicht einsatzbereit).`,
    );
  } else {
    zeilen.push(
      `Das Fahrzeug ${kennung} ist seit ${berlinerZeit(zeitpunkt)} Uhr wieder angemeldet ` +
        '(Status 1 und Status 2 gegeben, einsatzbereit).',
    );
  }
  if (eingabe.grund !== '') zeilen.push(`Grund: ${eingabe.grund}`);
  if (kontakt !== '') zeilen.push(`Für Rückfragen wenden Sie sich an:\n${kontakt}`);
  zeilen.push(`Gesendet von ${absender}.`);
  return { betreff: `${betreffVorlage}: ${kennung}`, zeilen };
}

/**
 * Sendet die Meldung und protokolliert sie. Antwortet mit den Stellen, an die gesendet wurde, und
 * denen ohne hinterlegte Adresse (`ohneAdresse`), damit die Oberfläche sie benennen kann. Ohne
 * jede Adresse wird nichts gesendet (409).
 */
export async function sendeFahrzeugMeldung(
  anfrage: Request,
  db: D1Database,
  umgebung: FahrzeugeKonfiguration,
  fahrzeugId: string,
  identitaet: GeprueftesBenutzerkonto,
): Promise<Response> {
  const konfigDb = umgebung.BENUTZER_DB;
  if (!konfigDb) {
    return fehlerAntwort(
      'SYSTEMKONFIGURATION_KONFIGURATION_FEHLT',
      'Die Systemkonfiguration ist noch nicht eingerichtet.',
      503,
    );
  }

  const gelesen = await lesePruefeKoerper(anfrage, KOERPER_GRENZE);
  if (gelesen instanceof Response) return gelesen;
  const eingabe = pruefeEingabe(gelesen.inhalt);
  if (!eingabe) {
    return fehlerAntwort('FAHRZEUGMELDUNG_DATEI_UNGUELTIG', 'Ungültige Meldung.', 400);
  }

  const fahrzeug = await db
    .prepare('SELECT bezeichnung, funkrufname, kennzeichen FROM fahrzeuge WHERE id = ?')
    .bind(fahrzeugId)
    .first<FahrzeugKopf>();
  if (!fahrzeug) {
    return fehlerAntwort('FAHRZEUG_NICHT_GEFUNDEN', 'Fahrzeug nicht gefunden.', 404);
  }

  const einstellungen = await leseEinstellungen(konfigDb);
  const stellen = meldungsStellen(einstellungen);
  const mitAdresse = stellen.filter((s) => s.adressen.length > 0);
  const ohneAdresse = stellen.filter((s) => s.adressen.length === 0).map((s) => s.name);
  // Eine Adresse, die bei mehreren Stellen steht, bekommt die Mail nur einmal.
  const gesehen = new Set<string>();
  const empfaenger = mitAdresse
    .flatMap((s) => s.adressen)
    .filter((a) => !gesehen.has(a.toLowerCase()) && gesehen.add(a.toLowerCase()));
  if (empfaenger.length === 0) {
    return fehlerAntwort(
      'FAHRZEUGMELDUNG_EMPFAENGER_FEHLT',
      'Es ist keine Empfängeradresse hinterlegt.',
      409,
    );
  }

  const jetzt = new Date();
  const absender = await ermittleAnzeigename(konfigDb, identitaet.email);
  const { betreff, zeilen } = baueMeldungNachricht(
    eingabe,
    fahrzeug,
    eingabe.art === 'abmeldung'
      ? einstellungen.meldungBetreffAbmeldung
      : einstellungen.meldungBetreffAnmeldung,
    absender,
    jetzt,
    einstellungen.meldungKontakt,
  );
  const html = `<div style="font-family:Arial,sans-serif;color:${MAIL_FARBEN.text};font-size:14px;line-height:1.5">${zeilen
    .map((z) => `<p style="margin:0 0 8px">${maskiere(z).replaceAll('\n', '<br>')}</p>`)
    .join('')}</div>`;

  try {
    const versand = await waehleVersand(einstellungen.meldungVersandweg, umgebung);
    await versand.sende({
      an: empfaenger[0] as string,
      weitereEmpfaenger: empfaenger.slice(1),
      betreff,
      text: zeilen.join('\n'),
      html,
    });
  } catch (ursache) {
    if (ursache instanceof VersandFehler) {
      const { code, status } = VERSANDFEHLER_ANTWORTEN[ursache.grund];
      return fehlerAntwort(code, 'Die Meldung konnte nicht versendet werden.', status);
    }
    throw ursache;
  }

  // Die Mail ist raus: ein Fehler beim Protokollieren darf das nicht als Fehlschlag erscheinen lassen.
  try {
    const stellenNamen = mitAdresse.map((s) => s.name).join(', ');
    await protokolliereAenderung(
      db,
      fahrzeugId,
      identitaet.email,
      `${eingabe.art === 'abmeldung' ? 'Fahrzeug abgemeldet' : 'Fahrzeug angemeldet'}; ` +
        `E-Mail an ${stellenNamen}`,
    );
  } catch (ursache) {
    console.error(
      'FAHRZEUGMELDUNG_PROTOKOLL_FEHLER',
      ursache instanceof Error ? ursache.message : ursache,
    );
  }

  // Bewusst ohne Adressen im Log: sie sind Konfiguration, keine Betriebsmeldung.
  console.info('FAHRZEUGMELDUNG_GESENDET', eingabe.art, empfaenger.length);
  return jsonAntwort({
    art: eingabe.art,
    gesendetAn: mitAdresse.map((s) => s.name),
    ohneAdresse,
    gesendetAm: jetzt.toISOString(),
    gesendetVon: identitaet.email,
    versandweg: einstellungen.meldungVersandweg,
  });
}
