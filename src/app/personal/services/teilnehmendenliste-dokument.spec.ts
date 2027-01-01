import { describe, expect, it } from 'vitest';
import { textAus } from '../../kern/dateien/word-formular';
import { zipLesen, zipSchreiben } from '../../kern/dateien/zip';
import { seitenAufteilen, type ListenKopf } from './teilnehmendenliste';
import {
  listenDokumentFuellen,
  listenVorlageLesen,
  listenVorlagePruefen,
} from './teilnehmendenliste-dokument';

const lauf = (inhalt: string) => `<w:r w:rsidRPr="0A">${inhalt}</w:r>`;
const text = (wert: string) => lauf(`<w:t>${wert}</w:t>`);
const zelle = (inhalt: string) =>
  `<w:tc><w:tcPr><w:tcW w:w="500"/><w:vAlign w:val="center"/></w:tcPr><w:p>${inhalt}</w:p></w:tc>`;
const feld = (anweisung: string, ergebnis: string) =>
  lauf('<w:fldChar w:fldCharType="begin"/>') +
  lauf(`<w:instrText> ${anweisung} </w:instrText>`) +
  lauf('<w:fldChar w:fldCharType="separate"/>') +
  text(ergebnis) +
  lauf('<w:fldChar w:fldCharType="end"/>');
const eingabe = zelle(
  `<w:bookmarkStart w:id="1" w:name="Text4"/>${feld('FORMTEXT', ' ')}<w:bookmarkEnd w:id="1"/>`,
);
const zeile = (zellen: string) => `<w:tr w:rsidR="0A"><w:trPr/>${zellen}</w:tr>`;

/** Nachbildung des Formulars mit erfundenem Inhalt; „Veranstaltung:“ ist wie dort zerlegt. */
async function formular(optionen: { uhrzeit?: boolean; ohneLeitung?: boolean } = {}) {
  const abschnitt = '<w:p><w:pPr><w:sectPr><w:pgNumType w:start="1"/></w:sectPr></w:pPr></w:p>';
  const spalten = ['Nr.', 'Name', 'Vorname', 'Funktion / Firma'];
  const frei = [...(optionen.uhrzeit ? ['Uhrzeit'] : []), 'Unterschrift'];
  const xml =
    '<w:document><w:body><w:tbl><w:tblPr/>' +
    zeile(zelle(text('Veranstaltung') + text(':')) + eingabe) +
    zeile(zelle(text('Inhalt/Thema:')) + eingabe) +
    zeile(zelle(text('Veranstaltungsort:')) + eingabe) +
    zeile(zelle(text('Datum:')) + eingabe + zelle(text('Zeit:')) + eingabe) +
    (optionen.ohneLeitung ? '' : zeile(zelle(text('Leitung:')) + eingabe)) +
    `</w:tbl>${abschnitt}<w:tbl><w:tblPr/>` +
    zeile([...spalten, ...frei].map((titel) => zelle(text(titel))).join('')) +
    zeile(eingabe.repeat(4) + zelle('').repeat(frei.length)).repeat(16) +
    `</w:tbl>${abschnitt}</w:body></w:document>`;
  const fuss = `<w:ftr><w:p>${feld('DOCVARIABLE CS.ID.107 ', 'Erika Muster')}${feld('DOCVARIABLE CS.ID.921 ', '01.01.2000')}${feld('DOCVARIABLE CS.ID.96 ', 'Testverband')}${feld('DOCVARIABLE CS.ID.100 ', '9.9')}</w:p></w:ftr>`;
  const kopf = `<w:hdr><w:p>${feld('DOCVARIABLE CS.ID.12 ', 'Testliste')}</w:p></w:hdr>`;
  const archiv = await zipSchreiben(
    Object.entries({
      'word/document.xml': xml,
      'word/footer1.xml': fuss,
      'word/header1.xml': kopf,
    }).map(([name, inhalt]) => ({ name, daten: new TextEncoder().encode(inhalt) })),
  );
  return archiv.buffer as ArrayBuffer;
}

