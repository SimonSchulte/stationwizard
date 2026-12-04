import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerInputEvent, MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { provideDeutschesDatum } from '../../../kern/kalender/deutsches-datum';
import { heuteIso, isoZuLokalesDatum, lokalesDatumZuIso } from '../../../kern/kalender/datum';
import { BeladungInhalt } from '../../models/beladung.model';

export interface FahrzeugKurz {
  id: string;
  funkrufname: string;
  kennzeichen: string;
}

export interface ZettelDialogDaten {
  titel: string;
  inhalt: BeladungInhalt;
  /** Fahrzeuge dieser Beladung; ihr Funkrufname und Kennzeichen stehen auf dem LKW-Zettel. */
  fahrzeuge: readonly FahrzeugKurz[];
  /** Vorgewähltes Fahrzeug, etwa aus dem Fahrzeug-Detail. */
  fahrzeugId: string | null;
}

export interface ZettelAuswahl {
  stand: string;
  fahrzeug: FahrzeugKurz | null;
  arten: { lkw: boolean; wagen: boolean; kisten: boolean; faecher: boolean };
  /** `null`: alle Wagen. */
  wagenIds: string[] | null;
}

type Art = 'lkw' | 'wagen' | 'faecher' | 'kisten';

/** Auswahl für „Zettel erstellen“: Stand (Datum), Fahrzeug, Zettelarten und Wagen. */
@Component({
  selector: 'app-zettel-dialog',
  imports: [
    MatButtonModule,
    MatChipsModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  providers: [provideDeutschesDatum()],
  templateUrl: './zettel-dialog.html',
  styleUrl: './zettel-dialog.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ZettelDialog {
  protected readonly daten = inject<ZettelDialogDaten>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<ZettelDialog, ZettelAuswahl | undefined>>(MatDialogRef);

  protected readonly stand = signal(heuteIso());
  protected readonly fahrzeugId = signal<string | null>(
    this.daten.fahrzeugId ??
      (this.daten.fahrzeuge.length === 1 ? this.daten.fahrzeuge[0].id : null),
  );
  protected readonly arten = signal<ReadonlySet<Art>>(
    new Set<Art>(['lkw', 'wagen', 'faecher', 'kisten']),
  );
  protected readonly wagenIds = signal<string[]>([]);

  protected readonly standDatum = computed(() => isoZuLokalesDatum(this.stand()));
  protected readonly wagenWahl = computed(() =>
    this.daten.inhalt.wagen.map((w, i) => ({ id: w.id, text: `${i + 1} ${w.name}` })),
  );
  protected readonly kannDrucken = computed(
    () =>
      this.arten().size > 0 &&
      this.stand() !== '' &&
      (this.daten.inhalt.wagen.length > 0 || this.daten.inhalt.faecher.length > 0),
  );

  protected standGewaehlt(ereignis: MatDatepickerInputEvent<Date>): void {
    if (ereignis.value) this.stand.set(lokalesDatumZuIso(ereignis.value));
  }

  protected artUmschalten(art: Art, an: boolean): void {
    this.arten.update((alt) => {
      const neu = new Set(alt);
      if (an) neu.add(art);
      else neu.delete(art);
      return neu;
    });
  }

  protected bestaetigen(): void {
    if (!this.kannDrucken()) return;
    const arten = this.arten();
    this.dialogRef.close({
      stand: this.stand(),
      fahrzeug: this.daten.fahrzeuge.find((f) => f.id === this.fahrzeugId()) ?? null,
      arten: {
        lkw: arten.has('lkw'),
        wagen: arten.has('wagen'),
        kisten: arten.has('kisten'),
        faecher: arten.has('faecher'),
      },
      wagenIds: this.wagenIds().length > 0 ? this.wagenIds() : null,
    });
  }
}
