import type { Content, ContentCanvas, TDocumentDefinitions } from 'pdfmake/interfaces';
import { PDF_FARBEN } from '../../kern/pdf/pdf-bibliothek';
import { MAVEN_SCHRIFT } from '../../kern/pdf/pdf-ci-assets';
import type { DruckSeite, DruckTag } from './jahresplan-druck-modell';

/**
 * Maße der Word-Vorlage „Interne Information, Blattvorlage quer, einspaltig“ (A4 quer):
 * Ränder 15 / 14,5 / 22 / 32,5 mm, das Logo sitzt fest oben rechts. Der Inhalt beginnt deshalb erst
 * unter dem Logo (46 mm vom oberen Rand), nicht schon am Seitenrand.
 */
export const PT_JE_MM = 72 / 25.4;
export const mm = (wert: number) => wert * PT_JE_MM;

export const SEITE_BREITE = mm(297);
export const SEITE_HOEHE = mm(210);
export const RAND = { links: mm(15), rechts: mm(14.5), oben: mm(22), unten: mm(32.5) };
export const INHALT_BEGINN = mm(46);
export const LOGO = { x: mm(212), y: mm(25), breite: mm(73.5) };
const SPALTENABSTAND = mm(8);
const KOPF_HOEHE = 22;
/** Reserve gegen Rundung und Messfehler, damit ein Monat nie auf eine zweite Seite läuft. */
const SICHERHEIT = 24;

/** Standard-Schriftgröße; reicht ein Monat nicht auf die Seite, wird sie in kleinen Schritten gesenkt. */
const SCHRIFT_GROESSE = 9;
const MIN_SCHRIFT_GROESSE = 6.5;
const ZEILEN_JE_EINTRAG = 2;
const ZEILENHOEHE = 1.2;
const ZELLEN_RAND = 2;
const TRENNLINIE = 0.5;
const TAG_SPALTE = 16;
const WOCHENTAG_SPALTE = 18;
/** Eigene Spalte für Beginn und Ende („19:00–22:30“), damit alle Titel einer Seite bündig stehen. */
const ZEIT_SPALTE = 66;

const SPALTENBREITE = (SEITE_BREITE - RAND.links - RAND.rechts - SPALTENABSTAND) / 2;
const TEXT_BREITE = SPALTENBREITE - TAG_SPALTE - WOCHENTAG_SPALTE - 4 * ZELLEN_RAND;
/** Verfügbare Höhe für die Tabelle einer Hälfte, nach Abzug der Monatszeile. */
const TABELLEN_HOEHE = SEITE_HOEHE - INHALT_BEGINN - RAND.unten - KOPF_HOEHE - SICHERHEIT;

/** Angaben für den Fuß eines Aushangs: Stand des Drucks und die verantwortliche Person. */
export interface Aushangangaben {
  /** Anzeigefertiges Datum, etwa `10.12.2026`. */
  readonly stand: string;
  /** Name aus der Systemkonfiguration; ohne Angabe „N.N.“. */
  readonly verantwortlicher: string;
  /** Ortsverein (Systemkonfiguration); leer heißt ohne Hinweis. */
  readonly ortsverein: string;
}

/** Platzhalter für eine nicht besetzte Stelle (Verantwortlicher, Lücke im Plan). */
export const NICHT_BESETZT = 'N.N.';

/** Verantwortlicher für den Fuß: getrimmt, leer wird „N.N.“. */
export function verantwortlicherText(wert: string): string {
  return wert.trim() || NICHT_BESETZT;
}

/** Untertitel eines Aushangs: Ortsverein und Inhalt (Monat beziehungsweise Diensttag), ohne leere Teile. */
export function untertitelText(aushang: Aushangangaben, inhalt: string): string {
  return [aushang.ortsverein.trim(), inhalt].filter(Boolean).join(' · ');
}

/** Fußzeile aller Aushänge: links Seitenzahl und Leitsatz, rechts Stand und Verantwortlicher. */
export function baueFuss(seite: number, aushang: Aushangangaben): Content {
  return {
    columns: [
      {
        width: '*',
        text: [
          { text: `${seite}`, color: PDF_FARBEN.rot },
          { text: ' / ', color: PDF_FARBEN.dunkelblau },
          { text: 'Aus Liebe zum Leben', color: PDF_FARBEN.rot },
        ],
      },
      {
        width: 'auto',
        text: `Stand: ${aushang.stand} · Verantwortlich: ${verantwortlicherText(aushang.verantwortlicher)}`,
        color: PDF_FARBEN.dunkelblau,
        fontSize: 9,
        margin: [0, 1, 0, 0],
      },
    ],
    fontSize: 10,
    margin: [RAND.links, mm(8), RAND.rechts, 0],
  };
}

