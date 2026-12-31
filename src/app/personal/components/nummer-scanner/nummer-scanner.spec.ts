import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HiorgPerson } from '../../../kern/hiorg/hiorg-personal.service';
import { NummerLeser } from '../../services/nummer-leser';
import { NummerScanner } from './nummer-scanner';

function person(id: string, nachname: string, fuehrerscheinnummer: string): HiorgPerson {
  return {
    id,
    vorname: 'Kim',
    nachname,
    gruppen: [],
    qualifikationen: [],
    fahrerlaubnis: {
      klassen: ['B'],
      beschraenkung: null,
      fuehrerscheinnummer,
      fuehrerscheindatum: '2020-06-15',
    },
  } as unknown as HiorgPerson;
}

const PERSONEN = [person('a', 'Muster', 'B072RRE2I51'), person('b', 'Beispiel', 'J430A12KX71')];

describe('NummerScanner', () => {
  /** Was die Kamera gerade „sieht“. */
  let bild = '';
  const spurStoppen = vi.fn();
  const leserBeenden = vi.fn(async () => undefined);
  const kamera = vi.fn();

  beforeEach(() => {
    bild = '';
    spurStoppen.mockClear();
    leserBeenden.mockClear();
    kamera.mockReset().mockResolvedValue({ getTracks: () => [{ stop: spurStoppen }] });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: kamera },
    });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(NummerLeser, 'starten').mockResolvedValue({
      lesen: () => new Promise((fertig) => setTimeout(() => fertig(bild), 1)),
      beenden: leserBeenden,
    } as unknown as NummerLeser);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'mediaDevices');
  });

  function oeffnen() {
    const ansicht = TestBed.createComponent(NummerScanner);
    ansicht.componentRef.setInput('personen', PERSONEN);
    ansicht.detectChanges();
    return { ansicht, scanner: ansicht.componentInstance };
  }

  it('zeigt die Person zur gelesenen Nummer', async () => {
    bild = '5. B072RRE2I51';
    const { ansicht, scanner } = oeffnen();
    await vi.waitFor(() => expect(scanner.phase()).toBe('ergebnis'));
    ansicht.detectChanges();
    const text = (ansicht.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Muster, Kim');
    expect(text).toContain('Nummer stimmt überein');
    expect(text).not.toContain('Beispiel');
  });

  it('meldet nach „Nächste Karte“ nicht noch einmal die liegen gebliebene Karte', async () => {
    bild = '5. B072RRE2I51';
    const { scanner } = oeffnen();
    await vi.waitFor(() => expect(scanner.phase()).toBe('ergebnis'));
    scanner.suchen();
    await new Promise((weiter) => setTimeout(weiter, 40));
    expect(scanner.phase()).toBe('sucht');
    bild = '5. J430A12KX71';
    await vi.waitFor(() => expect(scanner.gefunden().map((p) => p.id)).toEqual(['b']));
  });

  it('erklärt eine verweigerte Kamera und lässt sich erneut starten', async () => {
    kamera.mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'NotAllowedError' }));
    const { scanner } = oeffnen();
    await vi.waitFor(() => expect(scanner.fehler()).toContain('nicht erlaubt'));
    expect(scanner.phase()).toBe('aus');
    await scanner.starten();
    expect(scanner.phase()).toBe('sucht');
    expect(scanner.fehler()).toBe('');
  });

  it('schaltet Kamera und Texterkennung beim Schließen ab', async () => {
    const { ansicht, scanner } = oeffnen();
    await vi.waitFor(() => expect(scanner.phase()).toBe('sucht'));
    ansicht.destroy();
    expect(spurStoppen).toHaveBeenCalledOnce();
    expect(leserBeenden).toHaveBeenCalledOnce();
  });
});
