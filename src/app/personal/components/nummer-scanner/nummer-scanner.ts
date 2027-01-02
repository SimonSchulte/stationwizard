import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  afterNextRender,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { formatiereDatum, heuteIso } from '../../../kern/kalender/datum';
import type { HiorgPerson } from '../../../kern/hiorg/hiorg-personal.service';
import { Ladeanzeige, Meldung } from '../../../kern/zustand/zustand';
import { fuehrerscheindatumAnzeige } from '../../services/fuehrerschein-anzeige';
import {
  ausstellungsdatumAusText,
  datumAbgleichen,
  type DatumAbgleich,
} from '../../services/ausstellungsdatum-lesen';
import { behoerdeAusText } from '../../services/behoerde-lesen';
import { nummerAbgleichen, type AbgleichErgebnis } from '../../services/nummer-abgleich';
import { NummerLeser, RAHMEN } from '../../services/nummer-leser';

type Phase = 'aus' | 'startet' | 'sucht' | 'ergebnis';
type Fund = Exclude<AbgleichErgebnis, { art: 'keiner' }>;

/** So viele Bilder ohne die vorige Karte, bis dieselbe Person wieder gefunden werden darf. */
const BILDER_OHNE_KARTE = 3;
/** Ab dann nennt die Seite mögliche Gründe, warum nichts gefunden wird. */
const HINWEIS_NACH_MS = 10_000;
/** So viele Bilder lang (das Fundbild zuerst) werden nach dem Fund Ausstellungsdatum und Behörde gesucht. */
const KARTE_VERSUCHE = 9;

export interface GeleseneBehoerde {
  id: string;
  behoerde: string;
}

/**
 * Liest die Führerscheinnummer mit der Kamera, zeigt die Person mit dieser Nummer und vergleicht das
 * Ausstellungsdatum der Karte mit dem aus HiOrg. Fehlt ihre
 * ausstellende Behörde, wird auch die gelesen und gemeldet; gespeichert wird erst mit „Übernehmen“. Eine sicher
 * erkannte Karte ohne abweichendes Datum meldet `sicherErkannt` genau einmal, damit die Seite die
 * Prüfung erfasst. Bilder verlassen das Gerät nicht. Eine `ng-template` im Inhalt erscheint je
 * gefundener Person.
 */
