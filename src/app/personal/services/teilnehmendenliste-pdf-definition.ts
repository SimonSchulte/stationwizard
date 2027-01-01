import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import { PDF_FARBEN } from '../../kern/pdf/pdf-bibliothek';
import { MAVEN_SCHRIFT } from '../../kern/pdf/pdf-ci-assets';
import type { ListenArt, ListenKopf, ListenZeile } from './teilnehmendenliste';
import type { FormularAngaben } from './teilnehmendenliste-dokument';

/**
 * Nachbau des Word-Formulars „Teilnehmendenliste“ (Revision 3.2) als PDF: ein Browser kann eine
 * Word-Datei nicht umwandeln. Maße in Word-Einheiten (zwanzigstel Punkt) aus dem Formular; ändert
 * sich dessen Layout, ist diese Datei gemeinsam anzupassen.
 */
const pt = (twips: number) => twips / 20;

const SEITE_BREITE = pt(11906);
const TEXT_LINKS = pt(1418);
const TABELLE_LINKS = pt(1418 - 147);
const TABELLE_BREITE = pt(9781);
const RAND_RECHTS = pt(851);
const INHALT_OBEN = pt(2466);
const INHALT_UNTEN = 74;
const LOGO_BREITE = 204;
const ZELLEN_RAND = 4;
const LINIE = 0.5;

const KOPF_SPALTEN = [2807, 2722, 1134, 3118].map(pt);
const KOPF_ZEILE = pt(419);
const LISTEN_ZEILE = pt(567);
const SCHRIFT = 10;

/** Platzhalter; die Überschrift gibt das hinterlegte Formular vor. */
const ZEITSPALTE = 'Uhrzeit';

/** Spaltenbreiten in Zwanzigstelpunkt; beim Nachweis verteilt auf die volle Tabellenbreite. */
const SPALTEN: Readonly<Record<ListenArt, readonly (readonly [string, number])[]>> = {
  teilnehmendenliste: [
    ['Nr.', 568],
    ['Name', 3260],
    ['Vorname', 1701],
    ['Funktion /\nVerband / Firma', 2410],
    ['Unterschrift', 1842],
  ],
  alarmierungsnachweis: [
    ['Nr.', 568],
    ['Name', 2425],
    ['Vorname', 1688],
    ['Funktion /\nVerband / Firma', 2092],
    [ZEITSPALTE, 1435],
    ['Unterschrift', 1573],
  ],
};

/** pdfmake zählt Innenabstand und Linien nicht zur Spaltenbreite. */
function breiten(gesamt: readonly number[]): number[] {
  return gesamt.map((breite) => breite - 2 * ZELLEN_RAND - LINIE);
}

const RASTER = {
  hLineWidth: () => LINIE,
  vLineWidth: () => LINIE,
  hLineColor: () => PDF_FARBEN.dunkelblau,
  vLineColor: () => PDF_FARBEN.dunkelblau,
  paddingLeft: () => ZELLEN_RAND,
  paddingRight: () => ZELLEN_RAND,
  paddingTop: () => 0,
  paddingBottom: () => 0,
};

function zelle(text: string, weitere: Record<string, unknown> = {}): TableCell {
  return { text, verticalAlignment: 'middle', ...weitere } as TableCell;
}

const beschriftung = (text: string) => zelle(text, { bold: true, color: PDF_FARBEN.rot });

function kopfblock(kopf: ListenKopf): Content {
  const breit = (titel: string, wert: string): TableCell[] => [
    beschriftung(titel),
    zelle(wert, { colSpan: 3 }),
    {},
    {},
  ];
  return {
    table: {
      widths: breiten(KOPF_SPALTEN),
      heights: KOPF_ZEILE,
      body: [
        breit('Veranstaltung:', kopf.veranstaltung),
        breit('Inhalt/Thema:', kopf.thema),
        breit('Veranstaltungsort:', kopf.ort),
        [beschriftung('Datum:'), zelle(kopf.datum), beschriftung('Zeit:'), zelle(kopf.zeit)],
        breit('Leitung:', kopf.leitung),
      ],
    },
    layout: RASTER,
    margin: [0, 0, 0, 14],
  };
}

