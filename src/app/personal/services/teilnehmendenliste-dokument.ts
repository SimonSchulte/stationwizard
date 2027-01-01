import {
  WordFormularFehler,
  feldErgebnis,
  feldErgebnisSetzen,
  textAus,
  zellenDerZeile,
  zellenErgebnisErsetzen,
} from '../../kern/dateien/word-formular';
import { zipLesen, zipSchreiben, type ZipEintrag } from '../../kern/dateien/zip';
import type { ListenArt, ListenKopf, ListenZeile } from './teilnehmendenliste';

/**
 * Füllt die Word-Formulare „Teilnehmendenliste“ (Revision 3.2, mit und ohne Zeitspalte) im Browser.
 * Der Kopfblock und die Spalten Nr., Name, Vorname und Funktion sind Formularfelder und bleiben
 * ausfüllbar. Jede Seite ist eine eigene Tabelle hinter einem Seitenumbruch, damit Word dieselbe
 * Aufteilung zeigt wie das PDF.
 */
export const WORD_MEDIENTYP =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** Was das PDF aus dem hinterlegten Formular übernimmt; `null`, wo das Formular es nicht führt. */
export interface FormularAngaben {
  titel: string;
  freigabe: string | null;
  geltungsbereich: string | null;
  revision: string | null;
  /** Überschrift der Spalte zwischen Funktion und Unterschrift, nur beim Alarmierungsnachweis. */
  zeitspalte: string | null;
}

export interface ListenVorlage {
  eintraege: ZipEintrag[];
  dokumentXml: string;
  liste: ListenTabelle;
  angaben: FormularAngaben;
}

interface ListenTabelle {
  start: number;
  ende: number;
  /** Tabelle bis einschließlich Spaltenüberschriften. */
  anfang: string;
  zeile: string;
  zeitspalte: string | null;
}

/** Beschriftungen des Kopfblocks; das Feld steht jeweils in der Zelle daneben. */
const KOPFFELDER: Readonly<Record<keyof ListenKopf, string>> = {
  veranstaltung: 'Veranstaltung:',
  thema: 'Inhalt/Thema:',
  ort: 'Veranstaltungsort:',
  datum: 'Datum:',
  zeit: 'Zeit:',
  leitung: 'Leitung:',
};

const SPALTEN = ['Nr.', 'Name', 'Vorname', 'Funktion'] as const;
const DOKUMENT = 'word/document.xml';
const FUSSZEILE = /^word\/footer\d*\.xml$/;
const VERWEISE = 'word/_rels/document.xml.rels';

/** Dokumentvariablen der Fußzeile; das Leerzeichen grenzt `96` von `960` ab. */
const FELD_FREIGABE = 'CS.ID.107 ';
const FELD_GEDRUCKT = 'CS.ID.921 ';
const FELD_GELTUNGSBEREICH = 'CS.ID.96 ';
const FELD_REVISION = 'CS.ID.100 ';

const FELD_MARKE = 'w:fldCharType="separate"';

const SEITENUMBRUCH =
  '<w:p><w:pPr><w:pageBreakBefore/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>' +
  '<w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p>';

/** Zeilen einer Tabelle; die Formulare verschachteln keine Tabellen. */
function tabellenZeilen(tabelle: string): { start: number; ende: number }[] {
  return [...tabelle.matchAll(/<w:tr(?:\s[^>]*)?>[\s\S]*?<\/w:tr>/g)].map((treffer) => ({
    start: treffer.index,
    ende: treffer.index + treffer[0].length,
  }));
}

function zellen(xml: string): string[] {
  return zellenDerZeile(xml).map(({ start, ende }) => xml.slice(start, ende));
}

