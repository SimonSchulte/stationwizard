import { toSignal } from '@angular/core/rxjs-interop';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { StammdatenStoreService } from '../../../einsatz/services/stammdaten-store.service';
import { FahrzeugStoreService } from '../../../fahrzeuge/services/fahrzeug-store.service';
import { DialogDienst } from '../../../kern/dialog/dialog-dienst';
import { Seitenkopf } from '../../../kern/seitenkopf/seitenkopf';
import { VerlassenSchutz } from '../../../kern/verlassen-schutz';
import { Ladeanzeige } from '../../../kern/zustand/ladeanzeige';
import { Leerzustand } from '../../../kern/zustand/leerzustand';
import { Meldung } from '../../../kern/zustand/meldung';
import { MeldungsDienst } from '../../../kern/zustand/meldungs-dienst';
import { LadeflaechenPlan } from '../../components/ladeflaechen-plan/ladeflaechen-plan';
import { RasterEinrichtung } from '../../components/raster-einrichtung/raster-einrichtung';
import { WagenEditor } from '../../components/wagen-editor/wagen-editor';
import { WagenListe } from '../../components/wagen-liste/wagen-liste';
import { BELADUNG_GRENZEN, BeladungPlatz, Ladeflaeche } from '../../models/beladung.model';
import {
  fachAendern,
  fachEntfernen,
  fachHinzufuegen,
  fachVerschieben,
  flaecheSetzen,
  kisteAnzahlSetzen,
  kisteEntfernen,
  kisteHinzufuegen,
  materialAendern,
  materialArtikelHinzufuegen,
  materialEntfernen,
  materialFreiHinzufuegen,
  type MaterialAenderung,
  pruefePlatzierung,
  wagenAufPlatz,
  wagenAendern,
  wagenEntfernen,
  wagenHinzufuegen,
  wagenPlatzSetzen,
  wagenVerschieben,
} from '../../services/beladung-bearbeiten';
import { BeladungStoreService } from '../../services/beladung-store.service';
import { BeladungZettelDienst } from '../../services/beladung-zettel-dienst';

/**
 * Beladungs-Editor: Name (Fahrzeugtyp), Fahrzeuge, Ladefläche, Wagen und deren Kisten. Die Seite hält nur
 * die Auswahl des Wagens; der Arbeitsstand liegt im `BeladungStoreService`, jede Änderung ist eine reine
 * Funktion aus `beladung-bearbeiten.ts`. Ein Speichern ist ein Schreibvorgang. Die Zettel entstehen aus
 * dem gespeicherten Stand und werden nie gespeichert.
 */
