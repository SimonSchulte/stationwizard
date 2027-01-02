import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AnzeigenamePipe } from '../../../kern/text/anzeigename-pipe';
import {
  istVonHeute,
  type FuehrerscheinPruefung,
} from '../../services/fuehrerschein-angaben.service';

/**
 * Letzte in der App erfasste Führerscheinprüfung einer Person, mit Erfassen von Hand und – nur am
 * selben Tag – Zurücknehmen. `kompakt` zeigt für die Tabelle Symbolknöpfe statt Text.
 */
@Component({
  selector: 'app-pruef-status',
  imports: [AnzeigenamePipe, DatePipe, MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './pruef-status.html',
  styleUrl: './pruef-status.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.kompakt]': 'kompakt()' },
})
export class PruefStatus {
  readonly pruefung = input<FuehrerscheinPruefung | null>(null);
  /** Name für die Beschriftung der Knöpfe. */
  readonly person = input.required<string>();
  readonly laeuft = input(false);
  readonly gesperrt = input(false);
  readonly kompakt = input(false);
  readonly erfassen = output<void>();
  readonly zuruecknehmen = output<void>();

  readonly heute = computed(() => istVonHeute(this.pruefung()));
}
