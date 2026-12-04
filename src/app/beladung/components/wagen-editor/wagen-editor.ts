import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Artikel, Kiste } from '../../../einsatz/models/stammdaten.model';
import {
  BELADUNG_GRENZEN,
  BeladungFach,
  BeladungPlatz,
  BeladungWagen,
  Ladeflaeche,
} from '../../models/beladung.model';
import { platzText } from '../../services/beladung-platz';
import { MaterialAenderung } from '../../services/beladung-bearbeiten';

type Kistenwahl = Pick<Kiste, 'id' | 'name'>;
type Artikelwahl = Pick<Artikel, 'id' | 'name' | 'einheit'>;

/** Höchstens so viele Treffer zeigt die Artikelsuche. */
const MAX_TREFFER = 30;

/**
 * Ein Wagen: Name, Untertitel, Platz im LKW und seine Kisten. Rein darstellend; jede Änderung ist ein
 * Ausgang, den die Seite über die reinen Funktionen aus `beladung-bearbeiten.ts` anwendet.
 */
@Component({
  selector: 'app-wagen-editor',
  imports: [
    MatAutocompleteModule,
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
  readonly wagen = input.required<BeladungFach>();
  /** Ein Fach hat keinen Platz im Raster; der Block „Platz im LKW“ entfällt. */
  readonly art = input<'wagen' | 'fach'>('wagen');
  readonly nummer = input.required<number>();
  readonly flaeche = input.required<Ladeflaeche>();
  /** Alle Kisten der Stammdaten, aus denen der Wagen gefüllt wird. */
  readonly kisten = input.required<readonly Kistenwahl[]>();
  /** Artikelkatalog, aus dem loses Material gewählt wird. */
  readonly artikel = input<readonly Artikelwahl[]>([]);

  readonly textGeaendert = output<{ name?: string; untertitel?: string }>();
  readonly platzGeaendert = output<BeladungPlatz | null>();
  readonly kisteHinzugefuegt = output<string>();
  readonly anzahlGeaendert = output<{ kisteId: string; anzahl: number }>();
  readonly kisteEntfernt = output<string>();
  readonly materialArtikelHinzugefuegt = output<string>();
  readonly materialFreiHinzugefuegt = output<string>();
  readonly materialGeaendert = output<{ id: string } & MaterialAenderung>();
  readonly materialEntfernt = output<string>();

  protected readonly grenzen = BELADUNG_GRENZEN;
  protected readonly artikelSuche = signal('');
  protected readonly freierName = signal('');
  protected readonly artikelName = computed(
    () => new Map(this.artikel().map((a) => [a.id, a] as const)),
  );
  /** Treffer der Artikelsuche; Artikel, die schon auf dem Wagen liegen, bleiben drin (die Menge steigt). */
  protected readonly artikelTreffer = computed(() => {
    const suche = this.artikelSuche().trim().toLocaleLowerCase('de');
    const liste =
      suche === ''
        ? this.artikel()
        : this.artikel().filter((a) => a.name.toLocaleLowerCase('de').includes(suche));
    return liste.slice(0, MAX_TREFFER);
  });
  protected readonly kistenName = computed(() => new Map(this.kisten().map((k) => [k.id, k.name])));
  /** Kisten, die auf diesem Wagen noch fehlen. */
  protected readonly verfuegbar = computed(() => {
    const belegt = new Set(this.wagen().kisten.map((z) => z.kisteId));
    return this.kisten().filter((k) => !belegt.has(k.id));
  });
  protected readonly istFach = computed(() => this.art() === 'fach');
  protected readonly platz = computed<BeladungPlatz | null>(() => {
    const einheit = this.wagen();
    return 'platz' in einheit ? (einheit as BeladungWagen).platz : null;
  });
  protected readonly platzBeschreibung = computed(
    () => platzText(this.platz(), this.flaeche()) ?? 'ohne Platz im LKW',
  );
  protected readonly zeilenWahl = computed(() => zahlen(this.flaeche().zeilen));
  protected readonly spaltenWahl = computed(() => zahlen(this.flaeche().spalten));
  protected readonly laengeWahl = computed(() => {
    const platz = this.platz();
    return platz ? zahlen(this.flaeche().zeilen - platz.zeile + 1) : [];
  });
  protected readonly breiteWahl = computed(() => {
    const platz = this.platz();
    return platz ? zahlen(this.flaeche().spalten - platz.spalte + 1) : [];
  });

  protected artikelGewaehlt(artikelId: string): void {
    this.materialArtikelHinzugefuegt.emit(artikelId);
    this.artikelSuche.set('');
  }

  protected freiHinzufuegen(): void {
    const name = this.freierName().trim();
    if (name === '' || this.wagen().material.length >= BELADUNG_GRENZEN.materialJeWagen) return;
    this.materialFreiHinzugefuegt.emit(name);
    this.freierName.set('');
  }

  protected mengeSetzen(id: string, alt: number, ereignis: Event): void {
    const eingabe = ereignis.target as HTMLInputElement;
    const menge = Number(eingabe.value.replace(',', '.'));
    if (Number.isFinite(menge) && menge > 0 && menge <= 1_000_000) {
      this.materialGeaendert.emit({ id, menge });
    } else {
      // Ungültige Eingabe: das Feld zeigt wieder den gespeicherten Wert.
      eingabe.value = String(alt);
    }
  }

  protected platzFeld(feld: keyof BeladungPlatz, wert: number): void {
    const platz = this.platz();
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