@Component({
  selector: 'app-beladung-editor',
  imports: [
    LadeflaechenPlan,
    Ladeanzeige,
    Leerzustand,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatSelectModule,
    MatTooltipModule,
    Meldung,
    RasterEinrichtung,
    Seitenkopf,
    WagenEditor,
    WagenListe,
  ],
  templateUrl: './beladung-editor.html',
  styleUrl: './beladung-editor.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeladungEditor {
  protected readonly store = inject(BeladungStoreService);
  protected readonly stammdaten = inject(StammdatenStoreService);
  protected readonly fahrzeugStore = inject(FahrzeugStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(DialogDienst);
  private readonly meldungen = inject(MeldungsDienst);
  private readonly zettel = inject(BeladungZettelDienst);

  private readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id'))), {
    initialValue: this.route.snapshot.paramMap.get('id'),
  });

  protected readonly grenzen = BELADUNG_GRENZEN;
  protected readonly gewaehltId = signal<string | null>(null);
  protected readonly gewaehltFachId = signal<string | null>(null);

  protected readonly kopfTitel = computed(
    () =>
      this.store.entwurf()?.titel.trim() || (this.store.istNeu() ? 'Neue Beladung' : 'Beladung'),
  );
  /** Gewählter Wagen; ohne (oder bei verschwundener) Wahl der erste. */
  protected readonly aktiverWagen = computed(() => {
    const inhalt = this.store.inhalt();
    if (!inhalt) return null;
    const index = Math.max(
      0,
      inhalt.wagen.findIndex((w) => w.id === this.gewaehltId()),
    );
    const wagen = inhalt.wagen[index];
    return wagen ? { wagen, nummer: index + 1 } : null;
  });
  /** Gewähltes Fach; ohne (oder bei verschwundener) Wahl das erste. */
  protected readonly aktivesFach = computed(() => {
    const inhalt = this.store.inhalt();
    if (!inhalt) return null;
    const index = Math.max(
      0,
      inhalt.faecher.findIndex((f) => f.id === this.gewaehltFachId()),
    );
    const fach = inhalt.faecher[index];
    return fach ? { fach, nummer: index + 1 } : null;
  });
  protected readonly fachVoll = computed(
    () => (this.store.inhalt()?.faecher.length ?? 0) >= BELADUNG_GRENZEN.faecher,
  );
  protected readonly voll = computed(
    () => (this.store.inhalt()?.wagen.length ?? 0) >= BELADUNG_GRENZEN.wagen,
  );
  protected readonly kannSpeichern = computed(
    () => this.store.geaendert() && this.store.speicherbar() && !this.store.speichertGerade(),
  );
  /** Gedruckt wird der gespeicherte Stand, deshalb erst nach dem Speichern. */
  protected readonly kannDrucken = computed(
    () =>
      !this.store.istNeu() &&
      !this.store.geaendert() &&
      !!(this.store.inhalt()?.wagen.length || this.store.inhalt()?.faecher.length),
  );
  protected readonly warnungUeberschneidung = computed(() => {
    const inhalt = this.store.inhalt();
    if (!inhalt) return '';
    const nummer = new Map(inhalt.wagen.map((w, i) => [w.id, i + 1]));
    return this.store
      .ueberschneidungen()
      .map(
        ([a, b]) =>
          `Wagen ${nummer.get(a)} und Wagen ${nummer.get(b)} belegen denselben Stellplatz.`,
      )
      .join(' ');
  });
  protected readonly fahrzeugWahl = computed(() =>
    this.fahrzeugStore
      .fahrzeuge()
      .map((f) => ({
        id: f.id,
        text: `${f.funkrufname || 'ohne Funkrufname'}, ${f.kennzeichen || 'ohne Kennzeichen'}`,
      }))
      .sort((a, b) => a.text.localeCompare(b.text, 'de')),
  );

  constructor() {
    effect(() => {
      const id = this.id();
      if (id) untracked(() => void this.oeffnen(id));
    });
    inject(VerlassenSchutz).registrieren(() => this.hatUngespeichertes());
    inject(DestroyRef).onDestroy(() => this.store.zuruecksetzen());
  }

  /** Für den Route-Guard: ungespeicherte Änderungen im Entwurf. */
  hatUngespeichertes(): boolean {
    return this.store.geaendert();
  }

  private async oeffnen(id: string): Promise<void> {
    void this.stammdaten.laden();
    void this.fahrzeugStore.listeLaden();
    // Nach dem ersten Speichern ersetzt die Seite „neu“ durch die echte Id; dann nichts neu laden.
    if (id !== 'neu' && this.store.entwurf()?.id === id) return;
    await this.store.oeffne(id);
    this.gewaehltId.set(this.store.inhalt()?.wagen[0]?.id ?? null);
    this.gewaehltFachId.set(this.store.inhalt()?.faecher[0]?.id ?? null);
  }

  protected titelAendern(ereignis: Event): void {
    this.store.titelSetzen((ereignis.target as HTMLInputElement).value);
  }

  protected rasterAendern(flaeche: Ladeflaeche): void {
    const inhalt = this.store.inhalt();
    if (inhalt) this.store.aendern(flaecheSetzen(inhalt, flaeche));
  }

  protected wagenNeu(name: string): void {
    const inhalt = this.store.inhalt();
    if (!inhalt) return;
    const neu = wagenHinzufuegen(inhalt, name);
    this.store.aendern(neu);
    this.gewaehltId.set(neu.wagen.at(-1)?.id ?? null);
  }

  protected wagenVerschoben(ereignis: { id: string; schritt: number }): void {
    const inhalt = this.store.inhalt();
    if (inhalt) this.store.aendern(wagenVerschieben(inhalt, ereignis.id, ereignis.schritt));
  }

  protected async wagenEntfernt(id: string): Promise<void> {
    const inhalt = this.store.inhalt();
    const wagen = inhalt?.wagen.find((w) => w.id === id);
    if (!inhalt || !wagen) return;
    if (wagen.kisten.length > 0) {
      const ok = await this.dialog.bestaetigen(
        `„${wagen.name}“ hat ${wagen.kisten.length} Kistenzeilen. Sie gehen mit dem Wagen verloren; „Rückgängig“ holt sie zurück.`,
        'Wagen entfernen',
        'Wagen entfernen',
      );
      if (!ok) return;
    }
    this.store.aendern(wagenEntfernen(inhalt, id));
  }

  protected wagenText(aenderung: { name?: string; untertitel?: string }): void {
    this.aufAktivem((inhalt, id) => wagenAendern(inhalt, id, aenderung));
  }

  protected wagenPlatz(platz: BeladungPlatz | null): void {
    this.aufAktivem((inhalt, id) => wagenPlatzSetzen(inhalt, id, platz));
  }

  protected kisteDazu(kisteId: string): void {
    this.aufAktivem((inhalt, id) => kisteHinzufuegen(inhalt, id, kisteId));
  }

  protected kisteAnzahl(ereignis: { kisteId: string; anzahl: number }): void {
    this.aufAktivem((inhalt, id) =>
      kisteAnzahlSetzen(inhalt, id, ereignis.kisteId, ereignis.anzahl),
    );
  }

  protected materialArtikel(artikelId: string): void {
    this.aufAktivem((inhalt, id) => materialArtikelHinzufuegen(inhalt, id, artikelId));
  }

  protected materialFrei(name: string): void {
    this.aufAktivem((inhalt, id) => materialFreiHinzufuegen(inhalt, id, name));
  }

  protected materialGeaendert(aenderung: { id: string } & MaterialAenderung): void {
    const { id: materialId, ...rest } = aenderung;
    this.aufAktivem((inhalt, id) => materialAendern(inhalt, id, materialId, rest));
  }

  protected materialWeg(materialId: string): void {
    this.aufAktivem((inhalt, id) => materialEntfernen(inhalt, id, materialId));
  }

  /** Ein Wagen wurde auf einen freien Stellplatz gezogen: er behält seine Größe und wird gewählt. */
  protected wagenPlatziert(ereignis: { wagenId: string; zeile: number; spalte: number }): void {
    const inhalt = this.store.inhalt();
    if (!inhalt) return;
    const ergebnis = pruefePlatzierung(inhalt, ereignis.wagenId, ereignis.zeile, ereignis.spalte);
    if (ergebnis === 'ok') {
      this.store.aendern(wagenAufPlatz(inhalt, ereignis.wagenId, ereignis.zeile, ereignis.spalte));
      this.gewaehltId.set(ereignis.wagenId);
    } else if (ergebnis !== 'unbekannt') {
      this.meldungen.warnung(
        ergebnis === 'belegt'
          ? 'Der Wagen passt dort nicht hin: ein Stellplatz ist schon belegt.'
          : 'Der Wagen passt dort nicht hin: er ragt über die Ladefläche hinaus.',
      );
    }
  }

  protected fachNeu(name: string): void {
    const inhalt = this.store.inhalt();
    if (!inhalt) return;
    const neu = fachHinzufuegen(inhalt, name);
    this.store.aendern(neu);
    this.gewaehltFachId.set(neu.faecher.at(-1)?.id ?? null);
  }

  protected fachVerschoben(ereignis: { id: string; schritt: number }): void {
    const inhalt = this.store.inhalt();
    if (inhalt) this.store.aendern(fachVerschieben(inhalt, ereignis.id, ereignis.schritt));
  }

  protected async fachEntfernt(id: string): Promise<void> {
    const inhalt = this.store.inhalt();
    const fach = inhalt?.faecher.find((f) => f.id === id);
    if (!inhalt || !fach) return;
    if (fach.kisten.length > 0 || fach.material.length > 0) {
      const ok = await this.dialog.bestaetigen(
        `„${fach.name}“ hat Kisten oder Material. Sie gehen mit dem Fach verloren; „Rückgängig“ holt sie zurück.`,
        'Fach entfernen',
        'Fach entfernen',
      );
      if (!ok) return;
    }
    this.store.aendern(fachEntfernen(inhalt, id));
  }

  protected fachText(aenderung: { name?: string; untertitel?: string }): void {
    this.aufFach((inhalt, id) => fachAendern(inhalt, id, aenderung));
  }

  protected fachKisteDazu(kisteId: string): void {
    this.aufFach((inhalt, id) => kisteHinzufuegen(inhalt, id, kisteId));
  }

  protected fachKisteAnzahl(ereignis: { kisteId: string; anzahl: number }): void {
    this.aufFach((inhalt, id) => kisteAnzahlSetzen(inhalt, id, ereignis.kisteId, ereignis.anzahl));
  }

  protected fachKisteWeg(kisteId: string): void {
    this.aufFach((inhalt, id) => kisteEntfernen(inhalt, id, kisteId));
  }

  protected fachMaterialArtikel(artikelId: string): void {
    this.aufFach((inhalt, id) => materialArtikelHinzufuegen(inhalt, id, artikelId));
  }

  protected fachMaterialFrei(name: string): void {
    this.aufFach((inhalt, id) => materialFreiHinzufuegen(inhalt, id, name));
  }

  protected fachMaterialGeaendert(aenderung: { id: string } & MaterialAenderung): void {
    const { id: materialId, ...rest } = aenderung;
    this.aufFach((inhalt, id) => materialAendern(inhalt, id, materialId, rest));
  }

  protected fachMaterialWeg(materialId: string): void {
    this.aufFach((inhalt, id) => materialEntfernen(inhalt, id, materialId));
  }

  private aufFach(
    aendern: (
      inhalt: NonNullable<ReturnType<BeladungStoreService['inhalt']>>,
      id: string,
    ) => ReturnType<typeof wagenAendern>,
  ): void {
    const inhalt = this.store.inhalt();
    const aktiv = this.aktivesFach();
    if (inhalt && aktiv) this.store.aendern(aendern(inhalt, aktiv.fach.id));
  }

  protected kisteWeg(kisteId: string): void {
    this.aufAktivem((inhalt, id) => kisteEntfernen(inhalt, id, kisteId));
  }

  private aufAktivem(
    aendern: (
      inhalt: NonNullable<ReturnType<BeladungStoreService['inhalt']>>,
      wagenId: string,
    ) => ReturnType<typeof wagenAendern>,
  ): void {
    const inhalt = this.store.inhalt();
    const aktiv = this.aktiverWagen();
    if (inhalt && aktiv) this.store.aendern(aendern(inhalt, aktiv.wagen.id));
  }

  protected async speichern(): Promise<void> {
    const warNeu = this.store.istNeu();
    if (!(await this.store.speichern())) return;
    this.meldungen.erfolg('Beladung gespeichert.');
    if (warNeu) {
      const id = this.store.entwurf()?.id;
      if (id) void this.router.navigate(['/beladung', id], { replaceUrl: true });
    }
  }

  protected async neuLaden(): Promise<void> {
    if (this.store.geaendert() && !this.store.konflikt()) {
      const ok = await this.dialog.bestaetigen(
        'Der gespeicherte Stand ersetzt Ihre ungespeicherten Änderungen.',
        'Gespeicherten Stand laden',
        'Neu laden',
      );
      if (!ok) return;
    }
    await this.store.neuLaden();
    this.gewaehltId.set(this.store.inhalt()?.wagen[0]?.id ?? null);
    this.gewaehltFachId.set(this.store.inhalt()?.faecher[0]?.id ?? null);
  }

  protected async loeschen(): Promise<void> {
    const titel = this.store.entwurf()?.titel ?? '';
    const ok = await this.dialog.bestaetigen(
      `Die Beladung „${titel}“ wird gelöscht. Kisten und Fahrzeuge bleiben unverändert.`,
      'Beladung löschen',
      'Löschen',
    );
    if (!ok) return;
    if (await this.store.loeschen()) {
      this.meldungen.erfolg('Beladung gelöscht.');
      void this.router.navigate(['/beladung']);
    }
  }

  protected async zettelErstellen(): Promise<void> {
    const entwurf = this.store.entwurf();
    if (!entwurf || !this.kannDrucken()) return;
    const fahrzeuge = this.fahrzeugStore
      .fahrzeuge()
      .filter((f) => entwurf.fahrzeugIds.includes(f.id));
    await this.zettel.erstellen(entwurf, fahrzeuge);
  }
}