/**
 * Bricht einen Text wie ein Satz in Zeilen um und schneidet nach `maxZeilen` mit „…“ ab. Die
 * Zeichenbreite ist geschätzt; die Schätzung ist bewusst vorsichtig, damit der Text nie mehr als
 * die vorgesehenen Zeilen belegt.
 */
export function kuerzeAufZeilen(
  text: string,
  schriftGroesse: number,
  maxZeilen = ZEILEN_JE_EINTRAG,
  textBreite = TEXT_BREITE,
): string {
  const zeichenJeZeile = Math.max(8, Math.floor(textBreite / (schriftGroesse * 0.56)));
  const zeilen: string[] = [];
  let aktuelle = '';
  for (const wort of text.split(/\s+/).filter(Boolean)) {
    const probe = aktuelle ? `${aktuelle} ${wort}` : wort;
    if (probe.length <= zeichenJeZeile) {
      aktuelle = probe;
      continue;
    }
    if (aktuelle) {
      zeilen.push(aktuelle);
    }
    aktuelle = wort.length > zeichenJeZeile ? `${wort.slice(0, zeichenJeZeile - 1)}…` : wort;
  }
  if (aktuelle) {
    zeilen.push(aktuelle);
  }
  if (zeilen.length <= maxZeilen) {
    return zeilen.join(' ');
  }
  const behalten = zeilen.slice(0, maxZeilen);
  const letzte = behalten[maxZeilen - 1]!;
  behalten[maxZeilen - 1] =
    letzte.length >= zeichenJeZeile ? `${letzte.slice(0, zeichenJeZeile - 1)}…` : `${letzte} …`;
  return behalten.join(' ');
}

/** Höhe einer Zeile in pt: ein Tag ohne Eintrag einzeilig, mit Eintrag zwei Zeilen je Eintrag. */
export function zeilenHoehe(tag: DruckTag, schriftGroesse: number): number {
  const zeile = schriftGroesse * ZEILENHOEHE;
  const zeilen = tag.eintraege.length ? tag.eintraege.length * ZEILEN_JE_EINTRAG : 1;
  return zeilen * zeile + 2 * ZELLEN_RAND + TRENNLINIE;
}

/** Größte Schriftgröße, mit der beide Hälften auf die Seite passen. */
export function passendeSchriftGroesse(seite: DruckSeite): number {
  for (let groesse = SCHRIFT_GROESSE; groesse > MIN_SCHRIFT_GROESSE; groesse -= 0.25) {
    const passt = seite.haelften.every(
      (haelfte) =>
        haelfte.tage.reduce((summe, tag) => summe + zeilenHoehe(tag, groesse), 0) <= TABELLEN_HOEHE,
    );
    if (passt) {
      return groesse;
    }
  }
  return MIN_SCHRIFT_GROESSE;
}

function eintragInhalt(tag: DruckTag, schriftGroesse: number, mitZeit: boolean): Content {
  if (tag.eintraege.length === 0) {
    return { text: '', fontSize: 1 };
  }
  return {
    stack: tag.eintraege.map((eintrag): Content => {
      if (eintrag.art === 'luecke') {
        // Ein Aushang zeigt keine Lücke, sondern die noch offene Stelle: „N.N.“.
        return { text: NICHT_BESETZT, bold: true, lineHeight: ZEILENHOEHE };
      }
      const titel: Content = {
        text: kuerzeAufZeilen(
          eintrag.text,
          schriftGroesse,
          ZEILEN_JE_EINTRAG,
          mitZeit ? TEXT_BREITE - ZEIT_SPALTE : TEXT_BREITE,
        ),
        bold: eintrag.dienstabend,
        color: eintrag.art === 'feiertag' ? PDF_FARBEN.sekundaer : PDF_FARBEN.dunkelblau,
        lineHeight: ZEILENHOEHE,
      };
      if (!mitZeit) {
        return titel;
      }
      return {
        columns: [
          {
            width: ZEIT_SPALTE,
            text: eintrag.zeit,
            color: PDF_FARBEN.sekundaer,
            lineHeight: ZEILENHOEHE,
          },
          { width: '*', ...titel },
        ],
        columnGap: 0,
      };
    }),
  };
}