@Component({
  selector: 'app-nummer-scanner',
  imports: [NgTemplateOutlet, Ladeanzeige, MatButtonModule, MatIconModule, Meldung],
  templateUrl: './nummer-scanner.html',
  styleUrl: './nummer-scanner.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NummerScanner {
  readonly personen = input.required<readonly HiorgPerson[]>();
  /** Ob für diese Person noch keine Behörde erfasst (und keine in Arbeit) ist. */
  readonly behoerdeFehlt = input<(id: string) => boolean>(() => false);
  readonly bekannteBehoerden = input<readonly string[]>([]);
  readonly behoerdeGelesen = output<GeleseneBehoerde>();
  /** Ob für diese Person eine gelesene oder getippte Behörde auf die Übernahme wartet. */
  readonly behoerdeOffen = input<(id: string) => boolean>(() => false);
  /** Speichert die wartenden Behörden; `false`, wenn das nicht gelang. */
  readonly behoerdenSpeichern = input<(ids: readonly string[]) => Promise<boolean>>(
    async () => true,
  );
  readonly behoerdenVerworfen = output<readonly string[]>();
  /** HiOrg-Id einer Karte, deren Prüfung ohne Rückfrage erfasst werden darf. */
  readonly sicherErkannt = output<string>();
  readonly beendet = output<void>();
  readonly zusatz = contentChild<TemplateRef<{ $implicit: HiorgPerson }>>(TemplateRef);

  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private readonly flaeche = document.createElement('canvas');

  readonly rahmen = RAHMEN;
  readonly phase = signal<Phase>('aus');
  readonly fehler = signal('');
  readonly fund = signal<Fund | null>(null);
  readonly dauertLange = signal(false);
  readonly behoerdeStand = signal<'aus' | 'liest' | 'gelesen' | 'unlesbar'>('aus');
  readonly datumStand = signal<'aus' | 'liest' | 'unlesbar' | DatumAbgleich>('aus');
  /** Ausstellungsdatum auf der Karte, wie es gelesen wurde. */
  readonly datumKarte = signal('');
  readonly gefunden = computed(() => {
    const fund = this.fund();
    if (!fund) return [];
    const ids = fund.art === 'mehrdeutig' ? fund.ids : [fund.id];
    return this.personen().filter((person) => ids.includes(person.id));
  });

  /** Unsichere Nummer oder abweichendes Datum: erst die Person entscheidet. */
  readonly nurVonHand = computed(() => {
    const art = this.fund()?.art;
    return art === 'aehnlich' || art === 'mehrdeutig' || this.datumStand() === 'weicht-ab';
  });

  readonly offen = computed(() => this.gefunden().some(({ id }) => this.behoerdeOffen()(id)));
  readonly speichert = signal(false);
  /** Bestätigung, während schon die nächste Karte gesucht wird. */
  readonly gespeichert = signal(false);

  private leser: NummerLeser | null = null;
  private strom: MediaStream | null = null;
  /** Läuft erst, wenn die vorige Karte aus dem Bild ist. */
  private zeitBeginn = 0;
  private vorigeIds: readonly string[] = [];
  private zerstoert = false;
  /** Sicher erkannte, aber noch nicht gemeldete Karte; das Ausstellungsdatum steht noch aus. */
  private zuMelden: string | null = null;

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
    this.erkanntMelden();
    this.vorigeIds = this.gefunden().map((person) => person.id);
    this.fund.set(null);
    this.dauertLange.set(false);
    this.behoerdeStand.set('aus');
    this.datumStand.set('aus');
    this.gespeichert.set(false);
    this.zeitBeginn = performance.now();
    this.phase.set('sucht');
    void this.schleife();
  }

  /** Speichert die Behörde und sucht erst danach die nächste Karte. */
  async uebernehmen(): Promise<void> {
    if (this.speichert()) return;
    this.speichert.set(true);
    try {
      const ids = this.gefunden().map(({ id }) => id);
      if (!(await this.behoerdenSpeichern()(ids)) || this.zerstoert) return;
      this.suchen();
      this.gespeichert.set(true);
    } finally {
      this.speichert.set(false);
    }
  }

  ohneBehoerde(): void {
    this.verwerfen();
    this.suchen();
  }

  schliessen(): void {
    this.erkanntMelden();
    this.verwerfen();
    this.beendet.emit();
  }

  private erkanntMelden(): void {
    const id = this.zuMelden;
    this.zuMelden = null;
    if (id !== null && !this.nurVonHand()) this.sicherErkannt.emit(id);
  }

  private verwerfen(): void {
    if (this.offen()) this.behoerdenVerworfen.emit(this.gefunden().map(({ id }) => id));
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
          this.zuMelden = 'id' in ergebnis ? ergebnis.id : null;
          this.phase.set('ergebnis');
          if (ergebnis.art !== 'mehrdeutig') void this.karteLesen(ergebnis);
          return;
        }
        vorigerVorschlag = vorschlag;
        this.dauertLange.set(performance.now() - this.zeitBeginn > HINWEIS_NACH_MS);
      }
    } catch (fehler) {
      this.abbrechen(fehler);
    }
  }

  /**
   * Liest Ausstellungsdatum (4a) und Behörde (4c) der gefundenen Karte. Jedes Bild muss auch die
   * Nummer der Person zeigen, sonst gälten die Angaben einer inzwischen gewechselten Karte.
   */
  private async karteLesen({ id, art }: Exclude<Fund, { art: 'mehrdeutig' }>): Promise<void> {
    const fund = this.fund();
    const fahrerlaubnis = this.gefunden()[0]?.fahrerlaubnis;
    const nummer = fahrerlaubnis?.fuehrerscheinnummer;
    if (!nummer) return;
    this.datumStand.set('liest');
    // Bei einer Abweichung steht die Person noch nicht fest: dann keine Behörde zuordnen.
    if (art !== 'aehnlich' && this.behoerdeFehlt()(id)) this.behoerdeStand.set('liest');
    let vorigeBehoerde: string | null = null;
    let vorigesDatum: string | null = null;
    try {
      for (let versuch = 0; versuch < KARTE_VERSUCHE && this.leser; versuch += 1) {
        const text =
          versuch === 0
            ? await this.leser.fundbildLesen()
            : await this.leser.karteLesen(this.video().nativeElement, this.flaeche);
        if (this.zerstoert || this.fund() !== fund) return;
        if (this.behoerdeStand() === 'liest' && !this.behoerdeFehlt()(id)) {
          this.behoerdeStand.set('aus');
        }
        if (nummerAbgleichen(text, [{ id, nummer }]).art !== 'keiner') {
          // Zwei Bilder müssen dasselbe ergeben, damit kein einzelner Lesefehler als Abweichung
          // oder Vorschlag erscheint. Ein übereinstimmendes Datum ist schon mit einem Bild sicher.
          if (this.datumStand() === 'liest') {
            const datum = ausstellungsdatumAusText(text, heuteIso());
            const abgleich = datum && datumAbgleichen(datum, fahrerlaubnis.fuehrerscheindatum);
            if (abgleich && (abgleich === 'stimmt' || datum === vorigesDatum)) {
              this.datumKarte.set(formatiereDatum(datum));
              this.datumStand.set(abgleich);
              this.erkanntMelden();
            }
            vorigesDatum = datum;
          }
          if (this.behoerdeStand() === 'liest') {
            const behoerde = behoerdeAusText(text, this.bekannteBehoerden());
            if (behoerde && behoerde === vorigeBehoerde) {
              this.behoerdeStand.set('gelesen');
              this.behoerdeGelesen.emit({ id, behoerde });
            }
            vorigeBehoerde = behoerde;
          }
        }
        if (this.datumStand() !== 'liest' && this.behoerdeStand() !== 'liest') return;
      }
    } catch {
      // Die Nummernsuche läuft weiter; Datum und Behörde lassen sich von Hand prüfen und eintragen.
    }
    if (this.zerstoert || this.fund() !== fund) return;
    if (this.datumStand() === 'liest') this.datumStand.set('unlesbar');
    this.erkanntMelden();
    if (this.behoerdeStand() === 'liest') this.behoerdeStand.set('unlesbar');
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
