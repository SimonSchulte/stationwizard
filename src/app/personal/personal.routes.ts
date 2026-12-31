import { Routes } from '@angular/router';
import { verlassenGuard } from '../kern/verlassen-guard';
import type { Ehrungen } from './pages/ehrungen/ehrungen';

const ehrungenVerlassen = verlassenGuard<Ehrungen>((seite) => seite.anzahlGeaendert() > 0);

export const personalRouten: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/personal-uebersicht/personal-uebersicht').then(
        (modul) => modul.PersonalUebersicht,
      ),
  },
  {
    path: 'fuehrerscheine',
    loadComponent: () =>
      import('./pages/fuehrerscheinliste/fuehrerscheinliste').then(
        (modul) => modul.Fuehrerscheinliste,
      ),
  },
  {
    // Testseite (Machbarkeit der Kamera-Erkennung), bewusst ohne Menüpunkt.
    path: 'fuehrerschein-scan-test',
    loadComponent: () =>
      import('./pages/fuehrerschein-scan-test/fuehrerschein-scan-test').then(
        (modul) => modul.FuehrerscheinScanTest,
      ),
  },
  {
    path: 'ehrungen',
    canDeactivate: [ehrungenVerlassen],
    loadComponent: () => import('./pages/ehrungen/ehrungen').then((modul) => modul.Ehrungen),
  },
  {
    path: 'offene-ehrungen',
    loadComponent: () =>
      import('./pages/offene-ehrungen/offene-ehrungen').then((modul) => modul.OffeneEhrungen),
  },
];
