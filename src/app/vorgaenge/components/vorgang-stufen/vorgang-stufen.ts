import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { VORGANG_STUFEN } from '../../models/vorgang.model';

/** Die sechs Stufen des Vorgangs als Stepper; rein darstellend. */
@Component({
  selector: 'app-vorgang-stufen',
  imports: [MatIconModule],
  templateUrl: './vorgang-stufen.html',
  styleUrl: './vorgang-stufen.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VorgangStufen {
  /** Zuletzt erreichte Stufe; -1, solange noch keine erreicht ist. */
  readonly stufe = input.required<number>();
  protected readonly STUFEN = VORGANG_STUFEN;
  /** Am Handy ersetzt dieser Satz die sechs Namen unter den Punkten. */
  readonly kurzfassung = computed(() => {
    const erreicht = this.stufe();
    const gesamt = VORGANG_STUFEN.length;
    if (erreicht < 0) return `Noch keine von ${gesamt} Stufen erreicht`;
    return `Stufe ${erreicht + 1} von ${gesamt}: ${VORGANG_STUFEN[erreicht] ?? ''}`;
  });
}
