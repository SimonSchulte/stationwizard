import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import { MatAutocompleteModule, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { BEHOERDE_MAX_LAENGE } from '../../services/fuehrerschein-angaben.service';

/**
 * Freitextfeld für die ausstellende Behörde mit Vorschlägen aus bereits erfassten Werten. Rein
 * darstellend: `geaendert` meldet jede Eingabe, `fertig` das Ende der Eingabe (dann speichert die
 * Seite).
 */
@Component({
  selector: 'app-behoerde-feld',
  imports: [MatAutocompleteModule, MatFormFieldModule, MatInputModule],
  templateUrl: './behoerde-feld.html',
  styleUrl: './behoerde-feld.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BehoerdeFeld {
  readonly wert = input.required<string>();
  /** Name der Person, für Vorlesehilfen. */
  readonly person = input.required<string>();
  readonly vorschlaege = input<readonly string[]>([]);
  readonly gesperrt = input(false);
  readonly geaendert = output<string>();
  readonly fertig = output<void>();

  readonly maxLaenge = BEHOERDE_MAX_LAENGE;
  private readonly eingabe = viewChild.required<ElementRef<HTMLInputElement>>('eingabe');
  private readonly ausloeser = viewChild.required(MatAutocompleteTrigger);

  readonly passende = computed(() => {
    const text = this.wert().trim().toLocaleLowerCase('de');
    return this.vorschlaege().filter((vorschlag) => {
      const vergleich = vorschlag.toLocaleLowerCase('de');
      return vergleich !== text && vergleich.includes(text);
    });
  });

  /**
   * Ein Tipp auf einen Vorschlag nimmt dem Feld zuerst den Fokus. Solange die Liste offen ist,
   * gilt die Eingabe deshalb noch nicht als beendet, sonst würde der angefangene Text gespeichert.
   */
  verlassen(): void {
    if (!this.ausloeser().panelOpen) this.fertig.emit();
  }

  listeGeschlossen(): void {
    const feld = this.eingabe().nativeElement;
    if (feld.ownerDocument.activeElement !== feld) this.fertig.emit();
  }
}
