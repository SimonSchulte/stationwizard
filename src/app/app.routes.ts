import { HILFE_ROUTE } from './hilfe/hilfe.routes';
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./startseite/startseite').then((m) => m.Startseite),
    title: 'HiorgWache',
  },
  {
    path: 'kalender',
    loadChildren: () => import('./ausbildung/ausbildung.routes').then((m) => m.ausbildungRoutes),
    title: 'Kalender · HiorgWache',
  },
  // Frühere Adresse der Ausbildungsplanung: Lesezeichen und alte Links bleiben gültig.
  { path: 'ausbildung', redirectTo: 'kalender' },
  // Frühere Adressen des Bereichs: Lesezeichen und der HiOrg-Rücksprung (#/einsatz) bleiben gültig.
  { path: 'einsatz', pathMatch: 'full', redirectTo: 'einsatzplanung' },
  { path: 'einsatz/editor', pathMatch: 'full', redirectTo: 'einsatzplanung/editor' },
  {
    path: 'einsatzplanung',
    loadChildren: () => import('./einsatz/einsatz.routes').then((m) => m.einsatzRouten),
    title: 'Einsatzplanung · HiorgWache',
  },
  {
    path: 'personal',
    loadChildren: () => import('./personal/personal.routes').then((m) => m.personalRouten),
    title: 'Personal · HiorgWache',
  },
  {
    path: 'fahrzeuge',
    loadChildren: () => import('./fahrzeuge/fahrzeuge.routes').then((m) => m.fahrzeugeRoutes),
    title: 'Fahrzeuge · HiorgWache',
  },
  {
    path: 'vorgaenge',
    loadChildren: () => import('./vorgaenge/vorgaenge.routes').then((m) => m.vorgaengeRouten),
    title: 'Vorgänge · HiorgWache',
  },
  {
    path: 'angebotswesen',
    loadChildren: () =>
      import('./angebotswesen/angebotswesen.routes').then((m) => m.angebotswesenRoutes),
    title: 'Angebotswesen · HiorgWache',
  },
  {
    path: 'material',
    loadChildren: () => import('./material/material.routes').then((m) => m.materialRouten),
    title: 'Materialverwaltung · HiorgWache',
  },
  {
    path: 'aufgaben',
    loadChildren: () => import('./aufgaben/aufgaben.routes').then((m) => m.aufgabenRouten),
    title: 'Offene Aufgaben · HiorgWache',
  },
  {
    path: 'verwaltung',
    loadChildren: () => import('./verwaltung/verwaltung.routes').then((m) => m.verwaltungRouten),
    title: 'Verwaltung · HiorgWache',
  },
  HILFE_ROUTE,
  { path: '**', redirectTo: '' },
];
