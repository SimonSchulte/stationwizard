import type { Benutzer } from './anmeldung';
import { fehlerAntwort, jsonAntwort } from './antwort';
import { istObjekt, leseJsonBegrenzt } from './json-lesen';
import { hatEineRolle, leseRolle, type RollenKonfiguration } from './rollen';
import {
  istVersandweg,
  versandwegVerfuegbar,
  VERSANDWEGE,
  type MailVersandKonfiguration,
  type Versandweg,
} from './mail-versand';

/**
 * Betriebseinstellungen, die zur Laufzeit in der Oberfläche gesetzt werden.
 * Ausdrücklich **keine** Zugangsdaten: Absenderadresse und API-Token bleiben
 * Secrets am Worker, weil alles in dieser Tabelle über die API auslesbar ist
 * (siehe `worker/migrations/benutzer/0005_systemkonfiguration.sql`).
 *
 * Die Tabelle ist ein Schlüssel-Wert-Speicher, der Vertrag ist es nicht:
 * welche Schlüssel es gibt und welche Werte gelten, steht ausschließlich in
 * `EINSTELLUNGEN`. Ein unbekannter Schlüssel wird abgelehnt, nie gespeichert.
 */

export interface SystemkonfigurationKonfiguration
  extends MailVersandKonfiguration, RollenKonfiguration {
  BENUTZER_DB?: D1Database;
}

export const SYSTEMKONFIGURATION_PFAD = '/api/systemkonfiguration';

const KOERPER_GRENZE = 8 * 1024;
const EMAIL_MUSTER = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BETREFF_GRENZE = 120;

export interface Einstellungen {
  /** Empfänger des Kilometerstandsberichts; leer heißt "noch nicht festgelegt". */
  kmBerichtEmpfaenger: string;
  kmBerichtVersandweg: Versandweg;
  kmBerichtBetreff: string;
  /** Ampel-Schwellenwerte der Kilometerübersicht in Monaten Puffer, siehe Frontend-Modell. */
  kmAmpelSchwellenwertGelbMonate: number;
  kmAmpelSchwellenwertRotMonate: number;
  /** Standardempfänger der Materialberichte; im Sendedialog überschreibbar. */
  materialBestellscheinEmpfaenger: string;
  materialMaengelLandEmpfaenger: string;
  materialMaengelSegEmpfaenger: string;
  materialVersandweg: Versandweg;
  materialBetreff: string;
  /** Organisationsstammdaten für Formulare (Ehrungsantrag): Landesverband und Regionalverband. */
  organisationLandesverband: string;
  organisationRegionalverband: string;
  /** Einheit, mit der die Schadens- und Verlustmeldung vorbelegt wird (Vorgänge). */
  vorgangEinheit: string;
  /** Empfänger der gesendeten Meldung; mehrere Adressen durch Komma getrennt, leer = nicht festgelegt. */
  vorgangEmpfaenger: string;
  vorgangVersandweg: Versandweg;
  vorgangBetreff: string;
  /**
   * An- und Abmeldung von Fahrzeugen: Empfänger je Stelle (mehrere Adressen durch Komma getrennt,
   * leer = nicht festgelegt), Telefonnummer der LvD gGmbH für die telefonische Meldung kritischer
   * Fahrzeuge, Versandweg und die beiden Betreffs.
   */
  meldungAmtEmpfaenger: string;
  meldungLeitstelleEmpfaenger: string;
  meldungLvdEmpfaenger: string;
  meldungAsbEmpfaenger: string;
  meldungLvdTelefon: string;
  meldungVersandweg: Versandweg;
  meldungBetreffAbmeldung: string;
  meldungBetreffAnmeldung: string;
  /** Ansprechpartner für Rückfragen, eine Person je Zeile (Name, E-Mail, Telefon); steht in der Mail. */
  meldungKontakt: string;
}

/**
 * Wer die Materialeinstellungen ändern darf. Erste an eine Hauptrolle gebundene
 * Einstellung des Projekts: eine Standard-Empfängeradresse bestimmt, wohin
 * Bestellscheine und Mängelanzeigen gehen, und das ist eine Führungsentscheidung.
 * `zugfuehrung` steht ausdrücklich in der Aufzählung, nicht implizit.
 */
const MATERIAL_ROLLEN: readonly string[] = ['zugfuehrung', 'gruppenfuehrung-sanitaet'];

