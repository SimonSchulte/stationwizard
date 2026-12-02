import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import { SCHILD_RAHMEN } from '../../einsatz/services/abschnittsschild-rahmen';
import { kistenschildSpalten } from '../../einsatz/services/kisten-pdf-definition';
import {
  keinRand,
  kuerze,
  schildTitelSchrift,
  schnittlinie,
  SCHILD,
} from '../../einsatz/services/zettel-pdf-definition';
import { formatiereDatum } from '../../kern/kalender/datum';
import { PDF_FARBEN } from '../../kern/pdf/pdf-bibliothek';
import { BeladungInhalt } from '../models/beladung.model';
import { planFelder } from './beladung-platz';
import { BeladungsZettel, KistenZettel, LkwZettel, WagenZettel } from './beladung-zettel';

/**
 * PDF der Beladungszettel (Konzept `docs/konzept-beladung.md`, Abschnitt 6): A5 quer im Rahmen der Vorlage
 * „Kistenbezeichnung“ (`SCHILD_RAHMEN`, Kopfband bis 72 pt, Fußband ab 341 pt, Logos rechts im Fußband),
 * je A4-Hochformatblatt zwei Zettel mit Schnittlinie wie die Kistenschilder. Einfarbig, ohne Kästchen;
 * nur das Stand-Datum ist rot. Der Grundriss wird als Canvas gezeichnet.
 */

const RAND = SCHILD.rand;
const INHALT_OBEN = 86;
const INHALT_BREITE = SCHILD.breite - 2 * RAND;
const KOPF_TEXT_BREITE = INHALT_BREITE - 130;
const FUSS_Y = 349;

type Rand = [number, number, number, number];

function feld(
  x: number,
  y: number,
  breite: number,
  hoehe: number | null,
  zelle: Content,
  y0: number,
): Content {
  return {
    table: {
      widths: [breite],
      ...(hoehe === null ? {} : { heights: [hoehe] }),
      body: [[zelle as TableCell]],
    },
    layout: keinRand(),
    absolutePosition: { x, y: y0 + y },
  };
}

/** Titel im Kopfband: Pfad klein darüber, Titel in der Schrift der Kistenschilder (höchstens 26 pt). */
function kopf(pfad: string, titel: string, stand: string, y0: number, unter = ''): Content[] {
  const schrift = Math.min(26, schildTitelSchrift(titel));
  const zeilen = Math.max(1, Math.ceil((titel.length * schrift * 0.56) / KOPF_TEXT_BREITE));
  const hoehe = unter ? 30 : 40;
  const abstand = Math.max(0, (hoehe - zeilen * schrift) / 2);
  return [
    feld(
      RAND,
      14,
      KOPF_TEXT_BREITE,
      11,
      { text: pfad ? kuerze(pfad, 90) : ' ', fontSize: 8, color: PDF_FARBEN.sekundaer },
      y0,
    ),
    feld(
      RAND,
      25,
      KOPF_TEXT_BREITE,
      hoehe,
      {
        text: titel,
        fontSize: schrift,
        bold: true,
        lineHeight: 1,
        color: PDF_FARBEN.dunkelblau,
        margin: [0, abstand, 0, 0] as Rand,
      },
      y0,
    ),
    ...(unter
      ? [
          feld(
            RAND,
            25 + hoehe + 1,
            KOPF_TEXT_BREITE,
            11,
            { text: kuerze(unter, 90), fontSize: 9, color: PDF_FARBEN.sekundaer },
            y0,
          ),
        ]
      : []),
    feld(
      SCHILD.breite - RAND - 120,
      15,
      120,
      null,
      {
        stack: [
          { text: 'Stand', fontSize: 8, color: PDF_FARBEN.sekundaer, alignment: 'right' },
          {
            text: formatiereDatum(stand),
            fontSize: 16,
            bold: true,
            color: PDF_FARBEN.rot,
            alignment: 'right',
          },
        ],
      },
      y0,
    ),
  ];
}

