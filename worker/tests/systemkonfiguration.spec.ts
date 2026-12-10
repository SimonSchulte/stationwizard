import { describe, expect, it, vi } from 'vitest';
import {
  leseEinstellungen,
  pruefeEmpfaengerListe,
  pruefeKontakte,
  verarbeiteSystemkonfiguration,
  type SystemkonfigurationKonfiguration,
} from '../src/systemkonfiguration';
import { FakeBenutzerDb } from './benutzer-db-fake';

const IDENTITAET = { email: 'person@example.test' };

/** Nur die Kilometer-Schlüssel; die übrigen bleiben auf ihrem Standard. */
const KILOMETER = {
  kmBerichtEmpfaenger: 'leitung@example.test',
  kmBerichtVersandweg: 'email-routing',
  kmBerichtBetreff: 'Kilometerstände',
  kmAmpelSchwellenwertGelbMonate: 2,
  kmAmpelSchwellenwertRotMonate: 4,
};

/** Die Standardwerte der Materialeinstellungen, wie `leseEinstellungen` sie ergänzt. */
const MATERIAL_STANDARD = {
  materialBestellscheinEmpfaenger: '',
  materialMaengelLandEmpfaenger: '',
  materialMaengelSegEmpfaenger: '',
  materialVersandweg: 'email-routing',
  materialBetreff: 'Materialmeldung',
};

const ORGANISATION_STANDARD = { organisationLandesverband: '', organisationRegionalverband: '' };

/** Standardwerte der Vorgänge (Schadens- und Verlustmeldung). */
const VORGANG_STANDARD = {
  vorgangEinheit: 'BI EE 04',
  vorgangEmpfaenger: '',
  vorgangVersandweg: 'email-routing',
  vorgangBetreff: 'Schadens- und Verlustmeldung',
};

/** Standardwerte der An- und Abmeldung von Fahrzeugen. */
const MELDUNG_STANDARD = {
  meldungAmtEmpfaenger: '',
  meldungLeitstelleEmpfaenger: '',
  meldungLvdEmpfaenger: '',
  meldungAsbEmpfaenger: '',
  meldungLvdTelefon: '',
  meldungVersandweg: 'email-routing',
  meldungBetreffAbmeldung: 'Abmeldung Fahrzeug',
  meldungBetreffAnmeldung: 'Anmeldung Fahrzeug',
  meldungKontakt: '',
};

const VOLLSTAENDIG = {
  ...KILOMETER,
  ...MATERIAL_STANDARD,
  ...ORGANISATION_STANDARD,
  ...VORGANG_STANDARD,
  ...MELDUNG_STANDARD,
};

function anfrage(init?: RequestInit): Request {
  return new Request('https://stationwizard.example.test/api/systemkonfiguration', init);
}

function speichern(koerper: unknown): Request {
  return anfrage({
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(koerper),
  });
}

function umgebung(db: FakeBenutzerDb): SystemkonfigurationKonfiguration {
  return {
    BENUTZER_DB: db as never,
    MAIL_ABSENDER: 'berichte@example.test',
    MAIL_ROUTING: { send: vi.fn() } as never,
  };
}

interface Antwortform {
  einstellungen: Record<string, unknown>;
  versandwege: { weg: string; verfuegbar: boolean }[];
}

describe('verarbeiteSystemkonfiguration – ohne Konfiguration', () => {
  it('sperrt ohne D1-Binding statt mit einem Absturz', async () => {
    const antwort = await verarbeiteSystemkonfiguration(anfrage(), {}, IDENTITAET);
    expect(antwort.status).toBe(503);
  });
});