function listenTabelleFinden(xml: string, art: ListenArt): ListenTabelle {
  for (const treffer of xml.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)) {
    const tabelle = treffer[0];
    const [kopf, ersteZeile, zweiteZeile] = tabellenZeilen(tabelle);
    if (!kopf || !ersteZeile) continue;
    const titel = zellen(tabelle.slice(kopf.start, kopf.ende)).map((zelle) =>
      textAus(zelle).trim(),
    );
    if (!SPALTEN.every((spalte, i) => titel[i]?.startsWith(spalte))) continue;
    // Die Bezeichnung der Zeitspalte wechselt zwischen den Fassungen („Uhrzeit“, „Eintreffzeit“).
    const zusatz = titel.slice(SPALTEN.length).filter((text) => text !== 'Unterschrift');
    if (zusatz.length !== (art === 'alarmierungsnachweis' ? 1 : 0)) {
      throw new WordFormularFehler(
        art === 'alarmierungsnachweis'
          ? 'Für den Alarmierungsnachweis wird die Fassung mit genau einer Zeitspalte zwischen Funktion und Unterschrift benötigt.'
          : 'Für die Teilnehmendenliste wird die Fassung ohne Zeitspalte benötigt.',
      );
    }
    // Die erste Datenzeile ist im Formular niedriger als die übrigen.
    const muster = zweiteZeile ?? ersteZeile;
    const zeile = tabelle
      .slice(muster.start, muster.ende)
      // Textmarken müssen im Dokument eindeutig sein; die Zeile wird vervielfacht.
      .replace(/<w:bookmark(?:Start|End)\b[^>]*\/>/g, '');
    const felder = zellen(zeile);
    if (!SPALTEN.every((_, i) => felder[i]?.includes(FELD_MARKE))) {
      throw new WordFormularFehler('Der Tabelle des Formulars fehlen ausfüllbare Felder.');
    }
    return {
      start: treffer.index,
      ende: treffer.index + tabelle.length,
      anfang:
        tabelle.slice(0, kopf.start) + nummernspalteOhneRand(tabelle.slice(kopf.start, kopf.ende)),
      zeile: nummernspalteOhneRand(zeile),
      zeitspalte: zusatz[0] ?? null,
    };
  }
  throw new WordFormularFehler(
    'Das Formular enthält nicht die erwartete Tabelle mit Nr., Name, Vorname und Funktion.',
  );
}

/** Die Spalte „Nr.“ ist so schmal, dass dreistellige Nummern sonst umbrechen. */
function nummernspalteOhneRand(zeile: string): string {
  const [erste] = zellenDerZeile(zeile);
  if (!erste) return zeile;
  const zelle = zeile
    .slice(erste.start, erste.ende)
    .replace(
      /<w:vAlign\b/,
      '<w:tcMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar>$&',
    );
  return zeile.slice(0, erste.start) + zelle + zeile.slice(erste.ende);
}

/** Setzt die angegebenen Werte in den Kopfblock; fehlt ein Feld, ist es das falsche Formular. */
function kopfFuellen(xml: string, kopf: ListenKopf): string {
  let ergebnis = xml;
  for (const schluessel of Object.keys(KOPFFELDER) as (keyof ListenKopf)[]) {
    const beschriftung = KOPFFELDER[schluessel];
    const alle = zellenDerZeile(ergebnis);
    const index = alle.findIndex(
      ({ start, ende }) => textAus(ergebnis.slice(start, ende)).trim() === beschriftung,
    );
    const feld = index === -1 ? undefined : alle[index + 1];
    const zelle = feld && ergebnis.slice(feld.start, feld.ende);
    if (!feld || !zelle?.includes(FELD_MARKE)) {
      throw new WordFormularFehler(`Dem Formular fehlt das Feld „${beschriftung}“.`);
    }
    if (!kopf[schluessel]) continue;
    ergebnis =
      ergebnis.slice(0, feld.start) +
      zellenErgebnisErsetzen(zelle, kopf[schluessel]) +
      ergebnis.slice(feld.ende);
  }
  return ergebnis;
}

function zeileFuellen(muster: string, zeile: ListenZeile): string {
  const werte = [String(zeile.nr), zeile.name, zeile.vorname, zeile.funktion];
  let ergebnis = '';
  let position = 0;
  zellenDerZeile(muster).forEach(({ start, ende }, i) => {
    const zelle = muster.slice(start, ende);
    const wert = werte[i];
    ergebnis +=
      muster.slice(position, start) + (wert ? zellenErgebnisErsetzen(zelle, wert) : zelle);
    position = ende;
  });
  return ergebnis + muster.slice(position);
}

/** Nur der erste Abschnitt beginnt die Seitenzählung; spätere begännen mitten im Dokument neu. */
function seitenzaehlungNurEinmal(xml: string): string {
  let erste = true;
  return xml.replace(/<w:pgNumType\b[^>]*\/>/g, (angabe) => {
    if (erste) {
      erste = false;
      return angabe;
    }
    return '';
  });
}

const LEERER_KOPF: ListenKopf = {
  veranstaltung: '',
  thema: '',
  ort: '',
  datum: '',
  zeit: '',
  leitung: '',
};