/** Zettelart und Kennzahl im Fußband links neben den Logos (in der Vorlage „Geräteanhänger NRW 04“). */
function fuss(art: string, zusatz: string, y0: number): Content {
  return feld(
    RAND,
    FUSS_Y - 4,
    255,
    null,
    {
      stack: [
        { text: art, fontSize: 17, bold: true, color: PDF_FARBEN.dunkelblau },
        {
          text: kuerze(zusatz, 60),
          fontSize: 8.5,
          color: PDF_FARBEN.sekundaer,
          margin: [0, 2, 0, 0] as Rand,
        },
      ],
    },
    y0,
  );
}

interface Stufe {
  schrift: number;
  zeile: number;
  kapazitaet: number;
}

/** Schriftstufe einer Liste nach Zahl der Zeilen; was nicht mehr passt, endet als „… und n weitere“. */
function stufeFuer(zeilen: number): Stufe {
  if (zeilen <= 8) return { schrift: 13, zeile: 28, kapazitaet: 8 };
  if (zeilen <= 14) return { schrift: 10.5, zeile: 17, kapazitaet: 14 };
  return { schrift: 8.5, zeile: 12, kapazitaet: 20 };
}

interface ListenZeile {
  menge: string;
  name: string;
  zusatz?: string;
}

/** Liste mit Menge, Name und Zusatz, ohne Kästchen; jede zweite Zeile hinterlegt. */
export function liste(
  zeilen: readonly ListenZeile[],
  x: number,
  y: number,
  breite: number,
  y0: number,
): Content {
  const stufe = stufeFuer(zeilen.length);
  let sichtbar = [...zeilen];
  if (sichtbar.length > stufe.kapazitaet) {
    const rest = sichtbar.length - (stufe.kapazitaet - 1);
    sichtbar = [
      ...sichtbar.slice(0, stufe.kapazitaet - 1),
      { menge: '', name: `… und ${rest} weitere` },
    ];
  }
  const hinterlegt = (i: number) =>
    i % 2 === 0 ? PDF_FARBEN.alternierendeZeile : PDF_FARBEN.weiss;
  const abstand = Math.max(1, (stufe.zeile - stufe.schrift * 1.2) / 2);
  return {
    table: {
      widths: [44, breite - 44 - 64, 64],
      body: sichtbar.map((z, i): TableCell[] => [
        {
          text: z.menge,
          bold: true,
          alignment: 'right',
          fontSize: stufe.schrift,
          color: PDF_FARBEN.dunkelblau,
          fillColor: hinterlegt(i),
          margin: [0, abstand, 4, abstand] as Rand,
        },
        {
          text: kuerze(z.name, 70),
          fontSize: stufe.schrift,
          color: PDF_FARBEN.text,
          fillColor: hinterlegt(i),
          margin: [4, abstand, 0, abstand] as Rand,
        },
        {
          text: z.zusatz ?? '',
          fontSize: Math.max(8, stufe.schrift - 3),
          color: PDF_FARBEN.sekundaer,
          fillColor: hinterlegt(i),
          margin: [0, abstand + 1, 4, abstand] as Rand,
          noWrap: true,
        },
      ]),
    },
    layout: {
      hLineWidth: () => 0.4,
      vLineWidth: () => 0,
      hLineColor: () => PDF_FARBEN.hellgrau,
      paddingLeft: () => 0,
      paddingRight: () => 0,
      paddingTop: () => 0,
      paddingBottom: () => 0,
    },
    absolutePosition: { x, y: y0 + y },
    width: breite,
  } as Content;
}