describe('GET /api/systemkonfiguration', () => {
  it('liefert die Standardwerte, solange nichts gespeichert ist', async () => {
    const antwort = await verarbeiteSystemkonfiguration(
      anfrage(),
      umgebung(new FakeBenutzerDb()),
      IDENTITAET,
    );

    expect(antwort.status).toBe(200);
    const inhalt = (await antwort.json()) as Antwortform;
    expect(inhalt.einstellungen['kmBerichtEmpfaenger']).toBe('');
    expect(inhalt.einstellungen['kmBerichtVersandweg']).toBe('email-routing');
    expect(inhalt.einstellungen['kmBerichtBetreff']).toBe('Kilometerstandsbericht');
    expect(inhalt.einstellungen['kmAmpelSchwellenwertGelbMonate']).toBe(1);
    expect(inhalt.einstellungen['kmAmpelSchwellenwertRotMonate']).toBe(3);
  });

  it('meldet je bekanntem Weg, ob er eingerichtet ist', async () => {
    const antwort = await verarbeiteSystemkonfiguration(
      anfrage(),
      umgebung(new FakeBenutzerDb()),
      IDENTITAET,
    );

    const inhalt = (await antwort.json()) as Antwortform;
    expect(inhalt.versandwege).toEqual([
      { weg: 'email-routing', verfuegbar: true },
      // Ohne MAIL_API_TOKEN ist der HTTP-Weg ehrlich nicht verfügbar.
      { weg: 'resend', verfuegbar: false },
    ]);
  });

  it('meldet keinen Weg als verfügbar, solange keine Absenderadresse hinterlegt ist', async () => {
    const ohneAbsender = { ...umgebung(new FakeBenutzerDb()), MAIL_ABSENDER: undefined };

    const antwort = await verarbeiteSystemkonfiguration(anfrage(), ohneAbsender, IDENTITAET);

    const inhalt = (await antwort.json()) as Antwortform;
    expect(inhalt.versandwege.every((eintrag) => !eintrag.verfuegbar)).toBe(true);
  });

  it('gibt niemals Absenderadresse oder Token aus', async () => {
    const antwort = await verarbeiteSystemkonfiguration(
      anfrage(),
      { ...umgebung(new FakeBenutzerDb()), MAIL_API_TOKEN: 'geheim-123' },
      IDENTITAET,
    );

    const text = await antwort.text();
    expect(text).not.toContain('geheim-123');
    expect(text).not.toContain('berichte@example.test');
  });
});

