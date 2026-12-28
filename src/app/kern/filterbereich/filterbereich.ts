import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * Filter einer Liste. Auf breiten Bildschirmen stehen sie unverändert in der Werkzeugzeile, am
 * Handy verschwinden sie hinter einem Knopf „Filter“, der die Zahl der gesetzten Filter nennt –
 * sonst füllen sie den ersten Bildschirm, bevor ein Eintrag zu sehen ist.
 */
@Component({
  selector: 'app-filterbereich',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './filterbereich.html',
  styleUrl: './filterbereich.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Filterbereich {
  private static zaehler = 0;

  /** Zahl der gesetzten Filter. */
  readonly aktiv = input(0);
  readonly beschriftung = input('Filter');
  readonly offen = signal(false);
  protected readonly inhaltId = `filterbereich-${Filterbereich.zaehler++}`;
}
