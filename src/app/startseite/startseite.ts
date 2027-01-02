import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import type { HiorgEintrag } from '../ausbildung/models/hiorg-kalender.model';
import { monatKurz } from '../ausbildung/services/datum-anzeige';
import { AufgabenStoreService } from '../kern/aufgaben/aufgaben-store.service';
import { Benutzerkontext } from '../kern/benutzerkontext';
import { Datumsblock } from '../kern/datumsblock/datumsblock';
import { heuteIso, wochentag } from '../kern/kalender/datum';
import { Zaehlmarke } from '../kern/zaehlmarke/zaehlmarke';
import { PostfachZaehler } from '../vorgaenge/services/postfach-zaehler';
import { NaechsteDienste } from './naechste-dienste.service';

interface Kachel {
  titel: string;
  icon: string;
  ziel: string;
  parameter?: Record<string, string>;
  /** Kurze Erklärung unter dem Titel. */
  text: string;
}

const SCHNELLAKTIONEN: readonly Kachel[] = [
  {
    titel: 'Kilometer erfassen',
    icon: 'speed',
    ziel: '/fahrzeuge/liste',
    parameter: { zweck: 'kilometer' },
    text: 'Fahrzeug wählen, Stand eintragen',
  },
  {
    titel: 'Fahrzeug prüfen',
    icon: 'fact_check',
    ziel: '/material',
    text: 'Rucksack oder Koffer durchgehen',
  },
  {
    titel: 'Schaden melden',
    icon: 'build',
    ziel: '/fahrzeuge/liste',
    parameter: { zweck: 'schaden' },
    text: 'Fahrzeug wählen, Meldung ausfüllen',
  },
  {
    titel: 'Führerscheine kontrollieren',
    icon: 'drive_eta',
    ziel: '/personal/fuehrerscheine',
    text: 'Liste erzeugen, Karte per Kamera finden',
  },
];

const BEREICHE: readonly Kachel[] = [
  {
    titel: 'Kalender',
    icon: 'calendar_month',
    ziel: '/kalender',
    text: 'Dienste, Ausbildung und KatS-Plan',
  },
  {
    titel: 'Einsatzplanung',
    icon: 'groups',
    ziel: '/einsatzplanung',
    text: 'Posten besetzen, Aufbau packen',
  },
  {
    titel: 'Personal',
    icon: 'badge',
    ziel: '/personal',
    text: 'Kontakte, Qualifikationen, Ehrungen',
  },
  {
    titel: 'Fahrzeuge',
    icon: 'local_shipping',
    ziel: '/fahrzeuge',
    text: 'Termine, Kilometer, Vorgänge',
  },
  {
    titel: 'Materialverwaltung',
    icon: 'inventory_2',
    ziel: '/material',
    text: 'Behälter, Checks und Berichte',
  },
  {
    titel: 'Angebotswesen',
    icon: 'request_quote',
    ziel: '/angebotswesen',
    text: 'Angebote und Preiskatalog',
  },
  {
    titel: 'Verwaltung',
    icon: 'admin_panel_settings',
    ziel: '/verwaltung',
    text: 'Vorlagen, Importe, Einstellungen',
  },
  {
    titel: 'Anleitung',
    icon: 'menu_book',
    ziel: '/hilfe',
    text: 'Alle Funktionen erklärt',
  },
];

/**
 * Startseite: zuerst, was unterwegs gebraucht wird (Erfassen, Prüfen, Melden), dann was wartet
 * (Aufgaben, Postfach), die nächsten Dienste und zuletzt alle Bereiche.
 *
 * Aufgaben und Postfach zählt bereits die Anwendungshülle; hier entsteht dafür kein eigener Abruf.
 */
@Component({
  selector: 'app-startseite',
  imports: [Datumsblock, MatIconModule, RouterLink, Zaehlmarke],
  templateUrl: './startseite.html',
  styleUrl: './startseite.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Startseite {
  protected readonly benutzer = inject(Benutzerkontext);
  private readonly aufgaben = inject(AufgabenStoreService);
  protected readonly postfach = inject(PostfachZaehler);
  protected readonly dienste = inject(NaechsteDienste);

  protected readonly SCHNELLAKTIONEN = SCHNELLAKTIONEN;
  protected readonly BEREICHE = BEREICHE;

  /** Offene Aufgaben je Quelle, damit eine Zeile genügt; das Ziel ist die Aufgabenübersicht. */
  readonly aufgabenGruppen = computed(() => {
    const bezeichnungen = this.aufgaben.bezeichnungen();
    const anzahlen = new Map<string, number>();
    for (const aufgabe of this.aufgaben.aufgaben()) {
      anzahlen.set(aufgabe.quelle, (anzahlen.get(aufgabe.quelle) ?? 0) + 1);
    }
    return [...anzahlen].map(([quelle, anzahl]) => ({
      quelle,
      anzahl,
      bezeichnung: bezeichnungen[quelle] ?? quelle,
    }));
  });
  readonly aufgabenUnvollstaendig = this.aufgaben.hatFehler;
  readonly nichtsOffen = computed(
    () => this.aufgabenGruppen().length === 0 && this.postfach.offen() === 0,
  );

  constructor() {
    void this.dienste.laden();
  }

  protected readonly heute = heuteIso();
  protected readonly monatKurz = monatKurz;
  protected readonly wochentag = wochentag;
  protected tagZahl(datum: string): string {
    return String(Number(datum.slice(8, 10)));
  }

  protected zeitText(eintrag: HiorgEintrag): string {
    if (eintrag.beginnZeit === '') return '';
    return eintrag.endeZeit === '' || eintrag.ende !== eintrag.beginn
      ? `ab ${eintrag.beginnZeit} Uhr`
      : `${eintrag.beginnZeit}–${eintrag.endeZeit} Uhr`;
  }
}