/** Grundriss als Canvas: Rahmen, Fahrerhaus oben, ein Feld je Wagen und je freiem Stellplatz. */
export function grundriss(
  inhalt: BeladungInhalt,
  x: number,
  y: number,
  breite: number,
  hoehe: number,
  y0: number,
  hervorgehoben: string | null,
  gross: boolean,
): Content[] {
  const kopfHoehe = gross ? 22 : 16;
  const rand = 4;
  const abstand = 3;
  const { spalten, zeilen } = inhalt.ladeflaeche;
  const zelleB = (breite - 2 * rand - (spalten - 1) * abstand) / spalten;
  const zelleH = (hoehe - kopfHoehe - 2 * rand - (zeilen - 1) * abstand) / zeilen;
  const rechtecke: Record<string, unknown>[] = [
    { type: 'rect', x: 0, y: 0, w: breite, h: kopfHoehe, color: PDF_FARBEN.hellgrau },
    {
      type: 'rect',
      x: 0.5,
      y: 0.5,
      w: breite - 1,
      h: hoehe - 1,
      r: 4,
      lineWidth: 1.5,
      lineColor: PDF_FARBEN.dunkelblau,
    },
  ];
  const beschriftungen: Content[] = [
    feld(
      x,
      y + (kopfHoehe - 9) / 2,
      breite,
      null,
      {
        text: 'Fahrerhaus',
        fontSize: gross ? 8 : 6.5,
        alignment: 'center',
        color: PDF_FARBEN.dunkelblau,
      },
      y0,
    ),
  ];
  for (const f of planFelder(inhalt)) {
    const fx = rand + (f.spalte - 1) * (zelleB + abstand);
    const fy = kopfHoehe + rand + (f.zeile - 1) * (zelleH + abstand);
    const fb = f.breite * zelleB + (f.breite - 1) * abstand;
    const fh = f.laenge * zelleH + (f.laenge - 1) * abstand;
    if (f.wagenId === null) {
      rechtecke.push({
        type: 'rect',
        x: fx,
        y: fy,
        w: fb,
        h: fh,
        r: 2,
        lineWidth: 0.6,
        lineColor: PDF_FARBEN.platzhalter,
        dash: { length: 2, space: 2 },
      });
      continue;
    }
    const aktiv = hervorgehoben === f.wagenId;
    rechtecke.push({
      type: 'rect',
      x: fx,
      y: fy,
      w: fb,
      h: fh,
      r: 2,
      lineWidth: 1.2,
      lineColor: PDF_FARBEN.dunkelblau,
      ...(aktiv ? { color: PDF_FARBEN.dunkelblau } : {}),
    });
    const farbe = aktiv ? PDF_FARBEN.weiss : PDF_FARBEN.dunkelblau;
    const zahlSchrift = gross ? 16 : 11;
    const namenHoehe = gross ? 9 : 0;
    const texthoehe = zahlSchrift * 1.1 + namenHoehe;
    beschriftungen.push(
      feld(
        x + fx,
        y + fy + Math.max(0, (fh - texthoehe) / 2),
        fb,
        null,
        {
          stack: [
            {
              text: String(f.nummer),
              fontSize: zahlSchrift,
              bold: true,
              alignment: 'center',
              color: farbe,
            },
            ...(gross
              ? [
                  {
                    text: kuerze(f.name, Math.max(6, Math.floor(fb / 4))),
                    fontSize: 7,
                    alignment: 'center' as const,
                    color: farbe,
                  },
                ]
              : []),
          ],
        },
        y0,
      ),
    );
  }
  return [{ canvas: rechtecke as never, absolutePosition: { x, y: y0 + y } }, ...beschriftungen];
}

function hinweisUnterPlan(text: string, x: number, y: number, breite: number, y0: number): Content {
  return feld(
    x,
    y,
    breite,
    null,
    { text, fontSize: 7, alignment: 'center', color: PDF_FARBEN.sekundaer },
    y0,
  );
}

function lkwZettel(z: LkwZettel, y0: number): Content[] {
  const planB = 150;
  const planH = 206;
  return [
    ...kopf('Beladung', z.titel, z.stand, y0, z.fahrzeug),
    ...grundriss(z.inhalt, RAND, INHALT_OBEN, planB, planH, y0, null, true),
    hinweisUnterPlan('Ladefläche von oben, vorn oben', RAND, INHALT_OBEN + planH + 3, planB, y0),
    hinweisUnterPlan(
      'Ein Stellplatz entspricht einer Europalette',
      RAND,
      INHALT_OBEN + planH + 12,
      planB,
      y0,
    ),
    liste(
      z.wagen.map((w) => ({ menge: String(w.nummer), name: w.name, zusatz: `${w.kisten} Kisten` })),
      RAND + planB + 22,
      INHALT_OBEN,
      INHALT_BREITE - planB - 22,
      y0,
    ),
    fuss('Wagenliste', `${z.wagen.length} Wagen, ${z.kistenGesamt} Kisten`, y0),
  ];
}

