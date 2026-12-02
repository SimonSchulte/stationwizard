import { AufbauInhalt, AufbauKistenEintrag, istStandardKiste } from '../models/aufbau.model';
import { Artikel, Kiste, Lager } from '../models/stammdaten.model';
import { herkunftText, BeladungFuerPfad } from '../../beladung/services/beladung-pfad';
import { leiteZettelAb } from './aufbau-zettel';

/**
 * Abgleich des Aufbaus mit den Stammdaten und Prüfung vor dem Drucken (Konzept Abschnitt 5, Punkt 3).
 * Alles reine Berechnungen: die Hinweise erscheinen im Editor und im Druckdialog.
 */

export interface AufbauStammdaten {
  lager: readonly Lager[];
  artikel: readonly Artikel[];
  kisten: readonly Kiste[];
  /** Beladungen für die Herkunft von Artikeln; ohne Angabe (nicht geladen) wird die Herkunft nicht geprüft. */
  beladungen?: readonly BeladungFuerPfad[];
}

/** `fehler` verhindert nichts, sagt aber, dass der Druck unvollständig wird; `hinweis` informiert. */
export type ProblemSchwere = 'fehler' | 'hinweis';

export interface AufbauProblem {
  schwere: ProblemSchwere;
  art:
    | 'zettel-zu-voll'
    | 'ohne-foto'
    | 'ohne-heimatlager'
    | 'kiste-weicht-ab'
    | 'kiste-entfallen'
    | 'kiste-ohne-inhalt'
    | 'artikel-entfallen'
    | 'herkunft-entfallen'
    | 'leere-einheit';
  text: string;
  einheitId: string;
  eintragId?: string;
}

function gleicherInhalt(a: AufbauKistenEintrag['inhalt'], b: Kiste['inhalt']): boolean {
  if (a.length !== b.length || a.some((p) => p.artikelId === null)) return false;
  const nachArtikel = new Map(b.map((p) => [p.artikelId, p]));
  return a.every((p) => {
    const gegen = p.artikelId === null ? undefined : nachArtikel.get(p.artikelId);
    return !!gegen && gegen.menge === p.menge && gegen.bemerkung.trim() === p.bemerkung.trim();
  });
}

/** Weicht die Momentaufnahme im Aufbau vom aktuellen Stammdatum ab (Name, Lager oder Inhalt)? */
export function kisteWeichtAb(eintrag: AufbauKistenEintrag, kiste: Kiste): boolean {
  return (
    eintrag.name !== kiste.name ||
    eintrag.lagerId !== kiste.lagerId ||
    (eintrag.platzId ?? null) !== (kiste.platzId ?? null) ||
    !gleicherInhalt(eintrag.inhalt, kiste.inhalt)
  );
}

function einheitenMitName(inhalt: AufbauInhalt) {
  const liste: {
    id: string;
    name: string;
    foto: boolean;
    inhalt: AufbauInhalt['einheiten'][number]['inhalt'];
  }[] = [];
  for (const e of inhalt.einheiten) {
    liste.push({ id: e.id, name: e.name, foto: !!e.foto, inhalt: e.inhalt });
    for (const eintrag of e.inhalt) {
      if (eintrag.art === 'wagen') {
        const w = eintrag.einheit;
        liste.push({ id: w.id, name: w.name, foto: !!w.foto, inhalt: w.inhalt });
      }
    }
  }
  return liste;
}

