import { describe, expect, it } from 'vitest';
import { verarbeiteEinsatzplanung } from '../src/einsatzplanung';
import {
  platzUeberschneidung,
  pruefeBeladung,
  zaehleBeladung,
} from '../src/einsatzplanung-beladung-pruefung';
import { SqliteD1 } from './sqlite-d1';

const IDENTITAET = { email: 'geprueft@example.test' };
const JSON_KOPF = { 'Content-Type': 'application/json' };
const NEU = { 'If-None-Match': '*' };
const BELADUNGEN = '/api/einsatzplanung/beladungen';
const KISTEN = '/api/einsatzplanung/kisten';
const ARTIKEL = '/api/einsatzplanung/artikel';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ARTIKEL_ID = id(111);
const KISTE_A = id(101);
const KISTE_B = id(102);
const FAHRZEUG_1 = id(201);
const FAHRZEUG_2 = id(202);

function neueDatenbank() {
  return new SqliteD1(['einsatzplanung']);
}

function verarbeiten(db: SqliteD1, pfad: string, init?: RequestInit) {
  return verarbeiteEinsatzplanung(
    new Request(`https://stationwizard.example.test${pfad}`, init),
    { EINSATZPLANUNG_DB: db as never },
    IDENTITAET,
  );
}

function senden(
  db: SqliteD1,
  methode: string,
  pfad: string,
  koerper: unknown,
  kopf: Record<string, string> = {},
) {
  return verarbeiten(db, pfad, {
    method: methode,
    headers: { ...JSON_KOPF, ...kopf },
    body: JSON.stringify(koerper),
  });
}

const diagnose = (antwort: Response) => antwort.headers.get('X-Stationwizard-Diagnose');

async function mitKisten() {
  const db = neueDatenbank();
  for (const [kisteId, name] of [
    [KISTE_A, 'Geschirrkiste'],
    [KISTE_B, 'Topfkiste'],
  ] as const) {
    const antwort = await senden(
      db,
      'POST',
      KISTEN,
      { id: kisteId, name, lagerId: null, platzId: null, inhalt: [] },
      NEU,
    );
    expect(antwort.status).toBe(201);
  }
  const artikel = await senden(
    db,
    'POST',
    ARTIKEL,
    { id: ARTIKEL_ID, name: 'Teller', einheit: 'Stück', lagerId: null },
    NEU,
  );
  expect(artikel.status).toBe(201);
  return db;
}

function wagen(n: number, zusatz: Record<string, unknown> = {}) {
  return {
    id: id(300 + n),
    name: `Wagen ${n}`,
    untertitel: '',
    platz: { zeile: n, spalte: 1, laenge: 1, breite: 1 },
    kisten: [{ kisteId: KISTE_A, anzahl: 3 }],
    material: [],
    ...zusatz,
  };
}

function beladung(n = 1, zusatz: Record<string, unknown> = {}) {
  return {
    id: id(400 + n),
    titel: `72 GW BT0${n}`,
    inhalt: { ladeflaeche: { spalten: 2, zeilen: 3 }, wagen: [wagen(1), wagen(2)] },
    fahrzeugIds: [FAHRZEUG_1],
    ...zusatz,
  };
}

const etag = (antwort: Response) => antwort.headers.get('ETag') ?? '';

