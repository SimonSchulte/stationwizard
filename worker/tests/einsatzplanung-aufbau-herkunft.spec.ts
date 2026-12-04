import { describe, expect, it } from 'vitest';
import { verarbeiteEinsatzplanung } from '../src/einsatzplanung';
import { SqliteD1 } from './sqlite-d1';

const IDENTITAET = { email: 'geprueft@example.test' };
const NEU = { 'If-None-Match': '*' };
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const EINSATZ = id(900);
const AUFBAU = `/api/einsatzplanung/einsaetze/${EINSATZ}/aufbau`;
const VORLAGEN = '/api/einsatzplanung/aufbau-vorlagen';
const BELADUNGEN = '/api/einsatzplanung/beladungen';
const KISTEN = '/api/einsatzplanung/kisten';
const LAGER = '/api/einsatzplanung/lager';
const BELADUNG = id(400);
const WAGEN = id(301);
const WAGEN_2 = id(302);
const KISTE = id(101);
const KISTE_2 = id(102);

function senden(
  db: SqliteD1,
  methode: string,
  pfad: string,
  koerper?: unknown,
  kopf: Record<string, string> = {},
) {
  return verarbeiteEinsatzplanung(
    new Request(`https://stationwizard.example.test${pfad}`, {
      method: methode,
      headers: { 'Content-Type': 'application/json', ...kopf },
      body: koerper === undefined ? undefined : JSON.stringify(koerper),
    }),
    { EINSATZPLANUNG_DB: db as never },
    IDENTITAET,
  );
}

const diagnose = (a: Response) => a.headers.get('X-Stationwizard-Diagnose');

function beladung(wagen: unknown[], faecher: unknown[] = []) {
  return {
    id: BELADUNG,
    titel: '72 GW BT02',
    inhalt: { ladeflaeche: { spalten: 2, zeilen: 3 }, wagen, faecher },
    fahrzeugIds: [],
  };
}

const wagen = (n: number, kisten: string[]) => ({
  id: id(300 + n),
  name: `Wagen ${n}`,
  untertitel: '',
  platz: null,
  kisten: kisten.map((kisteId) => ({ kisteId, anzahl: 1 })),
  material: [],
});

const FACH = id(701);
const fach = (kisten: string[]) => {
  const { platz: _platz, ...rest } = wagen(1, kisten);
  return { ...rest, id: FACH, name: 'Fach 1' };
};

async function vorbereiten() {
  const db = new SqliteD1(['einsatzplanung']);
  db.db
    .prepare(
      `INSERT INTO einsaetze (id, titel, version, angelegt_am, geaendert_am, angelegt_von, geaendert_von)
       VALUES (?, 'Stadtfest', 1, 'x', 'x', 'x', 'x')`,
    )
    .run(EINSATZ);
  expect((await senden(db, 'POST', LAGER, { id: id(1), name: 'Lager' }, NEU)).status).toBe(201);
  for (const [kisteId, name] of [
    [KISTE, 'Geschirrkiste'],
    [KISTE_2, 'Topfkiste'],
  ] as const) {
    const k = await senden(
      db,
      'POST',
      KISTEN,
      { id: kisteId, name, lagerId: null, platzId: null, inhalt: [] },
      NEU,
    );
    expect(k.status).toBe(201);
  }
  const b = await senden(db, 'POST', BELADUNGEN, beladung([wagen(1, [KISTE]), wagen(2, [])]), NEU);
  expect(b.status).toBe(201);
  return db;
}

const herkunft = (zusatz: Record<string, unknown> = {}) => ({
  beladungId: BELADUNG,
  wagenId: WAGEN,
  kisteId: KISTE,
  ...zusatz,
});
const frei = (n: number, zusatz: Record<string, unknown> = {}) => ({
  art: 'frei',
  id: id(n),
  name: 'Absperrband',
  einheit: 'Rollen',
  menge: 4,
  bemerkung: '',
  lagerId: null,
  herkunft: herkunft(),
  phase: null,
  ...zusatz,
});
const aufbau = (eintraege: unknown[]) => ({
  vorlageId: null,
  vorlageVersion: null,
  inhalt: {
    anweisungen: '',
    einheiten: [
      {
        id: id(20),
        typ: 'wagen',
        name: 'Rollwagen',
        farbe: 'abschnitt-1',
        anweisung: '',
        bemerkung: '',
        inhalt: eintraege,
      },
    ],
  },
});

