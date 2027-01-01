import {
  WordFormularFehler,
  escapeXmlText,
  zeileUmschliessend,
  zellenDerZeile,
  zellenErgebnisErsetzen,
} from '../../kern/dateien/word-formular';
import { zipLesen, zipSchreiben } from '../../kern/dateien/zip';

/**
 * Füllt die Word-Vorlage der Führerscheinliste (siehe
 * `fuehrerschein-vorlage.service.ts` für die Ablage). Läuft bewusst im
 * Browser, nicht im Worker: der Worker verwahrt die Vorlage nur binär, ohne
 * sie je zu lesen (siehe `worker/src/fuehrerschein-vorlage.ts`).
 *
 * Die Vorlage ist ein `.docx` mit `w:documentProtection w:edit="forms"`: Word
 * lässt Menschen dort nur die vorhandenen Formularfelder ausfüllen, keinen
 * freien Text. Diese Sperre wirkt ausschließlich in Words eigener
 * Bearbeitungsoberfläche – die zugrunde liegende ZIP/XML-Struktur bleibt eine
 * gewöhnliche Datei, die sich wie jede andere lesen und schreiben lässt. Die
 * Tabellenzellen der Vorlage sind selbst schon Legacy-Formularfelder
 * (`w:ffData`/`FORMTEXT`, Ergebnis als `<w:t>`-Lauf-Folge zwischen
 * `fldCharType="separate"` und `fldCharType="end"`); diese Funktion ersetzt
 * genau diese Ergebnis-Läufe durch einen neuen mit dem echten Wert – das
 * Feld bleibt danach ein Feld, in geöffnetem Word weiterhin ausfüllbar für
 * die übrigen, von Hand zu ergänzenden Spalten.
 */

export interface FuehrerscheinDokumentZeile {
  name: string;
  /** Ausstellende Behörde; leer lässt die Spalte zum Eintragen von Hand frei. */
  ort: string;
  datum: string;
  nummer: string;
}

export const FUEHRERSCHEIN_DOKUMENT_MEDIENTYP =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** Feste Spaltenreihenfolge der Vorlage; nur diese vier werden befüllt. */
const NAME_SPALTE = 0;
const ORT_SPALTE = 1;
const DATUM_SPALTE = 2;
const NUMMER_SPALTE = 3;

/** Eindeutig genug, um die Kopfzeile der Tabelle in der Vorlage zu finden. */
const KOPFZEILEN_MARKER = 'Name des Mitarbeitenden';

export class FuehrerscheinDokumentFehler extends WordFormularFehler {}

/**
 * Schreibt `wert` in eine Zelle ohne Formularfeld: ein neuer Lauf am Ende des ersten Absatzes, mit
 * der Formatierung, die in der Zelle schon steht. Die Ortsspalte der Vorlage ist – anders als
 * Name, Datum und Nummer – gewöhnlicher Text.
 */
function zellenTextErgaenzen(zelleXml: string, wert: string): string {
  const rPr = /<w:rPr>[\s\S]*?<\/w:rPr>/.exec(zelleXml)?.[0] ?? '';
  const lauf = `<w:r>${rPr}<w:t xml:space="preserve">${escapeXmlText(wert)}</w:t></w:r>`;
  const absatz = /<w:p(\s[^>]*?)?(\/)?>/.exec(zelleXml);
  if (!absatz) throw new FuehrerscheinDokumentFehler('Tabellenzelle ohne Absatz.');
  const absatzEnde = absatz.index + absatz[0].length;
  if (absatz[2]) {
    return (
      zelleXml.slice(0, absatz.index) +
      `<w:p${absatz[1] ?? ''}>${lauf}</w:p>` +
      zelleXml.slice(absatzEnde)
    );
  }
  const einfuegen = zelleXml.indexOf('</w:p>', absatzEnde);
  if (einfuegen === -1) throw new FuehrerscheinDokumentFehler('Absatz nicht abgeschlossen.');
  return zelleXml.slice(0, einfuegen) + lauf + zelleXml.slice(einfuegen);
}

function zelleFuellen(zelleXml: string, wert: string, spalte: number): string {
  return spalte === ORT_SPALTE && !zelleXml.includes('w:fldCharType="separate"')
    ? zellenTextErgaenzen(zelleXml, wert)
    : zellenErgebnisErsetzen(zelleXml, wert);
}