describe('Beladung: Prüfung', () => {
  it('übernimmt eine gültige Beladung und setzt die Schlüsselfolge fest', () => {
    const geprueft = pruefeBeladung(beladung());
    expect(geprueft).not.toBeNull();
    expect(JSON.stringify(geprueft?.inhalt)).toContain(`"kisteId":"${KISTE_A}"`);
    expect(zaehleBeladung(geprueft!.inhalt)).toEqual({ wagen: 2, kisten: 6 });
  });

  it.each([
    ['unbekanntes Feld', { ...beladung(), zusatz: 1 }],
    [
      'Platz außerhalb des Rasters',
      beladung(1, {
        inhalt: {
          ladeflaeche: { spalten: 1, zeilen: 1 },
          wagen: [wagen(1, { platz: { zeile: 1, spalte: 2, laenge: 1, breite: 1 } })],
        },
      }),
    ],
    [
      'Länge reicht über das Raster',
      beladung(1, {
        inhalt: {
          ladeflaeche: { spalten: 2, zeilen: 2 },
          wagen: [wagen(1, { platz: { zeile: 2, spalte: 1, laenge: 2, breite: 1 } })],
        },
      }),
    ],
    [
      'Raster zu groß',
      beladung(1, { inhalt: { ladeflaeche: { spalten: 5, zeilen: 1 }, wagen: [] } }),
    ],
    [
      'doppelte Wagen-Id',
      beladung(1, {
        inhalt: {
          ladeflaeche: { spalten: 2, zeilen: 3 },
          wagen: [wagen(1), wagen(1, { platz: null })],
        },
      }),
    ],
    [
      'Kiste doppelt im Wagen',
      beladung(1, {
        inhalt: {
          ladeflaeche: { spalten: 2, zeilen: 3 },
          wagen: [
            wagen(1, {
              kisten: [
                { kisteId: KISTE_A, anzahl: 1 },
                { kisteId: KISTE_A, anzahl: 2 },
              ],
            }),
          ],
        },
      }),
    ],
    [
      'Anzahl 0',
      beladung(1, {
        inhalt: {
          ladeflaeche: { spalten: 2, zeilen: 3 },
          wagen: [wagen(1, { kisten: [{ kisteId: KISTE_A, anzahl: 0 }] })],
        },
      }),
    ],
    [
      'Anzahl über 99',
      beladung(1, {
        inhalt: {
          ladeflaeche: { spalten: 2, zeilen: 3 },
          wagen: [wagen(1, { kisten: [{ kisteId: KISTE_A, anzahl: 100 }] })],
        },
      }),
    ],
    ['leerer Titel', beladung(1, { titel: '  ' })],
    ['doppeltes Fahrzeug', beladung(1, { fahrzeugIds: [FAHRZEUG_1, FAHRZEUG_1] })],
    [
      'mehr als 20 Fahrzeuge',
      beladung(1, { fahrzeugIds: Array.from({ length: 21 }, (_, i) => id(500 + i)) }),
    ],
  ])('lehnt ab: %s', (_name, wert) => {
    expect(pruefeBeladung(wert)).toBeNull();
  });

  it('erkennt Überschneidungen, auch bei Wagen über mehrere Plätze', () => {
    const gross = wagen(1, { platz: { zeile: 1, spalte: 1, laenge: 2, breite: 1 } });
    const darunter = wagen(2, { platz: { zeile: 2, spalte: 1, laenge: 1, breite: 1 } });
    expect(platzUeberschneidung([gross, darunter])).toBe(true);
    expect(
      platzUeberschneidung([
        gross,
        wagen(2, { platz: { zeile: 3, spalte: 1, laenge: 1, breite: 1 } }),
      ]),
    ).toBe(false);
    expect(platzUeberschneidung([gross, wagen(2, { platz: null })])).toBe(false);
  });

  it('lehnt eine Beladung mit überschneidenden Wagen ab', () => {
    const inhalt = {
      ladeflaeche: { spalten: 2, zeilen: 3 },
      wagen: [
        wagen(1, { platz: { zeile: 1, spalte: 1, laenge: 2, breite: 1 } }),
        wagen(2, { platz: { zeile: 2, spalte: 1, laenge: 1, breite: 1 } }),
      ],
    };
    expect(pruefeBeladung(beladung(1, { inhalt }))).toBeNull();
  });
});

