import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verarbeiteFuehrerscheinListeSenden } from '../src/fuehrerschein-liste-versand';
import { verarbeiteHiorgRueckruf } from '../src/hiorg-oauth';
import {
  letzteFuehrerscheinpruefung,
  verarbeiteHiorgUeberpruefungen,
} from '../src/hiorg-ueberpruefungen';
import { SqliteD1 } from './sqlite-d1';

const ORIGIN = 'https://stationwizard.example';
const BENUTZER = { email: 'erika.beispiel@example.invalid' };
const STATE = 'A'.repeat(43);

const abrufen = vi.fn<typeof fetch>();
let db: SqliteD1;
let umgebung: Parameters<typeof verarbeiteFuehrerscheinListeSenden>[1];

const pruefung = (bezeichnung: string, letzte_pruefung: unknown) => ({
  type: 'ueberpruefung',
  id: '1',
  attributes: {
    bezeichnung,
    letzte_pruefung,
    naechste_pruefung: '2027-07-01',
    pruefergebnis: [{ bestanden: 'true', einschraenkungen: 'Nur mit Brille' }],
  },
});

const post = (pfad: string, koerper: unknown) =>
  new Request(`${ORIGIN}${pfad}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(koerper),
  });
const diagnose = (antwort: Response) => antwort.headers.get('X-Stationwizard-Diagnose');

beforeEach(async () => {
  vi.stubGlobal('fetch', abrufen);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'info').mockImplementation(() => {});
  abrufen.mockReset();
  db = new SqliteD1(['benutzer']);
  umgebung = {
    HIORG_SERVER_CLIENTID: 'erfundene-client-id',
    HIORG_SERVER_CLIENTSECRET: 'erfundenes-client-secret-0123456789',
    HIORG_SERVER_REDIRECT_URI: `${ORIGIN}/hiorg/rueckruf`,
    MAIL_ABSENDER: 'absender@example.invalid',
    MAIL_API_TOKEN: 'erfundenes-mail-token',
    BENUTZER_DB: db as unknown as D1Database,
  };
  abrufen.mockResolvedValueOnce(
    Response.json({ access_token: 'zugang-1', token_type: 'Bearer', expires_in: 3600 }),
  );
  await verarbeiteHiorgRueckruf(
    new Request(`${ORIGIN}/hiorg/rueckruf?code=abc&state=${STATE}`, {
      headers: { Cookie: `__Host-stationwizard-hiorg-state=${STATE}` },
    }),
    umgebung,
    BENUTZER,
  );
  abrufen.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('letzteFuehrerscheinpruefung', () => {
  it('nimmt nur die Führerscheinüberprüfung und davon die jüngste', () => {
    expect(
      letzteFuehrerscheinpruefung({
        data: [
          pruefung('ArbMedV - G31 Überdruck', '2026-12-01'),
          pruefung('Führerscheinüberprüfung', '2026-01-10'),
          pruefung('Fuehrerschein-Ueberpruefung (halbjährlich)', '2026-07-10'),
          pruefung('Führerscheinüberprüfung', '0000-00-00'),
        ],
      }),
    ).toBe('2026-07-10');
    expect(letzteFuehrerscheinpruefung({ data: [pruefung('G26', '2026-12-01')] })).toBeNull();
    expect(letzteFuehrerscheinpruefung({ fehler: true })).toBeUndefined();
  });
});

describe('HiOrg-Überprüfungen', () => {
  const PFAD = '/api/hiorg/fuehrerscheinueberpruefungen';
  const laden = (ids: unknown) =>
    verarbeiteHiorgUeberpruefungen(post(PFAD, { ids }), umgebung, BENUTZER);

  it('gibt nur das Datum weiter und lässt nicht beantwortete Personen weg', async () => {
    abrufen.mockImplementation(async (ziel) =>
      String(ziel).includes('/b/')
        ? new Response(null, { status: 500 })
        : Response.json({
            data: [
              pruefung('G26.3 Atemschutz', '2026-12-01'),
              pruefung('Führerscheinüberprüfung', '2026-07-10'),
            ],
          }),
    );
    const antwort = await laden(['a', 'b']);
    expect(antwort.status).toBe(200);
    expect(await antwort.json()).toEqual({
      ueberpruefungen: [{ hiorgId: 'a', letztePruefung: '2026-07-10' }],
    });
    expect(abrufen.mock.calls[0]![0]).toBe(
      'https://api.hiorg-server.de/core/v1/personal/a/ueberpruefungen',
    );
  });

  it.each([401, 403])('bricht bei %i ab, ohne die HiOrg-Verbindung zu trennen', async (status) => {
    abrufen.mockImplementation(async () => new Response(null, { status }));
    const antwort = await laden(Array.from({ length: 30 }, (_, i) => `p${i}`));
    expect(antwort.status).toBe(403);
    expect(diagnose(antwort)).toBe('HIORG_UEBERPRUEFUNGEN_NICHT_ERLAUBT');
    expect(abrufen.mock.calls.length).toBeLessThanOrEqual(5);
    expect(await db.prepare('SELECT email FROM hiorg_verbindungen').first()).not.toBeNull();
  });

  it.each([[[]], [['../x']], [Array.from({ length: 31 }, (_, i) => `p${i}`)], ['a']])(
    'lehnt eine ungültige Auswahl ab',
    async (ids) => {
      expect((await laden(ids)).status).toBe(400);
      expect(abrufen).not.toHaveBeenCalled();
    },
  );
});

describe('Führerscheinkontrollliste senden', () => {
  const senden = (koerper: unknown) =>
    verarbeiteFuehrerscheinListeSenden(
      post('/api/personal/fuehrerschein-kontrollliste/senden', koerper),
      umgebung,
      BENUTZER,
    );
  const einstellung = (schluessel: string, wert: string) =>
    db
      .prepare('INSERT INTO systemkonfiguration VALUES (?, ?, ?, ?)')
      .bind(schluessel, wert, 'x', 'x')
      .run();
  const gepruefte = (id: string, am: string) =>
    db
      .prepare(
        `INSERT INTO fuehrerschein_angaben (hiorg_id, geprueft_am, geprueft_von, geaendert_am, geaendert_von)
         VALUES (?, ?, ?, 'x', 'x')`,
      )
      .bind(id, am, BENUTZER.email)
      .run();

  it('sendet Namen und Zeitpunkt ab dem gewählten Berliner Tag, ohne Führerscheinnummern', async () => {
    await einstellung('fuehrerschein_empfaenger', 'liste@example.invalid');
    await einstellung('fuehrerschein_versandweg', 'resend');
    await gepruefte('a', '2027-01-01T23:30:00.000Z'); // in Berlin schon der 2. Januar
    await gepruefte('b', '2027-01-01T20:00:00.000Z');
    abrufen.mockImplementation(async (ziel) =>
      String(ziel).includes('hiorg')
        ? Response.json({
            data: ['a', 'b'].map((id) => ({
              id,
              attributes: {
                vorname: '<b>Kim</b>',
                nachname: `Muster-${id}`,
                fahrerlaubnis: { klassen: ['B'], fuehrerscheinnummer: 'B072RRE2I51' },
              },
            })),
          })
        : Response.json({ id: 'mail-1' }),
    );
    const antwort = await senden({ seit: '2027-01-02' });
    expect(await antwort.json()).toEqual({ gesendetAn: 'liste@example.invalid', anzahl: 1 });
    const mail = String(abrufen.mock.calls.at(-1)![1]!.body);
    expect(mail).toContain('Muster-a');
    expect(mail).toContain('02.01.2027, 00:30 Uhr');
    expect(mail).not.toContain('Muster-b');
    expect(mail).not.toContain('B072RRE2I51');
    expect(JSON.parse(mail).html).toContain('&lt;b&gt;Kim');
  });

  it('sendet weder ohne Empfänger noch ohne Prüfungen', async () => {
    expect(diagnose(await senden({ seit: '2027-01-02' }))).toBe(
      'FUEHRERSCHEIN_LISTE_EMPFAENGER_FEHLT',
    );
    await einstellung('fuehrerschein_empfaenger', 'liste@example.invalid');
    expect(diagnose(await senden({ seit: '2027-01-02' }))).toBe('FUEHRERSCHEIN_LISTE_LEER');
    expect(abrufen).not.toHaveBeenCalled();
  });

  it.each([{}, { seit: '02.01.2027' }, { seit: '2027-01-02', an: 'fremd@example.invalid' }])(
    'nimmt nur den Zeitraum an: %j',
    async (koerper) => {
      expect((await senden(koerper)).status).toBe(400);
    },
  );
});
