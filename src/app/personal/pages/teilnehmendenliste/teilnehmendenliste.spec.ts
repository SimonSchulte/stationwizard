import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { WorkerClient } from '../../../kern/worker-client';
import { TeilnehmendenlisteExport } from '../../services/teilnehmendenliste-export.service';
import { Teilnehmendenliste } from './teilnehmendenliste';

const person = (id: string, nachname: string, gruppen: string[]) => ({
  id,
  vorname: 'Test',
  nachname,
  gruppen,
  qualifikationen: [],
});

async function aufbauen(personen: unknown[], vorhanden = true) {
  const antworten: Record<string, unknown> = {
    '/api/hiorg/verbindung': { eingerichtet: true, verbunden: true, modus: 'manuell' },
    '/api/hiorg/personal': { personen },
  };
  const exportieren = vi.fn(async (_auftrag: unknown) => undefined);
  const vorlageVorhanden = vi.fn(async () => vorhanden);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: WorkerClient, useValue: { json: async (pfad: string) => antworten[pfad] } },
      { provide: TeilnehmendenlisteExport, useValue: { exportieren, vorlageVorhanden } },
    ],
  });
  const ansicht = TestBed.createComponent(Teilnehmendenliste);
  await ansicht.whenStable();
  return { ansicht, seite: ansicht.componentInstance, exportieren, vorlageVorhanden };
}

const PERSONAL = [
  person('b', 'Birke', ['OV Bielefeld']),
  person('a', 'Ahorn', ['OV Bielefeld', 'Sanität']),
  person('c', 'Esche', ['Sanität']),
];

describe('Teilnehmendenliste', () => {
  it('wählt OV Bielefeld vor und exportiert die nicht abgewählten Personen', async () => {
    const { seite, exportieren } = await aufbauen(PERSONAL);
    expect(seite.gruppenAuswahl()).toEqual(['OV Bielefeld']);
    seite.umschalten('a');
    seite.kopf.update((kopf) => ({ ...kopf, datum: '2027-02-05', leitung: ' Alex ' }));
    await seite.exportieren();
    expect(exportieren).toHaveBeenCalledWith({
      art: 'teilnehmendenliste',
      kopf: {
        veranstaltung: '',
        thema: '',
        ort: '',
        datum: '05.02.2027',
        zeit: '',
        leitung: 'Alex',
      },
      personen: [{ name: 'Birke', vorname: 'Test', funktion: '' }],
      tag: '2027-02-05',
      mitWord: false,
    });
  });

  it('zeigt Kopfdaten und Personen an', async () => {
    const { ansicht } = await aufbauen(PERSONAL);
    await vi.waitFor(() => {
      ansicht.detectChanges();
      const element = ansicht.nativeElement as HTMLElement;
      expect(element.querySelectorAll('app-listen-kopfdaten input')).toHaveLength(6);
      expect(element.querySelectorAll('app-teilnehmenden-auswahl mat-checkbox')).toHaveLength(2);
    });
  });

  it('nummeriert nur Aufgenommene und trägt die Gruppe erst auf Wunsch ein', async () => {
    const { seite, exportieren } = await aufbauen(PERSONAL);
    seite.gruppenAuswahl.set(['OV Bielefeld', 'Sanität']);
    seite.umschalten('b');
    expect(seite.vorschau().map((zeile) => zeile.nr)).toEqual([1, null, 2]);
    seite.funktionEintragen.set(true);
    await seite.exportieren();
    expect(exportieren.mock.calls[0]![0]).toMatchObject({
      personen: [{ funktion: 'OV Bielefeld' }, { funktion: 'Sanität' }],
    });
  });

  it('sperrt den Export ohne Gruppe und ohne hinterlegtes Formular', async () => {
    const { seite } = await aufbauen(PERSONAL);
    expect(seite.exportMoeglich()).toBe(true);
    seite.gruppenAuswahl.set([]);
    expect(seite.exportMoeglich()).toBe(false);
    TestBed.resetTestingModule();
    const ohne = await aufbauen(PERSONAL, false);
    expect(ohne.seite.vorlageFehlt()).toBe(true);
    expect(ohne.seite.exportMoeglich()).toBe(false);
  });

  it('meldet eine fehlende Standardgruppe, statt alle aufzunehmen', async () => {
    const { seite } = await aufbauen([person('c', 'Esche', ['Sanität'])]);
    expect(seite.standardFehlt()).toBe(true);
    expect(seite.aufgenommen()).toEqual([]);
  });
});
