import { AnzeigenamePipe } from '../../../kern/text/anzeigename-pipe';
import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, map } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { DatePipe } from '@angular/common';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { heuteIso } from '../../../kern/kalender/datum';
import { AngebotKalkulationstabelle } from '../../components/angebot-kalkulationstabelle/angebot-kalkulationstabelle';
import { SchichtEditor } from '../../components/schicht-editor/schicht-editor';
import { Angebot, Schicht } from '../../models/angebot.model';
import {
  angebotAlsHtmlTabelle,
  angebotAlsKlartextTabelle,
} from '../../services/angebot-word-export';
import { AngebotStoreService } from '../../services/angebot-store.service';
import { PreiskatalogStoreService } from '../../services/preiskatalog-store.service';
import { TabellenZwischenablageService } from '../../services/tabellen-zwischenablage';
import { angebotGesamtCent } from '../../services/angebot-kalkulation';
import { centZuEuroEingabe, euroEingabeZuCent, formatEuro } from '../../services/waehrung';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { Ladeanzeige, Meldung, MeldungsDienst } from '../../../kern/zustand/zustand';
import { Leerzustand } from '../../../kern/zustand/leerzustand';
import { Zahlfeld } from '../../../kern/zahlfeld/zahlfeld';

function neueSchicht(): Schicht {
  return { id: crypto.randomUUID(), datum: heuteIso(), von: '08:00', bis: '20:00', positionen: [] };
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-angebot-detail',
  imports: [
    Zahlfeld,
    AnzeigenamePipe,
    Leerzustand,
    Meldung,
    Ladeanzeige,
    Seitenkopf,
    DatePipe,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    AngebotKalkulationstabelle,
    SchichtEditor,
  ],
  templateUrl: './angebot-detail.html',
  styleUrl: './angebot-detail.less',
})
export class AngebotDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialogDienst = inject(DialogDienst);
  private readonly meldungen = inject(MeldungsDienst);
  private readonly zwischenablage = inject(TabellenZwischenablageService);
  readonly store = inject(AngebotStoreService);
  readonly preiskatalogStore = inject(PreiskatalogStoreService);

  protected readonly formatEuro = formatEuro;
  protected readonly gesamtCent = computed(() => {
    const entwurf = this.store.entwurf();
    return entwurf ? angebotGesamtCent(entwurf) : 0;
  });
  readonly centZuEuroEingabe = centZuEuroEingabe;

  private readonly routenId = toSignal(
    this.route.paramMap.pipe(
      map((paramMap) => paramMap.get('id')),
      distinctUntilChanged(),
    ),
    { initialValue: this.route.snapshot.paramMap.get('id') },
  );

  constructor() {
    void this.preiskatalogStore.laden();
    effect(() => {
      const id = this.routenId();
      if (id === 'neu' || id === null) {
        this.store.neuesAngebotBeginnen();
        // Nach dem Anlegen navigiert `speichern()` mit `replaceUrl: true` von
        // 'neu' zur echten Id, ohne die Komponente neu zu erzeugen – dieser
        // Effekt liefe sonst ein zweites Mal und würde das gerade frisch
        // gespeicherte Angebot per unbeobachtetem `angebotLaden()` erneut
        // nachladen, während der Entwurf bereits weiterbearbeitet werden kann.
      } else if (this.store.geladen()?.daten.id !== id) {
        void this.store.angebotLaden(id);
      }
    });
  }

  aktualisieren<K extends keyof Angebot>(feld: K, wert: Angebot[K]): void {
    this.store.entwurfAktualisieren({ [feld]: wert } as Partial<Angebot>);
  }

  schichtHinzufuegen(): void {
    const schichten = this.store.entwurf()?.schichten ?? [];
    this.store.schichtenAktualisieren([...schichten, neueSchicht()]);
  }

  schichtAktualisieren(geaendert: Schicht): void {
    const schichten = this.store.entwurf()?.schichten ?? [];
    this.store.schichtenAktualisieren(
      schichten.map((schicht) => (schicht.id === geaendert.id ? geaendert : schicht)),
    );
  }

  schichtEntfernen(id: string): void {
    const schichten = this.store.entwurf()?.schichten ?? [];
    this.store.schichtenAktualisieren(schichten.filter((schicht) => schicht.id !== id));
  }

  /** Fügt eine Kopie direkt nach dem Original ein – eigene Ids für Schicht und alle Positionen. */
  schichtDuplizieren(schicht: Schicht): void {
    const schichten = this.store.entwurf()?.schichten ?? [];
    const index = schichten.findIndex((s) => s.id === schicht.id);
    if (index === -1) return;
    const kopie: Schicht = {
      ...schicht,
      id: crypto.randomUUID(),
      positionen: schicht.positionen.map((position) => ({ ...position, id: crypto.randomUUID() })),
    };
    const neueListe = [...schichten];
    neueListe.splice(index + 1, 0, kopie);
    this.store.schichtenAktualisieren(neueListe);
  }

  pauschalpreisAktivAktualisieren(aktiv: boolean): void {
    const entwurf = this.store.entwurf();
    this.store.entwurfAktualisieren({
      pauschalpreisAktiv: aktiv,
      pauschalpreisCent: aktiv
        ? (entwurf?.pauschalpreisCent ?? 0)
        : (entwurf?.pauschalpreisCent ?? null),
    });
  }

  pauschalpreisAktualisieren(wert: string): void {
    const cent = euroEingabeZuCent(wert);
    if (cent === null) return;
    this.aktualisieren('pauschalpreisCent', cent);
  }

  materialpauschaleAktivAktualisieren(aktiv: boolean): void {
    const entwurf = this.store.entwurf();
    this.store.entwurfAktualisieren({
      materialpauschaleAktiv: aktiv,
      materialpauschaleCent: aktiv
        ? (entwurf?.materialpauschaleCent ?? 0)
        : (entwurf?.materialpauschaleCent ?? null),
    });
  }

  materialpauschaleAktualisieren(wert: string): void {
    const cent = euroEingabeZuCent(wert);
    if (cent === null) return;
    this.aktualisieren('materialpauschaleCent', cent);
  }

  async speichern(): Promise<void> {
    const warNeu = this.store.istNeu();
    const erfolg = await this.store.speichern();
    if (erfolg) this.meldungen.erfolg('Angebot gespeichert.');
    if (erfolg && warNeu) {
      const id = this.store.entwurf()?.id;
      if (id) await this.router.navigate(['/angebotswesen/angebote', id], { replaceUrl: true });
    }
  }

  async nachKonfliktNeuLaden(): Promise<void> {
    const id = this.store.entwurf()?.id;
    if (!id) return;
    if (
      !(await this.dialogDienst.bestaetigen(
        'Die lokalen Änderungen gehen dabei verloren. Zum Sichern zuerst die Angaben notieren.',
        'Aktuellen Stand laden',
        'Verwerfen und laden',
      ))
    )
      return;
    await this.store.neuLadenNachKonflikt(id);
  }

  async tabelleKopieren(): Promise<void> {
    const entwurf = this.store.entwurf();
    if (!entwurf) return;
    const kopiert = await this.zwischenablage.kopieren(
      angebotAlsHtmlTabelle(entwurf),
      angebotAlsKlartextTabelle(entwurf),
    );
    if (kopiert) this.meldungen.erfolg('Tabelle kopiert – jetzt in Word einfügen.');
  }
}
