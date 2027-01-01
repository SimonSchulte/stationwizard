import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTableModule } from '@angular/material/table';

export interface TeilnehmendenAuswahlZeile {
  id: string;
  /** Nummer auf der Liste; `null`, wenn die Person abgewählt ist. */
  nr: number | null;
  name: string;
  vorname: string;
  gruppen: string;
}

/** Vorschau der Liste in Druckreihenfolge; jede Person lässt sich abwählen. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-teilnehmenden-auswahl',
  imports: [MatCheckboxModule, MatTableModule],
  templateUrl: './teilnehmenden-auswahl.html',
  styleUrl: './teilnehmenden-auswahl.less',
})
export class TeilnehmendenAuswahl {
  readonly zeilen = input.required<readonly TeilnehmendenAuswahlZeile[]>();
  readonly umgeschaltet = output<string>();

  readonly spalten = ['name', 'nr', 'gruppen'];
  readonly nachId = (_: number, zeile: TeilnehmendenAuswahlZeile) => zeile.id;
}
