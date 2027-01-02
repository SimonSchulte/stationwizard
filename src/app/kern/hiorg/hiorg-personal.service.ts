import { Injectable, inject, signal } from '@angular/core';
import { WorkerClient, WorkerFehler } from '../../kern/worker-client';

/**
 * Gemeinsam für Einsatzplanung und Personalmodul. Zweiter HiOrg-Weg neben EFS: die HiOrg-Server-API mit persönlicher
 * OAuth-Anmeldung. Anmeldung, Token und Upstream-Adressen liegen vollständig im
 * Worker (`worker/src/hiorg-api.ts`); hier gibt es nur relative Pfade.
 */
/** Aus `attributes.fahrerlaubnis`; `null`/fehlend ohne bei HiOrg erfasste Fahrerlaubnis. */
export interface HiorgFahrerlaubnis {
  klassen: string[];
  beschraenkung: string | null;
  fuehrerscheinnummer: string | null;
  fuehrerscheindatum: string | null;
}

export interface HiorgPerson {
  id: string;
  vorname: string;
  nachname: string;
  gruppen: string[];
  qualifikationen: { liste: string | null; name: string | null; kurz: string | null }[];
  telefon?: string;
  fahrerlaubnis?: HiorgFahrerlaubnis | null;
  /** Eintrittsdatum `JJJJ-MM-TT` (HiOrg `mitglied_seit`), falls erfasst. */
  mitgliedSeit?: string;
  /** HiOrg `anrede`, nur zur Wahl Damen-/Herrenuhr beim Export. */
  anrede?: string;
  /** HiOrg `kuerzel` (Benutzerkürzel), falls erfasst. */
  kuerzel?: string;
}

/**
 * Nur für das Ausfüllen des Ehrungsantrags, je Person einzeln abgerufen
 * (`GET /api/hiorg/personal/<Id>/antragsdaten`); wird nie gespeichert. `null`, wo bei HiOrg
 * nichts Verwertbares erfasst ist.
 */
export interface HiorgAntragsdaten {
  anrede: string | null;
  strasse: string | null;
  plz: string | null;
  ort: string | null;
  /** `JJJJ-MM-TT`. */
  geburtsdatum: string | null;
}

export function istHiorgAntragsdaten(wert: unknown): wert is HiorgAntragsdaten {
  return (
    istObjekt(wert) &&
    istTextOderNull(wert['anrede']) &&
    istTextOderNull(wert['strasse']) &&
    istTextOderNull(wert['plz']) &&
    istTextOderNull(wert['ort']) &&
    (wert['geburtsdatum'] === null ||
      (typeof wert['geburtsdatum'] === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(wert['geburtsdatum'])))
  );
}

export type HiorgVerbindung = 'ungeprueft' | 'nicht-eingerichtet' | 'getrennt' | 'verbunden';

/**
 * `manuell`: die HiOrg-Anmeldung endet auf der Access-Fehlerseite, deren
 * Adresse die Person in die App kopiert. `automatisch`: HiOrg leitet direkt
 * zum Worker zurück (siehe `worker/src/hiorg-api.ts`).
 */
export type HiorgRueckrufModus = 'manuell' | 'automatisch';

/** Verständliche Texte zu den festen Diagnosecodes beim Einfügen der Adresse. */
const CODE_FEHLERTEXTE: Readonly<Record<string, string>> = {
  HIORG_ADRESSE_UNGUELTIG:
    'Das ist nicht die Adresse der HiOrg-Rückmeldung. Bitte die vollständige Adresse aus der Adresszeile des geöffneten Tabs kopieren.',
  HIORG_ANMELDUNG_VERALTET:
    'Die Adresse gehört nicht zur zuletzt geöffneten Anmeldung. Bitte die Anmeldung erneut öffnen.',
  HIORG_ANMELDUNG_ABGEBROCHEN: 'Die Anmeldung beim HiOrg-Server wurde abgebrochen.',
  HIORG_CODE_ABGELEHNT:
    'HiOrg hat den Anmeldecode abgelehnt, meist weil er schon abgelaufen ist. Bitte die Anmeldung erneut öffnen und die Adresse zügig einfügen.',
};

/** Module, in die der Worker nach der HiOrg-Anmeldung zurückführt (feste Liste im Worker). */
export type HiorgRueckkehrZiel = 'einsatz' | 'personal';