describe('PUT /api/systemkonfiguration', () => {
  it('speichert alle Felder gemeinsam und gibt den neuen Stand zurück', async () => {
    const db = new FakeBenutzerDb();

    const antwort = await verarbeiteSystemkonfiguration(
      speichern(KILOMETER),
      umgebung(db),
      IDENTITAET,
    );

    expect(antwort.status).toBe(200);
    expect(((await antwort.json()) as Antwortform).einstellungen).toEqual(VOLLSTAENDIG);
    expect(db.systemkonfiguration.get('km_bericht_empfaenger')?.wert).toBe('leitung@example.test');
    expect(db.systemkonfiguration.get('km_bericht_empfaenger')?.geaendert_von).toBe(
      IDENTITAET.email,
    );
    expect(await leseEinstellungen(db as never)).toEqual(VOLLSTAENDIG);
  });

  it('nimmt eine leere Empfängeradresse als "noch nicht festgelegt" an', async () => {
    const db = new FakeBenutzerDb();

    const antwort = await verarbeiteSystemkonfiguration(
      speichern({ ...KILOMETER, kmBerichtEmpfaenger: '  ' }),
      umgebung(db),
      IDENTITAET,
    );

    expect(antwort.status).toBe(200);
    expect((await leseEinstellungen(db as never)).kmBerichtEmpfaenger).toBe('');
  });

  it.each([
    ['eine unvollständige Adresse', { kmBerichtEmpfaenger: 'leitung@' }],
    ['einen unbekannten Versandweg', { kmBerichtVersandweg: 'smtp' }],
    ['einen leeren Betreff', { kmBerichtBetreff: '   ' }],
    ['einen Betreff mit Zeilenumbruch', { kmBerichtBetreff: 'Bericht\nBcc: fremd@example.test' }],
    ['einen zu langen Betreff', { kmBerichtBetreff: 'x'.repeat(121) }],
    ['einen negativen Gelb-Schwellenwert', { kmAmpelSchwellenwertGelbMonate: -1 }],
    ['einen nicht-ganzzahligen Gelb-Schwellenwert', { kmAmpelSchwellenwertGelbMonate: 1.5 }],
    ['einen zu großen Rot-Schwellenwert', { kmAmpelSchwellenwertRotMonate: 37 }],
  ])('lehnt %s ab, ohne etwas zu speichern', async (_name, abweichung) => {
    const db = new FakeBenutzerDb();

    const antwort = await verarbeiteSystemkonfiguration(
      speichern({ ...KILOMETER, ...abweichung }),
      umgebung(db),
      IDENTITAET,
    );

    expect(antwort.status).toBe(400);
    expect(db.systemkonfiguration.size).toBe(0);
  });

  it('lehnt einen unbekannten Schlüssel ab, statt ihn stillschweigend zu ignorieren', async () => {
    const db = new FakeBenutzerDb();

    const antwort = await verarbeiteSystemkonfiguration(
      speichern({ ...KILOMETER, apiToken: 'geheim' }),
      umgebung(db),
      IDENTITAET,
    );

    expect(antwort.status).toBe(400);
    expect(db.systemkonfiguration.size).toBe(0);
  });

  it('lehnt einen fehlenden Inhaltstyp ab', async () => {
    const antwort = await verarbeiteSystemkonfiguration(
      anfrage({ method: 'PUT', body: JSON.stringify(VOLLSTAENDIG) }),
      umgebung(new FakeBenutzerDb()),
      IDENTITAET,
    );

    expect(antwort.status).toBe(415);
  });
});

