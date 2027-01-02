import { zuIsoDatum } from '../../kern/kalender/datum';
import { DATUM } from './behoerde-lesen';

/** Feld 4a; „A“, „1“ oder „d“ statt „4“ sind übliche Lesefehler. */
const FELD_4A = new RegExp(
  String.raw`(?:^|[\s.,|])[4A1d]\s?[aAäáàâ@]\s?[.,:;]?\s*(${DATUM})`,
  'mu',
);
/** Ist die Kennung 4a verlesen, steht das Datum immer noch direkt vor Feld 4c. */
const VOR_FELD_4C = new RegExp(String.raw`(${DATUM})\s+[4A1]\s?[cCeoO€(]`, 'u');
/** Ältere Führerscheine haben kein Feld 4a; ein früheres Jahr ist ein Lesefehler. */
const FRUEHESTES_JAHR = 1986;

export type DatumAbgleich = 'stimmt' | 'weicht-ab' | 'ohne-vergleich';

/** Ausstellungsdatum (Feld 4a) als `JJJJ-MM-TT` aus dem gelesenen Text der Karte, sonst `null`. */
export function ausstellungsdatumAusText(text: string, heute: string): string | null {
  const gelesen = (FELD_4A.exec(text) ?? VOR_FELD_4C.exec(text))?.[1];
  const [tag, monat, jahr] = gelesen?.match(/\d+/g) ?? [];
  if (!tag || !monat || !jahr || jahr.length === 3) return null;
  const jahre = jahr.length === 4 ? [jahr] : [`20${jahr}`, `19${jahr}`];
  const datum = jahre.map((j) => `${j}-${monat}-${tag}`).find((iso) => iso <= heute);
  if (!datum || Number(datum.slice(0, 4)) < FRUEHESTES_JAHR) return null;
  return istKalendertag(datum) ? datum : null;
}

/** Vergleicht das gelesene Datum mit dem Wert aus HiOrg, der fehlen oder unlesbar sein kann. */
export function datumAbgleichen(gelesen: string, hiorg: string | null | undefined): DatumAbgleich {
  const erwartet = zuIsoDatum(hiorg);
  if (!erwartet || !istKalendertag(erwartet)) return 'ohne-vergleich';
  return gelesen === erwartet ? 'stimmt' : 'weicht-ab';
}

function istKalendertag(iso: string): boolean {
  const zeit = Date.parse(`${iso}T00:00:00Z`);
  // `Date` rechnet etwa den 31. Juni stillschweigend in den Juli um.
  return !Number.isNaN(zeit) && new Date(zeit).toISOString().startsWith(iso);
}