function haelfteInhalt(
  monat: string,
  haelfte: DruckSeite['haelften'][number],
  schriftGroesse: number,
  mitZeit: boolean,
): Content {
  // pdfmake addiert Polster und Trennlinie zur Zeilenhöhe der Tabelle.
  const hoehen = haelfte.tage.map(
    (tag) => zeilenHoehe(tag, schriftGroesse) - 2 * ZELLEN_RAND - TRENNLINIE,
  );
  return {
    stack: [
      {
        columns: [
          { text: monat, bold: true, fontSize: 12 },
          { text: haelfte.bereich, alignment: 'right', fontSize: 9, margin: [0, 3, 0, 0] },
        ],
        margin: [0, 0, 0, 2],
      },
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: SPALTENBREITE,
            y2: 0,
            lineWidth: 1.5,
            lineColor: PDF_FARBEN.dunkelblau,
          },
        ],
        margin: [0, 0, 0, 2],
      },
      {
        table: {
          widths: [TAG_SPALTE, WOCHENTAG_SPALTE, '*'],
          heights: (zeile: number) => hoehen[zeile] ?? 0,
          body: haelfte.tage.map((tag) => [
            { text: String(tag.tag), alignment: 'right', bold: true, lineHeight: ZEILENHOEHE },
            {
              text: tag.wochentag,
              // Gleiche Größe wie Datum und Titel, damit alle auf einer Grundlinie sitzen.
              color: PDF_FARBEN.sekundaer,
              lineHeight: ZEILENHOEHE,
            },
            eintragInhalt(tag, schriftGroesse, mitZeit),
          ]),
        },
        layout: {
          hLineWidth: (i: number, knoten: { table: { body: unknown[] } }) =>
            i === 0 || i > knoten.table.body.length ? 0 : 0.5,
          hLineColor: () => PDF_FARBEN.hellgrau,
          vLineWidth: () => 0,
          paddingLeft: () => ZELLEN_RAND,
          paddingRight: () => ZELLEN_RAND,
          paddingTop: () => ZELLEN_RAND,
          paddingBottom: () => ZELLEN_RAND,
          fillColor: (zeile: number) => {
            const tag = haelfte.tage[zeile];
            if (!tag) {
              return null;
            }
            return tag.wochenende
              ? PDF_FARBEN.wochenendeZeile
              : tag.diensttag
                ? PDF_FARBEN.diensttagZeile
                : null;
          },
        },
      },
    ],
  };
}

/**
 * Baut das PDF „Jahresplan – Alle Termine“ nach der Johanniter-Vorlage (A4 quer): ein Monat je Seite,
 * zwei Spalten, Logo oben rechts auf jeder Seite, Seitenzahl unten links. Jeder Eintrag bekommt zwei
 * Zeilen; ein Monat, der so nicht passt, wird in kleinerer Schrift gesetzt statt auf eine zweite
 * Seite zu laufen.
 */
export function baueJahresplanPdfDefinition(
  seiten: readonly DruckSeite[],
  jahr: number,
  logoSvg: string,
  aushang: Aushangangaben,
): TDocumentDefinitions {
  return {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [RAND.links, RAND.oben, RAND.rechts, RAND.unten],
    info: { title: `Jahresplan ${jahr}` },
    defaultStyle: { font: MAVEN_SCHRIFT, fontSize: SCHRIFT_GROESSE, color: PDF_FARBEN.dunkelblau },
    header: () => ({
      svg: logoSvg,
      width: LOGO.breite,
      absolutePosition: { x: LOGO.x, y: LOGO.y },
    }),
    footer: (aktuelleSeite: number) => baueFuss(aktuelleSeite, aushang),
    content: seiten.map((seite, index): Content => {
      const groesse = passendeSchriftGroesse(seite);
      const mitZeit = seite.haelften.some((h) =>
        h.tage.some((t) => t.eintraege.some((e) => e.zeit)),
      );
      return {
        pageBreak: index > 0 ? 'before' : undefined,
        stack: [
          {
            text: `Jahresplan ${jahr}`,
            fontSize: 25,
            bold: true,
            lineHeight: 1.05,
          },
          {
            text: untertitelText(aushang, seite.monat),
            fontSize: 15,
            color: PDF_FARBEN.rot,
            lineHeight: 1.1,
            margin: [0, 2, 0, INHALT_BEGINN - RAND.oben - 25 * 1.05 - 15 * 1.1 - 2],
          },
          {
            columns: seite.haelften.map((haelfte) => ({
              width: SPALTENBREITE,
              fontSize: groesse,
              stack: [haelfteInhalt(seite.monat, haelfte, groesse, mitZeit)],
            })),
            columnGap: SPALTENABSTAND,
          },
        ],
      };
    }),
  };
}
