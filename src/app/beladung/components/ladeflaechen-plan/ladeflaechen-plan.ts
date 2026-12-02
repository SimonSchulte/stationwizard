import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { BeladungInhalt } from '../../models/beladung.model';
import { ueberschneidungen } from '../../services/beladung-pruefung';
import { planFelder } from '../../services/beladung-platz';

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

  protected readonly felder = computed(() => planFelder(this.inhalt()));
  protected readonly ueberschneidend = computed(
    () => new Set(ueberschneidungen(this.inhalt().wagen).flat()),
  );
  protected readonly spalten = computed(() => this.inhalt().ladeflaeche.spalten);
  protected readonly zeilen = computed(() => this.inhalt().ladeflaeche.zeilen);
}