/** Text der normalen Kopfzeile, also der Titel – im Formular ein Feld oder fester Text. */
function titelLesen(dokumentXml: string, teil: (name: string) => string): string | null {
  const verweis = [...dokumentXml.matchAll(/<w:headerReference\b[^>]*>/g)]
    .map((treffer) => treffer[0])
    .find((element) => element.includes('w:type="default"'));
  const id = verweis && /r:id="([^"]+)"/.exec(verweis)?.[1];
  const beziehung = [...teil(VERWEISE).matchAll(/<Relationship\b[^>]*>/g)]
    .map((treffer) => treffer[0])
    .find((element) => element.includes(` Id="${id}"`));
  const ziel = beziehung && /Target="([^"]+)"/.exec(beziehung)?.[1];
  return (ziel && textAus(teil(`word/${ziel}`)).trim()) || null;
}

/** Liest und prüft das hinterlegte Formular; wirft `WordFormularFehler`, wenn es nicht passt. */
export async function listenVorlageLesen(
  daten: ArrayBuffer,
  art: ListenArt,
): Promise<ListenVorlage> {
  const eintraege = await zipLesen(daten);
  const text = (eintrag: ZipEintrag) => new TextDecoder().decode(eintrag.daten);
  const dokument = eintraege.find((eintrag) => eintrag.name === DOKUMENT);
  if (!dokument) throw new WordFormularFehler(`Die Vorlage enthält kein ${DOKUMENT}.`);
  const dokumentXml = text(dokument);
  const liste = listenTabelleFinden(dokumentXml, art);
  kopfFuellen(dokumentXml.slice(0, liste.start), LEERER_KOPF);

  const fuss = eintraege.filter((eintrag) => FUSSZEILE.test(eintrag.name)).map(text);
  const teil = (name: string) => {
    const eintrag = eintraege.find((kandidat) => kandidat.name === name);
    return eintrag ? text(eintrag) : '';
  };
  const wert = (feld: string) =>
    fuss.map((xml) => feldErgebnis(xml, feld)).find((ergebnis) => ergebnis !== null) ?? null;
  return {
    eintraege,
    dokumentXml,
    liste,
    angaben: {
      titel: titelLesen(dokumentXml, teil) ?? 'Teilnehmendenliste',
      freigabe: wert(FELD_FREIGABE),
      geltungsbereich: wert(FELD_GELTUNGSBEREICH),
      revision: wert(FELD_REVISION),
      zeitspalte: liste.zeitspalte,
    },
  };
}

/** Text der Ablehnung vor dem Hochladen, sonst `null`. */
export async function listenVorlagePruefen(
  daten: ArrayBuffer,
  art: ListenArt,
): Promise<string | null> {
  try {
    await listenVorlageLesen(daten, art);
    return null;
  } catch (fehler) {
    return fehler instanceof Error ? fehler.message : 'Die Word-Datei ist nicht lesbar.';
  }
}

export async function listenDokumentFuellen(
  vorlage: ListenVorlage,
  kopf: ListenKopf,
  seiten: readonly (readonly ListenZeile[])[],
  gedrucktAm: string,
): Promise<Blob> {
  const { dokumentXml, liste } = vorlage;
  const tabellen = seiten.map(
    (zeilen) =>
      liste.anfang + zeilen.map((zeile) => zeileFuellen(liste.zeile, zeile)).join('') + '</w:tbl>',
  );
  const neuesXml = seitenzaehlungNurEinmal(
    kopfFuellen(dokumentXml.slice(0, liste.start), kopf) +
      tabellen.join(SEITENUMBRUCH) +
      dokumentXml.slice(liste.ende),
  );
  const archiv = await zipSchreiben(
    vorlage.eintraege.map((eintrag) => {
      if (eintrag.name === DOKUMENT) {
        return { name: eintrag.name, daten: new TextEncoder().encode(neuesXml) };
      }
      if (FUSSZEILE.test(eintrag.name)) {
        const xml = new TextDecoder().decode(eintrag.daten);
        return {
          name: eintrag.name,
          daten: new TextEncoder().encode(feldErgebnisSetzen(xml, FELD_GEDRUCKT, gedrucktAm)),
        };
      }
      return eintrag;
    }),
  );
  return new Blob([archiv as BlobPart], { type: WORD_MEDIENTYP });
}
