import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { BeladungInhalt } from '../../models/beladung.model';
import { ueberschneidungen } from '../../services/beladung-pruefung';
import { planFelder } from '../../services/beladung-platz';
import { beginneZiehen, gezogenerWagen, zieht } from '../../services/beladung-drag';

/**
 * Grundriss der Ladefläche von oben, Fahrerhaus oben. Rein darstellend: ein Feld je Wagen mit Platz
 * (über seine Stellplätze) und ein Feld je freiem Stellplatz. Ein Klick auf einen Wagen meldet seine Id.
 */
@Component({
  selector: 'app-ladeflaechen-plan',
  templateUrl: './ladeflaechen-plan.html',
  styleUrl: './ladeflaechen-plan.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LadeflaechenPlan {
  readonly inhalt = input.required<BeladungInhalt>();
  /** Wagen, der hervorgehoben wird. */
  readonly gewaehlt = input<string | null>(null);
  readonly wagenGewaehlt = output<string>();
  /** Ein Wagen wurde auf einen freien Stellplatz gezogen (Zeile und Spalte des Ziels, ab 1). */
  readonly wagenPlatziert = output<{ wagenId: string; zeile: number; spalte: number }>();
  /** Freier Stellplatz (`zeile/spalte`), über dem gerade ein Wagen schwebt. */
  protected readonly zielFeld = signal<string | null>(null);

  protected ziehen(ereignis: DragEvent, wagenId: string): void {
    beginneZiehen(ereignis, wagenId);
  }

  protected darueber(ereignis: DragEvent, zeile: number, spalte: number): void {
    if (!zieht(ereignis)) return;
    ereignis.preventDefault();
    if (ereignis.dataTransfer) ereignis.dataTransfer.dropEffect = 'move';
    this.zielFeld.set(`${zeile}/${spalte}`);
  }

  protected verlassen(zeile: number, spalte: number): void {
    if (this.zielFeld() === `${zeile}/${spalte}`) this.zielFeld.set(null);
  }

  protected ablegen(ereignis: DragEvent, zeile: number, spalte: number): void {
    this.zielFeld.set(null);
    const wagenId = gezogenerWagen(ereignis);
    if (!wagenId) return;
    ereignis.preventDefault();
    this.wagenPlatziert.emit({ wagenId, zeile, spalte });
  }

  protected readonly felder = computed(() => planFelder(this.inhalt()));
  protected readonly ueberschneidend = computed(
    () => new Set(ueberschneidungen(this.inhalt().wagen).flat()),
  );
  protected readonly spalten = computed(() => this.inhalt().ladeflaeche.spalten);
  protected readonly zeilen = computed(() => this.inhalt().ladeflaeche.zeilen);
}
