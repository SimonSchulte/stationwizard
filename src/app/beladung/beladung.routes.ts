import { Routes } from '@angular/router';
import { verlassenGuard } from '../kern/verlassen-guard';
import type { BeladungEditor } from './pages/beladung-editor/beladung-editor';

export const beladungRouten: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/beladung-liste/beladung-liste').then((modul) => modul.BeladungListe),
  },
  {
    // Beladung eines Fahrzeugs; das Fahrzeug-Detail verweist per Route hierher, ohne dieses Modul zu importieren.
    path: 'fahrzeug/:id',
    loadComponent: () =>
      import('./pages/fahrzeug-beladung/fahrzeug-beladung').then((modul) => modul.FahrzeugBeladung),
  },
  {
    path: ':id',
    canDeactivate: [verlassenGuard<BeladungEditor>((seite) => seite.hatUngespeichertes())],
    loadComponent: () =>
      import('./pages/beladung-editor/beladung-editor').then((modul) => modul.BeladungEditor),
  },
];