/** Seitenaufruf (kein API-Aufruf): der Worker leitet von dort zur HiOrg-Anmeldung. */
export function hiorgVerbindenAdresse(ziel: HiorgRueckkehrZiel): string {
  return `/hiorg/verbinden?ziel=${ziel}`;
}

/** Rückmeldung des Workers nach der Anmeldung als `?hiorg=` am Rückkehrziel. */
export const HIORG_ERGEBNIS_TEXTE: Readonly<Record<string, string>> = {
  verbunden: 'Die Verbindung zum HiOrg-Server wurde hergestellt.',
  abgebrochen: 'Die Anmeldung beim HiOrg-Server wurde abgebrochen.',
  'nicht-eingerichtet': 'Die HiOrg-Server-API ist am Server noch nicht eingerichtet.',
  ungueltig:
    'Die Rückmeldung des HiOrg-Servers war ungültig oder veraltet. Bitte erneut verbinden.',
  fehlgeschlagen: 'Die Verbindung zum HiOrg-Server konnte nicht hergestellt werden.',
};

function istText(wert: unknown): wert is string {
  return typeof wert === 'string';
}

function istTextOderNull(wert: unknown): wert is string | null {
  return wert === null || typeof wert === 'string';
}

function istObjekt(wert: unknown): wert is Record<string, unknown> {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

function istHiorgFahrerlaubnis(wert: unknown): wert is HiorgFahrerlaubnis {
  if (!istObjekt(wert)) return false;
  const klassen = wert['klassen'];
  return (
    Array.isArray(klassen) &&
    klassen.every(istText) &&
    istTextOderNull(wert['beschraenkung']) &&
    istTextOderNull(wert['fuehrerscheinnummer']) &&
    istTextOderNull(wert['fuehrerscheindatum'])
  );
}

export function istHiorgPerson(wert: unknown): wert is HiorgPerson {
  if (!istObjekt(wert)) return false;
  const qualifikationen = wert['qualifikationen'];
  const gruppen = wert['gruppen'];
  const fahrerlaubnis = wert['fahrerlaubnis'];
  return (
    istText(wert['id']) &&
    istText(wert['vorname']) &&
    istText(wert['nachname']) &&
    Array.isArray(gruppen) &&
    gruppen.every(istText) &&
    Array.isArray(qualifikationen) &&
    qualifikationen.every(
      (q) =>
        istObjekt(q) &&
        istTextOderNull(q['liste']) &&
        istTextOderNull(q['name']) &&
        istTextOderNull(q['kurz']),
    ) &&
    (wert['telefon'] === undefined || istText(wert['telefon'])) &&
    (wert['mitgliedSeit'] === undefined || istText(wert['mitgliedSeit'])) &&
    (wert['anrede'] === undefined || istText(wert['anrede'])) &&
    (wert['kuerzel'] === undefined || istText(wert['kuerzel'])) &&
    (fahrerlaubnis === undefined || fahrerlaubnis === null || istHiorgFahrerlaubnis(fahrerlaubnis))
  );
}

/** Obergrenze des Workers (`MAX_PERSONEN_JE_ABRUF` in `worker/src/hiorg-ueberpruefungen.ts`). */
const UEBERPRUEFUNGEN_JE_ABRUF = 30;

function istUeberpruefung(
  wert: unknown,
): wert is { hiorgId: string; letztePruefung: string | null } {
  return (
    istObjekt(wert) &&
    istText(wert['hiorgId']) &&
    (wert['letztePruefung'] === null ||
      (istText(wert['letztePruefung']) && /^\d{4}-\d{2}-\d{2}$/.test(wert['letztePruefung'])))
  );
}

@Injectable({ providedIn: 'root' })
export class HiorgPersonalService {
  private readonly worker = inject(WorkerClient);

  readonly verbindung = signal<HiorgVerbindung>('ungeprueft');
  readonly modus = signal<HiorgRueckrufModus | null>(null);

  async verbindungLaden(): Promise<HiorgVerbindung> {
    const antwort = await this.worker.json<unknown>('/api/hiorg/verbindung');
    if (
      !istObjekt(antwort) ||
      typeof antwort['eingerichtet'] !== 'boolean' ||
      typeof antwort['verbunden'] !== 'boolean'
    ) {
      throw new WorkerFehler(
        'Der Server hat keinen gültigen HiOrg-Verbindungsstatus geliefert.',
        502,
      );
    }
    const modus = antwort['modus'];
    this.modus.set(modus === 'manuell' || modus === 'automatisch' ? modus : null);
    const zustand: HiorgVerbindung = !antwort['eingerichtet']
      ? 'nicht-eingerichtet'
      : antwort['verbunden']
        ? 'verbunden'
        : 'getrennt';
    this.verbindung.set(zustand);
    return zustand;
  }

  /** Bewusst nur beim Öffnen der Übernahme: ein Abruf über die ganze Organisation. */
  async personalLaden(): Promise<HiorgPerson[]> {
    let antwort: unknown;
    try {
      antwort = await this.worker.json<unknown>('/api/hiorg/personal');
    } catch (fehler) {
      if (fehler instanceof WorkerFehler && fehler.status === 409) {
        this.verbindung.set('getrennt');
        throw new WorkerFehler(
          'Die Verbindung zum HiOrg-Server besteht nicht mehr. Bitte erneut verbinden.',
          409,
        );
      }
      throw fehler;
    }
    if (!istObjekt(antwort) || !Array.isArray(antwort['personen'])) {
      throw new WorkerFehler('Der Server hat keine gültige Personalliste geliefert.', 502);
    }
    const personen = antwort['personen'];
    if (!personen.every(istHiorgPerson)) {
      throw new WorkerFehler('Der Server hat keine gültige Personalliste geliefert.', 502);
    }
    return [...personen].sort(
      (a, b) =>
        a.nachname.localeCompare(b.nachname, 'de') || a.vorname.localeCompare(b.vorname, 'de'),
    );
  }

  /** Anschrift, Geburtsdatum und Anrede genau einer Person, bewusst nur beim Erstellen eines Antrags. */
  async antragsdatenLaden(personId: string): Promise<HiorgAntragsdaten> {
    const antwort = await this.worker.json<unknown>(
      `/api/hiorg/personal/${encodeURIComponent(personId)}/antragsdaten`,
    );
    if (!istHiorgAntragsdaten(antwort)) {
      throw new WorkerFehler('Der Server hat keine gültigen Antragsdaten geliefert.', 502);
    }
    return antwort;
  }

  /**
   * In HiOrg dokumentierte letzte Führerscheinüberprüfung je Person, blockweise: HiOrg gibt sie nur
   * einzeln je Person heraus. Die Blöcke laufen nacheinander, damit nicht mehrere Anfragen
   * gleichzeitig dasselbe Token erneuern. Wen HiOrg nicht beantwortet, der fehlt im Block.
   */
  async *fuehrerscheinpruefungenLaden(
    ids: readonly string[],
  ): AsyncGenerator<ReadonlyMap<string, string | null>> {
    for (let start = 0; start < ids.length; start += UEBERPRUEFUNGEN_JE_ABRUF) {
      const antwort = await this.worker.json<unknown>('/api/hiorg/fuehrerscheinueberpruefungen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: ids.slice(start, start + UEBERPRUEFUNGEN_JE_ABRUF) }),
      });
      const liste = istObjekt(antwort) ? antwort['ueberpruefungen'] : undefined;
      if (!Array.isArray(liste) || !liste.every(istUeberpruefung)) {
        throw new WorkerFehler('Der Server hat keine gültigen Überprüfungen geliefert.', 502);
      }
      yield new Map(liste.map((eintrag) => [eintrag.hiorgId, eintrag.letztePruefung]));
    }
  }

  /** Manueller Rückruf: die aus dem Anmelde-Tab kopierte Adresse an den Worker geben. */
  async adresseEinreichen(adresse: string): Promise<void> {
    try {
      await this.worker.json<unknown>('/api/hiorg/verbindung/code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adresse }),
      });
    } catch (fehler) {
      const text =
        fehler instanceof WorkerFehler && fehler.diagnose
          ? CODE_FEHLERTEXTE[fehler.diagnose]
          : undefined;
      if (text && fehler instanceof WorkerFehler) {
        throw new WorkerFehler(text, fehler.status, fehler.diagnose);
      }
      throw fehler;
    }
    this.verbindung.set('verbunden');
  }

  async trennen(): Promise<void> {
    await this.worker.json<unknown>('/api/hiorg/verbindung', { method: 'DELETE' });
    this.verbindung.set('getrennt');
  }
}
