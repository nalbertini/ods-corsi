// I colori e i caratteri di DESIGN.md, per l'app del telefono.
import type { Tipo } from './lib/motore'

export const C = {
  fondo: '#eef5fa',
  scheda: '#ffffff',
  linea: '#cfe6f4',
  testo: '#0d2a3d',
  tenue: '#46606f',
  blu: '#14709f',
  rosso: '#b81d1d',
  verde: '#0b7a33',
  giallo: '#f4c31b',
}

export const TITOLO = 'BigShoulders'

export type Stato = Tipo | 'pausa' | 'finito'

/** Parola, colore e scritta sopra il colore: il colore da solo non basta a chi non lo distingue. */
export const FASI: Record<Stato, { parola: string; tinta: string; su: string }> = {
  prepara: { parola: 'PREPARATI', tinta: C.giallo, su: C.testo },
  lavoro: { parola: 'LAVORO', tinta: C.rosso, su: '#ffffff' },
  recupero: { parola: 'RECUPERO', tinta: C.verde, su: '#ffffff' },
  riposo: { parola: 'RIPOSO', tinta: C.blu, su: '#ffffff' },
  conto: { parola: 'VIA', tinta: C.rosso, su: '#ffffff' },
  pausa: { parola: 'IN PAUSA', tinta: C.tenue, su: '#ffffff' },
  finito: { parola: 'FINITO', tinta: C.verde, su: '#ffffff' },
}
