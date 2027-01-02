import { afterEach, describe, expect, it, vi } from 'vitest';
import { verarbeiteFuehrerscheinAngaben } from '../src/fuehrerschein-angaben';
import { SqliteD1 } from './sqlite-d1';

const PFAD = '/api/personal/fuehrerschein-angaben';
const IDENTITAET = { email: 'pruefer@example.test' };
const UNGEPRUEFT = { geprueftAm: null, geprueftVon: null };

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
        { hiorgId: 'abc-1', ausstellungsbehoerde: 'Kreis Gütersloh', ...UNGEPRUEFT },
        { hiorgId: 'abc-2', ausstellungsbehoerde: 'Herford', ...UNGEPRUEFT },
      ],
    });
    expect(
      await db.prepare('SELECT DISTINCT geaendert_von FROM fuehrerschein_angaben').first(),
    ).toEqual({ geaendert_von: IDENTITAET.email });

    await senden('PUT', `${PFAD}/abc-1`, { ausstellungsbehoerde: null });
    expect(await (await senden('GET', PFAD)).json()).toEqual({
      angaben: [{ hiorgId: 'abc-2', ausstellungsbehoerde: 'Herford', ...UNGEPRUEFT }],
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

  describe('erfasste Prüfung', () => {
    afterEach(() => vi.useRealTimers());
    const am = (zeit: string) => vi.useFakeTimers({ now: new Date(zeit), toFake: ['Date'] });

    it('setzt Zeit und Person selbst und zählt einen zweiten Scan am selben Tag nicht', async () => {
      const { senden } = aufbauen();
      am('2027-01-02T10:00:00Z');
      const erste = await (await senden('PUT', `${PFAD}/abc/pruefung`)).json();
      expect(erste).toEqual({
        hiorgId: 'abc',
        geprueftAm: '2027-01-02T10:00:00.000Z',
        geprueftVon: IDENTITAET.email,
      });
      am('2027-01-02T15:00:00Z');
      expect(await (await senden('PUT', `${PFAD}/abc/pruefung`)).json()).toEqual(erste);
    });

    it('stellt beim Zurücknehmen die vorherige Prüfung wieder her, aber nur am selben Tag', async () => {
      const { senden } = aufbauen();
      am('2026-07-01T10:00:00Z');
      await senden('PUT', `${PFAD}/abc/pruefung`);
      am('2027-01-02T10:00:00Z');
      await senden('PUT', `${PFAD}/abc/pruefung`);
      const danach = await senden('DELETE', `${PFAD}/abc/pruefung`);
      expect(await danach.json()).toMatchObject({ geprueftAm: '2026-07-01T10:00:00.000Z' });
      expect((await senden('DELETE', `${PFAD}/abc/pruefung`)).status).toBe(409);
      expect(await (await senden('GET', PFAD)).json()).toMatchObject({
        angaben: [{ geprueftAm: '2026-07-01T10:00:00.000Z' }],
      });
    });

    it('trennt Prüfung und Behörde: das eine zu löschen lässt das andere stehen', async () => {
      const { db, senden } = aufbauen();
      await senden('PUT', `${PFAD}/abc/pruefung`);
      await senden('PUT', `${PFAD}/abc`, { ausstellungsbehoerde: 'Herford' });
      await senden('PUT', `${PFAD}/abc`, { ausstellungsbehoerde: null });
      expect(await (await senden('GET', PFAD)).json()).toMatchObject({
        angaben: [{ ausstellungsbehoerde: null, geprueftVon: IDENTITAET.email }],
      });
      await senden('DELETE', `${PFAD}/abc/pruefung`);
      expect(await db.prepare('SELECT * FROM fuehrerschein_angaben').first()).toBeNull();
    });
  });
});