function wagenZettel(z: WagenZettel, y0: number): Content[] {
  const planB = 104;
  const planH = 150;
  const planX = SCHILD.breite - RAND - planB;
  const unter = `Wagen ${z.nummer} von ${z.anzahlWagen}, ${z.platzText ? `Platz ${z.platzText}` : 'ohne Platz im LKW'}`;
  return [
    ...kopf(`${z.fahrzeugtyp} › Wagen ${z.nummer}`, z.name, z.stand, y0, unter),
    liste(
      z.kisten.length + z.material.length === 0
        ? [{ menge: '', name: 'Noch keine Kisten oder Material auf diesem Wagen' }]
        : [
            ...z.kisten.map((k) => ({ menge: `${k.anzahl}×`, name: k.name })),
            ...z.material.map((m) => ({ menge: m.menge, name: m.name, zusatz: m.zusatz })),
          ],
      RAND,
      INHALT_OBEN,
      planX - RAND - 18,
      y0,
    ),
    ...grundriss(z.inhalt, planX, INHALT_OBEN, planB, planH, y0, z.wagenId, false),
    hinweisUnterPlan('vorn oben', planX, INHALT_OBEN + planH + 3, planB, y0),
    fuss(
      'Kistenliste',
      [`${z.kistenGesamt} Kisten`, z.material.length > 0 ? `${z.material.length} Material` : '']
        .filter((t) => t !== '')
        .join(', '),
      y0,
    ),
  ];
}

function kistenZettel(z: KistenZettel, y0: number): Content[] {
  const { spalten, schrift } = kistenschildSpalten(z.zeilen);
  const spaltenBreite = INHALT_BREITE / spalten.length;
  return [
    ...kopf(z.pfad, z.titel, z.stand, y0),
    {
      columns: spalten.map((zeilen) => ({
        width: spaltenBreite,
        stack: zeilen.map((zeile) => ({
          text: zeile,
          fontSize: schrift,
          noWrap: true,
          lineHeight: 1.25,
          color: z.ohneInhalt ? PDF_FARBEN.sekundaer : PDF_FARBEN.text,
          italics: z.ohneInhalt,
        })),
      })),
      columnGap: 0,
      absolutePosition: { x: RAND + 4, y: y0 + INHALT_OBEN + 4 },
    },
    fuss(
      'Inhalt',
      [
        z.heimatlager ? `Heimatlager: ${z.heimatlager}` : '',
        z.ohneInhalt
          ? ''
          : `${z.zeilen.length} ${z.zeilen.length === 1 ? 'Position' : 'Positionen'}`,
      ]
        .filter((t) => t !== '')
        .join(', '),
      y0,
    ),
  ];
}

function zettel(z: BeladungsZettel, y0: number): Content[] {
  return [
    {
      image: SCHILD_RAHMEN,
      width: SCHILD.breite,
      height: SCHILD.hoehe,
      absolutePosition: { x: 0, y: y0 },
    },
    ...(z.art === 'lkw'
      ? lkwZettel(z, y0)
      : z.art === 'wagen'
        ? wagenZettel(z, y0)
        : kistenZettel(z, y0)),
  ];
}

/** Seiten: je A4-Hochformatblatt zwei Zettel im A5-Querformat, dazwischen die Schnittlinie. */
export function beladungsSeiten(alle: readonly BeladungsZettel[]): Content[] {
  const seiten: Content[] = [];
  for (let i = 0; i < alle.length; i += 2) {
    const paar = alle.slice(i, i + 2);
    seiten.push({
      ...(i > 0 ? { pageBreak: 'before' as const } : {}),
      stack: [
        { text: ' ', fontSize: 1 },
        ...paar.flatMap((z, j) => zettel(z, j * SCHILD.hoehe)),
        ...(paar.length === 2 ? [schnittlinie()] : []),
      ],
    });
  }
  return seiten;
}

export function baueBeladungsDefinition(
  alle: readonly BeladungsZettel[],
  titel: string,
): TDocumentDefinitions {
  return {
    pageSize: 'A4',
    pageOrientation: 'portrait',
    pageMargins: [0, 0, 0, 0],
    info: { title: titel },
    defaultStyle: { font: 'Roboto', fontSize: 9, color: PDF_FARBEN.text },
    content: beladungsSeiten(alle),
  };
}
