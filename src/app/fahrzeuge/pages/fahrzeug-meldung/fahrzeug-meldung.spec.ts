import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { Einstellungen } from '../../../systemkonfiguration/models/systemkonfiguration.model';
import { SystemkonfigurationStoreService } from '../../../systemkonfiguration/services/systemkonfiguration-store.service';
import { MeldungsQuittung } from '../../models/fahrzeug-meldung.model';
import { ApiFahrzeugMeldungStorage } from '../../storage/api-fahrzeug-meldung-storage';
import { ApiFahrzeugStorage } from '../../storage/api-fahrzeug-storage';
import { VersandNichtMoeglichFehler } from '../../storage/km-bericht-storage';
import { erzeugeTestfahrzeug } from '../../testing/fahrzeug-testdaten';
import { FahrzeugMeldung } from './fahrzeug-meldung';

const EINSTELLUNGEN = {
  meldungAmtEmpfaenger: 'amt@example.test',
  meldungLeitstelleEmpfaenger: 'leitstelle@example.test',
  meldungLvdEmpfaenger: 'lvd@example.test',
  meldungAsbEmpfaenger: '',
  meldungLvdTelefon: '0521 123 45',
} as Einstellungen;

function quittung(art: 'abmeldung' | 'anmeldung'): MeldungsQuittung {
  return {
    art,
    gesendetAn: ['Amt für Bevölkerungsschutz', 'Leitstelle Bielefeld', 'LvD gGmbH'],
    ohneAdresse: ['ASB Einsatzzentrale'],
    gesendetAm: '2026-12-09T10:00:00.000Z',
    gesendetVon: 'tim@example.test',
    versandweg: 'resend',
  };
}

async function erzeuge(
  art: 'abmeldung' | 'anmeldung',
  optionen: {
    bestaetigt?: boolean;
    senden?: ReturnType<typeof vi.fn>;
    einstellungen?: Einstellungen;
  } = {},
) {
  const fahrzeug = erzeugeTestfahrzeug();
  const senden = optionen.senden ?? vi.fn().mockResolvedValue(quittung(art));
  const bestaetigen = vi.fn().mockResolvedValue(optionen.bestaetigt ?? true);
  TestBed.configureTestingModule({
    providers: [
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap({ id: fahrzeug.id }), data: { art } } },
      },
      {
        provide: ApiFahrzeugStorage,
        useValue: { ladeFahrzeug: vi.fn().mockResolvedValue({ daten: fahrzeug, version: '"1"' }) },
      },
      { provide: ApiFahrzeugMeldungStorage, useValue: { sende: senden } },
      { provide: DialogDienst, useValue: { bestaetigen } },
      {
        provide: SystemkonfigurationStoreService,
        useValue: {
          laden: vi.fn().mockResolvedValue(undefined),
          gespeicherteEinstellungen: signal(optionen.einstellungen ?? EINSTELLUNGEN),
        },
      },
    ],
  });
  const komponente = TestBed.runInInjectionContext(() => new FahrzeugMeldung());
  await komponente.bereit;
  return { komponente, senden, bestaetigen, fahrzeug };
}

describe('FahrzeugMeldung – Abmeldung', () => {
  it('zeigt Status 6, E-Mails und die Entscheidung, aber noch keinen Anruf', async () => {
    const { komponente } = await erzeuge('abmeldung');
    expect(komponente.schritte().map((s) => s.id)).toEqual(['status-6', 'versand', 'kritisch']);
    expect(komponente.abgeschlossen()).toBe(false);
  });

  it('sendet erst nach Bestätigung und nur Art und Grund', async () => {
    const { komponente, senden, bestaetigen, fahrzeug } = await erzeuge('abmeldung');
    komponente.grund.set('Blaulicht defekt');
    await komponente.senden();
    expect(bestaetigen).toHaveBeenCalledOnce();
    expect(String(bestaetigen.mock.calls[0]?.[0])).toContain('ASB Einsatzzentrale');
    expect(senden).toHaveBeenCalledWith(fahrzeug.id, 'abmeldung', 'Blaulicht defekt');
    expect(komponente.schritte().find((s) => s.id === 'versand')?.erledigt).toBe(true);
  });

  it('sendet nichts, wenn die Bestätigung abgelehnt wird', async () => {
    const { komponente, senden } = await erzeuge('abmeldung', { bestaetigt: false });
    await komponente.senden();
    expect(senden).not.toHaveBeenCalled();
    expect(komponente.quittung()).toBeNull();
  });

  it('verlangt bei einem kritischen Fahrzeug den Anruf bei der LvD gGmbH', async () => {
    const { komponente } = await erzeuge('abmeldung');
    komponente.abhaken('status-6', true);
    await komponente.senden();
    komponente.entscheiden(true);
    expect(komponente.schritte().map((s) => s.id)).toContain('telefon-lvd');
    expect(komponente.lvdTelefonLink()).toBe('tel:052112345');
    expect(komponente.abgeschlossen()).toBe(false);
    komponente.abhaken('telefon-lvd', true);
    expect(komponente.abgeschlossen()).toBe(true);
  });

  it('nimmt einen abgehakten Anruf zurück, wenn doch „nicht kritisch“ gewählt wird', async () => {
    const { komponente } = await erzeuge('abmeldung');
    komponente.entscheiden(true);
    komponente.abhaken('telefon-lvd', true);
    komponente.entscheiden(false);
    expect(komponente.abgehakt().has('telefon-lvd')).toBe(false);
    expect(komponente.schritte().map((s) => s.id)).not.toContain('telefon-lvd');
  });

  it('meldet eine fehlende Einstellung als Hinweis statt als Störung', async () => {
    const senden = vi.fn().mockRejectedValue(new VersandNichtMoeglichFehler('Keine Adresse.'));
    const { komponente } = await erzeuge('abmeldung', { senden });
    await komponente.senden();
    expect(komponente.einstellungFehlt()).toBe('Keine Adresse.');
    expect(komponente.sendeFehler()).toBe('');
    expect(komponente.quittung()).toBeNull();
  });

  it('merkt sich einen Versandfehler und lässt erneut senden', async () => {
    const senden = vi
      .fn()
      .mockRejectedValueOnce(new Error('Mailanbieter nicht erreichbar.'))
      .mockResolvedValueOnce(quittung('abmeldung'));
    const { komponente } = await erzeuge('abmeldung', { senden });
    await komponente.senden();
    expect(komponente.sendeFehler()).toBe('Mailanbieter nicht erreichbar.');
    expect(komponente.quittung()).toBeNull();
    await komponente.senden();
    expect(komponente.sendeFehler()).toBe('');
    expect(komponente.quittung()).not.toBeNull();
  });

  it('sperrt den Versand, solange für keine Stelle eine Adresse hinterlegt ist', async () => {
    const { komponente } = await erzeuge('abmeldung', {
      einstellungen: {
        ...EINSTELLUNGEN,
        meldungAmtEmpfaenger: '',
        meldungLeitstelleEmpfaenger: '',
        meldungLvdEmpfaenger: '',
      },
    });
    expect(komponente.keineAdresse()).toBe(true);
  });
});

describe('FahrzeugMeldung – Anmeldung', () => {
  it('führt über Status 1 und Status 2 zu den E-Mails und endet ohne Entscheidung', async () => {
    const { komponente } = await erzeuge('anmeldung');
    expect(komponente.schritte().map((s) => s.id)).toEqual(['status-1', 'status-2', 'versand']);
    komponente.abhaken('status-1', true);
    komponente.abhaken('status-2', true);
    await komponente.senden();
    expect(komponente.abgeschlossen()).toBe(true);
  });
});