function liste(
  art: ListenArt,
  zeilen: readonly ListenZeile[],
  zeitspalte: string | null,
  neueSeite: boolean,
): Content {
  const spalten = SPALTEN[art].map(
    ([titel, breite]) => [titel === ZEITSPALTE ? (zeitspalte ?? titel) : titel, breite] as const,
  );
  const frei = spalten.slice(4).map(() => zelle(''));
  return {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: breiten(spalten.map(([, breite]) => pt(breite))),
      heights: (zeile) => (zeile === 0 ? pt(540) : LISTEN_ZEILE),
      body: [
        spalten.map(([titel]) => zelle(titel, { bold: true, alignment: 'center' })),
        ...zeilen.map((zeile) => [
          zelle(String(zeile.nr), { alignment: 'center' }),
          zelle(zeile.name),
          zelle(zeile.vorname),
          zelle(zeile.funktion),
          ...frei,
        ]),
      ],
    },
    layout: RASTER,
    ...(neueSeite ? { pageBreak: 'before' as const } : {}),
  };
}

/** Zwei Zeilen wie im Formular; was die hinterlegte Vorlage nicht führt, entfällt. */
function fussAngaben(angaben: FormularAngaben, gedrucktAm: string): string {
  const zeile = (...teile: (string | null)[]) => teile.filter((teil) => teil !== null).join(' • ');
  return [
    zeile(angaben.freigabe && `Freigabe: ${angaben.freigabe}`, `Gedruckt am: ${gedrucktAm}`),
    zeile(
      angaben.geltungsbereich && `Geltungsbereich: ${angaben.geltungsbereich}`,
      angaben.revision && `Revision: ${angaben.revision}`,
    ),
  ]
    .filter((text) => text !== '')
    .join('\n');
}

export function baueListenPdfDefinition(
  art: ListenArt,
  kopf: ListenKopf,
  seiten: readonly (readonly ListenZeile[])[],
  angaben: FormularAngaben,
  gedrucktAm: string,
  logo: string,
): TDocumentDefinitions {
  return {
    pageSize: 'A4',
    pageMargins: [
      TABELLE_LINKS,
      INHALT_OBEN,
      SEITE_BREITE - TABELLE_LINKS - TABELLE_BREITE,
      INHALT_UNTEN,
    ],
    info: { title: angaben.titel },
    defaultStyle: { font: MAVEN_SCHRIFT, fontSize: SCHRIFT, color: PDF_FARBEN.dunkelblau },
    header: [
      {
        svg: logo,
        width: LOGO_BREITE,
        absolutePosition: { x: SEITE_BREITE - RAND_RECHTS - LOGO_BREITE, y: pt(851) },
      },
      {
        text: angaben.titel,
        fontSize: 20,
        bold: true,
        absolutePosition: { x: TEXT_LINKS, y: pt(1872) },
      },
    ],
    footer: (seite, anzahl) => ({
      margin: [TEXT_LINKS, 0, RAND_RECHTS, 0],
      stack: [
        {
          columns: [
            { text: 'Aus Liebe zum Leben', fontSize: 12, color: PDF_FARBEN.rot },
            {
              text: `Seite ${seite} / ${anzahl}`,
              fontSize: 8,
              alignment: 'right',
              margin: [0, 4, 0, 0],
            },
          ],
        },
        { text: fussAngaben(angaben, gedrucktAm), fontSize: 8, margin: [0, 10, 0, 0] },
      ],
    }),
    content: seiten.flatMap((zeilen, i) => [
      ...(i === 0 ? [kopfblock(kopf)] : []),
      liste(art, zeilen, angaben.zeitspalte, i > 0),
    ]),
  };
}
