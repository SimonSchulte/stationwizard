/**
 * Zugriff auf Word-Formulare (`word/document.xml` einer `.docx`) ohne Bibliothek: Tabellenzeilen
 * und -zellen finden und Ergebnisse vorhandener Felder ersetzen. Gemeinsam für die
 * Führerscheinliste und die Teilnehmendenliste; die Kenntnis der einzelnen Vorlage bleibt dort.
 */
export class WordFormularFehler extends Error {}

export function escapeXmlText(wert: string): string {
  return wert.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Anfang und Ende des `<w:tr>…</w:tr>`, das `ab` (einschließlich) als Erstes umschließt. */
export function zeileUmschliessend(xml: string, ab: number): { start: number; ende: number } {
  const start = xml.lastIndexOf('<w:tr', ab);
  if (start === -1) throw new WordFormularFehler('Keine Tabellenzeile gefunden.');
  const endeMarker = '</w:tr>';
  const endeIndex = xml.indexOf(endeMarker, ab);
  if (endeIndex === -1) throw new WordFormularFehler('Tabellenzeile nicht abgeschlossen.');
  return { start, ende: endeIndex + endeMarker.length };
}

/** Zerlegt eine Zeile in ihre `<w:tc>…</w:tc>`-Zellen; die Vorlage verschachtelt keine Tabellen. */
export function zellenDerZeile(zeilenXml: string): { start: number; ende: number }[] {
  const zellen: { start: number; ende: number }[] = [];
  let position = 0;
  while (true) {
    const start = zeilenXml.indexOf('<w:tc>', position);
    if (start === -1) break;
    const endeMarker = '</w:tc>';
    const endeIndex = zeilenXml.indexOf(endeMarker, start);
    if (endeIndex === -1) {
      throw new WordFormularFehler('Tabellenzelle nicht abgeschlossen.');
    }
    const ende = endeIndex + endeMarker.length;
    zellen.push({ start, ende });
    position = ende;
  }
  return zellen;
}

/** `<w:r>` oder `<w:r w:rsidRPr="…">`, nie `<w:rPr>`/`<w:rFonts>` (kein Leerzeichen/`>` direkt nach `r`). */
const LAUF_START_MUSTER = /<w:r(?:\s[^>]*)?>/g;

/** Position des letzten Laufanfangs vor `grenze`, oder `-1`. */
function letzterLaufStart(xml: string, grenze: number): number {
  LAUF_START_MUSTER.lastIndex = 0;
  let ergebnis = -1;
  let treffer: RegExpExecArray | null;
  while ((treffer = LAUF_START_MUSTER.exec(xml))) {
    if (treffer.index >= grenze) break;
    ergebnis = treffer.index;
  }
  return ergebnis;
}

/**
 * Ersetzt in einer einzelnen Zelle den Formularfeld-Ergebnislauf (zwischen
 * `separate` und `end`) durch einen neuen Lauf mit `wert`. Übernimmt die
 * `<w:rPr>` des ersten Ergebnislaufs, damit Schrift und Farbe erhalten
 * bleiben. Zellen ohne Formularfeld bleiben unverändert – die Vorlage nicht
 * als über jede Word-Version hinweg exakt gleich geformt voraussetzen.
 */
export function zellenErgebnisErsetzen(zelleXml: string, wert: string): string {
  const separateMarker = 'w:fldCharType="separate"';
  const separateIndex = zelleXml.indexOf(separateMarker);
  if (separateIndex === -1) return zelleXml;
  const laufEndeNachSeparate = zelleXml.indexOf('</w:r>', separateIndex);
  if (laufEndeNachSeparate === -1) return zelleXml;
  const ergebnisStart = laufEndeNachSeparate + '</w:r>'.length;

  const endMarker = 'w:fldCharType="end"';
  const endMarkerIndex = zelleXml.indexOf(endMarker, ergebnisStart);
  if (endMarkerIndex === -1) return zelleXml;
  const ergebnisEnde = letzterLaufStart(zelleXml, endMarkerIndex);
  if (ergebnisEnde === -1 || ergebnisEnde < ergebnisStart) return zelleXml;

  const ergebnisLaeufe = zelleXml.slice(ergebnisStart, ergebnisEnde);
  const rPrMatch = /<w:rPr>[\s\S]*?<\/w:rPr>/.exec(ergebnisLaeufe);
  const rPr = rPrMatch ? rPrMatch[0] : '';
  const neuerLauf = `<w:r>${rPr}<w:t xml:space="preserve">${escapeXmlText(wert)}</w:t></w:r>`;

  return zelleXml.slice(0, ergebnisStart) + neuerLauf + zelleXml.slice(ergebnisEnde);
}

/** Sichtbarer Text eines XML-Ausschnitts, ohne Feldanweisungen. */
export function textAus(xml: string): string {
  return [...xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)]
    .map((treffer) => treffer[1])
    .join('')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Der Ausschnitt ab der Feldanweisung mit `kennung` bis zum Ende ihres Felds. */
function feldBereich(xml: string, kennung: string): { start: number; ende: number } | null {
  const start = xml.indexOf(kennung);
  if (start === -1) return null;
  const endMarke = xml.indexOf('w:fldCharType="end"', start);
  if (endMarke === -1) return null;
  const ende = xml.indexOf('</w:r>', endMarke);
  return ende === -1 ? null : { start, ende: ende + '</w:r>'.length };
}

/** Zuletzt gespeichertes Ergebnis eines Felds wie `DOCVARIABLE CS.ID.100`, sonst `null`. */
export function feldErgebnis(xml: string, kennung: string): string | null {
  const bereich = feldBereich(xml, kennung);
  return bereich ? textAus(xml.slice(bereich.start, bereich.ende)).trim() || null : null;
}

/** Ersetzt das gespeicherte Ergebnis eines solchen Felds; ohne das Feld bleibt alles gleich. */
export function feldErgebnisSetzen(xml: string, kennung: string, wert: string): string {
  const bereich = feldBereich(xml, kennung);
  if (!bereich) return xml;
  return (
    xml.slice(0, bereich.start) +
    zellenErgebnisErsetzen(xml.slice(bereich.start, bereich.ende), wert) +
    xml.slice(bereich.ende)
  );
}
