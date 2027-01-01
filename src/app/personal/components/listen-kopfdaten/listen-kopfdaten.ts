import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { MatDatepickerModule, type MatDatepickerInputEvent } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { isoZuLokalesDatum, lokalesDatumZuIso } from '../../../kern/kalender/datum';
import { provideDeutschesDatum } from '../../../kern/kalender/deutsches-datum';
import type { ListenKopf } from '../../services/teilnehmendenliste';

/** Eingaben des Kopfblocks; anders als im fertigen Dokument ist `datum` hier `JJJJ-MM-TT`. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-listen-kopfdaten',
  imports: [MatDatepickerModule, MatFormFieldModule, MatInputModule],
  providers: [provideDeutschesDatum()],
  templateUrl: './listen-kopfdaten.html',
  styleUrl: './listen-kopfdaten.less',
})
export class ListenKopfdaten {
  readonly kopf = model.required<ListenKopf>();

  /** Längere Texte brächen im Kopfblock mehrfach um und verdrängten Zeilen der Liste. */
  readonly maxLaenge = 100;
  readonly maxLaengeZeit = 30;
  readonly textfelder = [
    { schluessel: 'veranstaltung', titel: 'Veranstaltung' },
    { schluessel: 'thema', titel: 'Inhalt/Thema' },
    { schluessel: 'ort', titel: 'Veranstaltungsort' },
    { schluessel: 'leitung', titel: 'Leitung' },
  ] as const;
  readonly alsDatum = isoZuLokalesDatum;

  setzen(schluessel: keyof ListenKopf, ereignis: Event): void {
    const wert = (ereignis.target as HTMLInputElement).value;
    this.kopf.update((kopf) => ({ ...kopf, [schluessel]: wert }));
  }

  datumSetzen(ereignis: MatDatepickerInputEvent<Date>): void {
    const datum = ereignis.value ? lokalesDatumZuIso(ereignis.value) : '';
    this.kopf.update((kopf) => ({ ...kopf, datum }));
  }
}
