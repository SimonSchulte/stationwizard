import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';
import type { HiorgEintrag } from '../ausbildung/models/hiorg-kalender.model';
import { AufgabenStoreService } from '../kern/aufgaben/aufgaben-store.service';
import { Benutzerkontext } from '../kern/benutzerkontext';
import { WorkerClient } from '../kern/worker-client';
import { NaechsteDienste, naechsteEintraege } from './naechste-dienste.service';
import { Startseite } from './startseite';

function eintrag(id: string, beginn: string, ende = beginn, beginnZeit = '10:00'): HiorgEintrag {
  return {
    schluessel: id,
    id,
    beginn,
    ende,
    beginnZeit,
    endeZeit: '12:00',
    name: `Dienst ${id}`,
    art: 'dienst',
    url: null,
  };
}

describe('naechsteEintraege', () => {
  it('zeigt ab heute, sortiert und begrenzt; laufende mehrtägige bleiben', () => {
    const liste = [
      eintrag('spaet', '2026-05-09'),
      eintrag('vorbei', '2026-04-30'),
      eintrag('laeuft', '2026-04-29', '2026-05-02'),
      eintrag('abends', '2026-05-01', '2026-05-01', '19:00'),
      eintrag('morgens', '2026-05-01', '2026-05-01', '08:00'),
    ];
    expect(naechsteEintraege(liste, '2026-05-01', 3).map((e) => e.id)).toEqual([
      'laeuft',
      'morgens',
      'abends',
    ]);
  });
});

describe('Startseite', () => {
  function erzeuge(json: () => Promise<unknown>) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Benutzerkontext, useValue: { anzeigename: signal('Kim Beispiel') } },
        { provide: WorkerClient, useValue: { json } },
      ],
    });
    TestBed.inject(AufgabenStoreService).aufgaben.set([
      {
        id: 'km:1',
        quelle: 'km',
        titel: 'Meldung',
        beschreibung: '',
        eingegangenAm: '2026-01-01T00:00:00Z',
        routerLink: ['/aufgaben'],
        dringlichkeit: 'normal',
      },
    ]);
    return TestBed.createComponent(Startseite);
  }

  it('führt mit den Schnellaktionen direkt zur Erfassung', () => {
    const ansicht = erzeuge(vi.fn().mockResolvedValue({}));
    ansicht.detectChanges();
    const ziele = Array.from(
      (ansicht.nativeElement as HTMLElement).querySelectorAll('.schnell a'),
    ).map((a) => a.getAttribute('href'));
    expect(ziele).toEqual([
      '/fahrzeuge/liste?zweck=kilometer',
      '/material',
      '/fahrzeuge/liste?zweck=schaden',
      '/personal/fuehrerscheine',
    ]);
  });

  it('zählt offene Aufgaben je Quelle aus dem vorhandenen Bestand', () => {
    const ansicht = erzeuge(vi.fn().mockResolvedValue({}));
    expect(ansicht.componentInstance.aufgabenGruppen()).toEqual([
      { quelle: 'km', anzahl: 1, bezeichnung: 'km' },
    ]);
    expect(ansicht.componentInstance.nichtsOffen()).toBe(false);
  });

  it('bleibt nutzbar, wenn der HiOrg-Kalender ausfällt', async () => {
    const ansicht = erzeuge(vi.fn().mockRejectedValue(new Error('aus')));
    await TestBed.inject(NaechsteDienste).laden();
    ansicht.detectChanges();
    const text = (ansicht.nativeElement as HTMLElement).textContent;
    expect(text).toContain('gerade nicht erreichbar');
    expect(text).toContain('Kilometer erfassen');
  });
});
