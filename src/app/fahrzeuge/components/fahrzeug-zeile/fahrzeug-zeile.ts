import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import type { Fahrzeugstamm } from '../../models/fahrzeug.model';
import { EIGENTUEMER_LABEL } from '../../services/eigentuemer-label';

/** Wozu die Person ein Fahrzeug auswählt; bestimmt, was ein Tipp auf die Zeile öffnet. */
export type FahrzeugZweck = 'akte' | 'kilometer' | 'schaden';

/**
 * Ein Fahrzeug der Liste: Ein Tipp öffnet die Akte (oder den gewählten Zweck), daneben führt ein
 * eigener Knopf direkt zur Kilometererfassung. Statuschips werden hineinprojiziert.
 */
@Component({
  selector: 'app-fahrzeug-zeile',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule, RouterLink],
  templateUrl: './fahrzeug-zeile.html',
  styleUrl: './fahrzeug-zeile.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FahrzeugZeile {
  readonly fahrzeug = input.required<Fahrzeugstamm>();
  readonly zweck = input<FahrzeugZweck>('akte');

  protected readonly EIGENTUEMER_LABEL = EIGENTUEMER_LABEL;
  readonly ziel = computed(() =>
    this.zweck() === 'kilometer'
      ? ['/fahrzeuge', this.fahrzeug().id, 'km']
      : ['/fahrzeuge', this.fahrzeug().id],
  );
  readonly parameter = computed(() =>
    this.zweck() === 'schaden' ? { reiter: 'formulare' } : undefined,
  );
}
