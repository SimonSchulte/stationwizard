import type { Benutzer } from './anmeldung';
import { fehlerAntwort, jsonAntwort } from './antwort';
import { ermittleAnzeigename } from './anzeigename';
import { personalLesen } from './hiorg-api';
import { type HiorgApiKonfiguration, leseZugang } from './hiorg-gemeinsam';
import { filterePersonal, leseMitgliedSeit as leseDatum } from './hiorg-personal-felder';
import { istObjekt, leseJsonKoerper } from './json-lesen';
import { berlinerKalendertag } from './kalender';
import { datum, kopfzelle, MAIL_FARBEN, maskiere, zelle } from './mail-format';
import {
  type MailNachricht,
  type MailVersandKonfiguration,
  VersandFehler,
  VERSANDFEHLER_ANTWORTEN,
  waehleVersand,
} from './mail-versand';
import { leseEinstellungen } from './systemkonfiguration';

/**
 * Versendet die Führerscheinkontrollliste an den Empfänger aus der Systemkonfiguration. Der Körper
 * nennt nur den ersten Tag; Empfänger und Text kommen nie vom Client. Die Namen holt der Worker mit
 * der HiOrg-Verbindung der sendenden Person, gespeichert werden sie nicht. Führerscheinnummern
 * stehen bewusst nicht in der Mail.
 */

export const FUEHRERSCHEIN_LISTE_SENDEN_PFAD = '/api/personal/fuehrerschein-kontrollliste/senden';

export interface FuehrerscheinListeKonfiguration
  extends HiorgApiKonfiguration, MailVersandKonfiguration {}

export interface KontrolllisteZeile {
  name: string;
  geprueftAm: string;
  geprueftVon: string;
}

function zeitpunkt(iso: string): string {
  const am = new Date(iso);
  const uhrzeit = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    hour: '2-digit',
    minute: '2-digit',
  }).format(am);
  return `${datum(berlinerKalendertag(am))}, ${uhrzeit} Uhr`;
}

export function kontrolllisteAlsNachricht(
  zeilen: readonly KontrolllisteZeile[],
  seit: string,
  an: string,
  betreff: string,
  heute: string,
): MailNachricht {
  const zeitraum = seit === heute ? datum(heute) : `${datum(seit)} bis ${datum(heute)}`;
  const anzahl = zeilen.length === 1 ? '1 Führerschein' : `${zeilen.length} Führerscheine`;
  const einleitung = `${anzahl} geprüft, ${zeitraum}.`;
  return {
    an,
    betreff: `${betreff} (${zeitraum})`,
    text: [
      einleitung,
      '',
      ...zeilen.map((z) => `${z.name} – ${zeitpunkt(z.geprueftAm)} – ${z.geprueftVon}`),
    ].join('\n'),
    html:
      `<div style="font-family:Arial,sans-serif;color:${MAIL_FARBEN.text};">` +
      `<p>${maskiere(einleitung)}</p><table style="border-collapse:collapse;"><thead><tr>` +
      `${kopfzelle('Name')}${kopfzelle('Geprüft am')}${kopfzelle('Geprüft von')}</tr></thead><tbody>` +
      zeilen
        .map(
          (z) =>
            `<tr>${zelle(maskiere(z.name))}${zelle(zeitpunkt(z.geprueftAm))}` +
            `${zelle(maskiere(z.geprueftVon))}</tr>`,
        )
        .join('') +
      '</tbody></table></div>',
  };
}