export function pruefeAufbau(inhalt: AufbauInhalt, daten: AufbauStammdaten): AufbauProblem[] {
  const probleme: AufbauProblem[] = [];
  const kisten = new Map(daten.kisten.map((k) => [k.id, k]));
  const artikel = new Set(daten.artikel.map((a) => a.id));
  const kistenName = (id: string) => kisten.get(id)?.name ?? '(Kiste fehlt)';
  for (const e of einheitenMitName(inhalt)) {
    // Die Herkunft aus einer Beladung muss es noch geben (Beladung, Wagen und genannte Kiste).
    for (const eintrag of e.inhalt) {
      if (
        daten.beladungen &&
        (eintrag.art === 'artikel' || eintrag.art === 'frei') &&
        eintrag.herkunft &&
        herkunftText(eintrag.herkunft, daten.beladungen, kistenName) === null
      ) {
        probleme.push({
          schwere: 'fehler',
          art: 'herkunft-entfallen',
          text: `Die Herkunft eines Artikels in ${e.name} gibt es in der Beladung nicht mehr; er steht unter „(Herkunft fehlt)“.`,
          einheitId: e.id,
          eintragId: eintrag.id,
        });
      }
    }
    if (e.inhalt.length === 0) {
      probleme.push({
        schwere: 'hinweis',
        art: 'leere-einheit',
        text: `${e.name} ist leer.`,
        einheitId: e.id,
      });
    }
    if (!e.foto) {
      probleme.push({
        schwere: 'hinweis',
        art: 'ohne-foto',
        text: `${e.name} hat kein Foto; das Schild druckt einen leeren Rahmen.`,
        einheitId: e.id,
      });
    }
    for (const eintrag of e.inhalt) {
      if (eintrag.art === 'artikel') {
        if (!artikel.has(eintrag.artikelId)) {
          probleme.push({
            schwere: 'fehler',
            art: 'artikel-entfallen',
            text: `Ein Artikel in ${e.name} gibt es in den Stammdaten nicht mehr.`,
            einheitId: e.id,
            eintragId: eintrag.id,
          });
        }
        if (eintrag.lagerId === null && !eintrag.herkunft) {
          probleme.push({
            schwere: 'fehler',
            art: 'ohne-heimatlager',
            text: `Ein Artikel in ${e.name} hat kein Lager; er steht am Zettelende.`,
            einheitId: e.id,
            eintragId: eintrag.id,
          });
        }
      } else if (eintrag.art === 'frei') {
        if (eintrag.lagerId === null && !eintrag.herkunft) {
          probleme.push({
            schwere: 'fehler',
            art: 'ohne-heimatlager',
            text: `Der freie Artikel ${eintrag.name} in ${e.name} hat kein Quelllager; er steht am Zettelende.`,
            einheitId: e.id,
            eintragId: eintrag.id,
          });
        }
      } else if (eintrag.art === 'kiste') {
        if (eintrag.inhalt.length === 0 && !istStandardKiste(eintrag)) {
          probleme.push({
            schwere: 'fehler',
            art: 'kiste-ohne-inhalt',
            text: `${eintrag.name} (${e.name}) hat keinen Inhalt; der Packzettel kann nichts kontrollieren.`,
            einheitId: e.id,
            eintragId: eintrag.id,
          });
        }
        const stamm = eintrag.kisteId ? kisten.get(eintrag.kisteId) : undefined;
        if (!eintrag.kisteId) {
          // Freie Kiste ohne Stammdaten: nichts abzugleichen.
        } else if (!stamm) {
          probleme.push({
            schwere: 'hinweis',
            art: 'kiste-entfallen',
            text: `${eintrag.name} (${e.name}) gibt es in den Stammdaten nicht mehr.`,
            einheitId: e.id,
            eintragId: eintrag.id,
          });
        } else if (kisteWeichtAb(eintrag, stamm)) {
          probleme.push({
            schwere: 'hinweis',
            art: 'kiste-weicht-ab',
            text: `${eintrag.name} (${e.name}) weicht von den Stammdaten ab.`,
            einheitId: e.id,
            eintragId: eintrag.id,
          });
        }
      }
    }
  }
  for (const z of leiteZettelAb(inhalt, daten)) {
    if (z.streifen > 1) {
      probleme.push({
        schwere: 'hinweis',
        art: 'zettel-zu-voll',
        text: `Der Zettel ${z.name} braucht ${z.streifen} Streifen (${z.belegt} von ${z.kapazitaet} Zeilen).`,
        einheitId: z.einheitId,
      });
    }
  }
  return probleme;
}
