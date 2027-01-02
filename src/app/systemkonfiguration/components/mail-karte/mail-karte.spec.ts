import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { MAIL_ARTEN } from '../../mail-arten';
import type { Einstellungen } from '../../models/systemkonfiguration.model';
import { MailKarte } from './mail-karte';

const WERTE = {
  kmBerichtEmpfaenger: 'leitung@example.test',
  kmBerichtBetreff: 'Kilometerstandsbericht',
  kmBerichtVersandweg: 'resend',
  materialBestellscheinEmpfaenger: 'lager@example.test',
  materialMaengelLandEmpfaenger: '',
  materialMaengelSegEmpfaenger: '',
  materialBetreff: 'Materialmeldung',
  materialVersandweg: 'resend',
} as Einstellungen;

function aufbau(
  id: string,
  eingaben: { werte?: Partial<Einstellungen>; aenderbar?: boolean; wege?: string[] } = {},
) {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(MailKarte);
  const ref = fixture.componentRef;
  ref.setInput(
    'art',
    MAIL_ARTEN.find((art) => art.id === id),
  );
  ref.setInput('werte', { ...WERTE, ...eingaben.werte });
  ref.setInput('gespeichert', WERTE);
  ref.setInput('eingerichtet', eingaben.wege ?? ['resend']);
  ref.setInput('aenderbar', eingaben.aenderbar ?? true);
  const gemeldet: Partial<Einstellungen>[] = [];
  fixture.componentInstance.geaendert.subscribe((aenderung) => gemeldet.push(aenderung));
  fixture.detectChanges();
  const seite = fixture.nativeElement as HTMLElement;
  return {
    seite,
    gemeldet,
    text: () => seite.textContent ?? '',
    umschalten: () => {
      seite.querySelector<HTMLButtonElement>('.aktionen button')!.click();
      fixture.detectChanges();
    },
  };
}

describe('MailKarte', () => {
  it('zeigt Empfänger und Versandweg, die Felder erst nach „Bearbeiten“', () => {
    const karte = aufbau('kilometerbericht');
    expect(karte.text()).toContain('leitung@example.test');
    expect(karte.text()).toContain('Mail-API (Resend)');
    expect(karte.text()).not.toContain('Nicht gespeichert');
    expect(karte.seite.querySelector('input')).toBeNull();

    karte.umschalten();
    expect(karte.seite.querySelectorAll('input')).toHaveLength(2);
  });

  it('meldet eine Eingabe als Änderung genau dieses Felds', () => {
    const karte = aufbau('kilometerbericht');
    karte.umschalten();
    const feld = karte.seite.querySelector('input')!;
    feld.value = 'neu@example.test';
    feld.dispatchEvent(new Event('input'));
    expect(karte.gemeldet).toEqual([{ kmBerichtEmpfaenger: 'neu@example.test' }]);
  });

  it('kennzeichnet fehlenden Empfänger, fehlenden Versandweg und ungespeicherten Stand', () => {
    const karte = aufbau('kilometerbericht', { werte: { kmBerichtEmpfaenger: '' }, wege: [] });
    expect(karte.text()).toContain('Kein Empfänger, Versand gesperrt');
    expect(karte.text()).toContain('nicht eingerichtet');
    expect(karte.text()).toContain('Nicht gespeichert');
  });

  it('warnt nicht, wenn der Empfänger beim Senden angegeben werden kann', () => {
    const karte = aufbau('materialberichte');
    expect(karte.text()).toContain('beim Senden angeben');
    expect(karte.seite.querySelector('.fehlt')).toBeNull();
  });

  it('zeigt ohne passende Rolle nur den Stand und wer ihn ändern darf', () => {
    const karte = aufbau('materialberichte', { aenderbar: false });
    expect(karte.seite.querySelector('button')).toBeNull();
    expect(karte.text()).toContain('Gruppenführung Sanität');
  });
});
