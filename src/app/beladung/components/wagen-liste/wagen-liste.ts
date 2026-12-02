import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { BeladungWagen } from '../../models/beladung.model';
import { kistenSumme } from '../../services/beladung-bearbeiten';

/** Die Wagen einer Beladung in ihrer Reihenfolge (= Nummer). Rein darstellend, Änderungen als Ausgänge. */
@Component({
  selector: 'app-wagen-liste',
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatTooltipModule],
  templateUrl: './wagen-liste.html',
  styleUrl: './wagen-liste.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WagenListe {
  readonly wagen = input.required<readonly BeladungWagen[]>();
  readonly gewaehlt = input<string | null>(null);
  /** Weitere Wagen sind nicht mehr möglich. */
  readonly voll = input(false);

  readonly wagenGewaehlt = output<string>();
  readonly hinzugefuegt = output<string>();
  readonly verschoben = output<{ id: string; schritt: number }>();
  readonly entfernt = output<string>();

  protected readonly neuerName = signal('');
  protected readonly kistenSumme = kistenSumme;

  protected hinzufuegen(): void {
    const name = this.neuerName().trim();
    if (name === '' || this.voll()) return;
    this.hinzugefuegt.emit(name);
    this.neuerName.set('');
  }
}
