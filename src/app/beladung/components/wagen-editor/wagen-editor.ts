import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Kiste } from '../../../einsatz/models/stammdaten.model';
import {
  BELADUNG_GRENZEN,
  BeladungPlatz,
  BeladungWagen,
  Ladeflaeche,
} from '../../models/beladung.model';
import { platzText } from '../../services/beladung-platz';

type Kistenwahl = Pick<Kiste, 'id' | 'name'>;

/**
 * Ein Wagen: Name, Untertitel, Platz im LKW und seine Kisten. Rein darstellend; jede Änderung ist ein
 * Ausgang, den die Seite über die reinen Funktionen aus `beladung-bearbeiten.ts` anwendet.
 */
@Component({
  selector: 'app-wagen-editor',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
  ],
  templateUrl: './wagen-editor.html',
  styleUrl: './wagen-editor.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WagenEditor {
  readonly wagen = input.required<BeladungWagen>();
  readonly nummer = input.required<number>();
  readonly flaeche = input.required<Ladeflaeche>();
  /** Alle Kisten der Stammdaten, aus denen der Wagen gefüllt wird. */
  readonly kisten = input.required<readonly Kistenwahl[]>();

  readonly textGeaendert = output<{ name?: string; untertitel?: string }>();
  readonly platzGeaendert = output<BeladungPlatz | null>();
  readonly kisteHinzugefuegt = output<string>();
  readonly anzahlGeaendert = output<{ kisteId: string; anzahl: number }>();
  readonly kisteEntfernt = output<string>();

  protected readonly grenzen = BELADUNG_GRENZEN;
  protected readonly kistenName = computed(() => new Map(this.kisten().map((k) => [k.id, k.name])));
  /** Kisten, die auf diesem Wagen noch fehlen. */
  protected readonly verfuegbar = computed(() => {
    const belegt = new Set(this.wagen().kisten.map((z) => z.kisteId));
    return this.kisten().filter((k) => !belegt.has(k.id));
  });
  protected readonly platzBeschreibung = computed(
    () => platzText(this.wagen().platz, this.flaeche()) ?? 'ohne Platz im LKW',
  );
  protected readonly zeilenWahl = computed(() => zahlen(this.flaeche().zeilen));
  protected readonly spaltenWahl = computed(() => zahlen(this.flaeche().spalten));
  protected readonly laengeWahl = computed(() => {
    const platz = this.wagen().platz;
    return platz ? zahlen(this.flaeche().zeilen - platz.zeile + 1) : [];
  });
  protected readonly breiteWahl = computed(() => {
    const platz = this.wagen().platz;
    return platz ? zahlen(this.flaeche().spalten - platz.spalte + 1) : [];
  });

  protected platzFeld(feld: keyof BeladungPlatz, wert: number): void {
    const platz = this.wagen().platz;
    if (platz) this.platzGeaendert.emit({ ...platz, [feld]: wert });
  }

  protected platzWaehlen(zeile: number): void {
    this.platzGeaendert.emit(zeile === 0 ? null : { zeile, spalte: 1, laenge: 1, breite: 1 });
  }

  protected anzahlSetzen(kisteId: string, ereignis: Event): void {
    const eingabe = ereignis.target as HTMLInputElement;
    const anzahl = Number(eingabe.value);
    if (Number.isInteger(anzahl) && anzahl >= 1 && anzahl <= BELADUNG_GRENZEN.anzahlMax) {
      this.anzahlGeaendert.emit({ kisteId, anzahl });
    } else {
      // Ungültige Eingabe: das Feld zeigt wieder den gespeicherten Wert.
      const zeile = this.wagen().kisten.find((k) => k.kisteId === kisteId);
      eingabe.value = String(zeile?.anzahl ?? 1);
    }
  }
}

function zahlen(bis: number): number[] {
  return Array.from({ length: Math.max(0, bis) }, (_, i) => i + 1);
}
