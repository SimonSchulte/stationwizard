import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { BELADUNG_GRENZEN, Ladeflaeche } from '../../models/beladung.model';

/** Spalten und Zeilen der Ladefläche. Rein darstellend; die Seite wendet die Änderung an. */
@Component({
  selector: 'app-raster-einrichtung',
  imports: [MatFormFieldModule, MatSelectModule],
  templateUrl: './raster-einrichtung.html',
  styleUrl: './raster-einrichtung.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RasterEinrichtung {
  readonly flaeche = input.required<Ladeflaeche>();
  readonly geaendert = output<Ladeflaeche>();

  protected readonly spaltenWahl = Array.from(
    { length: BELADUNG_GRENZEN.spaltenMax },
    (_, i) => i + 1,
  );
  protected readonly zeilenWahl = Array.from(
    { length: BELADUNG_GRENZEN.zeilenMax },
    (_, i) => i + 1,
  );

  protected spaltenSetzen(spalten: number): void {
    this.geaendert.emit({ ...this.flaeche(), spalten });
  }

  protected zeilenSetzen(zeilen: number): void {
    this.geaendert.emit({ ...this.flaeche(), zeilen });
  }
}
