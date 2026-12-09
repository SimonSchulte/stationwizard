import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige, Meldung } from '../../../kern/zustand/zustand';
import { SystemkonfigurationStoreService } from '../../../systemkonfiguration/services/systemkonfiguration-store.service';
import { Fahrzeugstamm } from '../../models/fahrzeug.model';
import { MeldungsArt, MeldungsQuittung } from '../../models/fahrzeug-meldung.model';
import {
  SchrittId,
  baueCheckliste,
  istAbgeschlossen,
  meldungsStellen,
} from '../../services/fahrzeug-meldung-checkliste';
import { ApiFahrzeugMeldungStorage } from '../../storage/api-fahrzeug-meldung-storage';
import { ApiFahrzeugStorage } from '../../storage/api-fahrzeug-storage';
import { FahrzeugAbrufPuffer } from '../../storage/fahrzeug-abruf-puffer';
import { VersandNichtMoeglichFehler } from '../../storage/km-bericht-storage';

const TEXTE: Readonly<Record<MeldungsArt, { titel: string; icon: string; erfolg: string }>> = {
  abmeldung: {
    titel: 'Fahrzeug abmelden',
    icon: 'do_not_disturb_on',
    erfolg: 'Die Abmeldung ist gemeldet.',
  },
  anmeldung: {
    titel: 'Fahrzeug anmelden',
    icon: 'check_circle',
    erfolg: 'Die Anmeldung ist gemeldet.',
  },
};

/**
 * Checkliste zur An- oder Abmeldung eines Fahrzeugs (Routen `/fahrzeuge/:id/abmelden` und
 * `/fahrzeuge/:id/anmelden`). Die Seite hält nur den Sitzungszustand der Checkliste; was ansteht,
 * leitet `baueCheckliste()` ab, den Versand führt der Worker aus. Nichts davon wird gespeichert,
 * außer dem Vermerk im Änderungsprotokoll des Fahrzeugs, den der Worker beim Versand schreibt.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-fahrzeug-meldung',
  imports: [
    Meldung,
    Ladeanzeige,
    Seitenkopf,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  templateUrl: './fahrzeug-meldung.html',
  styleUrl: './fahrzeug-meldung.less',
})
export class FahrzeugMeldung {
  private readonly route = inject(ActivatedRoute);
  private readonly storage = inject(ApiFahrzeugStorage);
  private readonly meldungStorage = inject(ApiFahrzeugMeldungStorage);
  private readonly puffer = inject(FahrzeugAbrufPuffer);
  private readonly dialog = inject(DialogDienst);
  private readonly konfiguration = inject(SystemkonfigurationStoreService);

  readonly fahrzeugId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly art: MeldungsArt =
    this.route.snapshot.data['art'] === 'anmeldung' ? 'anmeldung' : 'abmeldung';
  readonly text = TEXTE[this.art];

  readonly fahrzeug = signal<Fahrzeugstamm | null>(null);
  readonly ladeLaeuft = signal(true);
  readonly ladeFehler = signal('');

  readonly abgehakt = signal<ReadonlySet<SchrittId>>(new Set());
  readonly kritisch = signal<boolean | null>(null);
  readonly grund = signal('');
  readonly quittung = signal<MeldungsQuittung | null>(null);
  readonly sendet = signal(false);
  readonly sendeFehler = signal('');
  /** Offene Einstellung (keine Adresse, Versandweg fehlt): Hinweis statt Störung. */
  readonly einstellungFehlt = signal('');

  readonly schritte = computed(() =>
    baueCheckliste(this.art, {
      abgehakt: this.abgehakt(),
      versendet: this.quittung() !== null,
      kritisch: this.kritisch(),
    }),
  );
  readonly abgeschlossen = computed(() => istAbgeschlossen(this.schritte()));

  private readonly einstellungen = computed(() => this.konfiguration.gespeicherteEinstellungen());
  readonly stellen = computed(() => {
    const einstellungen = this.einstellungen();
    return einstellungen ? meldungsStellen(einstellungen) : [];
  });
  readonly keineAdresse = computed(
    () => this.einstellungen() !== null && this.stellen().every((s) => s.adressen.length === 0),
  );
  readonly lvdTelefon = computed(() => this.einstellungen()?.meldungLvdTelefon ?? '');
  readonly lvdTelefonLink = computed(() => `tel:${this.lvdTelefon().replace(/[^0-9+]/g, '')}`);

  /** Öffentlich, damit Tests deterministisch auf den Ladevorgang warten können. */
  readonly bereit: Promise<void>;

  constructor() {
    this.bereit = this.laden();
  }

  private async laden(): Promise<void> {
    this.ladeLaeuft.set(true);
    this.ladeFehler.set('');
    try {
      const [ergebnis] = await Promise.all([
        this.storage.ladeFahrzeug(this.fahrzeugId),
        this.konfiguration.laden(),
      ]);
      if (!ergebnis) {
        this.ladeFehler.set('Fahrzeug nicht gefunden.');
        return;
      }
      this.fahrzeug.set(ergebnis.daten);
    } catch (fehler) {
      this.ladeFehler.set(
        fehler instanceof Error ? fehler.message : 'Fahrzeug konnte nicht geladen werden.',
      );
    } finally {
      this.ladeLaeuft.set(false);
    }
  }

  abhaken(id: SchrittId, gesetzt: boolean): void {
    this.abgehakt.update((bisher) => {
      const neu = new Set(bisher);
      if (gesetzt) neu.add(id);
      else neu.delete(id);
      return neu;
    });
  }

  entscheiden(kritisch: boolean): void {
    this.kritisch.set(kritisch);
    // Ein Anruf, der nicht mehr verlangt ist, soll nicht abgehakt stehen bleiben.
    if (!kritisch) this.abhaken('telefon-lvd', false);
  }

  async senden(): Promise<void> {
    const mitAdresse = this.stellen().filter((stelle) => stelle.adressen.length > 0);
    const ohneAdresse = this.stellen().filter((stelle) => stelle.adressen.length === 0);
    const nachricht =
      `Die E-Mail geht an: ${mitAdresse.map((s) => s.name).join(', ')}.` +
      (ohneAdresse.length > 0
        ? ` Ohne hinterlegte Adresse, also ohne Mail: ${ohneAdresse.map((s) => s.name).join(', ')}.`
        : '') +
      ' Eine gesendete Mail lässt sich nicht zurückholen.';
    if (
      !(await this.dialog.bestaetigen(nachricht, `${this.text.titel}: E-Mails senden?`, 'Senden'))
    ) {
      return;
    }

    this.sendet.set(true);
    this.sendeFehler.set('');
    this.einstellungFehlt.set('');
    try {
      this.quittung.set(await this.meldungStorage.sende(this.fahrzeugId, this.art, this.grund()));
      this.puffer.verwerfen();
    } catch (fehler) {
      if (fehler instanceof VersandNichtMoeglichFehler) {
        this.einstellungFehlt.set(fehler.message);
      } else {
        this.sendeFehler.set(
          fehler instanceof Error ? fehler.message : 'Die E-Mails konnten nicht gesendet werden.',
        );
      }
    } finally {
      this.sendet.set(false);
    }
  }
}