describe('Beladung: Endpunkte', () => {
  it('legt an, listet in einem Aufruf und liest einzeln mit ETag', async () => {
    const db = await mitKisten();
    const angelegt = await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    expect(angelegt.status).toBe(201);
    expect(etag(angelegt)).toBe('"1"');

    const liste = await (await verarbeiten(db, BELADUNGEN)).json();
    expect(liste.beladungen).toHaveLength(1);
    expect(liste.beladungen[0]).toMatchObject({
      titel: '72 GW BT01',
      fahrzeugIds: [FAHRZEUG_1],
      wagen: 2,
      kisten: 6,
      version: 1,
      geaendertVon: IDENTITAET.email,
    });

    const einzeln = await verarbeiten(db, `${BELADUNGEN}/${id(401)}`);
    expect(einzeln.status).toBe(200);
    expect(etag(einzeln)).toBe('"1"');
    expect((await einzeln.json()).inhalt.wagen).toHaveLength(2);
  });

  it('verlangt die Vorbedingungen', async () => {
    const db = await mitKisten();
    expect((await senden(db, 'POST', BELADUNGEN, beladung())).status).toBe(428);
    expect((await senden(db, 'PUT', `${BELADUNGEN}/${id(401)}`, beladung())).status).toBe(428);
    expect(
      (
        await senden(db, 'POST', BELADUNGEN, beladung(), {
          'If-None-Match': '*',
          'If-Match': '"1"',
        })
      ).status,
    ).toBe(400);
  });

  it('unbekannte Beladung ist 404, unbekannter Pfad und Methode werden abgewiesen', async () => {
    const db = await mitKisten();
    const fehlt = await verarbeiten(db, `${BELADUNGEN}/${id(999)}`);
    expect(fehlt.status).toBe(404);
    expect(diagnose(fehlt)).toBe('EINSATZPLANUNG_BELADUNG_NICHT_GEFUNDEN');
    expect((await verarbeiten(db, BELADUNGEN, { method: 'DELETE' })).status).toBe(405);
  });

  it('lehnt eine unbekannte Kiste ab', async () => {
    const db = await mitKisten();
    const antwort = await senden(
      db,
      'POST',
      BELADUNGEN,
      beladung(1, {
        inhalt: {
          ladeflaeche: { spalten: 2, zeilen: 3 },
          wagen: [wagen(1, { kisten: [{ kisteId: id(777), anzahl: 1 }] })],
        },
      }),
      NEU,
    );
    expect(antwort.status).toBe(400);
    expect(diagnose(antwort)).toBe('EINSATZPLANUNG_UNGUELTIG');
  });

  it('lässt einen Titel nur einmal zu (Vergleichsform)', async () => {
    const db = await mitKisten();
    await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    const doppelt = await senden(
      db,
      'POST',
      BELADUNGEN,
      beladung(2, { titel: '  72 gw bt01 ', fahrzeugIds: [] }),
      NEU,
    );
    expect(doppelt.status).toBe(409);
    expect(diagnose(doppelt)).toBe('EINSATZPLANUNG_NAME_VERGEBEN');
  });

  it('lässt ein Fahrzeug nur einer Beladung zu', async () => {
    const db = await mitKisten();
    await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    const anderes = await senden(
      db,
      'POST',
      BELADUNGEN,
      beladung(2, { fahrzeugIds: [FAHRZEUG_1] }),
      NEU,
    );
    expect(anderes.status).toBe(409);
    expect(diagnose(anderes)).toBe('EINSATZPLANUNG_BELADUNG_FAHRZEUG_VERGEBEN');
    // Nichts wurde halb geschrieben.
    expect((await (await verarbeiten(db, BELADUNGEN)).json()).beladungen).toHaveLength(1);
  });

  it('übersetzt eine Verletzung des Primärschlüssels aus einem Rennen in dieselbe Antwort', async () => {
    const db = await mitKisten();
    await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    // Die Vorabprüfung wird übergangen, indem die Zuordnung erst nach ihr entsteht.
    const original = db.prepare.bind(db);
    let uebergangen = false;
    db.prepare = ((sql: string) => {
      if (sql.includes('beladung_fahrzeuge') && sql.includes('beladung_id <>') && !uebergangen) {
        uebergangen = true;
        return { bind: () => ({ all: async () => ({ results: [] }) }) } as never;
      }
      return original(sql);
    }) as never;
    const antwort = await senden(
      db,
      'POST',
      BELADUNGEN,
      beladung(2, { fahrzeugIds: [FAHRZEUG_1] }),
      NEU,
    );
    expect(antwort.status).toBe(409);
    expect(diagnose(antwort)).toBe('EINSATZPLANUNG_BELADUNG_FAHRZEUG_VERGEBEN');
  });

  it('ändert mit If-Match, erhöht die Version und ersetzt die Zuordnung', async () => {
    const db = await mitKisten();
    const angelegt = await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    const geaendert = await senden(
      db,
      'PUT',
      `${BELADUNGEN}/${id(401)}`,
      beladung(1, { titel: '72 GW BT01 neu', fahrzeugIds: [FAHRZEUG_2] }),
      { 'If-Match': etag(angelegt) },
    );
    expect(geaendert.status).toBe(200);
    expect(etag(geaendert)).toBe('"2"');
    const gelesen = await (await verarbeiten(db, `${BELADUNGEN}/${id(401)}`)).json();
    expect(gelesen.titel).toBe('72 GW BT01 neu');
    expect(gelesen.fahrzeugIds).toEqual([FAHRZEUG_2]);
    // Das frei gewordene Fahrzeug kann eine andere Beladung bekommen.
    const frei = await senden(
      db,
      'POST',
      BELADUNGEN,
      beladung(2, { fahrzeugIds: [FAHRZEUG_1] }),
      NEU,
    );
    expect(frei.status).toBe(201);
  });

  it('akzeptiert die abgeschwächte Form der Version', async () => {
    const db = await mitKisten();
    await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    const antwort = await senden(db, 'PUT', `${BELADUNGEN}/${id(401)}`, beladung(), {
      'If-Match': 'W/"1"',
    });
    expect(antwort.status).toBe(200);
  });

  it('lehnt ein veraltetes Speichern mit 412 ab und ändert nichts, auch nicht die Zuordnung', async () => {
    const db = await mitKisten();
    await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    await senden(db, 'PUT', `${BELADUNGEN}/${id(401)}`, beladung(1, { titel: 'Zwischenstand' }), {
      'If-Match': '"1"',
    });
    const veraltet = await senden(
      db,
      'PUT',
      `${BELADUNGEN}/${id(401)}`,
      beladung(1, { titel: 'Veraltet', fahrzeugIds: [FAHRZEUG_2] }),
      { 'If-Match': '"1"' },
    );
    expect(veraltet.status).toBe(412);
    expect(diagnose(veraltet)).toBe('EINSATZPLANUNG_VERSIONSKONFLIKT');
    const gelesen = await (await verarbeiten(db, `${BELADUNGEN}/${id(401)}`)).json();
    expect(gelesen.titel).toBe('Zwischenstand');
    expect(gelesen.fahrzeugIds).toEqual([FAHRZEUG_1]);
  });

  it('unterscheidet beim Speichern 404 von 412 und verlangt dieselbe Kennung', async () => {
    const db = await mitKisten();
    const fehlt = await senden(db, 'PUT', `${BELADUNGEN}/${id(401)}`, beladung(), {
      'If-Match': '"1"',
    });
    expect(fehlt.status).toBe(404);
    await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    const andere = await senden(db, 'PUT', `${BELADUNGEN}/${id(401)}`, beladung(2), {
      'If-Match': '"1"',
    });
    expect(andere.status).toBe(400);
  });

  it('lehnt beim Ändern ein Fahrzeug einer anderen Beladung ab', async () => {
    const db = await mitKisten();
    await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    const zweite = await senden(
      db,
      'POST',
      BELADUNGEN,
      beladung(2, { fahrzeugIds: [FAHRZEUG_2] }),
      NEU,
    );
    const antwort = await senden(
      db,
      'PUT',
      `${BELADUNGEN}/${id(402)}`,
      beladung(2, { fahrzeugIds: [FAHRZEUG_1] }),
      {
        'If-Match': etag(zweite),
      },
    );
    expect(antwort.status).toBe(409);
    expect(diagnose(antwort)).toBe('EINSATZPLANUNG_BELADUNG_FAHRZEUG_VERGEBEN');
  });

  it('löscht mit If-Match samt Zuordnung', async () => {
    const db = await mitKisten();
    await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    expect((await verarbeiten(db, `${BELADUNGEN}/${id(401)}`, { method: 'DELETE' })).status).toBe(
      428,
    );
    expect(
      (
        await verarbeiten(db, `${BELADUNGEN}/${id(401)}`, {
          method: 'DELETE',
          headers: { 'If-Match': '"9"' },
        })
      ).status,
    ).toBe(412);
    expect(
      (
        await verarbeiten(db, `${BELADUNGEN}/${id(401)}`, {
          method: 'DELETE',
          headers: { 'If-Match': '"1"' },
        })
      ).status,
    ).toBe(204);
    expect((await verarbeiten(db, `${BELADUNGEN}/${id(401)}`)).status).toBe(404);
    expect(
      (await db.prepare('SELECT COUNT(*) AS n FROM beladung_fahrzeuge').first<{ n: number }>())?.n,
    ).toBe(0);
  });

  it('begrenzt die Zahl der Beladungen', async () => {
    const db = await mitKisten();
    for (let n = 1; n <= 50; n++) {
      db.db
        .prepare(
          `INSERT INTO beladungen (id, titel, titel_vergleich, inhalt, wagen, kisten, angelegt_am, angelegt_von, geaendert_am, geaendert_von)
           VALUES (?, ?, ?, '{"ladeflaeche":{"spalten":1,"zeilen":1},"wagen":[]}', 0, 0, 'x', 'x', 'x', 'x')`,
        )
        .run(id(600 + n), `T${n}`, `t${n}`);
    }
    const antwort = await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    expect(antwort.status).toBe(409);
    expect(diagnose(antwort)).toBe('EINSATZPLANUNG_GRENZE_ERREICHT');
  });
});

