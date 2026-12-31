import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HiorgPersonalService, type HiorgPerson } from '../../../kern/hiorg/hiorg-personal.service';
import { HiorgVerbinden } from '../../../kern/hiorg/hiorg-verbinden/hiorg-verbinden';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige, Ladefehler, Meldung } from '../../../kern/zustand/zustand';
import { fuehrerscheindatumAnzeige } from '../../services/fuehrerschein-anzeige';
import { nummerAbgleichen, type AbgleichErgebnis } from '../../services/nummer-abgleich';
import { NummerLeser, RAHMEN } from '../../services/nummer-leser';

type Phase = 'aus' | 'startet' | 'sucht' | 'ergebnis';
type Fund = Exclude<AbgleichErgebnis, { art: 'keiner' }>;

/** So viele Bilder ohne die vorige Karte, bis dieselbe Person wieder gefunden werden darf. */
const BILDER_OHNE_KARTE = 3;

/** Ein Versuch je Karte, ohne Name und Nummer. */
interface Versuch {
  art: Fund['art'] | 'keiner';
  sekunden: number;
  richtig: boolean;
}

/**
 * TESTSEITE: prüft an echten Karten, ob die Kamera-Erkennung der Führerscheinnummer taugt. Kein
 * Teil der Führerscheinkontrolle – sie speichert und sendet nichts und wird nach dem Test ersetzt
 * oder entfernt (`docs/konzept-fuehrerscheinkontrolle.md`).
 */
