import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTabsModule } from '@angular/material/tabs';
import { BenutzerverwaltungStoreService } from '../../../benutzerverwaltung/services/benutzerverwaltung-store.service';
import {
  Einstellungen,
  VORGANG_ROLLEN,
  ORGANISATION_ROLLEN,
} from '../../models/systemkonfiguration.model';
import { SystemkonfigurationStoreService } from '../../services/systemkonfiguration-store.service';
import { dateiHerunterladen } from '../../../kern/storage/datei-storage';
import {
  baueKontakte,
  kontakteAlsCsv,
  kontakteAlsVcard,
} from '../../../vorgaenge/services/postfach-kontakte';
import { PostfachStoreService } from '../../../vorgaenge/services/postfach-store.service';
import { MeldungsDienst } from '../../../kern/zustand/meldungs-dienst';
import { KontakteKarte } from '../../components/kontakte-karte/kontakte-karte';
import { MailKarte } from '../../components/mail-karte/mail-karte';
import { MAIL_ARTEN, type MailArt } from '../../mail-arten';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige, Ladefehler, Meldung } from '../../../kern/zustand/zustand';
import type { HilfeZiel } from '../../../kern/hilfe/hilfe-ziel';

/** In der Reihenfolge der Reiter. */
const HILFE_JE_REITER: readonly HilfeZiel[] = [
  'systemkonfiguration/email',
  'systemkonfiguration/kilometer',
  'systemkonfiguration/organisation',
  'systemkonfiguration/vorgaenge',
];

/**
 * Systemkonfiguration: einziger Ort, an dem Betriebseinstellungen gesetzt
 * werden, aufgeteilt in einen Reiter je Themenbereich. Alles zum Mailversand
 * (Empfänger, Betreff, Versandweg) steht im Reiter „E-Mail“, eine Karte je Eintrag in
 * `mail-arten.ts`. Vorschau und Versand des Kilometerstandsberichts
 * stehen unter `/fahrzeuge/kilometer` (`KilometerUebersicht`).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-systemkonfiguration',
  imports: [
    KontakteKarte,
    MailKarte,
    Meldung,
    Ladeanzeige,
    Ladefehler,
    Seitenkopf,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatTabsModule,
  ],
  templateUrl: './systemkonfiguration.html',
  styleUrl: './systemkonfiguration.less',
})
export class Systemkonfiguration implements OnInit {
  protected readonly reiterIndex = signal(0);
  /** Die Hilfe öffnet beim Abschnitt des sichtbaren Reiters. */
  protected readonly hilfeZiel = computed(
    () => HILFE_JE_REITER[this.reiterIndex()] ?? HILFE_JE_REITER[0],
  );

  private readonly store = inject(SystemkonfigurationStoreService);
  private readonly benutzerStore = inject(BenutzerverwaltungStoreService);
  private readonly postfach = inject(PostfachStoreService);
  private readonly meldungen = inject(MeldungsDienst);

  /** Versandwege, die am Worker eingerichtet sind. */
  readonly eingerichteteWege = computed(() => this.store.verfuegbareWege().map((e) => e.weg));

  readonly mailArten = MAIL_ARTEN;
  readonly gespeicherteEinstellungen = this.store.gespeicherteEinstellungen;
  readonly entwurf = this.store.entwurf;
  readonly laedt = this.store.laedt;
  readonly ladeFehler = this.store.ladeFehler;
  readonly speichert = this.store.speichert;
  readonly speicherFehler = this.store.speicherFehler;
  readonly gespeichert = this.store.gespeichert;
  readonly ungespeichert = this.store.ungespeichert;

  /**
   * Reine Einblendregeln: gesperrt wird serverseitig. Die Rolle steht erst
   * fest, wenn die Benutzerliste geladen ist – vorher gilt "nicht erlaubt",
   * damit die Felder nicht kurz bedienbar wirken.
   */
  readonly darfOrganisationAendern = computed(() =>
    ORGANISATION_ROLLEN.includes(this.benutzerStore.eigeneRolle() ?? ''),
  );

  /** Reine Einblendregel wie oben; gesperrt wird serverseitig. */
  readonly darfVorgangAendern = computed(() =>
    VORGANG_ROLLEN.includes(this.benutzerStore.eigeneRolle() ?? ''),
  );

  darfMailAendern(art: MailArt): boolean {
    return !art.rollen || art.rollen.erlaubt.includes(this.benutzerStore.eigeneRolle() ?? '');
  }

  mailAendern(aenderung: Partial<Einstellungen>): void {
    this.store.entwurfAendern(aenderung);
  }

  ngOnInit(): void {
    this.laden();
    void this.benutzerStore.listeLaden();
    void this.postfach.adressenLaden();
  }

  laden(): void {
    void this.store.laden();
  }

  /** Erst anbietbar, wenn die Adressen geladen sind. */
  readonly kontakteBereit = computed(() => this.postfach.adressen() !== null);

  /** Alle Postfachadressen als Kontakte zum Import in Outlook & Co. */
  kontakteHerunterladen(format: 'csv' | 'vcf'): void {
    const adressen = this.postfach.adressen();
    if (!adressen) {
      this.meldungen.warnung('Die Adressen sind noch nicht geladen.');
      return;
    }
    const kontakte = baueKontakte(adressen);
    if (format === 'csv') {
      dateiHerunterladen(
        kontakteAlsCsv(kontakte),
        'postfach-kontakte.csv',
        'text/csv;charset=utf-8',
      );
    } else {
      dateiHerunterladen(
        kontakteAlsVcard(kontakte),
        'postfach-kontakte.vcf',
        'text/vcard;charset=utf-8',
      );
    }
  }

  organisationAendern(
    feld:
      | 'organisationLandesverband'
      | 'organisationRegionalverband'
      | 'organisationOrtsverein'
      | 'aushangVerantwortlicher',
    wert: string,
  ): void {
    this.store.entwurfAendern({ [feld]: wert });
  }

  vorgangAendern(feld: 'vorgangEinheit', wert: string): void {
    this.store.entwurfAendern({ [feld]: wert });
  }

  ampelGelbAendern(wert: number): void {
    this.store.entwurfAendern({ kmAmpelSchwellenwertGelbMonate: wert });
  }

  ampelRotAendern(wert: number): void {
    this.store.entwurfAendern({ kmAmpelSchwellenwertRotMonate: wert });
  }

  speichern(): void {
    void this.store.speichern();
  }

  verwerfen(): void {
    this.store.entwurfVerwerfen();
  }
}
