import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verarbeiteFahrzeuge } from '../src/fahrzeuge';
import { SqliteD1 } from './sqlite-d1';

const FAHRZEUG = '11111111-1111-4111-8111-111111111111';
const TIM = { email: 'tim.beispiel@example.test' };

let fahrzeuge: SqliteD1;
let benutzer: SqliteD1;
let fetchMock: ReturnType<typeof vi.fn>;

function umgebung(ueberschreibung: Record<string, unknown> = {}) {
  return {
    FAHRZEUGE_DB: fahrzeuge as never,
    BENUTZER_DB: benutzer as never,
    MAIL_ABSENDER: 'absender@example.test',
    MAIL_API_TOKEN: 'geheimes-token-123',
    ...ueberschreibung,
  };
}

function einstellung(schluessel: string, wert: string) {
  benutzer.db
    .prepare(
      'INSERT OR REPLACE INTO systemkonfiguration (schluessel, wert, geaendert_am, geaendert_von) VALUES (?, ?, ?, ?)',
    )
    .run(schluessel, wert, '2026-01-01', 'test');
}

async function melde(
  koerper: unknown,
  pfad = `/api/fahrzeuge/${FAHRZEUG}/meldung`,
  env = umgebung(),
) {
  const antwort = await verarbeiteFahrzeuge(
    new Request(`https://stationwizard.example.test${pfad}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(koerper),
    }),
    env,
    TIM,
  );
  const text = await antwort.text();
  return {
    status: antwort.status,
    diagnose: antwort.headers.get('X-Stationwizard-Diagnose'),
    json: text ? (JSON.parse(text) as Record<string, any>) : null,
  };
}

function gesendet(): Record<string, any> {
  const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  return JSON.parse(init.body as string);
}

beforeEach(() => {
  fahrzeuge = new SqliteD1(['fahrzeuge']);
  benutzer = new SqliteD1(['benutzer']);
  fahrzeuge.db
    .prepare(
      `INSERT INTO fahrzeuge (id, bezeichnung, funkrufname, kennzeichen, eigentuemer, bemerkung, wartungstermine, geaendert_am, geaendert_von)
       VALUES (?, 'GW SAN', 'Florian 1', 'XX-HS 110', 'organisation', '', '[]', '2026-01-01', 'x')`,
    )
    .run(FAHRZEUG);
  einstellung('meldung_versandweg', 'resend');
  einstellung('meldung_amt_empfaenger', 'amt@example.test');
  einstellung('meldung_leitstelle_empfaenger', 'leitstelle@example.test, Amt@example.test');
  einstellung('meldung_lvd_empfaenger', 'lvd@example.test');
  einstellung('meldung_asb_empfaenger', 'asb@example.test');
  fetchMock = vi.fn(async () => new Response('{"id":"x"}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe('Fahrzeug abmelden', () => {
  it('sendet an alle Stellen, nennt Status 6 und vermerkt den Vorgang im Protokoll', async () => {
    const antwort = await melde({ art: 'abmeldung', grund: 'Defekt Blaulicht' });
    expect(antwort.status).toBe(200);
    expect(antwort.json?.['gesendetAn']).toEqual([
      'Amt für Bevölkerungsschutz',
      'Leitstelle Bielefeld',
      'LvD gGmbH',
      'ASB Einsatzzentrale',
    ]);
    expect(antwort.json?.['ohneAdresse']).toEqual([]);

    const mail = gesendet();
    // Eine Adresse, die bei zwei Stellen steht, bekommt die Mail nur einmal.
    expect(mail.to).toEqual([
      'amt@example.test',
      'leitstelle@example.test',
      'lvd@example.test',
      'asb@example.test',
    ]);
    expect(mail.subject).toBe('Abmeldung Fahrzeug: Florian 1 (XX-HS 110)');
    expect(mail.text).toContain('abgemeldet (Status 6');
    expect(mail.text).toContain('Grund: Defekt Blaulicht');

    const protokoll = fahrzeuge.db
      .prepare('SELECT von, beschreibung FROM fahrzeug_aenderungen WHERE fahrzeug_id = ?')
      .all(FAHRZEUG) as { von: string; beschreibung: string }[];
    expect(protokoll).toHaveLength(1);
    expect(protokoll[0]?.von).toBe(TIM.email);
    expect(protokoll[0]?.beschreibung).toContain('Fahrzeug abgemeldet');
  });
});

describe('Fahrzeug anmelden', () => {
  it('nutzt den eigenen Betreff und Text mit Status 1 und Status 2', async () => {
    einstellung('meldung_betreff_anmeldung', 'Wieder einsatzbereit');
    const antwort = await melde({ art: 'anmeldung' });
    expect(antwort.status).toBe(200);
    const mail = gesendet();
    expect(mail.subject).toBe('Wieder einsatzbereit: Florian 1 (XX-HS 110)');
    expect(mail.text).toContain('wieder angemeldet (Status 1 und Status 2');
    expect(mail.text).not.toContain('Status 6');
  });
});

describe('Rückfragen', () => {
  it('nennt die Ansprechpartner aus der Systemkonfiguration, je Person eine Zeile', async () => {
    einstellung(
      'meldung_kontakt',
      'Tim Beispiel, tim@example.test, 0521 111\nAnna Muster, anna@example.test, 0521 222',
    );
    await melde({ art: 'abmeldung', grund: 'Defekt' });
    const mail = gesendet();
    expect(mail.text).toContain(
      'Für Rückfragen wenden Sie sich an:\nTim Beispiel, tim@example.test, 0521 111\nAnna Muster, anna@example.test, 0521 222',
    );
    expect(mail.text.indexOf('Grund: Defekt')).toBeLessThan(mail.text.indexOf('Für Rückfragen'));
    expect(mail.html).toContain('Tim Beispiel, tim@example.test, 0521 111<br>Anna Muster');
  });

  it('lässt den Hinweis weg, solange keine Ansprechpartner hinterlegt sind', async () => {
    await melde({ art: 'anmeldung' });
    expect(gesendet().text).not.toContain('Rückfragen');
  });
});

describe('Grenzen', () => {
  it('sendet nur an Stellen mit Adresse und benennt die übrigen', async () => {
    einstellung('meldung_lvd_empfaenger', '');
    einstellung('meldung_asb_empfaenger', '');
    const antwort = await melde({ art: 'abmeldung' });
    expect(antwort.json?.['gesendetAn']).toEqual([
      'Amt für Bevölkerungsschutz',
      'Leitstelle Bielefeld',
    ]);
    expect(antwort.json?.['ohneAdresse']).toEqual(['LvD gGmbH', 'ASB Einsatzzentrale']);
  });

  it('sendet nichts, solange keine Adresse hinterlegt ist', async () => {
    benutzer.db.exec('DELETE FROM systemkonfiguration');
    const antwort = await melde({ art: 'abmeldung' });
    expect(antwort.status).toBe(409);
    expect(antwort.diagnose).toBe('FAHRZEUGMELDUNG_EMPFAENGER_FEHLT');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [{ art: 'sonstiges' }],
    [{ art: 'abmeldung', empfaenger: 'fremd@example.test' }],
    [{ art: 'abmeldung', text: 'Eigener Text' }],
    [{ art: 'abmeldung', grund: 'a\nb' }],
    [{ art: 'abmeldung', grund: 'x'.repeat(201) }],
    [{ art: 'abmeldung', kritisch: true }],
  ])('weist die Eingabe %j ab', async (koerper) => {
    const antwort = await melde(koerper);
    expect(antwort.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('antwortet 404 für ein unbekanntes Fahrzeug', async () => {
    const antwort = await melde(
      { art: 'abmeldung' },
      '/api/fahrzeuge/22222222-2222-4222-8222-222222222222/meldung',
    );
    expect(antwort.status).toBe(404);
  });

  it('übersetzt einen Versandfehler in einen festen Code, ohne zu protokollieren', async () => {
    fetchMock.mockResolvedValueOnce(new Response('nein', { status: 401 }));
    const antwort = await melde({ art: 'abmeldung' });
    expect(antwort.status).toBe(502);
    expect(antwort.diagnose).toBe('MAIL_VERSAND_ZUGANG_ABGELEHNT');
    const anzahl = fahrzeuge.db.prepare('SELECT COUNT(*) AS n FROM fahrzeug_aenderungen').get() as {
      n: number;
    };
    expect(anzahl.n).toBe(0);
  });
});
