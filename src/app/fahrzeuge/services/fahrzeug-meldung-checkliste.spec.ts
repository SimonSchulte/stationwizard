import { describe, expect, it } from 'vitest';
import { Einstellungen } from '../../systemkonfiguration/models/systemkonfiguration.model';
import {
  ChecklistenZustand,
  SchrittId,
  baueCheckliste,
  istAbgeschlossen,
  meldungsStellen,
} from './fahrzeug-meldung-checkliste';

function zustand(
  teil: Partial<Omit<ChecklistenZustand, 'abgehakt'>> & { abgehakt?: SchrittId[] } = {},
): ChecklistenZustand {
  return {
    abgehakt: new Set<SchrittId>(teil.abgehakt ?? []),
    versendet: teil.versendet ?? false,
    kritisch: teil.kritisch ?? null,
  };
}

describe('baueCheckliste', () => {
  it('führt die Abmeldung in der Reihenfolge Status 6, E-Mails, Entscheidung', () => {
    const schritte = baueCheckliste('abmeldung', zustand());
    expect(schritte.map((s) => s.id)).toEqual(['status-6', 'versand', 'kritisch']);
    expect(schritte.every((s) => !s.erledigt)).toBe(true);
  });

  it('blendet den Anruf bei der LvD gGmbH nur bei einem kritischen Fahrzeug ein', () => {
    expect(baueCheckliste('abmeldung', zustand({ kritisch: false })).map((s) => s.id)).toEqual([
      'status-6',
      'versand',
      'kritisch',
    ]);
    const kritisch = baueCheckliste('abmeldung', zustand({ kritisch: true }));
    expect(kritisch.map((s) => s.id)).toEqual(['status-6', 'versand', 'kritisch', 'telefon-lvd']);
    expect(kritisch.at(-1)?.titel).toContain('LvD gGmbH');
  });

  it('ist bei der Abmeldung ohne Anruf abgeschlossen, wenn „nicht kritisch“ entschieden ist', () => {
    const fertig = baueCheckliste(
      'abmeldung',
      zustand({ abgehakt: ['status-6'], versendet: true, kritisch: false }),
    );
    expect(istAbgeschlossen(fertig)).toBe(true);
  });

  it('verlangt bei einem kritischen Fahrzeug den Anruf, bevor sie abgeschlossen ist', () => {
    const offen = baueCheckliste(
      'abmeldung',
      zustand({ abgehakt: ['status-6'], versendet: true, kritisch: true }),
    );
    expect(istAbgeschlossen(offen)).toBe(false);
    const fertig = baueCheckliste(
      'abmeldung',
      zustand({ abgehakt: ['status-6', 'telefon-lvd'], versendet: true, kritisch: true }),
    );
    expect(istAbgeschlossen(fertig)).toBe(true);
  });

  it('führt die Anmeldung über Status 1 und Status 2 zu den E-Mails, ohne Entscheidung', () => {
    const schritte = baueCheckliste('anmeldung', zustand());
    expect(schritte.map((s) => s.id)).toEqual(['status-1', 'status-2', 'versand']);
    expect(schritte.map((s) => s.titel)).toEqual([
      'Status 1 geben',
      'Status 2 geben',
      'E-Mails versenden',
    ]);
  });

  it('zählt einen nicht gesendeten Versand als offen', () => {
    const schritte = baueCheckliste(
      'anmeldung',
      zustand({ abgehakt: ['status-1', 'status-2'], versendet: false }),
    );
    expect(istAbgeschlossen(schritte)).toBe(false);
  });
});

describe('meldungsStellen', () => {
  it('trennt mehrere Adressen und lässt leere Stellen ohne Adresse', () => {
    const einstellungen = {
      meldungAmtEmpfaenger: 'a@example.test, b@example.test',
      meldungLeitstelleEmpfaenger: '',
      meldungLvdEmpfaenger: 'lvd@example.test',
      meldungAsbEmpfaenger: ' ',
    } as Einstellungen;
    expect(meldungsStellen(einstellungen)).toEqual([
      { name: 'Amt für Bevölkerungsschutz', adressen: ['a@example.test', 'b@example.test'] },
      { name: 'Leitstelle Bielefeld', adressen: [] },
      { name: 'LvD gGmbH', adressen: ['lvd@example.test'] },
      { name: 'ASB Einsatzzentrale', adressen: [] },
    ]);
  });
});
