import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { PruefArtikel } from '../../models/pruefvorlage.model';
import { CheckPosition } from './check-position';

const ARTIKEL: PruefArtikel = {
  id: 'a1',
  bezeichnung: 'Erfundene Binde',
  sollMenge: 2,
  einheit: '',
  herkunft: 'land',
  verfallsdatumPflicht: false,
};

function erzeuge(teil: { istMenge?: number; unbrauchbar?: boolean } = {}): CheckPosition {
  const ansicht = TestBed.createComponent(CheckPosition);
  ansicht.componentRef.setInput('artikel', ARTIKEL);
  ansicht.componentRef.setInput('heute', '2026-09-21');
  ansicht.componentRef.setInput('position', {
    geprueft: false,
    istMenge: 2,
    unbrauchbar: false,
    verfallsdaten: [],
    ...teil,
  });
  return ansicht.componentInstance;
}

describe('CheckPosition', () => {
  it('hält Menge und Meldung verborgen, bis sie gebraucht werden', () => {
    const position = erzeuge();
    expect(position.zeigtSteller()).toBe(false);
    position.aufgeklappt.set(true);
    expect(position.zeigtSteller()).toBe(true);
  });

  it('zeigt eine erfasste Abweichung immer', () => {
    expect(erzeuge({ istMenge: 1 }).zeigtSteller()).toBe(true);
    expect(erzeuge({ unbrauchbar: true }).zeigtSteller()).toBe(true);
  });
});
