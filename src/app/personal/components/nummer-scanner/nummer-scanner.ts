import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import type { HiorgPerson } from '../../../kern/hiorg/hiorg-personal.service';
import { Ladeanzeige, Meldung } from '../../../kern/zustand/zustand';
import { fuehrerscheindatumAnzeige } from '../../services/fuehrerschein-anzeige';
import { nummerAbgleichen, type AbgleichErgebnis } from '../../services/nummer-abgleich';
import { NummerLeser, RAHMEN } from '../../services/nummer-leser';

type Phase = 'aus' | 'startet' | 'sucht' | 'ergebnis';
type Fund = Exclude<AbgleichErgebnis, { art: 'keiner' }>;

/** So viele Bilder ohne die vorige Karte, bis dieselbe Person wieder gefunden werden darf. */
const BILDER_OHNE_KARTE = 3;
/** Ab dann nennt die Seite mögliche Gründe, warum nichts gefunden wird. */
const HINWEIS_NACH_MS = 10_000;

/**
 * Liest die Führerscheinnummer mit der Kamera und zeigt die Person mit dieser Nummer. Abgehakt
 * wird auf dem Papier: hier wird nichts gespeichert, und Bilder verlassen das Gerät nicht.
 */
@Component({
  selector: 'app-nummer-scanner',
  imports: [Ladeanzeige, MatButtonModule, MatIconModule, Meldung],
  templateUrl: './nummer-scanner.html',
  styleUrl: './nummer-scanner.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NummerScanner {
  readonly personen = input.required<readonly HiorgPerson[]>();
  readonly beendet = output<void>();

  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private readonly flaeche = document.createElement('canvas');

  readonly rahmen = RAHMEN;
  readonly phase = signal<Phase>('aus');
  readonly fehler = signal('');
  readonly fund = signal<Fund | null>(null);
  readonly dauertLange = signal(false);
  readonly gefunden = computed(() => {
    const fund = this.fund();
    if (!fund) return [];
    const ids = fund.art === 'mehrdeutig' ? fund.ids : [fund.id];
    return this.personen().filter((person) => ids.includes(person.id));
  });

  private leser: NummerLeser | null = null;
  private strom: MediaStream | null = null;
  /** Läuft erst, wenn die vorige Karte aus dem Bild ist. */
  private zeitBeginn = 0;
  private vorigeIds: readonly string[] = [];
  private zerstoert = false;

  constructor() {
    afterNextRender(() => void this.starten());
    inject(DestroyRef).onDestroy(() => {
      this.zerstoert = true;
      this.kameraBeenden();
      void this.leser?.beenden();
    });
  }

  datum(person: HiorgPerson): string {
    return fuehrerscheindatumAnzeige(person.fahrerlaubnis?.fuehrerscheindatum);
  }

  async starten(): Promise<void> {
    if (this.phase() !== 'aus') return;
    this.phase.set('startet');
    this.fehler.set('');
    try {
      if (!navigator.mediaDevices) throw new Error('Dieser Browser gibt keine Kamera frei.');
      this.strom = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });
      if (this.zerstoert) return this.kameraBeenden();
      const video = this.video().nativeElement;
      video.srcObject = this.strom;
      await video.play();
      this.leser ??= await NummerLeser.starten();
      if (this.zerstoert) return void this.leser.beenden();
      this.suchen();
    } catch (fehler) {
      this.abbrechen(fehler);
    }
  }

  /** Sucht die nächste Karte; die eben gefundene zählt erst wieder, wenn sie weg war. */
  suchen(): void {
    this.vorigeIds = this.gefunden().map((person) => person.id);
    this.fund.set(null);
    this.dauertLange.set(false);
    this.zeitBeginn = performance.now();
    this.phase.set('sucht');
    void this.schleife();
  }

  /** Liest Bild um Bild, bis ein Ergebnis steht. */
  private async schleife(): Promise<void> {
    const eintraege = this.personen().map((person) => ({
      id: person.id,
      nummer: person.fahrerlaubnis?.fuehrerscheinnummer ?? '',
    }));
    let vorigerVorschlag = '';
    let ohneKarte = 0;
    try {
      while (this.leser && !this.zerstoert) {
        const text = await this.leser.lesen(this.video().nativeElement, this.flaeche);
        if (this.zerstoert) return;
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
          this.fund.set(ergebnis);
          this.phase.set('ergebnis');
          return;
        }
        vorigerVorschlag = vorschlag;
        this.dauertLange.set(performance.now() - this.zeitBeginn > HINWEIS_NACH_MS);
      }
    } catch (fehler) {
      this.abbrechen(fehler);
    }
  }

  private abbrechen(fehler: unknown): void {
    this.kameraBeenden();
    if (this.zerstoert) return;
    this.fehler.set(kameraFehlertext(fehler));
    this.phase.set('aus');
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
