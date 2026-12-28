import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Leerzustand } from './leerzustand';

/**
 * Steht anstelle einer Liste, die nicht geladen werden konnte. Ein Ladefehler darf nie wie „keine
 * Daten“ aussehen, sonst wird Vorhandenes doppelt angelegt oder eine offene Aufgabe übersehen.
 * Den Grund nennt weiterhin die Meldung (`<app-meldung art="fehler">`); die verschwindet nach
 * einigen Sekunden, dieser Zustand bleibt.
 */
@Component({
  selector: 'app-ladefehler',
  imports: [Leerzustand, MatButtonModule],
  template: `
    <app-leerzustand icon="cloud_off" titel="Laden fehlgeschlagen" [kompakt]="kompakt()">
      Vorhandene Einträge werden gerade nicht angezeigt.
      <button leerAktion matButton="outlined" type="button" (click)="erneut.emit()">
        Erneut versuchen
      </button>
    </app-leerzustand>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ladefehler {
  readonly kompakt = input(false, { transform: booleanAttribute });
  readonly erneut = output<void>();
}
