import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';
import { Einstellungen, VersandwegStatus } from '../../models/systemkonfiguration.model';
import { SystemkonfigurationStoreService } from '../../services/systemkonfiguration-store.service';
import { Systemkonfiguration } from './systemkonfiguration';

function einstellungen(ueberschreibung: Partial<Einstellungen> = {}): Einstellungen {
  return {
    kmBerichtEmpfaenger: 'leitung@example.test',
    kmBerichtVersandweg: 'email-routing',
    kmBerichtBetreff: 'Kilometerstandsbericht',
    kmAmpelSchwellenwertGelbMonate: 1,
    kmAmpelSchwellenwertRotMonate: 3,
    materialBestellscheinEmpfaenger: '',
    materialMaengelLandEmpfaenger: '',
    materialMaengelSegEmpfaenger: '',
    materialVersandweg: 'email-routing',
    materialBetreff: 'Materialmeldung',
    organisationLandesverband: '',
    organisationRegionalverband: '',
    organisationOrtsverein: '',
    aushangVerantwortlicher: '',
    vorgangEinheit: 'BI EE 04',
    vorgangEmpfaenger: '',
    vorgangVersandweg: 'email-routing',
    vorgangBetreff: 'Schadens- und Verlustmeldung',
    fuehrerscheinEmpfaenger: '',
    fuehrerscheinVersandweg: 'email-routing',
    fuehrerscheinBetreff: 'Führerscheinkontrollliste',
    ...ueberschreibung,
  };
}

function aufbau(optionen: { gespeichert?: Einstellungen; versandwege?: VersandwegStatus[] }) {
  const gespeichert = signal<Einstellungen | null>(optionen.gespeichert ?? einstellungen());
  const versandwege = optionen.versandwege ?? [
    { weg: 'email-routing' as const, verfuegbar: true },
    { weg: 'resend' as const, verfuegbar: false },
  ];
  const store = {
    laden: vi.fn(),
    speichern: vi.fn(),
    entwurfAendern: vi.fn(),
    entwurfVerwerfen: vi.fn(),
    verfuegbareWege: signal(versandwege.filter((eintrag) => eintrag.verfuegbar)),
    gespeicherteEinstellungen: gespeichert,
    entwurf: signal<Einstellungen | null>(einstellungen()),
    laedt: signal(false),
    ladeFehler: signal(''),
    speichert: signal(false),
    speicherFehler: signal(''),
    gespeichert: signal(false),
    ungespeichert: signal(false),
  };

  TestBed.configureTestingModule({
    providers: [{ provide: SystemkonfigurationStoreService, useValue: store }],
  });
  const seite = TestBed.runInInjectionContext(() => new Systemkonfiguration());
  return { seite, store };
}

describe('Systemkonfiguration', () => {
  it('lädt Einstellungen beim Start', () => {
    const { seite, store } = aufbau({});
    seite.ngOnInit();
    expect(store.laden).toHaveBeenCalledOnce();
  });

  it('übernimmt Änderungen einer E-Mail-Karte in den Entwurf', () => {
    const { seite, store } = aufbau({});
    seite.mailAendern({ kmBerichtEmpfaenger: 'neu@example.test' });
    expect(store.entwurfAendern).toHaveBeenCalledWith({ kmBerichtEmpfaenger: 'neu@example.test' });
  });

  it('sperrt ohne bekannte Rolle nur die geschützten E-Mail-Arten', () => {
    const { seite } = aufbau({});
    expect(
      seite.mailArten.filter((art) => seite.darfMailAendern(art)).map((art) => art.id),
    ).toEqual(['kilometerbericht']);
  });

  it('ändert die Ampel-Schwellenwerte im Entwurf', () => {
    const { seite, store } = aufbau({});
    seite.ampelGelbAendern(2);
    expect(store.entwurfAendern).toHaveBeenCalledWith({ kmAmpelSchwellenwertGelbMonate: 2 });

    seite.ampelRotAendern(5);
    expect(store.entwurfAendern).toHaveBeenCalledWith({ kmAmpelSchwellenwertRotMonate: 5 });
  });

  it('speichert und verwirft über den Store', () => {
    const { seite, store } = aufbau({});
    seite.speichern();
    expect(store.speichern).toHaveBeenCalledOnce();

    seite.verwerfen();
    expect(store.entwurfVerwerfen).toHaveBeenCalledOnce();
  });

  it('nennt nur am Worker eingerichtete Versandwege als eingerichtet', () => {
    const { seite } = aufbau({});
    expect(seite.eingerichteteWege()).toEqual(['email-routing']);
  });
});