describe('Beladung: Löschschutz der Kiste', () => {
  it('sperrt das Löschen einer Kiste, die eine Beladung verwendet, und gibt sie danach frei', async () => {
    const db = await mitKisten();
    await senden(db, 'POST', BELADUNGEN, beladung(), NEU);
    const gesperrt = await verarbeiten(db, `${KISTEN}/${KISTE_A}`, {
      method: 'DELETE',
      headers: { 'If-Match': '"1"' },
    });
    expect(gesperrt.status).toBe(409);
    expect(diagnose(gesperrt)).toBe('EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG');
    // Eine nicht verwendete Kiste lässt sich löschen.
    expect(
      (
        await verarbeiten(db, `${KISTEN}/${KISTE_B}`, {
          method: 'DELETE',
          headers: { 'If-Match': '"1"' },
        })
      ).status,
    ).toBe(204);
    // Nach dem Löschen der Beladung ist auch die erste Kiste frei.
    await verarbeiten(db, `${BELADUNGEN}/${id(401)}`, {
      method: 'DELETE',
      headers: { 'If-Match': '"1"' },
    });
    expect(
      (
        await verarbeiten(db, `${KISTEN}/${KISTE_A}`, {
          method: 'DELETE',
          headers: { 'If-Match': '"1"' },
        })
      ).status,
    ).toBe(204);
  });
});

