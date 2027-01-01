import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { WorkerClient } from '../../../kern/worker-client';
import { MeldungsDienst } from '../../../kern/zustand/meldungs-dienst';
import { VORLAGEN_ARTEN } from '../../vorlagen-arten';
import { Dokumentvorlagen } from './dokumentvorlagen';

const LEER = {
  vorhanden: false,
  dateiname: null,
  version: null,
  geaendertAm: null,
  geaendertVon: null,
};
const HINTERLEGT = {
  vorhanden: true,
  dateiname: 'alt.docx',
  version: 2,
  geaendertAm: '2027-01-01T10:00:00Z',
  geaendertVon: 'alex.muster@example.test',
};
const FUEHRERSCHEIN = VORLAGEN_ARTEN.find((art) => art.id === 'fuehrerscheinliste')!;
const NACHWEIS = VORLAGEN_ARTEN.find((art) => art.id === 'alarmierungsnachweis')!;

async function aufbauen(stand: object = LEER, bestaetigt = true) {
  const json = vi.fn(async (pfad: string): Promise<unknown> => {
    if (pfad !== '/api/vorlagen') return [];
    return {
      vorlagen: Object.fromEntries(
        VORLAGEN_ARTEN.map((art) => [art.id, art === FUEHRERSCHEIN ? stand : LEER]),
      ),
    };
  });
  const anfragen = vi.fn(
    async (_pfad: string, _optionen?: RequestInit) =>
      new Response(JSON.stringify({ ...HINTERLEGT, dateiname: 'neu.docx', version: 3 }), {
        headers: { 'Content-Type': 'application/json', ETag: '"3"' },
      }),
  );
  const bestaetigen = vi.fn(async () => bestaetigt);
  const meldungen = { fehler: vi.fn(), erfolg: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: WorkerClient, useValue: { json, anfragen } },
      { provide: DialogDienst, useValue: { bestaetigen } },
      { provide: MeldungsDienst, useValue: meldungen },
    ],
  });
  const ansicht = TestBed.createComponent(Dokumentvorlagen);
  await ansicht.whenStable();
  const element = ansicht.nativeElement as HTMLElement;
  return {
    ansicht,
    seite: ansicht.componentInstance,
    element,
    json,
    anfragen,
    bestaetigen,
    meldungen,
  };
}

const datei = (name: string) => new File([new Uint8Array([1])], name);

describe('Dokumentvorlagen', () => {
  it('zeigt alle Formulare mit ihrem Stand aus einem einzigen Abruf', async () => {
    const { element, json, anfragen } = await aufbauen(HINTERLEGT);
    const karten = [...element.querySelectorAll('app-vorlage-karte')].map((k) => k.textContent!);
    expect(karten).toHaveLength(5);
    expect(karten[0]).toContain('alt.docx');
    expect(karten[0]).toContain('Ersetzen');
    expect(karten[2]).toContain('Noch nicht hinterlegt');
    expect(json.mock.calls.filter(([pfad]) => pfad === '/api/vorlagen')).toHaveLength(1);
    expect(anfragen).not.toHaveBeenCalled();
  });

  it('legt ohne Rückfrage neu an und zeigt danach den neuen Stand', async () => {
    const { seite, anfragen, bestaetigen } = await aufbauen();
    await seite.hochladen(FUEHRERSCHEIN, datei('neu.docx'));
    expect(bestaetigen).not.toHaveBeenCalled();
    expect(anfragen.mock.calls[0]![1]?.headers).toMatchObject({ 'If-None-Match': '*' });
    expect(seite.staende()?.['fuehrerscheinliste']?.dateiname).toBe('neu.docx');
    expect(seite.beschaeftigt()).toBeNull();
  });

  it('ersetzt nach Rückfrage gegen die geladene Version', async () => {
    const { seite, anfragen, bestaetigen } = await aufbauen(HINTERLEGT);
    await seite.hochladen(FUEHRERSCHEIN, datei('neu.docx'));
    expect(bestaetigen).toHaveBeenCalledOnce();
    expect(anfragen.mock.calls[0]![1]?.headers).toMatchObject({ 'If-Match': '"2"' });
  });

  it('schreibt bei abgelehnter Rückfrage nichts', async () => {
    const { seite, anfragen } = await aufbauen(HINTERLEGT, false);
    await seite.hochladen(FUEHRERSCHEIN, datei('neu.docx'));
    expect(anfragen).not.toHaveBeenCalled();
  });

  it('lehnt falsche Endungen und unpassende Formulare vor dem Hochladen ab', async () => {
    const { seite, anfragen, meldungen } = await aufbauen();
    await seite.hochladen(FUEHRERSCHEIN, datei('liste.csv'));
    expect(meldungen.fehler).toHaveBeenLastCalledWith(expect.stringContaining('.docx'));
    await seite.hochladen(NACHWEIS, datei('kaputt.docx'));
    expect(meldungen.fehler).toHaveBeenCalledTimes(2);
    expect(anfragen).not.toHaveBeenCalled();
  });

  it('zeigt nach einem Ladefehler keine Vorlagen als fehlend an', async () => {
    const { ansicht, seite, element, json } = await aufbauen();
    json.mockRejectedValueOnce(new Error('Nicht erreichbar'));
    await seite.laden();
    await ansicht.whenStable();
    expect(element.querySelector('app-ladefehler')).not.toBeNull();
    expect(element.textContent).not.toContain('Noch nicht hinterlegt');
  });
});
