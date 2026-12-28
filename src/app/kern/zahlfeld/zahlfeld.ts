import { Directive, ElementRef, inject, input } from '@angular/core';
import { MeldungsDienst } from '../zustand/meldungs-dienst';
import { leseDezimalzahl, leseGanzzahl } from './zahl-lesen';

/**
 * Zahlenfeld mit deutscher Schreibweise: `<input matInput appZahlfeld>` für ganze Zahlen,
 * `appZahlfeld="dezimal"` für Nachkommastellen, `appZahlfeld="betrag"` für Geld.
 *
 * Ersetzt `type="number"`: Chromium verschluckt dort das Komma ohne Fehlermeldung (aus „12,50“
 * wird 1250). Gelesen wird der Text mit `leseGanzzahl()`, `leseDezimalzahl()` beziehungsweise
 * `euroEingabeZuCent()`. Beim Verlassen stellt das Feld nach einer unlesbaren Eingabe den Wert von
 * vorher wieder her und sagt das, damit nie etwas anderes dasteht als gespeichert ist.
 */
@Directive({
  selector: 'input[appZahlfeld]',
  host: {
    type: 'text',
    autocomplete: 'off',
    '[attr.inputmode]': "appZahlfeld() === '' ? 'numeric' : 'decimal'",
    '(focus)': 'merken()',
    '(change)': 'pruefen()',
  },
})
export class Zahlfeld {
  readonly appZahlfeld = input<'' | 'dezimal' | 'betrag'>('');

  private readonly feld = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly meldungen = inject(MeldungsDienst);
  private vorher = '';

  protected merken(): void {
    this.vorher = this.feld.value;
  }

  protected pruefen(): void {
    const text = this.feld.value;
    if (text.trim() === '' || this.lesbar(text)) {
      this.vorher = text;
      return;
    }
    this.feld.value = this.vorher;
    // Felder, die schon beim Tippen übernehmen, bekommen den alten Wert ebenfalls zurück.
    this.feld.dispatchEvent(new Event('input', { bubbles: true }));
    this.meldungen.warnung(
      `„${text}“ ist hier keine gültige Zahl. Das Feld steht wieder auf dem vorherigen Wert.`,
    );
  }

  private lesbar(text: string): boolean {
    if (this.appZahlfeld() === 'dezimal') return leseDezimalzahl(text) !== null;
    // Bei Geld ist „1.250“ eindeutig, weil es höchstens zwei Nachkommastellen gibt.
    if (this.appZahlfeld() === 'betrag') {
      return leseGanzzahl(text) !== null || leseDezimalzahl(text) !== null;
    }
    return leseGanzzahl(text) !== null;
  }
}