function zeileFuellen(zeilenVorlage: string, werte: Partial<Record<number, string>>): string {
  const zellen = zellenDerZeile(zeilenVorlage);
  let ergebnis = '';
  let vorherigesEnde = 0;
  zellen.forEach((zelle, index) => {
    ergebnis += zeilenVorlage.slice(vorherigesEnde, zelle.start);
    const zelleXml = zeilenVorlage.slice(zelle.start, zelle.ende);
    const wert = werte[index];
    ergebnis += wert === undefined ? zelleXml : zelleFuellen(zelleXml, wert, index);
    vorherigesEnde = zelle.ende;
  });
  ergebnis += zeilenVorlage.slice(vorherigesEnde);
  return ergebnis;
}

/**
 * Baut `word/document.xml` neu auf: Kopfzeile bleibt, alle vorhandenen
 * Datenzeilen der Tabelle werden durch eine gefüllte Zeile je `zeilen`-Eintrag
 * plus eine unveränderte, leere Abschlusszeile ersetzt (der Bearbeitungshinweis
 * der Vorlage – „Zeilen … können beliebig ergänzt werden" – bleibt damit
 * gültig, für von Hand nachgetragene Personen).
 */
function documentXmlFuellen(xml: string, zeilen: readonly FuehrerscheinDokumentZeile[]): string {
  const kopfMarkerIndex = xml.indexOf(KOPFZEILEN_MARKER);
  if (kopfMarkerIndex === -1) {
    throw new FuehrerscheinDokumentFehler(
      'Die Vorlage enthält nicht die erwartete Tabellenüberschrift „Name des Mitarbeitenden".',
    );
  }
  const kopfzeile = zeileUmschliessend(xml, kopfMarkerIndex);

  const tabellenEndeMarker = '</w:tbl>';
  const tabellenEnde = xml.indexOf(tabellenEndeMarker, kopfzeile.ende);
  if (tabellenEnde === -1) {
    throw new FuehrerscheinDokumentFehler('Die Tabelle der Vorlage ist nicht abgeschlossen.');
  }

  const ersteDatenzeile = zeileUmschliessend(xml, kopfzeile.ende);
  const zeilenVorlage = xml.slice(ersteDatenzeile.start, ersteDatenzeile.ende);

  const gefuellteZeilen = zeilen
    .map((zeile) =>
      zeileFuellen(zeilenVorlage, {
        [NAME_SPALTE]: zeile.name,
        ...(zeile.ort ? { [ORT_SPALTE]: zeile.ort } : {}),
        [DATUM_SPALTE]: zeile.datum,
        [NUMMER_SPALTE]: zeile.nummer,
      }),
    )
    .join('');
  // Eine unveränderte leere Zeile zum Schluss, zum Nachtragen von Hand.
  const abschlusszeile = zeilenVorlage;

  return xml.slice(0, kopfzeile.ende) + gefuellteZeilen + abschlusszeile + xml.slice(tabellenEnde);
}

/**
 * Liefert das gefüllte Dokument als herunterladbaren Blob. Wirft
 * `FuehrerscheinDokumentFehler`, wenn die Vorlage nicht die erwartete Form
 * hat – lieber ein klarer Fehler als ein still falsch gefülltes Dokument.
 */
export async function fuehrerscheinDokumentFuellen(
  vorlage: ArrayBuffer,
  zeilen: readonly FuehrerscheinDokumentZeile[],
): Promise<Blob> {
  const eintraege = await zipLesen(vorlage);
  const dokumentIndex = eintraege.findIndex((eintrag) => eintrag.name === 'word/document.xml');
  if (dokumentIndex === -1) {
    throw new FuehrerscheinDokumentFehler('Die Vorlage enthält kein word/document.xml.');
  }
  const dokumentXml = new TextDecoder().decode(eintraege[dokumentIndex]!.daten);
  const neuesXml = documentXmlFuellen(dokumentXml, zeilen);

  const neueEintraege = eintraege.map((eintrag, index) =>
    index === dokumentIndex
      ? { name: eintrag.name, daten: new TextEncoder().encode(neuesXml) }
      : eintrag,
  );
  const archiv = await zipSchreiben(neueEintraege);
  return new Blob([archiv as BlobPart], { type: FUEHRERSCHEIN_DOKUMENT_MEDIENTYP });
}
