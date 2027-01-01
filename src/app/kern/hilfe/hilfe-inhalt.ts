import type { HilfeAbschnitt, HilfeBlock, HilfeKapitel, HilfeVerweis } from './hilfe.model';
import { ANGEBOTSWESEN } from './inhalt/angebotswesen';
import { AUFGABEN } from './inhalt/aufgaben';
import { EINSATZPLANUNG } from './inhalt/einsatzplanung';
import { FAHRZEUGE } from './inhalt/fahrzeuge';
import { GRUNDLAGEN } from './inhalt/grundlagen';
import { KALENDER } from './inhalt/kalender';
import { MATERIAL } from './inhalt/material';
import { PERSONAL } from './inhalt/personal';
import { VERWALTUNG } from './inhalt/verwaltung';

/**
 * Die gesamte Anwenderdokumentation; die Reihenfolge ist die Kapitelfolge. Nur dynamisch laden
 * (`HilfeDienst`, Seite `/hilfe`), damit die Texte nicht im Startpaket der App liegen. Für
 * geprüfte Verweise genügt der Typ `HilfeZiel`.
 */
export const HILFE_KAPITEL = {
  ...GRUNDLAGEN,
  ...KALENDER,
  ...EINSATZPLANUNG,
  ...PERSONAL,
  ...FAHRZEUGE,
  ...MATERIAL,
  ...ANGEBOTSWESEN,
  ...AUFGABEN,
  ...VERWALTUNG,
};

export interface HilfeEintrag {
  id: string;
  kapitel: HilfeKapitel;
}

export const HILFE_EINTRAEGE: readonly HilfeEintrag[] = Object.entries(HILFE_KAPITEL).map(
  ([id, kapitel]) => ({ id, kapitel }),
);

export interface HilfeStelle extends HilfeEintrag {
  abschnitt: string | null;
}

/** Löst `kapitel` oder `kapitel/abschnitt` auf; ein unbekannter Abschnitt führt zum Kapitel. */
export function findeHilfe(ziel: string): HilfeStelle | null {
  const [id = '', abschnitt] = ziel.split('/');
  const eintrag = HILFE_EINTRAEGE.find((e) => e.id === id);
  if (!eintrag) return null;
  const bekannt = abschnitt !== undefined && Object.hasOwn(eintrag.kapitel.abschnitte, abschnitt);
  return { ...eintrag, abschnitt: bekannt ? abschnitt : null };
}

/** Überschrift einer Stelle für „Siehe auch“, bei einem Abschnitt mit dem Kapitel davor. */
export function hilfeVerweis(ziel: string): HilfeVerweis | null {
  const stelle = findeHilfe(ziel);
  if (!stelle) return null;
  const abschnitt = stelle.abschnitt ? stelle.kapitel.abschnitte[stelle.abschnitt] : undefined;
  const titel = stelle.kapitel.titel + (abschnitt ? `: ${abschnitt.titel}` : '');
  return { ziel, titel };
}

function blockText(block: HilfeBlock): string {
  if (typeof block === 'string') return block;
  if ('schritte' in block) return block.schritte.join(' ');
  if ('punkte' in block) return block.punkte.join(' ');
  return block.hinweis;
}

function abschnittText(abschnitt: HilfeAbschnitt): string {
  return [abschnitt.titel, ...abschnitt.bloecke.map(blockText)].join(' ');
}

const vergleichbar = (text: string): string => text.replace(/\*\*|`/g, '').toLocaleLowerCase('de');

const SUCHTEXTE = new Map(
  HILFE_EINTRAEGE.map(({ id, kapitel }) => [
    id,
    vergleichbar(
      [
        kapitel.bereich,
        kapitel.titel,
        kapitel.einleitung,
        ...Object.values(kapitel.abschnitte).map(abschnittText),
      ].join(' '),
    ),
  ]),
);

/** Kapitel, die jedes Wort der Suche enthalten; eine leere Suche liefert alle. */
export function sucheHilfe(suche: string): readonly HilfeEintrag[] {
  const worte = vergleichbar(suche).split(/\s+/).filter(Boolean);
  return HILFE_EINTRAEGE.filter(({ id }) =>
    worte.every((wort) => SUCHTEXTE.get(id)?.includes(wort)),
  );
}