const KOPF: ListenKopf = {
  veranstaltung: 'Übung <Nord> & Süd',
  thema: '',
  ort: 'Musterhalle',
  datum: '05.02.2027',
  zeit: '19:00–22:30',
  leitung: 'Alex Muster',
};

async function fuellen(anzahl: number) {
  const vorlage = await listenVorlageLesen(await formular(), 'teilnehmendenliste');
  const personen = Array.from({ length: anzahl }, (_, i) => ({
    name: `Name${i + 1}`,
    vorname: `Vorname${i + 1}`,
    funktion: 'OV Bielefeld',
  }));
  const blob = await listenDokumentFuellen(vorlage, KOPF, seitenAufteilen(personen), '06.02.2027');
  const teile = new Map(
    (await zipLesen(await blob.arrayBuffer())).map((e) => [
      e.name,
      new TextDecoder().decode(e.daten),
    ]),
  );
  return { xml: teile.get('word/document.xml')!, fuss: teile.get('word/footer1.xml')! };
}

describe('listenDokumentFuellen', () => {
  it('füllt den Kopfblock einmal und jede Seite als eigene Tabelle', async () => {
    const { xml } = await fuellen(17);
    const tabellen = [...xml.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)].map((t) => t[0]);
    expect(textAus(tabellen[0]!).replace(/\s+/g, ' ')).toBe(
      'Veranstaltung:Übung <Nord> & SüdInhalt/Thema: Veranstaltungsort:MusterhalleDatum:05.02.2027Zeit:19:00–22:30Leitung:Alex Muster',
    );
    expect(tabellen).toHaveLength(4);
    expect(xml.match(/<w:pageBreakBefore\/>/g)).toHaveLength(2);
    expect(textAus(tabellen[1]!)).toContain('16Name16Vorname16OV Bielefeld');
    expect(textAus(tabellen[2]!)).toMatch(
      /^Nr\.NameVornameFunktion \/ FirmaUnterschrift17Name17Vorname17OV Bielefeld18 /,
    );
    expect(textAus(tabellen[3]!)).not.toContain('OV Bielefeld');
    expect(textAus(tabellen[3]!)).toContain('36');
  });

  it('hinterlässt wohlgeformtes XML mit einer durchgehenden Seitenzählung', async () => {
    const { xml } = await fuellen(3);
    const dokument = new DOMParser().parseFromString(
      xml.replace('<w:document>', '<w:document xmlns:w="urn:w">'),
      'application/xml',
    );
    expect(dokument.querySelector('parsererror')).toBeNull();
    expect(xml.match(/<w:pgNumType/g)).toHaveLength(1);
    // Nur die Textmarken des Kopfblocks bleiben, die vervielfachten Zeilen haben keine.
    expect(xml.match(/<w:bookmarkStart/g)).toHaveLength(6);
  });

  it('setzt nur das Druckdatum der Fußzeile neu', async () => {
    const { fuss } = await fuellen(1);
    expect(textAus(fuss)).toBe('Erika Muster06.02.2027Testverband9.9');
  });
});

describe('listenVorlageLesen', () => {
  it('liest Titel, Freigabe, Geltungsbereich und Revision für das PDF', async () => {
    const { angaben } = await listenVorlageLesen(await formular(), 'teilnehmendenliste');
    expect(angaben).toEqual({
      titel: 'Testliste',
      freigabe: 'Erika Muster',
      geltungsbereich: 'Testverband',
      revision: '9.9',
    });
  });

  it('lehnt vertauschte und unvollständige Formulare ab', async () => {
    const mit = await formular({ uhrzeit: true });
    expect(await listenVorlagePruefen(mit, 'alarmierungsnachweis')).toBeNull();
    expect(await listenVorlagePruefen(mit, 'teilnehmendenliste')).toContain('ohne Uhrzeit');
    expect(await listenVorlagePruefen(await formular(), 'alarmierungsnachweis')).toContain(
      'mit Uhrzeit',
    );
    expect(
      await listenVorlagePruefen(await formular({ ohneLeitung: true }), 'teilnehmendenliste'),
    ).toContain('Leitung:');
    expect(await listenVorlagePruefen(new ArrayBuffer(30), 'teilnehmendenliste')).not.toBeNull();
  });
});
