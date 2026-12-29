import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { Fortschritt } from '../../services/check-status';
import { CheckFortschritt } from './check-fortschritt';

const LEER: Fortschritt = {
  gesamt: 10,
  geprueft: 0,
  prozent: 0,
  fehlmengen: 0,
  unbrauchbar: 0,
  abgelaufen: 0,
  laeuftAb: 0,
  verfallsdatenGesamt: 0,
  verfallsdatenErfasst: 0,
};

function befund(teil: Partial<Fortschritt>): string {
  const ansicht = TestBed.createComponent(CheckFortschritt);
  ansicht.componentRef.setInput('stand', { ...LEER, ...teil });
  return ansicht.componentInstance.befund();
}

describe('CheckFortschritt', () => {
  it('nennt einen Check erst vollständig, wenn alles geprüft ist', () => {
    expect(befund({})).toBe('offen');
    expect(befund({ geprueft: 9 })).toBe('laeuft');
    expect(befund({ geprueft: 10 })).toBe('vollstaendig');
  });

  it('stellt Meldungen vor den Fortschritt', () => {
    expect(befund({ geprueft: 3, fehlmengen: 1 })).toBe('zu-melden');
  });
});