function mitMaterial(material: unknown[]) {
  return beladung(1, {
    inhalt: { ladeflaeche: { spalten: 2, zeilen: 3 }, wagen: [wagen(1, { material })] },
  });
}

const katalog = (n: number, zusatz: Record<string, unknown> = {}) => ({
  art: 'artikel',
  id: id(700 + n),
  artikelId: ARTIKEL_ID,
  menge: 12,
  bemerkung: '',
  ...zusatz,
});
const frei = (n: number, zusatz: Record<string, unknown> = {}) => ({
  art: 'frei',
  id: id(800 + n),
  name: 'Gaffa-Tape',
  einheit: 'Rolle',
  menge: 2.5,
  bemerkung: 'schwarz',
  ...zusatz,
});

describe('Beladung: einzelnes Material auf dem Wagen', () => {
  it('nimmt Katalogartikel und freie Artikel an und zählt sie nicht als Kisten', () => {
    const geprueft = pruefeBeladung(mitMaterial([katalog(1), frei(1)]));
    expect(geprueft?.inhalt.wagen[0].material).toHaveLength(2);
    expect(JSON.stringify(geprueft?.inhalt)).toContain(`"artikelId":"${ARTIKEL_ID}"`);
    expect(zaehleBeladung(geprueft!.inhalt)).toEqual({ wagen: 1, kisten: 3 });
  });

  it('bereinigt freie Namen und lehnt ungültiges Material ab', () => {
    expect(
      pruefeBeladung(mitMaterial([frei(1, { name: '  Gaffa   Tape ' })]))?.inhalt.wagen[0]
        .material[0],
    ).toMatchObject({ name: 'Gaffa Tape' });
    for (const schlecht of [
      katalog(1, { menge: 0 }),
      katalog(1, { menge: 1.2345 }),
      katalog(1, { zusatz: 1 }),
      katalog(1, { art: 'unbekannt' }),
      frei(1, { name: ' ' }),
      frei(1, { einheit: 'x'.repeat(21) }),
      frei(1, { bemerkung: 'x'.repeat(201) }),
      frei(1, { artikelId: ARTIKEL_ID }),
    ]) {
      expect(pruefeBeladung(mitMaterial([schlecht]))).toBeNull();
    }
  });

  it('lehnt doppelte Ids, einen doppelten Katalogartikel je Wagen und zu viel Material ab', () => {
    expect(pruefeBeladung(mitMaterial([frei(1), frei(1)]))).toBeNull();
    expect(pruefeBeladung(mitMaterial([katalog(1), katalog(2)]))).toBeNull();
    // Dieselbe Id wie ein Wagen ist ebenfalls doppelt.
    expect(pruefeBeladung(mitMaterial([frei(1, { id: id(301) })]))).toBeNull();
    expect(
      pruefeBeladung(mitMaterial(Array.from({ length: 61 }, (_, i) => frei(i + 1)))),
    ).toBeNull();
    expect(
      pruefeBeladung(mitMaterial(Array.from({ length: 60 }, (_, i) => frei(i + 1)))),
    ).not.toBeNull();
  });

  it('verlangt das Feld material und kennt den freien Artikel ohne Katalog', async () => {
    const ohne = beladung(1);
    delete (ohne.inhalt.wagen[0] as Partial<{ material: unknown }>).material;
    expect(pruefeBeladung(ohne)).toBeNull();
    const db = await mitKisten();
    expect((await senden(db, 'POST', BELADUNGEN, mitMaterial([frei(1)]), NEU)).status).toBe(201);
  });

  it('prüft beim Schreiben, dass der Katalogartikel existiert', async () => {
    const db = await mitKisten();
    const unbekannt = await senden(
      db,
      'POST',
      BELADUNGEN,
      mitMaterial([katalog(1, { artikelId: id(999) })]),
      NEU,
    );
    expect(unbekannt.status).toBe(400);
    expect((await senden(db, 'POST', BELADUNGEN, mitMaterial([katalog(1)]), NEU)).status).toBe(201);
  });

  it('sperrt das Löschen eines Artikels, den eine Beladung verwendet, und gibt ihn danach frei', async () => {
    const db = await mitKisten();
    await senden(db, 'POST', BELADUNGEN, mitMaterial([katalog(1)]), NEU);
    const gesperrt = await verarbeiten(db, `${ARTIKEL}/${ARTIKEL_ID}`, {
      method: 'DELETE',
      headers: { 'If-Match': '"1"' },
    });
    expect(gesperrt.status).toBe(409);
    expect(diagnose(gesperrt)).toBe('EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG');
    await verarbeiten(db, `${BELADUNGEN}/${id(401)}`, {
      method: 'DELETE',
      headers: { 'If-Match': '"1"' },
    });
    expect(
      (
        await verarbeiten(db, `${ARTIKEL}/${ARTIKEL_ID}`, {
          method: 'DELETE',
          headers: { 'If-Match': '"1"' },
        })
      ).status,
    ).toBe(204);
  });
});

