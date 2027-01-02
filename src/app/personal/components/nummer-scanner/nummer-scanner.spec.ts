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
  /** Text des größeren Ausschnitts mit Feld 4c. */
  let karte = '';
  /** Derselbe Ausschnitt in dem Bild, das die Nummer geliefert hat; ohne Angabe wie `karte`. */
  let fundbild: string | null = null;
  const spurStoppen = vi.fn();
  const leserBeenden = vi.fn(async () => undefined);
  const kamera = vi.fn();

  beforeEach(() => {
    bild = '';
    karte = '';
    fundbild = null;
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
      fundbildLesen: () => new Promise((fertig) => setTimeout(() => fertig(fundbild ?? karte), 1)),
      karteLesen: () => new Promise((fertig) => setTimeout(() => fertig(karte), 1)),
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

  describe('Prüfung erfassen', () => {
    function lesen(nummer = 'B072RRE2I51') {
      bild = `5. ${nummer}`;
      const { scanner } = oeffnen();
      const erkannt: string[] = [];
      scanner.sicherErkannt.subscribe((id) => erkannt.push(id));
      return { scanner, erkannt };
    }

    it('meldet eine sichere Karte mit passendem Datum genau einmal', async () => {
      karte = '4a. 15.06.20 4c. Stadt Bielefeld\n5. B072RRE2I51';
      const { scanner, erkannt } = lesen();
      await vi.waitFor(() => expect(erkannt).toEqual(['a']));
      scanner.suchen();
      scanner.schliessen();
      expect(erkannt).toEqual(['a']);
    });

    it('meldet auch, wenn das Datum nicht lesbar ist oder zügig weitergetippt wird', async () => {
      const { scanner, erkannt } = lesen();
      await vi.waitFor(() => expect(scanner.datumStand()).toBe('unlesbar'));
      expect(erkannt).toEqual(['a']);
      bild = '5. J430A12KX71';
      scanner.suchen();
      await vi.waitFor(() => expect(scanner.phase()).toBe('ergebnis'));
      scanner.suchen();
      expect(erkannt).toEqual(['a', 'b']);
    });

    it('liest das Datum aus dem Fundbild, auch wenn die Karte schon weg ist', async () => {
      fundbild = '4a. 15.06.20 4c. Stadt Bielefeld\n5. B072RRE2I51';
      const { scanner } = lesen();
      await vi.waitFor(() => expect(scanner.datumStand()).toBe('stimmt'));
    });

    it('meldet eine Abweichung nicht allein aus dem Fundbild', async () => {
      fundbild = '4a. 16.07.21 4c. Stadt Bielefeld\n5. B072RRE2I51';
      const { scanner, erkannt } = lesen();
      await vi.waitFor(() => expect(scanner.datumStand()).toBe('unlesbar'));
      expect(erkannt).toEqual(['a']);
    });

    it('meldet weder bei abweichendem Datum noch bei unsicherer Nummer', async () => {
      karte = '4a. 16.07.21 4c. Stadt Bielefeld\n5. B072RRE2I51';
      const { scanner, erkannt } = lesen();
      await vi.waitFor(() => expect(scanner.datumStand()).toBe('weicht-ab'));
      bild = '5. J430A12KX77';
      scanner.suchen();
      await vi.waitFor(() => expect(scanner.fund()?.art).toBe('aehnlich'));
      expect(scanner.nurVonHand()).toBe(true);
      scanner.schliessen();
      expect(erkannt).toEqual([]);
    });
  });

  describe('ausstellende Behörde', () => {
    function lesen(fehlt = true) {
      bild = '5. B072RRE2I51';
      const { scanner, ansicht } = oeffnen();
      const gemeldet: unknown[] = [];
      ansicht.componentRef.setInput('behoerdeFehlt', () => fehlt);
      scanner.behoerdeGelesen.subscribe((wert) => gemeldet.push(wert));
      return { scanner, gemeldet };
    }

    it('meldet Feld 4c der gefundenen Karte genau einmal', async () => {
      karte = '4a. 15.06.20 4c. Stadt Bielefeld\n5. B072RRE2I51';
      const { scanner, gemeldet } = lesen();
      await vi.waitFor(() => expect(scanner.behoerdeStand()).toBe('gelesen'));
      expect(gemeldet).toEqual([{ id: 'a', behoerde: 'Stadt Bielefeld' }]);
    });

    it('ordnet die Behörde einer inzwischen gewechselten Karte nicht zu', async () => {
      karte = '4a. 15.06.20 4c. Kreis Gütersloh\n5. J430A12KX71';
      const { scanner, gemeldet } = lesen();
      await vi.waitFor(() => expect(scanner.behoerdeStand()).toBe('unlesbar'));
      expect(gemeldet).toEqual([]);
    });

    it('liest nichts, wenn die Behörde schon erfasst ist', async () => {
      karte = '4a. 15.06.20 4c. Stadt Bielefeld\n5. B072RRE2I51';
      const { scanner, gemeldet } = lesen(false);
      await vi.waitFor(() => expect(scanner.phase()).toBe('ergebnis'));
      await new Promise((weiter) => setTimeout(weiter, 30));
      expect(scanner.behoerdeStand()).toBe('aus');
      expect(gemeldet).toEqual([]);
    });
  });

  describe('Ausstellungsdatum', () => {
    function lesen(nummer = 'B072RRE2I51') {
      bild = `5. ${nummer}`;
      const { scanner, ansicht } = oeffnen();
      const text = () => {
        ansicht.detectChanges();
        return (ansicht.nativeElement as HTMLElement).textContent;
      };
      return { scanner, text };
    }

    it('bestätigt das Datum auch bei bereits erfasster Behörde', async () => {
      karte = '4a. 15.06.20 4c. Stadt Bielefeld\n5. B072RRE2I51';
      const { scanner, text } = lesen();
      await vi.waitFor(() => expect(scanner.datumStand()).toBe('stimmt'));
      expect(text()).toContain('Ausstellungsdatum stimmt überein');
    });

    it('zeigt bei einer Abweichung beide Daten', async () => {
      karte = '4a. 16.07.21 4c. Stadt Bielefeld\n5. B072RRE2I51';
      const { scanner, text } = lesen();
      await vi.waitFor(() => expect(scanner.datumStand()).toBe('weicht-ab'));
      expect(text()).toContain('15.06.2020');
      expect(text()).toContain('16.07.2021');
    });

    it('meldet eine Abweichung nicht nach einer einzelnen Lesung', async () => {
      karte = '4a. 16.06.20 4c. Stadt Bielefeld\n5. B072RRE2I51';
      let lesungen = 0;
      vi.mocked(NummerLeser.starten).mockResolvedValue({
        lesen: async () => bild,
        fundbildLesen: async () => '',
        karteLesen: async () => {
          lesungen += 1;
          return lesungen === 1 ? karte : karte.replace('16.06', '15.06');
        },
        beenden: leserBeenden,
      } as unknown as NummerLeser);
      const { scanner } = lesen();
      await vi.waitFor(() => expect(scanner.datumStand()).toBe('stimmt'));
    });

    it('vergleicht nicht mit dem Datum einer inzwischen gewechselten Karte', async () => {
      karte = '4a. 16.07.21 4c. Kreis Gütersloh\n5. J430A12KX71';
      const { scanner } = lesen();
      await vi.waitFor(() => expect(scanner.datumStand()).toBe('unlesbar'));
    });

    it('prüft das Datum auch, wenn die Nummer abweicht', async () => {
      karte = '4a. 15.06.20 4c. Stadt Bielefeld\n5. B072RRE2X51';
      const { scanner } = lesen('B072RRE2X51');
      await vi.waitFor(() => expect(scanner.datumStand()).toBe('stimmt'));
      expect(scanner.fund()?.art).toBe('aehnlich');
      expect(scanner.behoerdeStand()).toBe('aus');
    });
  });

  it('geht nach „Übernehmen“ erst weiter, wenn gespeichert wurde', async () => {
    bild = '5. B072RRE2I51';
    const { scanner, ansicht } = oeffnen();
    const speichern = vi.fn<(ids: readonly string[]) => Promise<boolean>>();
    ansicht.componentRef.setInput('behoerdeOffen', () => true);
    ansicht.componentRef.setInput('behoerdenSpeichern', speichern);
    await vi.waitFor(() => expect(scanner.phase()).toBe('ergebnis'));

    speichern.mockResolvedValueOnce(false);
    await scanner.uebernehmen();
    expect(scanner.phase()).toBe('ergebnis');

    speichern.mockResolvedValueOnce(true);
    await scanner.uebernehmen();
    expect(speichern).toHaveBeenLastCalledWith(['a']);
    expect(scanner.phase()).toBe('sucht');
    expect(scanner.gespeichert()).toBe(true);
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
