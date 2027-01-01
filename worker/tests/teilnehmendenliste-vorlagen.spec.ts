import { describe, expect, it } from 'vitest';
import {
  teilnehmendenlisteVorlage,
  verarbeiteTeilnehmendenlisteVorlage,
} from '../src/teilnehmendenliste-vorlagen';
import { SqliteD1 } from './sqlite-d1';

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const ZIP = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1]);

function anfragen(db: SqliteD1, pfad: string, init?: RequestInit) {
  const art = teilnehmendenlisteVorlage(pfad);
  if (!art) throw new Error(`Kein Formular unter ${pfad}`);
  return verarbeiteTeilnehmendenlisteVorlage(
    art,
    new Request(`https://stationwizard.example.test${pfad}`, init),
    { BENUTZER_DB: db as never },
    { email: 'geprueft@example.test' },
  );
}

const hochladen = (bedingung: Record<string, string>, body = ZIP): RequestInit => ({
  method: 'PUT',
  headers: { 'Content-Type': DOCX, 'X-Stationwizard-Dateiname': 'liste.docx', ...bedingung },
  body,
});

/** Ablauf und Grenzen der Ablage selbst prüft `fuehrerschein-vorlage.spec.ts`. */
describe('Vorlagen der Teilnehmendenliste', () => {
  it('verwahrt beide Formulare unabhängig voneinander', async () => {
    const db = new SqliteD1(['benutzer']);
    const liste = '/api/personal/teilnehmendenliste-vorlage';
    const nachweis = '/api/personal/alarmierungsnachweis-vorlage';
    const neu = { 'If-None-Match': '*' };
    expect((await anfragen(db, liste, hochladen(neu))).status).toBe(201);
    expect(await (await anfragen(db, nachweis)).json()).toMatchObject({ vorhanden: false });

    const anderer = new Uint8Array([...ZIP, 2]);
    expect((await anfragen(db, nachweis, hochladen(neu, anderer))).status).toBe(201);
    expect((await anfragen(db, nachweis, hochladen({ 'If-Match': '"1"' }, anderer))).status).toBe(
      200,
    );
    expect(await (await anfragen(db, liste)).json()).toMatchObject({ vorhanden: true, version: 1 });
    const datei = await anfragen(db, `${liste}/datei`);
    expect(new Uint8Array(await datei.arrayBuffer())).toEqual(ZIP);
  });

  it('kennt nur die vier festen Pfade', () => {
    expect(teilnehmendenlisteVorlage('/api/personal/alarmierungsnachweis-vorlage/datei')?.id).toBe(
      'alarmierungsnachweis',
    );
    expect(teilnehmendenlisteVorlage('/api/personal/teilnehmendenliste-vorlage/')).toBeUndefined();
    expect(teilnehmendenlisteVorlage('/api/personal/andere-vorlage')).toBeUndefined();
  });
});