/** Organisationsstammdaten bestimmen, was auf jedem Antrag steht; das entscheidet die Zugführung. */
const ORGANISATION_ROLLEN: readonly string[] = ['zugfuehrung'];

/** Die Meldung an die empfangende Stelle zu verschicken und ihre Vorbelegung zu bestimmen, ist Führungssache. */
const VORGANG_ROLLEN: readonly string[] = ['zugfuehrung'];

/**
 * Die Empfänger der An- und Abmeldung bestimmen, welche Behörden und Leitstellen eine Mail im
 * Namen der Einheit bekommen; das ist Führungssache.
 */
const MELDUNG_ROLLEN: readonly string[] = ['zugfuehrung'];

const TELEFON_GRENZE = 40;
const TELEFON_MUSTER = /^[0-9+()/\-. ]*$/;

/** Telefonnummer: nur Ziffern und die üblichen Trennzeichen; leer ist erlaubt. */
function pruefeTelefon(wert: unknown): string | null {
  if (typeof wert !== 'string') return null;
  const nummer = wert.trim();
  if (nummer.length > TELEFON_GRENZE || !TELEFON_MUSTER.test(nummer)) return null;
  return nummer;
}

const KONTAKT_ZEILEN_MAX = 5;
const KONTAKT_ZEILE_GRENZE = 200;

/**
 * Ansprechpartner für Rückfragen, eine Person je Zeile (frei: Name, E-Mail, Telefon). Leer ist
 * erlaubt; Zeilenumbrüche trennen die Personen, sonst keine Steuerzeichen.
 */
export function pruefeKontakte(wert: unknown): string | null {
  if (typeof wert !== 'string') return null;
  const zeilen = wert
    .split(/\r\n|\r|\n/)
    .map((z) => z.trim())
    .filter((z) => z !== '');
  if (zeilen.length > KONTAKT_ZEILEN_MAX) return null;
  if (zeilen.some((z) => z.length > KONTAKT_ZEILE_GRENZE || enthaeltSteuerzeichen(z))) return null;
  return zeilen.join('\n');
}

const EINHEIT_GRENZE = 40;
const EMPFAENGER_MAX = 5;

/** Einheit der Meldung: passt in das einzeilige Feld des Formulars; leer ist erlaubt. */
function pruefeEinheit(wert: unknown): string | null {
  if (typeof wert !== 'string') return null;
  const einheit = wert.trim();
  if (einheit.length > EINHEIT_GRENZE || enthaeltSteuerzeichen(einheit)) return null;
  return einheit;
}

/**
 * Mehrere Empfänger, durch Komma oder Semikolon getrennt; jede Adresse wird einzeln geprüft,
 * doppelte entfallen. Leer ist gültig (noch nicht festgelegt, der Versand ist dann gesperrt).
 */
export function pruefeEmpfaengerListe(wert: unknown): string | null {
  if (typeof wert !== 'string') return null;
  const teile = wert
    .split(/[,;]/)
    .map((t) => t.trim())
    .filter((t) => t !== '');
  if (teile.length === 0) return '';
  const eindeutig = [...new Set(teile)];
  if (eindeutig.length > EMPFAENGER_MAX) return null;
  if (!eindeutig.every((a) => a.length <= 254 && EMAIL_MUSTER.test(a))) return null;
  return eindeutig.join(', ');
}

const ORGANISATIONSNAME_GRENZE = 100;

/** Leerer Name ist gültig (noch nicht festgelegt); keine Steuerzeichen, begrenzte Länge. */
function pruefeOrganisationsname(wert: unknown): string | null {
  if (typeof wert !== 'string') return null;
  const name = wert.trim();
  if (name.length > ORGANISATIONSNAME_GRENZE || enthaeltSteuerzeichen(name)) return null;
  return name;
}

interface Beschreibung<S extends keyof Einstellungen> {
  /** Spaltenwert in der Tabelle; bewusst stabil und unabhängig vom Feldnamen. */
  schluessel: string;
  standard: Einstellungen[S];
  pruefe(wert: unknown): Einstellungen[S] | null;
  /**
   * Hauptrollen, die diesen Schlüssel **ändern** dürfen. Fehlt die Angabe, darf
   * jede geprüfte Identität schreiben – der Bestand bleibt damit unverändert
   * ("Rechte vorerst alle, Rollen später"). Gelesen werden alle Schlüssel von
   * jeder geprüften Identität; in dieser Tabelle stehen keine Zugangsdaten.
   */
  erfordertRolle?: readonly string[];
}