describe('Rollenschranke der Materialeinstellungen', () => {
  function mitRolle(rolle: string | null): FakeBenutzerDb {
    const db = new FakeBenutzerDb();
    db.benutzer.set(IDENTITAET.email, {
      email: IDENTITAET.email,
      rolle,
      sonderrollen: '[]',
      erster_zugriff_am: '2026-01-01T00:00:00.000Z',
      letzter_zugriff_am: '2026-01-01T00:00:00.000Z',
      rolle_geaendert_am: null,
      rolle_geaendert_von: null,
    });
    return db;
  }

  it('lässt einen Helfer die Kilometer-Adresse weiterhin ändern', async () => {
    const db = mitRolle('helfer');

    const antwort = await verarbeiteSystemkonfiguration(
      speichern({ kmBerichtEmpfaenger: 'neu@example.test' }),
      umgebung(db),
      IDENTITAET,
    );

    expect(antwort.status).toBe(200);
    expect((await leseEinstellungen(db as never)).kmBerichtEmpfaenger).toBe('neu@example.test');
  });

  it('verwehrt einem Helfer die Bestellschein-Adresse, ohne etwas zu speichern', async () => {
    const db = mitRolle('helfer');

    const antwort = await verarbeiteSystemkonfiguration(
      speichern({ materialBestellscheinEmpfaenger: 'lager@example.test' }),
      umgebung(db),
      IDENTITAET,
    );

    expect(antwort.status).toBe(403);
    expect(antwort.headers.get('X-Stationwizard-Diagnose')).toBe('SYSTEMKONFIGURATION_ROLLE_FEHLT');
    expect(db.systemkonfiguration.has('material_bestellschein_empfaenger')).toBe(false);
  });

  it('verwehrt sie auch einer Person ganz ohne Rolle', async () => {
    const antwort = await verarbeiteSystemkonfiguration(
      speichern({ materialVersandweg: 'resend' }),
      umgebung(new FakeBenutzerDb()),
      IDENTITAET,
    );

    expect(antwort.status).toBe(403);
  });

  it.each([['zugfuehrung'], ['gruppenfuehrung-sanitaet']])(
    'lässt %s die Materialeinstellungen ändern',
    async (rolle) => {
      const db = mitRolle(rolle);

      const antwort = await verarbeiteSystemkonfiguration(
        speichern({ materialBestellscheinEmpfaenger: 'lager@example.test' }),
        umgebung(db),
        IDENTITAET,
      );

      expect(antwort.status).toBe(200);
      expect((await leseEinstellungen(db as never)).materialBestellscheinEmpfaenger).toBe(
        'lager@example.test',
      );
    },
  );

  it('lässt nur die Zugführung die Organisationsstammdaten ändern', async () => {
    const gruppenfuehrung = mitRolle('gruppenfuehrung-sanitaet');
    const verwehrt = await verarbeiteSystemkonfiguration(
      speichern({ organisationLandesverband: 'Nordrhein-Westfalen' }),
      umgebung(gruppenfuehrung),
      IDENTITAET,
    );
    expect(verwehrt.status).toBe(403);
    expect(gruppenfuehrung.systemkonfiguration.has('organisation_landesverband')).toBe(false);

    const zugfuehrung = mitRolle('zugfuehrung');
    const erlaubt = await verarbeiteSystemkonfiguration(
      speichern({
        organisationLandesverband: ' Nordrhein-Westfalen ',
        organisationRegionalverband: 'Ostwestfalen',
      }),
      umgebung(zugfuehrung),
      IDENTITAET,
    );
    expect(erlaubt.status).toBe(200);
    expect(await leseEinstellungen(zugfuehrung as never)).toMatchObject({
      organisationLandesverband: 'Nordrhein-Westfalen',
      organisationRegionalverband: 'Ostwestfalen',
    });
  });

  it('lehnt Steuerzeichen und überlange Organisationsnamen ab', async () => {
    const db = mitRolle('zugfuehrung');
    for (const wert of ['Nord\nrhein', 'x'.repeat(101), 7]) {
      const antwort = await verarbeiteSystemkonfiguration(
        speichern({ organisationRegionalverband: wert }),
        umgebung(db),
        IDENTITAET,
      );
      expect(antwort.status).toBe(400);
    }
  });

  it('verwehrt sie der Gruppenführung einer anderen Gruppe', async () => {
    const antwort = await verarbeiteSystemkonfiguration(
      speichern({ materialBetreff: 'Neuer Betreff' }),
      umgebung(mitRolle('gruppenfuehrung-betreuung')),
      IDENTITAET,
    );

    expect(antwort.status).toBe(403);
  });

  it('löst keine Rollenprüfung aus, wenn ein geschützter Schlüssel unverändert mitgesendet wird', async () => {
    const db = mitRolle('helfer');

    const antwort = await verarbeiteSystemkonfiguration(
      // Der Standardwert ist '' – der Schlüssel kommt vor, ändert sich aber nicht.
      speichern({ materialBestellscheinEmpfaenger: '', kmBerichtBetreff: 'Neu' }),
      umgebung(db),
      IDENTITAET,
    );

    expect(antwort.status).toBe(200);
    expect((await leseEinstellungen(db as never)).kmBerichtBetreff).toBe('Neu');
  });

  it('schreibt nur die tatsächlich geänderten Schlüssel', async () => {
    const db = mitRolle('helfer');

    await verarbeiteSystemkonfiguration(
      speichern({ kmBerichtBetreff: 'Nur dieser' }),
      umgebung(db),
      IDENTITAET,
    );

    expect([...db.systemkonfiguration.keys()]).toEqual(['km_bericht_betreff']);
  });

  it('sperrt zu, wenn die Rollenverwaltung nicht eingerichtet ist', async () => {
    const db = new FakeBenutzerDb();
    const ohneRollen = { ...umgebung(db), BENUTZER_DB: db as never };
    // Ohne Zeile in `benutzer` gilt: keine Rolle, also kein Zugriff.
    const antwort = await verarbeiteSystemkonfiguration(
      speichern({ materialMaengelLandEmpfaenger: 'land@example.test' }),
      ohneRollen,
      IDENTITAET,
    );

    expect(antwort.status).toBe(403);
  });
});

