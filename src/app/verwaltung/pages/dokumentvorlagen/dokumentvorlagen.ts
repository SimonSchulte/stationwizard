import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  istDateiVorlageMetadaten,
  type DateiVorlageDienst,
  type DateiVorlageMetadaten,
} from '../../../kern/dateien/datei-vorlage-dienst';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { dateiHerunterladen } from '../../../kern/storage/datei-storage';
import { WorkerClient } from '../../../kern/worker-client';
import { MeldungsDienst } from '../../../kern/zustand/meldungs-dienst';
import { Ladeanzeige, Ladefehler, Meldung } from '../../../kern/zustand/zustand';
import { VorlageKarte } from '../../components/vorlage-karte/vorlage-karte';
import { VORLAGEN_ARTEN, type VorlagenArt } from '../../vorlagen-arten';

type Staende = Readonly<Record<string, DateiVorlageMetadaten>>;

const fehlertext = (fehler: unknown, ersatz: string) =>
  fehler instanceof Error ? fehler.message : ersatz;

/**
 * Alle Word- und PDF-Formulare, die Fachmodule beim Erstellen von Dokumenten füllen, auf einer
 * Seite. Nur Ablage: was ein Formular enthalten muss, steht in `vorlagen-arten.ts`, gefüllt wird
 * es im jeweiligen Fachmodul. Der Stand aller Vorlagen kommt in einem Aufruf.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-dokumentvorlagen',
  imports: [
    Ladeanzeige,
    Ladefehler,
    Meldung,
    Seitenkopf,
    VorlageKarte,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
  ],
  templateUrl: './dokumentvorlagen.html',
  styleUrl: './dokumentvorlagen.less',
})
export class Dokumentvorlagen implements OnInit {
  private readonly injector = inject(Injector);
  private readonly worker = inject(WorkerClient);
  private readonly dialogDienst = inject(DialogDienst);
  private readonly meldungen = inject(MeldungsDienst);

  readonly arten = VORLAGEN_ARTEN;
  readonly staende = signal<Staende | null>(null);
  readonly laedt = signal(false);
  readonly fehler = signal('');
  /** `id` der Vorlage, die gerade gespeichert oder geladen wird; sperrt alle Karten. */
  readonly beschaeftigt = signal<string | null>(null);

  ngOnInit(): void {
    void this.laden();
  }

  async laden(): Promise<void> {
    if (this.laedt()) return;
    this.laedt.set(true);
    this.fehler.set('');
    try {
      const antwort = await this.worker.json<{ vorlagen?: Record<string, unknown> }>(
        '/api/vorlagen',
      );
      const staende: Record<string, DateiVorlageMetadaten> = {};
      for (const art of this.arten) {
        const stand = antwort.vorlagen?.[art.id];
        if (!istDateiVorlageMetadaten(stand)) {
          throw new Error('Der Server hat keine gültigen Angaben zu den Vorlagen geliefert.');
        }
        staende[art.id] = stand;
        this.dienst(art).standUebernehmen(stand);
      }
      this.staende.set(staende);
    } catch (fehler) {
      this.staende.set(null);
      this.fehler.set(fehlertext(fehler, 'Die Vorlagen konnten nicht geladen werden.'));
    } finally {
      this.laedt.set(false);
    }
  }

  /** Prüft die gewählte Datei, fragt vor dem Ersetzen nach und speichert sie. */
  async hochladen(art: VorlagenArt, datei: File): Promise<void> {
    const bisher = this.staende()?.[art.id];
    if (!bisher || this.beschaeftigt()) return;
    this.beschaeftigt.set(art.id);
    try {
      if (!datei.name.toLowerCase().endsWith(`.${art.format}`)) {
        this.meldungen.fehler(`${art.titel}: Nur .${art.format}-Dateien werden angenommen.`);
        return;
      }
      const problem = await art.pruefen?.(await datei.arrayBuffer());
      if (problem) {
        this.meldungen.fehler(`${art.titel}: ${problem}`);
        return;
      }
      if (
        bisher.vorhanden &&
        !(await this.dialogDienst.bestaetigen(
          `„${bisher.dateiname}“ wird durch „${datei.name}“ ersetzt. Bereits erstellte Dokumente bleiben davon unberührt.`,
          `Vorlage „${art.titel}“ ersetzen`,
          'Ersetzen',
        ))
      ) {
        return;
      }
      const stand = await this.dienst(art).hochladen(datei);
      this.staende.update((staende) => staende && { ...staende, [art.id]: stand });
      this.meldungen.erfolg(`Die Vorlage „${art.titel}“ wurde gespeichert.`);
    } catch (fehler) {
      this.meldungen.fehler(fehlertext(fehler, 'Die Vorlage konnte nicht gespeichert werden.'));
    } finally {
      this.beschaeftigt.set(null);
    }
  }

  async herunterladen(art: VorlagenArt): Promise<void> {
    if (this.beschaeftigt()) return;
    this.beschaeftigt.set(art.id);
    try {
      const dienst = this.dienst(art);
      dateiHerunterladen(
        await dienst.datenLaden(),
        this.staende()?.[art.id]?.dateiname ?? `${art.id}-vorlage.${art.format}`,
        dienst.medientyp,
      );
    } catch (fehler) {
      this.meldungen.fehler(fehlertext(fehler, 'Die Vorlage konnte nicht heruntergeladen werden.'));
    } finally {
      this.beschaeftigt.set(null);
    }
  }

  private dienst(art: VorlagenArt): DateiVorlageDienst {
    return this.injector.get(art.dienst);
  }
}
