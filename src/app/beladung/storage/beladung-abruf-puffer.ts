import { Injectable } from '@angular/core';
import { AbrufPuffer } from '../../kern/abruf-puffer';
import { GespeicherteBeladung } from '../models/beladung.model';

/** Wie lange eine gelesene Liste wiederverwendet werden darf. */
const GUELTIG_MS = 60_000;

@Injectable({ providedIn: 'root' })
export class BeladungAbrufPuffer {
  readonly beladungen = new AbrufPuffer<GespeicherteBeladung[]>(GUELTIG_MS);

  /** Nach jedem eigenen Schreibzugriff aufzurufen. */
  verwerfen(): void {
    this.beladungen.verwerfen();
  }
}