describe('Aufbau: Herkunft aus einer Beladung', () => {
  it('speichert einen freien Artikel mit Herkunft (Wagen mit und ohne Kiste) und liefert sie zurück', async () => {
    const db = await vorbereiten();
    const koerper = aufbau([frei(21), frei(22, { herkunft: herkunft({ kisteId: null }) })]);
    expect((await senden(db, 'PUT', AUFBAU, koerper, NEU)).status).toBe(201);
    const gelesen = await (await senden(db, 'GET', AUFBAU)).json();
    expect(gelesen.inhalt.einheiten[0].inhalt[0].herkunft).toEqual(herkunft());
    expect(gelesen.inhalt.einheiten[0].inhalt[1].herkunft).toEqual(herkunft({ kisteId: null }));
  });

  it('nimmt Herkunft auch am Katalogartikel an', async () => {
    const db = await vorbereiten();
    expect(
      (
        await senden(
          db,
          'POST',
          '/api/einsatzplanung/artikel',
          { id: id(11), name: 'Teller', einheit: 'Stück', lagerId: null },
          NEU,
        )
      ).status,
    ).toBe(201);
    const artikel = {
      art: 'artikel',
      id: id(23),
      artikelId: id(11),
      menge: 2,
      bemerkung: '',
      lagerId: null,
      herkunft: herkunft(),
      phase: null,
    };
    expect((await senden(db, 'PUT', AUFBAU, aufbau([artikel]), NEU)).status).toBe(201);
  });

  it('nimmt eine Herkunft auch an einer Kiste im Aufbau an und lehnt sie zusammen mit einem Lager ab', async () => {
    const db = await vorbereiten();
    const kisteImAufbau = (zusatz: Record<string, unknown> = {}) => ({
      art: 'kiste',
      id: id(31),
      kisteId: null,
      name: 'Geschirrkiste',
      lagerId: null,
      anzahl: 2,
      inhalt: [],
      herkunft: herkunft({ kisteId: null }),
      phase: null,
      ...zusatz,
    });
    expect(
      (await senden(db, 'PUT', AUFBAU, aufbau([kisteImAufbau({ standardInhalt: true })]), NEU))
        .status,
    ).toBe(201);
    const gelesen = await (await senden(db, 'GET', AUFBAU)).json();
    expect(gelesen.inhalt.einheiten[0].inhalt[0].herkunft).toEqual(herkunft({ kisteId: null }));
    expect(
      (
        await senden(db, 'PUT', AUFBAU, aufbau([kisteImAufbau({ lagerId: id(1) })]), {
          'If-Match': '"1"',
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await senden(
          db,
          'PUT',
          AUFBAU,
          aufbau([kisteImAufbau({ herkunft: herkunft({ wagenId: id(999), kisteId: null }) })]),
          { 'If-Match': '"1"' },
        )
      ).status,
    ).toBe(400);
    // Der Wagen ist als Herkunft genannt und lässt sich nicht aus der Beladung nehmen.
    const entfernen = await senden(
      db,
      'PUT',
      `${BELADUNGEN}/${BELADUNG}`,
      beladung([wagen(2, [])]),
      { 'If-Match': '"1"' },
    );
    expect(entfernen.status).toBe(409);
  });

  it.each([
    ['unbekannte Beladung', herkunft({ beladungId: id(999) })],
    ['unbekannter Wagen', herkunft({ wagenId: id(999) })],
    ['Wagen einer anderen Beladung', herkunft({ wagenId: id(998), kisteId: null })],
    ['Kiste nicht auf dem Wagen', herkunft({ wagenId: WAGEN_2, kisteId: KISTE })],
    ['Kiste, die es nicht gibt', herkunft({ kisteId: id(997) })],
  ])('lehnt ab: %s', async (_name, h) => {
    const db = await vorbereiten();
    const antwort = await senden(db, 'PUT', AUFBAU, aufbau([frei(21, { herkunft: h })]), NEU);
    expect(antwort.status).toBe(400);
    expect(diagnose(antwort)).toBe('EINSATZPLANUNG_UNGUELTIG');
  });

  it.each([
    ['zusammen mit einem Lager', { lagerId: id(1) }],
    ['zusammen mit einem Platz', { platzId: id(5) }],
    ['mit unbekanntem Feld', { herkunft: { ...herkunft(), x: 1 } }],
    ['ohne Wagen', { herkunft: { beladungId: BELADUNG, kisteId: null } }],
    ['mit ungültiger Kennung', { herkunft: herkunft({ wagenId: 'kaputt' }) }],
  ])('lehnt eine Herkunft ab: %s', async (_name, zusatz) => {
    const db = await vorbereiten();
    const antwort = await senden(db, 'PUT', AUFBAU, aufbau([frei(21, zusatz)]), NEU);
    expect(antwort.status).toBe(400);
  });

  it('gilt auch in Aufbau-Vorlagen', async () => {
    const db = await vorbereiten();
    const vorlage = { id: id(500), titel: 'Standard', inhalt: aufbau([frei(21)]).inhalt };
    expect((await senden(db, 'POST', VORLAGEN, vorlage, NEU)).status).toBe(201);
    const unbekannt = {
      ...vorlage,
      id: id(501),
      titel: 'Zwei',
      inhalt: aufbau([frei(22, { herkunft: herkunft({ beladungId: id(999) }) })]).inhalt,
    };
    expect((await senden(db, 'POST', VORLAGEN, unbekannt, NEU)).status).toBe(400);
  });
});

describe('Herkunft aus einem Fach der Beladung', () => {
  const aendern = (db: SqliteD1, version: string, wagenListe: unknown[], faecher: unknown[]) =>
    senden(db, 'PUT', `${BELADUNGEN}/${BELADUNG}`, beladung(wagenListe, faecher), {
      'If-Match': version,
    });

  it('nimmt ein Fach (mit und ohne Kiste) als Herkunft an, ein unbekanntes nicht', async () => {
    const db = await vorbereiten();
    expect((await aendern(db, '"1"', [wagen(1, [KISTE])], [fach([KISTE])])).status).toBe(200);
    const ok = aufbau([
      frei(21, { herkunft: herkunft({ wagenId: FACH }) }),
      frei(22, { herkunft: herkunft({ wagenId: FACH, kisteId: null }) }),
    ]);
    expect((await senden(db, 'PUT', AUFBAU, ok, NEU)).status).toBe(201);
    const falsch = aufbau([frei(23, { herkunft: herkunft({ wagenId: id(799), kisteId: null }) })]);
    expect((await senden(db, 'PUT', AUFBAU, falsch, { 'If-Match': '"1"' })).status).toBe(400);
  });

  it('sperrt das Entfernen eines genannten Fachs oder seiner Kiste, nicht anderer', async () => {
    const db = await vorbereiten();
    await aendern(db, '"1"', [wagen(1, [KISTE])], [fach([KISTE, KISTE_2])]);
    await senden(
      db,
      'PUT',
      AUFBAU,
      aufbau([frei(21, { herkunft: herkunft({ wagenId: FACH }) })]),
      NEU,
    );
    const wagenListe = [wagen(1, [KISTE])];
    const ohneKiste = await aendern(db, '"2"', wagenListe, [fach([KISTE_2])]);
    expect(ohneKiste.status).toBe(409);
    expect(diagnose(ohneKiste)).toBe('EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG');
    expect((await aendern(db, '"2"', wagenListe, [])).status).toBe(409);
    expect((await aendern(db, '"2"', wagenListe, [fach([KISTE])])).status).toBe(200);
  });
});

describe('Beladung: Schutz, solange ein Aufbau die Herkunft nennt', () => {
  const loeschen = (db: SqliteD1, pfad: string, version = '"1"') =>
    senden(db, 'DELETE', pfad, undefined, { 'If-Match': version });

  it('sperrt das Löschen der Beladung und gibt sie danach frei', async () => {
    const db = await vorbereiten();
    await senden(db, 'PUT', AUFBAU, aufbau([frei(21)]), NEU);
    const gesperrt = await loeschen(db, `${BELADUNGEN}/${BELADUNG}`);
    expect(gesperrt.status).toBe(409);
    expect(diagnose(gesperrt)).toBe('EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG');
    expect((await loeschen(db, AUFBAU)).status).toBe(204);
    expect((await loeschen(db, `${BELADUNGEN}/${BELADUNG}`)).status).toBe(204);
  });

  it('sperrt das Löschen auch, wenn nur eine Aufbau-Vorlage die Beladung nennt', async () => {
    const db = await vorbereiten();
    await senden(
      db,
      'POST',
      VORLAGEN,
      { id: id(500), titel: 'Standard', inhalt: aufbau([frei(21)]).inhalt },
      NEU,
    );
    expect((await loeschen(db, `${BELADUNGEN}/${BELADUNG}`)).status).toBe(409);
  });

  it('sperrt das Entfernen eines genannten Wagens oder einer genannten Kiste, nicht anderer', async () => {
    const db = await vorbereiten();
    await senden(db, 'PUT', AUFBAU, aufbau([frei(21)]), NEU);
    const aendern = (wagenListe: unknown[]) =>
      senden(db, 'PUT', `${BELADUNGEN}/${BELADUNG}`, beladung(wagenListe), { 'If-Match': '"1"' });

    const ohneKiste = await aendern([wagen(1, []), wagen(2, [])]);
    expect(ohneKiste.status).toBe(409);
    expect(diagnose(ohneKiste)).toBe('EINSATZPLANUNG_STAMMDATEN_IN_NUTZUNG');
    expect((await aendern([wagen(2, [])])).status).toBe(409); // Wagen 1 entfällt
    // Eine andere Kiste hinzufügen und den unbenutzten Wagen entfernen ist erlaubt.
    expect((await aendern([wagen(1, [KISTE, KISTE_2])])).status).toBe(200);
  });
});