describe('leseEinstellungen', () => {
  it('fällt auf den Standard zurück, wenn ein gespeicherter Wert heute ungültig ist', async () => {
    const db = new FakeBenutzerDb();
    db.systemkonfiguration.set('km_bericht_versandweg', {
      schluessel: 'km_bericht_versandweg',
      wert: 'ein-entfallener-weg',
      geaendert_am: '2026-01-01T00:00:00.000Z',
      geaendert_von: IDENTITAET.email,
    });

    expect((await leseEinstellungen(db as never)).kmBerichtVersandweg).toBe('email-routing');
  });
});

describe('Methoden und Pfade', () => {
  it('lehnt andere Methoden mit Allow-Kopf ab', async () => {
    const antwort = await verarbeiteSystemkonfiguration(
      anfrage({ method: 'DELETE' }),
      umgebung(new FakeBenutzerDb()),
      IDENTITAET,
    );

    expect(antwort.status).toBe(405);
    expect(antwort.headers.get('Allow')).toBe('GET, PUT');
  });

  it('weist einen Pfad mit Query-String ab', async () => {
    const antwort = await verarbeiteSystemkonfiguration(
      new Request('https://stationwizard.example.test/api/systemkonfiguration?alles=1'),
      umgebung(new FakeBenutzerDb()),
      IDENTITAET,
    );

    expect(antwort.status).toBe(404);
  });
});

describe('Einstellungen der Vorgänge', () => {
  it('liefert die Standardwerte inklusive der Einheit „BI EE 04“', async () => {
    const db = new FakeBenutzerDb();
    const antwort = await verarbeiteSystemkonfiguration(
      anfrage(),
      { BENUTZER_DB: db as never },
      IDENTITAET,
    );
    const { einstellungen } = (await antwort.json()) as { einstellungen: Record<string, unknown> };
    expect(einstellungen).toMatchObject(VORGANG_STANDARD);
  });

  it.each([
    ['mehrere Adressen', 'a@example.test; b@example.test', 'a@example.test, b@example.test'],
    ['doppelte Adressen', 'a@example.test, a@example.test', 'a@example.test'],
    ['leer', '  ', ''],
  ])('normalisiert die Empfänger: %s', (_name, eingabe, erwartet) => {
    expect(pruefeEmpfaengerListe(eingabe)).toBe(erwartet);
  });

  it.each([
    ['eine ungültige Adresse', 'a@example.test, kaputt'],
    ['mehr als fünf Adressen', Array.from({ length: 6 }, (_, i) => `a${i}@example.test`).join(',')],
    ['kein Text', 5],
  ])('lehnt %s ab', (_name, eingabe) => {
    expect(pruefeEmpfaengerListe(eingabe)).toBeNull();
  });
});

describe('pruefeKontakte', () => {
  it('trennt Personen an Zeilenumbrüchen und verwirft leere Zeilen', () => {
    expect(pruefeKontakte(' A, a@example.test \r\n\n B, b@example.test ')).toBe(
      'A, a@example.test\nB, b@example.test',
    );
    expect(pruefeKontakte('')).toBe('');
  });

  it('lehnt mehr als fünf Zeilen, zu lange Zeilen und Steuerzeichen ab', () => {
    expect(pruefeKontakte('1\n2\n3\n4\n5\n6')).toBeNull();
    expect(pruefeKontakte('x'.repeat(201))).toBeNull();
    expect(pruefeKontakte('a\u0007b')).toBeNull();
    expect(pruefeKontakte(5)).toBeNull();
  });
});