@Component({
  selector: 'app-fuehrerschein-scan-test',
  imports: [
    HiorgVerbinden,
    Ladeanzeige,
    Ladefehler,
    MatButtonModule,
    MatIconModule,
    Meldung,
    Seitenkopf,
  ],
  templateUrl: './fuehrerschein-scan-test.html',
  styleUrl: './fuehrerschein-scan-test.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuehrerscheinScanTest implements OnInit {
  private readonly hiorg = inject(HiorgPersonalService);
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  private readonly ausschnitt = viewChild<ElementRef<HTMLCanvasElement>>('ausschnitt');

  readonly rahmen = RAHMEN;
  readonly verbindung = this.hiorg.verbindung;
  readonly laedt = signal(false);
  readonly ladefehler = signal('');
  readonly personen = signal<HiorgPerson[]>([]);

  readonly phase = signal<Phase>('aus');
  readonly kameraFehler = signal('');
  readonly fund = signal<Fund | null>(null);
  readonly sekunden = signal(0);
  readonly gelesen = signal('');
  readonly versuche = signal<readonly Versuch[]>([]);

  readonly gefunden = computed(() => {
    const fund = this.fund();
    if (!fund) return [];
    const ids = fund.art === 'mehrdeutig' ? fund.ids : [fund.id];
    return this.personen().filter((person) => ids.includes(person.id));
  });
  readonly auswertung = computed(() => {
    const richtige = this.versuche().filter((versuch) => versuch.richtig);
    const summe = richtige.reduce((zeit, versuch) => zeit + versuch.sekunden, 0);
    return {
      richtig: richtige.length,
      gesamt: this.versuche().length,
      genau: richtige.filter((versuch) => ['treffer', 'verwechselbar'].includes(versuch.art))
        .length,
      mittel: richtige.length ? (summe / richtige.length).toFixed(1).replace('.', ',') : '–',
    };
  });

  private leser: NummerLeser | null = null;
  private strom: MediaStream | null = null;
  /** Kennung des Durchlaufs; `zeitBeginn` läuft erst, wenn die vorige Karte aus dem Bild ist. */
  private durchlauf = 0;
  private zeitBeginn = 0;
  private vorigeIds: readonly string[] = [];
  private zerstoert = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.zerstoert = true;
      this.kameraBeenden();
      void this.leser?.beenden();
    });
  }

  ngOnInit(): void {
    void this.laden();
  }

  async laden(): Promise<void> {
    if (this.laedt()) return;
    this.laedt.set(true);
    this.ladefehler.set('');
    try {
      if ((await this.hiorg.verbindungLaden()) === 'verbunden') {
        const alle = await this.hiorg.personalLaden();
        this.personen.set(alle.filter((person) => person.fahrerlaubnis?.fuehrerscheinnummer));
      }
    } catch (fehler) {
      this.ladefehler.set(
        fehler instanceof Error ? fehler.message : 'Der HiOrg-Server ist nicht erreichbar.',
      );
    } finally {
      this.laedt.set(false);
    }
  }

  datum(person: HiorgPerson): string {
    return fuehrerscheindatumAnzeige(person.fahrerlaubnis?.fuehrerscheindatum);
  }

  async starten(): Promise<void> {
    const video = this.video()?.nativeElement;
    if (!video || this.phase() !== 'aus') return;
    this.phase.set('startet');
    this.kameraFehler.set('');
    try {
      if (!navigator.mediaDevices) throw new Error('Dieser Browser gibt keine Kamera frei.');
      const strom = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });
      this.strom = strom;
      if (this.zerstoert) return this.kameraBeenden();
      video.srcObject = strom;
      await video.play();
      this.leser ??= await NummerLeser.starten();
      if (this.zerstoert) return void this.leser.beenden();
      this.suchen();
    } catch (fehler) {
      this.kameraBeenden();
      this.kameraFehler.set(kameraFehlertext(fehler));
      this.phase.set('aus');
    }
  }

  beenden(): void {
    this.kameraBeenden();
    this.fund.set(null);
    this.phase.set('aus');
  }

  /** Hält das Ergebnis der Karte fest und sucht die nächste. */
  bewerten(richtig: boolean): void {
    const fund = this.fund();
    this.versuche.update((alle) => [
      ...alle,
      { art: fund?.art ?? 'keiner', sekunden: this.sekunden(), richtig },
    ]);
    this.suchen();
  }

  nichtErkannt(): void {
    this.versuche.update((alle) => [
      ...alle,
      { art: 'keiner', sekunden: this.vergangen(), richtig: false },
    ]);
    this.suchen();
  }

  private vergangen(): number {
    return (performance.now() - this.zeitBeginn) / 1000;
  }

  private suchen(): void {
    this.vorigeIds = this.gefunden().map((person) => person.id);
    this.fund.set(null);
    this.gelesen.set('');
    this.zeitBeginn = performance.now();
    this.durchlauf += 1;
    this.phase.set('sucht');
    void this.schleife(this.durchlauf);
  }

  /** Liest Bild um Bild, bis ein Ergebnis steht oder ein neuer Durchlauf beginnt. */
  private async schleife(durchlauf: number): Promise<void> {
    const video = this.video()?.nativeElement;
    const flaeche = this.ausschnitt()?.nativeElement;
    const eintraege = this.personen().map((person) => ({
      id: person.id,
      nummer: person.fahrerlaubnis?.fuehrerscheinnummer ?? '',
    }));
    let vorigerVorschlag = '';
    let ohneKarte = 0;
    const laeuft = () =>
      !this.zerstoert && this.phase() === 'sucht' && this.durchlauf === durchlauf;
    try {
      while (video && flaeche && this.leser && laeuft()) {
        const text = await this.leser.lesen(video, flaeche);
        if (!laeuft()) return;
        this.gelesen.set(text.trim());
        const ergebnis = nummerAbgleichen(text, eintraege);
        if (this.vorigeIds.length > 0) {
          const ids = ergebnis.art === 'mehrdeutig' ? ergebnis.ids : [];
          const id = 'id' in ergebnis ? ergebnis.id : '';
          const nochDieselbe = [...ids, id].some((wert) => this.vorigeIds.includes(wert));
          ohneKarte = ergebnis.art === 'keiner' ? ohneKarte + 1 : 0;
          if (nochDieselbe || (ergebnis.art === 'keiner' && ohneKarte < BILDER_OHNE_KARTE)) {
            this.zeitBeginn = performance.now();
            continue;
          }
          this.vorigeIds = [];
        }
        const vorschlag = ergebnis.art === 'keiner' ? '' : JSON.stringify(ergebnis);
        // Eine ungenaue Lesung zählt erst, wenn zwei Bilder nacheinander dasselbe ergeben.
        if (
          ergebnis.art !== 'keiner' &&
          (ergebnis.art === 'treffer' || vorschlag === vorigerVorschlag)
        ) {
          this.sekunden.set(this.vergangen());
          this.fund.set(ergebnis);
          this.phase.set('ergebnis');
          return;
        }
        vorigerVorschlag = vorschlag;
      }
    } catch (fehler) {
      if (!laeuft()) return;
      this.beenden();
      this.kameraFehler.set(kameraFehlertext(fehler));
    }
  }

  private kameraBeenden(): void {
    this.strom?.getTracks().forEach((spur) => spur.stop());
    this.strom = null;
  }
}

function kameraFehlertext(fehler: unknown): string {
  const name = fehler instanceof Error ? fehler.name : '';
  if (name === 'NotAllowedError') {
    return 'Der Zugriff auf die Kamera wurde nicht erlaubt. Bitte in den Browser-Einstellungen freigeben.';
  }
  if (name === 'NotFoundError') return 'Dieses Gerät hat keine Kamera.';
  if (name === 'NotReadableError') return 'Die Kamera wird gerade von einer anderen App benutzt.';
  return fehler instanceof Error && fehler.message
    ? fehler.message
    : 'Die Texterkennung konnte nicht gestartet werden.';
}
