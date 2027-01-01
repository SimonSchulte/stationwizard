import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App, NAVIGATION, type NavKnoten } from './app';
import { VERWALTUNG_GRUPPEN } from './verwaltung/verwaltung-gruppen';
import { computed, signal } from '@angular/core';
import { PostfachZaehler } from './vorgaenge/services/postfach-zaehler';
import { Benutzerkontext } from './kern/benutzerkontext';
import { WorkerClient } from './kern/worker-client';
import { VerlassenSchutz } from './kern/verlassen-schutz';
import { anzeigenameAusEmail, initialenAusAnzeigename } from './kern/text/anzeigename';

describe('Gemeinsame Anwendung', () => {
  beforeEach(async () => {
    const email = signal('uebung@example.invalid');
    const anzeigename = computed(() => anzeigenameAusEmail(email()));
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: Benutzerkontext,
          useValue: {
            email,
            laedt: signal(false),
            fehler: signal(''),
            laden: vi.fn(),
            anzeigename,
            initialen: computed(() => initialenAusAnzeigename(anzeigename())),
            profilbildUrl: signal<string | null>(null),
          },
        },
      ],
    }).compileComponents();
  });

  it('erstellt die Anwendung (übernommener PEP-App-Test)', () => {
    expect(TestBed.createComponent(App).componentInstance).toBeTruthy();
  });

  it('zeigt den gemeinsamen Namen und beide Fachbereiche', () => {
    const ansicht = TestBed.createComponent(App);
    ansicht.detectChanges();
    const element = ansicht.nativeElement as HTMLElement;
    expect(element.querySelector('.marke')?.textContent).toContain('HiorgWache');
    expect(element.querySelector('nav')?.textContent).toContain('Kalender');
    expect(element.querySelector('nav')?.textContent).toContain('Einsatzplanung');
    expect(element.querySelector('nav')?.textContent).toContain('Fahrzeuge');
    expect(element.querySelector('.benutzer-name')?.textContent).toContain('Uebung');
    expect(element.querySelector('.benutzer-schalter')?.getAttribute('title')).toBe(
      'uebung@example.invalid',
    );
    expect(element.querySelector('.benutzer-avatar')?.textContent?.trim()).toBe('U');
  });
  it('zeigt offene Aufgaben und Postfach als Symbole mit Zahl neben dem Benutzer', () => {
    const ansicht = TestBed.createComponent(App);
    TestBed.inject(PostfachZaehler).offen.set(4);
    ansicht.detectChanges();
    const symbole = Array.from(
      (ansicht.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>(
        '.benutzer .kopf-symbol',
      ),
    );
    expect(symbole.map((a) => a.getAttribute('href'))).toEqual([
      '/aufgaben',
      '/vorgaenge/postfach',
    ]);
    expect(symbole[1].querySelector('app-zaehlmarke .marke')?.textContent?.trim()).toBe('4');
    expect(symbole[1].getAttribute('aria-label')).toBe('4 Mails im Postfach');
    expect(symbole[0].querySelector('app-zaehlmarke .marke')).toBeNull();
  });

  it('zählt am Menüknopf Aufgaben und Postfach zusammen', () => {
    const ansicht = TestBed.createComponent(App);
    TestBed.inject(PostfachZaehler).offen.set(4);
    ansicht.detectChanges();
    const burger = (ansicht.nativeElement as HTMLElement).querySelector('.burger');
    expect(burger?.querySelector('.marke')?.textContent?.trim()).toBe('4');
    expect(burger?.getAttribute('aria-label')).toBe('Hauptnavigation öffnen, 4 offene Punkte');
  });

  it('führt im Seitenmenü zu allen Unterseiten der Module und der Verwaltung', () => {
    // Zugeklappte Gruppen rendert mat-tree nicht, deshalb wird die Baumstruktur geprüft.
    const links = (knoten: readonly NavKnoten[]): string[] =>
      knoten.flatMap((k) => [...(k.link ? [k.link] : []), ...links(k.kinder ?? [])]);
    const ziele = links(NAVIGATION);
    for (const ziel of [
      '/kalender/uebernahme',
      '/fahrzeuge/liste',
      '/fahrzeuge/kilometer',
      '/material/vorlagen',
      '/angebotswesen/preiskatalog',
      '/aufgaben/kilometermeldungen',
      '/vorgaenge/postfach',
      '/verwaltung/benutzer',
      '/verwaltung/packliste-import',
    ]) {
      expect(ziele).toContain(ziel);
    }
    // Jede Karte der Verwaltungs-Startseite ist auch im Menü erreichbar.
    for (const gruppe of VERWALTUNG_GRUPPEN) {
      for (const eintrag of gruppe.eintraege) expect(ziele).toContain(eintrag.ziel);
    }
  });

  it('führt der Name eines Bereichs auf dessen Seite, erst der Pfeil klappt auf', () => {
    const ansicht = TestBed.createComponent(App);
    ansicht.detectChanges();
    const zeile = Array.from(
      (ansicht.nativeElement as HTMLElement).querySelectorAll('.gruppenzeile'),
    ).find((element) => element.textContent?.includes('Fahrzeuge'))!;
    expect(zeile.querySelector('a')?.getAttribute('href')).toBe('/fahrzeuge');
    const pfeil = zeile.querySelector<HTMLButtonElement>('.gruppenpfeil')!;
    expect(pfeil.getAttribute('aria-label')).toBe('Fahrzeuge ausklappen');
    pfeil.click();
    ansicht.detectChanges();
    expect(pfeil.getAttribute('aria-label')).toBe('Fahrzeuge einklappen');
  });

  it('öffnet über den Benutzer-Schalter ein Menü mit dem Abmelden-Eintrag', async () => {
    const ansicht = TestBed.createComponent(App);
    ansicht.detectChanges();
    const element = ansicht.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.benutzer-schalter')?.click();
    await ansicht.whenStable();
    const abmelden = document.querySelector('a[href="/cdn-cgi/access/logout"]');
    expect(abmelden?.textContent).toContain('Abmelden');
  });
  it('zeigt einen immer sichtbaren Footer', () => {
    const ansicht = TestBed.createComponent(App);
    ansicht.detectChanges();
    const element = ansicht.nativeElement as HTMLElement;
    expect(element.querySelector('footer.shell-fuss')?.textContent).toContain('HiorgWache');
  });
  it('verhindert Verlassen nur bei ungesicherten Fachdaten', () => {
    const app = TestBed.createComponent(App).componentInstance;
    const ereignis = {
      preventDefault: vi.fn(),
      returnValue: undefined,
    } as unknown as BeforeUnloadEvent;
    app.verlassenPruefen(ereignis);
    expect(ereignis.preventDefault).not.toHaveBeenCalled();
    TestBed.inject(VerlassenSchutz).registrieren(() => true);
    app.verlassenPruefen(ereignis);
    expect(ereignis.preventDefault).toHaveBeenCalledOnce();
  });

  it('zeigt bei abgelaufener Sitzung eine neue Anmeldung und blendet die alte Identität aus', async () => {
    TestBed.inject(WorkerClient).zustand.set('sitzung-abgelaufen');
    const ansicht = TestBed.createComponent(App);
    ansicht.detectChanges();
    await ansicht.whenStable();
    const element = ansicht.nativeElement as HTMLElement;
    // Die Meldung erscheint als Material-Snackbar im globalen Overlay.
    const snackbar = document.querySelector('app-meldung-snackbar');
    expect(snackbar?.textContent).toContain('Sitzung abgelaufen');
    expect(snackbar?.textContent).toContain('Erneut anmelden');
    expect(element.querySelector('.benutzer')?.textContent).not.toContain('Uebung');
  });
});