async function senden(
  seit: string,
  anfrage: Request,
  umgebung: FuehrerscheinListeKonfiguration,
  db: D1Database,
  identitaet: Benutzer,
): Promise<Response> {
  const einstellungen = await leseEinstellungen(db);
  const empfaenger = einstellungen.fuehrerscheinEmpfaenger;
  if (empfaenger === '') {
    return fehlerAntwort(
      'FUEHRERSCHEIN_LISTE_EMPFAENGER_FEHLT',
      'Für die Führerscheinkontrollliste ist kein Empfänger hinterlegt.',
      409,
    );
  }
  const { results } = await db
    .prepare(
      `SELECT hiorg_id, geprueft_am, geprueft_von FROM fuehrerschein_angaben
       WHERE geprueft_am IS NOT NULL`,
    )
    .all<{ hiorg_id: string; geprueft_am: string; geprueft_von: string }>();
  const geprueft = results.filter(
    (zeile) => berlinerKalendertag(new Date(zeile.geprueft_am)) >= seit,
  );
  if (geprueft.length === 0) {
    return fehlerAntwort(
      'FUEHRERSCHEIN_LISTE_LEER',
      'In diesem Zeitraum ist keine Prüfung erfasst.',
      409,
    );
  }

  const zugang = await leseZugang(umgebung, anfrage);
  if (!zugang) {
    return fehlerAntwort(
      'HIORG_API_KONFIGURATION_FEHLT',
      'Die HiOrg-Server-API ist noch nicht eingerichtet.',
      503,
    );
  }
  const personal = await personalLesen(zugang, identitaet.email, filterePersonal);
  if (personal instanceof Response) return personal;
  const namen = new Map(personal.map((p) => [p.id, `${p.nachname}, ${p.vorname}`]));
  const pruefer = new Map<string, string>();
  for (const email of new Set(geprueft.map((zeile) => zeile.geprueft_von))) {
    pruefer.set(email, await ermittleAnzeigename(db, email));
  }
  const zeilen = geprueft
    .map((zeile) => ({
      name: namen.get(zeile.hiorg_id) ?? 'Nicht mehr im aktiven HiOrg-Personal',
      geprueftAm: zeile.geprueft_am,
      geprueftVon: pruefer.get(zeile.geprueft_von) ?? '',
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));

  const heute = berlinerKalendertag(new Date());
  try {
    const versand = await waehleVersand(einstellungen.fuehrerscheinVersandweg, umgebung);
    await versand.sende(
      kontrolllisteAlsNachricht(
        zeilen,
        seit,
        empfaenger,
        einstellungen.fuehrerscheinBetreff,
        heute,
      ),
    );
  } catch (ursache) {
    if (!(ursache instanceof VersandFehler)) throw ursache;
    const { code, status } = VERSANDFEHLER_ANTWORTEN[ursache.grund];
    return fehlerAntwort(code, 'Die Liste konnte nicht versendet werden.', status);
  }
  console.info('FUEHRERSCHEIN_LISTE_GESENDET', zeilen.length);
  return jsonAntwort({ gesendetAn: empfaenger, anzahl: zeilen.length });
}

export async function verarbeiteFuehrerscheinListeSenden(
  anfrage: Request,
  umgebung: FuehrerscheinListeKonfiguration,
  identitaet: Benutzer,
): Promise<Response> {
  if (anfrage.method !== 'POST') {
    return fehlerAntwort('METHODE_NICHT_ERLAUBT', 'Methode nicht erlaubt.', 405, { Allow: 'POST' });
  }
  const db = umgebung.BENUTZER_DB;
  if (!db) {
    return fehlerAntwort(
      'FUEHRERSCHEIN_ANGABEN_KONFIGURATION_FEHLT',
      'Die Führerscheinangaben sind noch nicht eingerichtet.',
      503,
    );
  }
  const koerper = await leseJsonKoerper(anfrage, 1024, {
    inhaltstyp: 'FUEHRERSCHEIN_LISTE_INHALTSTYP_UNGUELTIG',
    zuGross: 'FUEHRERSCHEIN_LISTE_ZU_GROSS',
    unlesbar: 'FUEHRERSCHEIN_LISTE_UNGUELTIG',
  });
  if (koerper instanceof Response) return koerper;
  const inhalt = koerper.inhalt;
  const seit =
    istObjekt(inhalt) && Object.keys(inhalt).join() === 'seit'
      ? leseDatum(inhalt['seit'])
      : undefined;
  if (!seit || seit !== (inhalt as { seit: string }).seit) {
    return fehlerAntwort('FUEHRERSCHEIN_LISTE_UNGUELTIG', 'Ungültiger Zeitraum.', 400);
  }
  try {
    return await senden(seit, anfrage, umgebung, db, identitaet);
  } catch (ursache) {
    console.error(
      'FUEHRERSCHEIN_LISTE_FEHLER',
      ursache instanceof Error ? ursache.message : ursache,
    );
    return fehlerAntwort(
      'FUEHRERSCHEIN_LISTE_FEHLER',
      'Die Führerscheinkontrollliste konnte nicht erstellt werden.',
      502,
    );
  }
}
