import { describe, expect, it, vi } from 'vitest';
import { verarbeiteFuehrerscheinAngaben } from '../src/fuehrerschein-angaben';
import { SqliteD1 } from './sqlite-d1';

const PFAD = '/api/personal/fuehrerschein-angaben';
const IDENTITAET = { email: 'pruefer@example.test' };

function aufbauen() {
  const db = new SqliteD1(['benutzer']);
  const senden = (methode: string, pfad: string, koerper?: unknown) =>
    verarbeiteFuehrerscheinAngaben(
      new Request(`https://stationwizard.example.test${pfad}`, {
        method: methode,
        headers: { 'Content-Type': 'application/json' },
        body: koerper === undefined ? undefined : JSON.stringify(koerper),
      }),
      { BENUTZER_DB: db as never },
      IDENTITAET,
    );
  return { db, senden };
}

describe('verarbeiteFuehrerscheinAngaben', () => {
  it('sperrt ohne D1-Binding', async () => {
    const antwort = await verarbeiteFuehrerscheinAngaben(
      new Request(`https://stationwizard.example.test${PFAD}`),
      {},
      IDENTITAET,
    );
    expect(antwort.status).toBe(503);
  });

  it('legt an, überschreibt und löscht je HiOrg-Id', async () => {
    const { db, senden } = aufbauen();
    expect(
      (await senden('PUT', `${PFAD}/abc-1`, { ausstellungsbehoerde: ' Kreis   Gütersloh ' }))
        .status,
    ).toBe(200);
    await senden('PUT', `${PFAD}/abc-2`, { ausstellungsbehoerde: 'Bielefeld' });
    await senden('PUT', `${PFAD}/abc-2`, { ausstellungsbehoerde: 'Herford' });
    expect(await (await senden('GET', PFAD)).json()).toEqual({
      angaben: [
        { hiorgId: 'abc-1', ausstellungsbehoerde: 'Kreis Gütersloh' },
        { hiorgId: 'abc-2', ausstellungsbehoerde: 'Herford' },
      ],
    });
    expect(
      await db.prepare('SELECT DISTINCT geaendert_von FROM fuehrerschein_angaben').first(),
    ).toEqual({ geaendert_von: IDENTITAET.email });

    await senden('PUT', `${PFAD}/abc-1`, { ausstellungsbehoerde: null });
    expect(await (await senden('GET', PFAD)).json()).toEqual({
      angaben: [{ hiorgId: 'abc-2', ausstellungsbehoerde: 'Herford' }],
    });
  });

  it.each([
    {},
    { ausstellungsbehoerde: '  ' },
    { ausstellungsbehoerde: 5 },
    { ausstellungsbehoerde: 'x'.repeat(101) },
    { ausstellungsbehoerde: 'Biele\nfeld' },
    { ausstellungsbehoerde: 'Bielefeld', geaendertVon: 'fremd@example.test' },
  ])('lehnt ungültige Angaben ab: %j', async (koerper) => {
    const { db, senden } = aufbauen();
    expect((await senden('PUT', `${PFAD}/abc`, koerper)).status).toBe(400);
    expect(await db.prepare('SELECT * FROM fuehrerschein_angaben').first()).toBeNull();
  });

  it('kennt nur die beiden festen Pfade und Methoden', async () => {
    const { senden } = aufbauen();
    expect((await senden('GET', `${PFAD}/abc`)).status).toBe(405);
    expect((await senden('POST', PFAD, {})).status).toBe(405);
    expect((await senden('PUT', `${PFAD}/a/b`, {})).status).toBe(404);
    expect((await senden('GET', `${PFAD}?x=1`)).status).toBe(404);
  });

  it('meldet eine fehlende Tabelle mit festem Code', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const antwort = await verarbeiteFuehrerscheinAngaben(
      new Request(`https://stationwizard.example.test${PFAD}`),
      { BENUTZER_DB: new SqliteD1() as never },
      IDENTITAET,
    );
    expect(antwort.status).toBe(502);
    expect(antwort.headers.get('X-Stationwizard-Diagnose')).toBe('FUEHRERSCHEIN_ANGABEN_DB_FEHLER');
    vi.restoreAllMocks();
  });
});
