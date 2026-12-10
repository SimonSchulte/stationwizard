import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { PDF_FARBEN } from '../../kern/pdf/pdf-bibliothek';
import { MAVEN_SCHRIFT } from '../../kern/pdf/pdf-ci-assets';
import { MONATSNAMEN } from '../../kern/kalender/datum';
import { zeitBereichText } from './datum-anzeige';
import type { Jahresueberblick, UeberblickZelle } from './jahresueberblick';
import {
  INHALT_BEGINN,
  LOGO,
  RAND,
  SEITE_BREITE,
  SEITE_HOEHE,
  kuerzeAufZeilen,
  mm,
} from './jahresplan-pdf-definition';

const SCHRIFT = 7;
const ZEILENHOEHE = 1.2;
const ZELLEN_RAND = 2;
const ZEILEN_JE_TERMIN = 2;
/** Titel (bis zu zwei Zeilen) plus eine eigene Zeile für Beginn und Ende. */
const ZEILEN_JE_ZELLE = ZEILEN_JE_TERMIN + 1;
const MONAT_SPALTE = 46;
const MIN_SPALTEN = 5;
/** Platz für die fette Tagesnummer vor dem Titel. */
const NUMMER_BREITE = 14;
const INHALT_BREITE = SEITE_BREITE - RAND.links - RAND.rechts;
/** Höhe einer Monatszeile: drei Textzeilen samt Polster und Trennlinie. */
const ZEILE_HOEHE = ZEILEN_JE_ZELLE * SCHRIFT * ZEILENHOEHE + 2 * ZELLEN_RAND;

/** Eine Zelle des Drucks: ein Diensttag mit Nummer, Titel und Kategorie. */
function zelleInhalt(zelle: UeberblickZelle, textBreite: number): Content {
  const nummer = `${Number(zelle.nummer)}.`;
  if (zelle.luecke && !zelle.feiertag) {
    return { text: [{ text: `${nummer} `, bold: true }, 'Lücke'], color: PDF_FARBEN.rot };
  }
  const kern = [
    zelle.titel,
    zelle.kategorie && !zelle.feiertag && zelle.termin ? `(${zelle.kategorie})` : '',
  ]
    .filter(Boolean)
    .join(' ');
  // Start und Ende jedes Dienstes, auch beim üblichen Dienstabend; ohne Termin die Zeit der Zelle.
  const zeit = zelle.termin ? zeitBereichText(zelle.termin) : zelle.zeit;
  return {
    stack: [
      {
        text: [
          { text: `${nummer} `, bold: true },
          kuerzeAufZeilen(kern, SCHRIFT, ZEILEN_JE_TERMIN, textBreite - NUMMER_BREITE),
        ],
      },
      ...(zeit ? [{ text: zeit, fontSize: SCHRIFT - 1 }] : []),
    ],
    color: zelle.termin ? PDF_FARBEN.dunkelblau : PDF_FARBEN.sekundaer,
    lineHeight: ZEILENHOEHE,
  };
}

/**
 * Baut das PDF „Jahresüberblick“ (nur die Diensttage, A4 quer, eine Seite): je Monat eine Zeile,
 * je Diensttag eine Zelle. Gleiche Vorlage und Ränder wie der Jahresplan-Druck.
 */
export function baueJahresueberblickPdfDefinition(
  daten: Jahresueberblick,
  jahr: number,
  diensttagLabel: string,
  logoSvg: string,
): TDocumentDefinitions {
  const spalten = Math.max(MIN_SPALTEN, ...daten.monate.map((m) => m.zellen.length));
  const zellBreite = (INHALT_BREITE - MONAT_SPALTE) / spalten;
  const textBreite = zellBreite - 2 * ZELLEN_RAND;
  const k = daten.kennzahlen;

  const body = daten.monate.map((monat): Content[] => [
    {
      stack: [
        { text: MONATSNAMEN[monat.index]!, bold: true, lineHeight: ZEILENHOEHE },
        {
          text: `${monat.belegt}/${monat.diensttage}`,
          color: monat.luecken > 0 ? PDF_FARBEN.rot : PDF_FARBEN.sekundaer,
          fontSize: SCHRIFT - 1,
        },
      ],
    },
    ...Array.from({ length: spalten }, (_, i): Content => {
      const zelle = monat.zellen[i];
      return zelle ? zelleInhalt(zelle, textBreite) : { text: '' };
    }),
  ]);

  return {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [RAND.links, RAND.oben, RAND.rechts, RAND.unten],
    info: { title: `Jahresüberblick ${jahr}` },
    defaultStyle: { font: MAVEN_SCHRIFT, fontSize: SCHRIFT, color: PDF_FARBEN.dunkelblau },
    header: () => ({
      svg: logoSvg,
      width: LOGO.breite,
      absolutePosition: { x: LOGO.x, y: LOGO.y },
    }),
    footer: () => ({
      text: [
        { text: '1', color: PDF_FARBEN.rot },
        { text: ' / ', color: PDF_FARBEN.dunkelblau },
        { text: 'Aus Liebe zum Leben', color: PDF_FARBEN.rot },
      ],
      fontSize: 10,
      margin: [RAND.links, mm(8), 0, 0],
    }),
    content: [
      { text: `Jahresüberblick ${jahr}`, fontSize: 25, bold: true, lineHeight: 1.05 },
      {
        text: `${diensttagLabel}e: ${k.belegt} von ${k.diensttage} belegt, ${k.luecken} Lücken`,
        fontSize: 15,
        color: PDF_FARBEN.rot,
        lineHeight: 1.1,
        margin: [0, 2, 0, INHALT_BEGINN - RAND.oben - 25 * 1.05 - 15 * 1.1 - 2 - mm(3)],
      },
      {
        table: {
          widths: [MONAT_SPALTE, ...Array.from({ length: spalten }, () => zellBreite)],
          heights: () => ZEILE_HOEHE - 2 * ZELLEN_RAND - 0.5,
          body,
        },
        layout: {
          hLineWidth: (i: number) => (i === 0 || i === body.length ? 1 : 0.5),
          hLineColor: (i: number) =>
            i === 0 || i === body.length ? PDF_FARBEN.dunkelblau : PDF_FARBEN.hellgrau,
          vLineWidth: () => 0,
          paddingLeft: () => ZELLEN_RAND,
          paddingRight: () => ZELLEN_RAND,
          paddingTop: () => ZELLEN_RAND,
          paddingBottom: () => ZELLEN_RAND,
          fillColor: (zeile: number) => (zeile % 2 === 0 ? PDF_FARBEN.diensttagZeile : null),
        },
      },
    ],
  };
}

/** Höhe der Tabelle in pt; der Test hält sie unter der verfügbaren Seitenhöhe. */
export const UEBERBLICK_TABELLEN_HOEHE = 12 * (ZEILE_HOEHE + 0.5);
export const UEBERBLICK_VERFUEGBAR = SEITE_HOEHE - INHALT_BEGINN - RAND.unten;