describe('Beladung: Fächer', () => {
  const fach = (n: number, zusatz: Record<string, unknown> = {}) => ({
    id: id(500 + n),
    name: `Fach ${n}`,
    untertitel: '',
    kisten: [{ kisteId: KISTE_B, anzahl: 2 }],
    material: [],
    ...zusatz,
  });
  const mitFaechern = (faecher: unknown) => ({
    ...beladung(),
    inhalt: { ...beladung().inhalt, faecher },
  });

  it('nimmt Fächer an, zählt ihre Kisten mit und gibt sie wieder heraus', async () => {
    const db = await mitKisten();
    const angelegt = await senden(db, 'POST', BELADUNGEN, mitFaechern([fach(1)]), NEU);
    expect(angelegt.status).toBe(201);
    const einzeln = await (await verarbeiten(db, `${BELADUNGEN}/${id(401)}`)).json();
    expect(einzeln.inhalt.faecher).toHaveLength(1);
    expect(einzeln.kisten).toBe(8);
  });

  it('liest Bestand ohne Fächer als leere Liste und lässt ein fehlendes Feld beim Schreiben zu', async () => {
    const db = await mitKisten();
    expect((await senden(db, 'POST', BELADUNGEN, beladung(), NEU)).status).toBe(201);
    const einzeln = await (await verarbeiten(db, `${BELADUNGEN}/${id(401)}`)).json();
    expect(einzeln.inhalt.faecher).toEqual([]);
  });

  it('lehnt eine unbekannte Kiste, doppelte Ids und Platzangaben im Fach ab', async () => {
    const db = await mitKisten();
    const unbekannt = fach(1, { kisten: [{ kisteId: id(999), anzahl: 1 }] });
    expect((await senden(db, 'POST', BELADUNGEN, mitFaechern([unbekannt]), NEU)).status).toBe(400);
    const gleicheId = fach(1, { id: id(301) });
    expect((await senden(db, 'POST', BELADUNGEN, mitFaechern([gleicheId]), NEU)).status).toBe(400);
    const mitPlatz = fach(1, { platz: { zeile: 1, spalte: 1, laenge: 1, breite: 1 } });
    expect((await senden(db, 'POST', BELADUNGEN, mitFaechern([mitPlatz]), NEU)).status).toBe(400);
  });

  it('sperrt das Löschen einer Kiste, die ein Fach nennt', async () => {
    const db = await mitKisten();
    expect((await senden(db, 'POST', BELADUNGEN, mitFaechern([fach(1)]), NEU)).status).toBe(201);
    const antwort = await verarbeiten(db, `${KISTEN}/${KISTE_B}`, {
      method: 'DELETE',
      headers: { 'If-Match': '"1"' },
    });
    expect(antwort.status).toBe(409);
  });

  it('prüft die Grenze von 30 Fächern', () => {
    const viele = Array.from({ length: 31 }, (_, i) => fach(i + 1, { kisten: [] }));
    expect(pruefeBeladung(mitFaechern(viele))).toBeNull();
    expect(pruefeBeladung(mitFaechern(viele.slice(0, 30)))).not.toBeNull();
  });
});
