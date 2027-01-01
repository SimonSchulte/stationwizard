import { describe, expect, it } from 'vitest';
import { verarbeiteVorlagenUebersicht } from '../src/vorlagen-uebersicht';
import { SqliteD1 } from './sqlite-d1';
import {
  teilnehmendenlisteVorlage,
  verarbeiteTeilnehmendenlisteVorlage,
} from '../src/teilnehmendenliste-vorlagen';

const URL_BASIS = 'https://stationwizard.example.test';

describe('Übersicht der Dokumentvorlagen', () => {
  it('liefert den Stand aller fünf Vorlagen mit der Version, aber ohne Datei', async () => {
    const db = new SqliteD1(['benutzer']) as never;
    const pfad = '/api/personal/alarmierungsnachweis-vorlage';
    await verarbeiteTeilnehmendenlisteVorlage(
      teilnehmendenlisteVorlage(pfad)!,
      new Request(URL_BASIS + pfad, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/octet-stream',
          'X-Stationwizard-Dateiname': 'nachweis.docx',
          'If-None-Match': '*',
        },
        body: new Uint8Array([0x50, 0x4b, 0x03, 0x04]),
      }),
      { BENUTZER_DB: db },
      { email: 'geprueft@example.test' },
    );
    const antwort = await verarbeiteVorlagenUebersicht(new Request(`${URL_BASIS}/api/vorlagen`), {
      BENUTZER_DB: db,
    });
    expect(antwort.status).toBe(200);
    const { vorlagen } = (await antwort.json()) as { vorlagen: Record<string, object> };
    expect(Object.keys(vorlagen)).toEqual([
      'fuehrerscheinliste',
      'teilnehmendenliste',
      'alarmierungsnachweis',
      'ehrungsantrag',
      'schadensmeldung',
    ]);
    expect(vorlagen['teilnehmendenliste']).toMatchObject({ vorhanden: false, version: null });
    expect(vorlagen['alarmierungsnachweis']).toEqual({
      vorhanden: true,
      dateiname: 'nachweis.docx',
      version: 1,
      geaendertAm: expect.any(String),
      geaendertVon: 'geprueft@example.test',
    });
  });

  it('ist nur lesend und sperrt ohne Datenbank', async () => {
    const anfrage = (method: string) => new Request(`${URL_BASIS}/api/vorlagen`, { method });
    expect((await verarbeiteVorlagenUebersicht(anfrage('PUT'), {})).status).toBe(405);
    expect((await verarbeiteVorlagenUebersicht(anfrage('GET'), {})).status).toBe(503);
  });
});