/**
 * Eine leere Empfängeradresse ist gültig: sie ist der Auslieferungszustand und
 * unterscheidet sich von einer falsch geschriebenen Adresse, die abgelehnt wird.
 */
function pruefeEmpfaenger(wert: unknown): string | null {
  if (typeof wert !== 'string') return null;
  const adresse = wert.trim();
  if (adresse === '') return '';
  if (adresse.length > 254 || !EMAIL_MUSTER.test(adresse)) return null;
  return adresse;
}

/** Steuerzeichen, die in keinem Kopfzeilenwert etwas zu suchen haben. */
function enthaeltSteuerzeichen(wert: string): boolean {
  for (const zeichen of wert) {
    const code = zeichen.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/**
 * Der Betreff landet in einem Mailkopf. Zeilenumbrüche und Steuerzeichen sind
 * deshalb verboten – nicht weil die heutigen Versandwege sie durchreichen
 * würden, sondern damit das auch für einen künftigen Adapter gilt, der rohes
 * MIME baut.
 */
function pruefeBetreff(wert: unknown): string | null {
  if (typeof wert !== 'string') return null;
  const betreff = wert.trim();
  if (betreff === '' || betreff.length > BETREFF_GRENZE) return null;
  if (enthaeltSteuerzeichen(betreff)) return null;
  return betreff;
}

/** Obergrenze in Monaten – schon drei Jahre Puffer sind fachlich sinnlos, aber technisch ungefährlich. */
const AMPEL_SCHWELLENWERT_GRENZE = 36;

/**
 * Ganzzahliger Monatswert zwischen 0 und `AMPEL_SCHWELLENWERT_GRENZE`. Anders
 * als die übrigen Felder in Text gespeichert (`wert TEXT`), deshalb hier auch
 * die aus D1 zurückgelesene Zeichenkette annehmen, nicht nur die Zahl aus der
 * Eingabe-JSON.
 */
function pruefeAmpelSchwellenwert(wert: unknown): number | null {
  const zahl = typeof wert === 'number' ? wert : typeof wert === 'string' ? Number(wert) : NaN;
  if (!Number.isInteger(zahl) || zahl < 0 || zahl > AMPEL_SCHWELLENWERT_GRENZE) return null;
  return zahl;
}

const EINSTELLUNGEN: { [S in keyof Einstellungen]: Beschreibung<S> } = {
  kmBerichtEmpfaenger: {
    schluessel: 'km_bericht_empfaenger',
    standard: '',
    pruefe: pruefeEmpfaenger,
  },
  kmBerichtVersandweg: {
    schluessel: 'km_bericht_versandweg',
    standard: 'email-routing',
    pruefe: (wert) => (istVersandweg(wert) ? wert : null),
  },
  kmBerichtBetreff: {
    schluessel: 'km_bericht_betreff',
    standard: 'Kilometerstandsbericht',
    pruefe: pruefeBetreff,
  },
  kmAmpelSchwellenwertGelbMonate: {
    schluessel: 'km_ampel_schwellenwert_gelb_monate',
    standard: 1,
    pruefe: pruefeAmpelSchwellenwert,
  },
  kmAmpelSchwellenwertRotMonate: {
    schluessel: 'km_ampel_schwellenwert_rot_monate',
    standard: 3,
    pruefe: pruefeAmpelSchwellenwert,
  },
  materialBestellscheinEmpfaenger: {
    schluessel: 'material_bestellschein_empfaenger',
    standard: '',
    pruefe: pruefeEmpfaenger,
    erfordertRolle: MATERIAL_ROLLEN,
  },
  materialMaengelLandEmpfaenger: {
    schluessel: 'material_maengel_land_empfaenger',
    standard: '',
    pruefe: pruefeEmpfaenger,
    erfordertRolle: MATERIAL_ROLLEN,
  },
  materialMaengelSegEmpfaenger: {
    schluessel: 'material_maengel_seg_empfaenger',
    standard: '',
    pruefe: pruefeEmpfaenger,
    erfordertRolle: MATERIAL_ROLLEN,
  },
  materialVersandweg: {
    schluessel: 'material_versandweg',
    standard: 'email-routing',
    pruefe: (wert) => (istVersandweg(wert) ? wert : null),
    erfordertRolle: MATERIAL_ROLLEN,
  },
  materialBetreff: {
    schluessel: 'material_betreff',
    standard: 'Materialmeldung',
    pruefe: pruefeBetreff,
    erfordertRolle: MATERIAL_ROLLEN,
  },
  organisationLandesverband: {
    schluessel: 'organisation_landesverband',
    standard: '',
    pruefe: pruefeOrganisationsname,
    erfordertRolle: ORGANISATION_ROLLEN,
  },
  organisationRegionalverband: {
    schluessel: 'organisation_regionalverband',
    standard: '',
    pruefe: pruefeOrganisationsname,
    erfordertRolle: ORGANISATION_ROLLEN,
  },
  vorgangEinheit: {
    schluessel: 'vorgang_einheit',
    standard: 'BI EE 04',
    pruefe: pruefeEinheit,
    erfordertRolle: VORGANG_ROLLEN,
  },
  vorgangEmpfaenger: {
    schluessel: 'vorgang_empfaenger',
    standard: '',
    pruefe: pruefeEmpfaengerListe,
    erfordertRolle: VORGANG_ROLLEN,
  },
  vorgangVersandweg: {
    schluessel: 'vorgang_versandweg',
    standard: 'email-routing',
    pruefe: (wert) => (istVersandweg(wert) ? wert : null),
    erfordertRolle: VORGANG_ROLLEN,
  },
  vorgangBetreff: {
    schluessel: 'vorgang_betreff',
    standard: 'Schadens- und Verlustmeldung',
    pruefe: pruefeBetreff,
    erfordertRolle: VORGANG_ROLLEN,
  },
  meldungAmtEmpfaenger: {
    schluessel: 'meldung_amt_empfaenger',
    standard: '',
    pruefe: pruefeEmpfaengerListe,
    erfordertRolle: MELDUNG_ROLLEN,
  },
  meldungLeitstelleEmpfaenger: {
    schluessel: 'meldung_leitstelle_empfaenger',
    standard: '',
    pruefe: pruefeEmpfaengerListe,
    erfordertRolle: MELDUNG_ROLLEN,
  },
  meldungLvdEmpfaenger: {
    schluessel: 'meldung_lvd_empfaenger',
    standard: '',
    pruefe: pruefeEmpfaengerListe,
    erfordertRolle: MELDUNG_ROLLEN,
  },
  meldungAsbEmpfaenger: {
    schluessel: 'meldung_asb_empfaenger',
    standard: '',
    pruefe: pruefeEmpfaengerListe,
    erfordertRolle: MELDUNG_ROLLEN,
  },
  meldungLvdTelefon: {
    schluessel: 'meldung_lvd_telefon',
    standard: '',
    pruefe: pruefeTelefon,
    erfordertRolle: MELDUNG_ROLLEN,
  },
  meldungVersandweg: {
    schluessel: 'meldung_versandweg',
    standard: 'email-routing',
    pruefe: (wert) => (istVersandweg(wert) ? wert : null),
    erfordertRolle: MELDUNG_ROLLEN,
  },
  meldungBetreffAbmeldung: {
    schluessel: 'meldung_betreff_abmeldung',
    standard: 'Abmeldung Fahrzeug',
    pruefe: pruefeBetreff,
    erfordertRolle: MELDUNG_ROLLEN,
  },
  meldungBetreffAnmeldung: {
    schluessel: 'meldung_betreff_anmeldung',
    standard: 'Anmeldung Fahrzeug',
    pruefe: pruefeBetreff,
    erfordertRolle: MELDUNG_ROLLEN,
  },
  meldungKontakt: {
    schluessel: 'meldung_kontakt',
    standard: '',
    pruefe: pruefeKontakte,
    erfordertRolle: MELDUNG_ROLLEN,
  },
};

const FELDER = Object.keys(EINSTELLUNGEN) as (keyof Einstellungen)[];

/**
 * Liest die gespeicherten Werte und ergänzt fehlende durch den Standard. Ein
 * gespeicherter Wert, der heute nicht mehr gültig ist (etwa ein entfallener
 * Versandweg), fällt ebenfalls auf den Standard zurück, statt den Aufrufer mit
 * einem ungültigen Wert zu versorgen.
 */
export async function leseEinstellungen(db: D1Database): Promise<Einstellungen> {
  const ergebnis = await db
    .prepare('SELECT schluessel, wert FROM systemkonfiguration')
    .all<{ schluessel: string; wert: string }>();
  const gespeichert = new Map(ergebnis.results.map((zeile) => [zeile.schluessel, zeile.wert]));

  const einstellungen = {} as Einstellungen;
  for (const feld of FELDER) {
    const beschreibung = EINSTELLUNGEN[feld];
    const roh = gespeichert.get(beschreibung.schluessel);
    const geprueft = roh === undefined ? null : beschreibung.pruefe(roh);
    // Zuweisung über Object.assign, weil TypeScript den Feldtyp über die
    // Schleifenvariable nicht eng genug führt.
    Object.assign(einstellungen, { [feld]: geprueft ?? beschreibung.standard });
  }
  return einstellungen;
}

/**
 * Ein unbekannter Schlüssel wird abgewiesen, nie gespeichert. Ein **fehlender**
 * Schlüssel heißt dagegen "unverändert": die Oberfläche soll nicht jedes Mal
 * alle Einstellungen kennen müssen, und ein neuer Schlüssel darf einen älteren
 * Aufrufer nicht scheitern lassen.
 */
function pruefeEingabe(wert: unknown): Partial<Einstellungen> | null {
  if (!istObjekt(wert)) return null;
  const unbekannt = Object.keys(wert).some((schluessel) => !FELDER.includes(schluessel as never));
  if (unbekannt) return null;

  const einstellungen: Partial<Einstellungen> = {};
  for (const feld of FELDER) {
    if (!(feld in wert)) continue;
    const geprueft = EINSTELLUNGEN[feld].pruefe(wert[feld]);
    if (geprueft === null) return null;
    Object.assign(einstellungen, { [feld]: geprueft });
  }
  return einstellungen;
}

async function antwortMitEinstellungen(
  einstellungen: Einstellungen,
  umgebung: SystemkonfigurationKonfiguration,
): Promise<Response> {
  const versandwege = await Promise.all(
    VERSANDWEGE.map(async (weg) => ({
      weg,
      verfuegbar: await versandwegVerfuegbar(weg, umgebung),
    })),
  );
  return jsonAntwort({ einstellungen, versandwege });
}

/**
 * Feste Systemkonfigurations-Endpunkte hinter der bereits geprüften Anmeldung.
 * Lesen darf jede geprüfte Identität – in dieser Tabelle stehen ausdrücklich
 * keine Zugangsdaten. Ändern ist es ebenfalls, **außer** für Schlüssel mit
 * `erfordertRolle`; die Materialeinstellungen sind die ersten davon. Für alle
 * übrigen gilt weiter "Rechte vorerst alle, Rollen später" (Migration 0005).
 */
export async function verarbeiteSystemkonfiguration(
  anfrage: Request,
  umgebung: SystemkonfigurationKonfiguration,
  identitaet: Benutzer,
): Promise<Response> {
  const url = new URL(anfrage.url);
  if (url.pathname !== SYSTEMKONFIGURATION_PFAD || url.search || url.hash) {
    return fehlerAntwort(
      'SYSTEMKONFIGURATION_PFAD_UNGUELTIG',
      'Systemkonfigurations-Endpunkt nicht gefunden.',
      404,
    );
  }
  if (anfrage.method !== 'GET' && anfrage.method !== 'PUT') {
    return fehlerAntwort('METHODE_NICHT_ERLAUBT', 'Methode nicht erlaubt.', 405, {
      Allow: 'GET, PUT',
    });
  }

  const db = umgebung.BENUTZER_DB;
  if (!db) {
    return fehlerAntwort(
      'SYSTEMKONFIGURATION_KONFIGURATION_FEHLT',
      'Die Systemkonfiguration ist noch nicht eingerichtet.',
      503,
    );
  }

  try {
    if (anfrage.method === 'GET') {
      return await antwortMitEinstellungen(await leseEinstellungen(db), umgebung);
    }
    return await speichere(anfrage, db, umgebung, identitaet);
  } catch (ursache) {
    console.error(
      'SYSTEMKONFIGURATION_DB_FEHLER',
      ursache instanceof Error ? ursache.message : ursache,
    );
    return fehlerAntwort(
      'SYSTEMKONFIGURATION_DB_FEHLER',
      'Die Systemkonfiguration konnte nicht verarbeitet werden.',
      502,
    );
  }
}

async function speichere(
  anfrage: Request,
  db: D1Database,
  umgebung: SystemkonfigurationKonfiguration,
  identitaet: Benutzer,
): Promise<Response> {
  const inhaltstyp = anfrage.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase();
  if (inhaltstyp !== 'application/json') {
    return fehlerAntwort(
      'SYSTEMKONFIGURATION_INHALTSTYP_UNGUELTIG',
      'Unzulässiger Inhaltstyp.',
      415,
    );
  }
  const gelesen = await leseJsonBegrenzt(anfrage, KOERPER_GRENZE);
  if (!gelesen.erfolg) {
    return gelesen.ursache === 'zu-gross'
      ? fehlerAntwort('SYSTEMKONFIGURATION_DATEI_ZU_GROSS', 'Die Anfrage ist zu groß.', 413)
      : fehlerAntwort('SYSTEMKONFIGURATION_DATEI_UNLESBAR', 'Die Anfrage ist nicht lesbar.', 400);
  }
  const teilEingabe = pruefeEingabe(gelesen.inhalt);
  if (!teilEingabe) {
    return fehlerAntwort('SYSTEMKONFIGURATION_DATEI_UNGUELTIG', 'Ungültige Einstellungen.', 400);
  }

  // Nur tatsächlich geänderte Schlüssel schreiben. Das erfüllt die
  // Sparsamkeitsregel („wiederholte Schreibvorgänge ohne fachliche Änderung
  // vermeiden") und ist zugleich die Grundlage der Rollenprüfung: die
  // Oberfläche sendet immer das vollständige Objekt, ein Wächter auf „Schlüssel
  // kommt im Körper vor" würde deshalb auch die Kilometer-Einstellungen für
  // Helfer sperren, obwohl sie die Materialadressen gar nicht anfassen.
  const bestand = await leseEinstellungen(db);
  const eingabe: Einstellungen = { ...bestand, ...teilEingabe };
  const geaendert = FELDER.filter((feld) => eingabe[feld] !== bestand[feld]);
  if (geaendert.length === 0) return antwortMitEinstellungen(bestand, umgebung);

  const geschuetzt = geaendert.filter((feld) => EINSTELLUNGEN[feld].erfordertRolle);
  if (geschuetzt.length > 0) {
    // Die Rolle wird genau einmal gelesen, und nur wenn ein geschützter
    // Schlüssel überhaupt betroffen ist.
    const zuordnung = await leseRolle(db, identitaet.email);
    const verwehrt = geschuetzt.find(
      (feld) => !hatEineRolle(zuordnung?.rolle ?? null, EINSTELLUNGEN[feld].erfordertRolle ?? []),
    );
    if (verwehrt) {
      return fehlerAntwort(
        'SYSTEMKONFIGURATION_ROLLE_FEHLT',
        EINSTELLUNGEN[verwehrt].erfordertRolle === ORGANISATION_ROLLEN
          ? 'Die Organisationsstammdaten darf nur die Zugführung ändern.'
          : EINSTELLUNGEN[verwehrt].erfordertRolle === MELDUNG_ROLLEN
            ? 'Die Einstellungen der An- und Abmeldung darf nur die Zugführung ändern.'
            : 'Diese Einstellung darf nur die Zugführung oder die Gruppenführung Sanität ändern.',
        403,
      );
    }
  }

  const jetzt = new Date().toISOString();
  // Gemeinsam schreiben: ein halb übernommener Satz Einstellungen wäre ein
  // Zustand, den niemand eingestellt hat.
  await db.batch(
    geaendert.map((feld) =>
      db
        .prepare(
          `INSERT INTO systemkonfiguration (schluessel, wert, geaendert_am, geaendert_von)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(schluessel) DO UPDATE SET
             wert = excluded.wert,
             geaendert_am = excluded.geaendert_am,
             geaendert_von = excluded.geaendert_von`,
        )
        .bind(EINSTELLUNGEN[feld].schluessel, eingabe[feld], jetzt, identitaet.email),
    ),
  );

  return antwortMitEinstellungen(eingabe, umgebung);
}
