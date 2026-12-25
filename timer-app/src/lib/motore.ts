// Le regole del timer, senza telefono: si provano con scripts/prova-timer-app.mjs.
// Il tempo è in secondi dall'inizio; «ora» è sempre Date.now(), così il conto
// resta giusto anche se il telefono addormenta l'app.

export type Tipo = 'prepara' | 'lavoro' | 'recupero' | 'riposo' | 'conto'

export interface Fase {
  tipo: Tipo
  durata: number
  round: number
  serie: number
  inizio: number
}

export interface Valori {
  prepara: number
  lavoro: number
  recupero: number
  rounds: number
  serie: number
  riposo: number
}

export type IdSchema = 'tabata' | 'hiit' | 'emom'

export const SCHEMI: { id: IdSchema; nome: string; valori: Valori }[] = [
  { id: 'tabata', nome: 'TABATA', valori: { prepara: 20, lavoro: 20, recupero: 10, rounds: 8, serie: 1, riposo: 60 } },
  { id: 'hiit', nome: 'HIIT 40/20', valori: { prepara: 20, lavoro: 40, recupero: 20, rounds: 10, serie: 2, riposo: 90 } },
  { id: 'emom', nome: 'EMOM 12', valori: { prepara: 20, lavoro: 60, recupero: 0, rounds: 12, serie: 1, riposo: 60 } },
]

export const CONTI = [30, 45, 60, 90, 120, 180]

// --- fasi --------------------------------------------------------------------

export function fasi(v: Valori): Fase[] {
  const f: Fase[] = []
  let inizio = 0
  const metti = (tipo: Tipo, durata: number, round: number, serie: number) => {
    if (durata <= 0) return
    f.push({ tipo, durata, round, serie, inizio })
    inizio += durata
  }
  metti('prepara', v.prepara, 1, 1)
  for (let s = 1; s <= v.serie; s++) {
    for (let r = 1; r <= v.rounds; r++) {
      metti('lavoro', v.lavoro, r, s)
      if (s < v.serie || r < v.rounds) metti('recupero', v.recupero, r, s)
    }
    if (s < v.serie) metti('riposo', v.riposo, v.rounds, s)
  }
  return f
}

export const fasiConto = (secondi: number): Fase[] => [{ tipo: 'conto', durata: secondi, round: 1, serie: 1, inizio: 0 }]

export function durata(f: Fase[]): number {
  const ultima = f.at(-1)
  return ultima ? ultima.inizio + ultima.durata : 0
}

export function dove(f: Fase[], t: number): { indice: number; resta: number; finito: boolean } {
  const indice = f.findIndex((x) => t < x.inizio + x.durata)
  if (indice < 0) return { indice: f.length - 1, resta: 0, finito: true }
  return { indice, resta: f[indice].inizio + f[indice].durata - t, finito: false }
}

export const avanti = (f: Fase[], t: number): number => {
  const { indice } = dove(f, t)
  return f[indice].inizio + f[indice].durata
}

/** Torna all'inizio della fase; entro un secondo e mezzo, a quella precedente. */
export const prima = (f: Fase[], t: number): number => {
  const { indice } = dove(f, t)
  return t - f[indice].inizio > 1.5 ? f[indice].inizio : f[Math.max(0, indice - 1)].inizio
}

// --- segnali -----------------------------------------------------------------

export type Suono = 'bip' | 'bipLungo' | 'fine' | Tipo
export interface Segnale {
  a: number
  suono: Suono
}

export function segnali(f: Fase[]): Segnale[] {
  return f.flatMap((x, i) => {
    const fine = x.inizio + x.durata
    const conto: Segnale[] = [3, 2, 1]
      .filter((n) => n < x.durata)
      .map((n) => ({ a: fine - n, suono: n === 1 ? 'bipLungo' : 'bip' }))
    return [...conto, { a: fine, suono: f[i + 1]?.tipo ?? 'fine' }]
  })
}

/** I segnali scaduti dopo `da` e fino ad `a`; dopo un buco di più di 1,5″ solo l'ultimo. */
export function segnaliTra(s: Segnale[], da: number, a: number): Segnale[] {
  const scaduti = s.filter((x) => x.a > da && x.a <= a)
  return a - da > 1.5 ? scaduti.slice(-1) : scaduti
}

/** Con cosa si sente un segnale, o niente: fuori dall'app su Android suonano gli avvisi, non due volte. */
export function daSuonare(suono: Suono, durataFase: number, { voce, bip }: { voce: boolean; bip: boolean }, altrove: boolean): { voce: boolean; bip: boolean } | null {
  if (altrove) return null
  // il saluto dura più di sei secondi: in una preparazione corta coprirebbe il via
  return { voce: voce && !(suono === 'prepara' && durataFase < 10), bip }
}

/** Su Android ogni avviso suona dal suo canale. */
export const CANALI: { id: Suono; nome: string }[] = [
  { id: 'lavoro', nome: 'Lavoro' },
  { id: 'recupero', nome: 'Recupero' },
  { id: 'riposo', nome: 'Riposo' },
  { id: 'fine', nome: 'Timer finito' },
]

/**
 * I cambi di fase da programmare come notifiche: Android ferma l'app quando il
 * telefono si blocca. I bip restano fuori, sarebbero troppe notifiche.
 */
export function avvisi(f: Fase[], t: number, ora: number): { quando: number; suono: Suono; testo: string }[] {
  const quanti = { rounds: Math.max(...f.map((x) => x.round)), serie: Math.max(...f.map((x) => x.serie)) }
  return segnali(f)
    .filter((s) => s.a > t && s.suono !== 'bip' && s.suono !== 'bipLungo')
    // shortcut: al massimo sessanta, ma la fine c'è sempre; riprogrammare se servono allenamenti più lunghi
    .filter((s, i) => i < 59 || s.suono === 'fine')
    .map((s) => {
      const fase = f.find((x) => x.inizio === s.a)
      return { quando: ora + (s.a - t) * 1000, suono: s.suono, testo: fase ? conta(fase, quanti) : 'Bel lavoro' }
    })
}

// --- valori e limiti -----------------------------------------------------------

const LIMITI: Record<keyof Valori | 'conto', [number, number]> = {
  prepara: [0, 60],
  lavoro: [5, 3600],
  recupero: [0, 600],
  rounds: [1, 99],
  serie: [1, 20],
  riposo: [0, 600],
  conto: [5, 3600],
}

function nelLimite(campo: keyof Valori | 'conto', n: number): number {
  const [min, max] = LIMITI[campo]
  return Math.min(max, Math.max(min, Math.round(n) || 0))
}

export const neiLimiti = (v: Valori): Valori => ({
  prepara: nelLimite('prepara', v.prepara),
  lavoro: nelLimite('lavoro', v.lavoro),
  recupero: nelLimite('recupero', v.recupero),
  rounds: nelLimite('rounds', v.rounds),
  serie: nelLimite('serie', v.serie),
  riposo: nelLimite('riposo', v.riposo),
})

/** Un tocco su + o −: uno per round e serie, 5″ fino al minuto, 15″ oltre. */
export function passo(campo: keyof Valori | 'conto', n: number, verso: 1 | -1): number {
  const quanto = campo === 'rounds' || campo === 'serie' ? 1 : n + verso > 60 ? 15 : 5
  return nelLimite(campo, n + verso * quanto)
}

// --- tempo che passa -----------------------------------------------------------

export interface Orologio {
  da: number | null // quando è ripartito, null se è fermo
  prima: number // secondi già fatti
}

export const FERMO: Orologio = { da: null, prima: 0 }
export const trascorso = (o: Orologio, ora: number): number => o.prima + (o.da === null ? 0 : (ora - o.da) / 1000)
export const avvia = (o: Orologio, ora: number): Orologio => (o.da === null ? { ...o, da: ora } : o)
export const pausa = (o: Orologio, ora: number): Orologio => ({ da: null, prima: trascorso(o, ora) })

// --- giri del cronometro ---------------------------------------------------------

export function giri(totali: number[]): { n: number; scarto: number; totale: number; veloce: boolean }[] {
  const scarti = totali.map((t, i) => Math.round((t - (totali[i - 1] ?? 0)) * 100) / 100)
  const minimo = Math.min(...scarti)
  return totali
    .map((totale, i) => ({ n: i + 1, scarto: scarti[i], totale, veloce: totali.length > 1 && scarti[i] === minimo }))
    .reverse()
}

// --- scritte ---------------------------------------------------------------------

const due = (n: number) => String(n).padStart(2, '0')

export function tempo(secondi: number): string {
  const s = Math.max(0, Math.round(secondi))
  const ore = Math.floor(s / 3600)
  const minuti = Math.floor((s % 3600) / 60)
  return ore ? `${ore}:${due(minuti)}:${due(s % 60)}` : `${minuti}:${due(s % 60)}`
}

/** I secondi interi di un conto che scende: 0 si legge solo quando è finito. */
export const interi = (resta: number): number => Math.ceil(resta - 0.001)

const breve = (s: number) => (s < 60 ? `${s}″` : `${Math.floor(s / 60)}′${s % 60 ? `${s % 60}″` : ''}`)

/** Cosa fa uno schema, in chiaro: le sigle non dicono niente a chi comincia. */
export function nota(v: Valori): string {
  return [
    `${breve(v.lavoro)} lavoro`,
    v.recupero ? `${breve(v.recupero)} recupero` : '',
    v.rounds === 1 ? '1 volta' : `${v.rounds} volte`,
    v.serie > 1 ? `${v.serie} serie` : '',
  ]
    .filter(Boolean)
    .join(', ')
}

export function conta(f: Fase, v: Pick<Valori, 'rounds' | 'serie'>): string {
  if (f.tipo === 'prepara' || f.tipo === 'conto') return ''
  if (f.tipo === 'riposo') return `SERIE ${f.serie} DI ${v.serie} FATTA`
  return `VOLTA ${f.round} DI ${v.rounds}${v.serie > 1 ? ` · SERIE ${f.serie} DI ${v.serie}` : ''}`
}

export function dopo(f: Fase[], t: number): string {
  const prossima = f[dove(f, t).indice + 1]
  if (!prossima) return 'Poi hai finito'
  return `Dopo: ${prossima.tipo} ${tempo(prossima.durata)} · Finisce tra ${tempo(interi(durata(f) - t))}`
}

/** Per VoiceOver e TalkBack. */
export function aVoce(secondi: number): string {
  const pezzo = (n: number, uno: string, tanti: string) => (n ? [`${n} ${n === 1 ? uno : tanti}`] : [])
  const pezzi = [
    ...pezzo(Math.floor(secondi / 3600), 'ora', 'ore'),
    ...pezzo(Math.floor((secondi % 3600) / 60), 'minuto', 'minuti'),
    ...pezzo(secondi % 60, 'secondo', 'secondi'),
  ]
  return pezzi.join(' e ') || '0 secondi'
}

export function tempoGiro(secondi: number): string {
  const c = Math.round(secondi * 100)
  return `${due(Math.floor(c / 6000))}:${due(Math.floor(c / 100) % 60)}.${due(c % 100)}`
}

// --- quello che resta sul telefono -------------------------------------------------

export type IdTimer = IdSchema | 'conto' | 'cronometro'

export interface Lasciato {
  id: IdTimer
  a: number // secondi già fatti
  quando: number
  giri?: number[] // solo il cronometro
}

export interface Memoria {
  ultimo: IdTimer
  schemi: Record<IdSchema, Valori>
  conto: number
  voce: boolean
  bip: boolean
  lasciato: Lasciato | null
}

/** Ogni quanto si segna il punto: chi riapre l'app non deve perdere più di 2″. */
export const daSegnare = (ultimo: number, ora: number): boolean => ora - ultimo > 1500

/** Il silenzio che tiene vivo l'iPhone: fermo da più di un secondo, l'audio ce l'ha tolto qualcun altro. */
export const tolto = (vivo: number | null, ora: number): number | null => (vivo !== null && ora - vivo > 1000 ? vivo : null)

const SEI_ORE = 6 * 3600_000

export const riprendibile = (l: Lasciato | null, totale: number, ora: number): boolean =>
  l !== null && l.a > 15 && l.a < totale && ora - l.quando <= SEI_ORE

/** Cambiati i tempi di un timer, il punto dove lo si era lasciato non vuol dire più niente. */
export const senza = (l: Lasciato | null, id: IdTimer): Lasciato | null => (l?.id === id ? null : l)

const eOggetto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null
const eId = (x: unknown): x is IdTimer => x === 'conto' || x === 'cronometro' || SCHEMI.some((s) => s.id === x)

function leggiValori(x: unknown, partenza: Valori): Valori {
  if (!eOggetto(x)) return partenza
  const n = (campo: keyof Valori) => {
    const v = x[campo]
    return typeof v === 'number' ? v : partenza[campo]
  }
  return neiLimiti({
    prepara: n('prepara'),
    lavoro: n('lavoro'),
    recupero: n('recupero'),
    rounds: n('rounds'),
    serie: n('serie'),
    riposo: n('riposo'),
  })
}

/** Legge il file salvato; quel che manca o è rovinato torna al valore di partenza. */
export function leggiMemoria(testo: string | null): Memoria {
  let x: unknown = null
  try {
    x = JSON.parse(testo ?? 'null')
  } catch {
    // file rovinato: si riparte dai valori di partenza
  }
  const o = eOggetto(x) ? x : {}
  const schemi = eOggetto(o.schemi) ? o.schemi : {}
  const l = o.lasciato
  return {
    ultimo: eId(o.ultimo) ? o.ultimo : 'tabata',
    schemi: {
      tabata: leggiValori(schemi.tabata, SCHEMI[0].valori),
      hiit: leggiValori(schemi.hiit, SCHEMI[1].valori),
      emom: leggiValori(schemi.emom, SCHEMI[2].valori),
    },
    conto: typeof o.conto === 'number' ? nelLimite('conto', o.conto) : 60,
    voce: o.voce !== false,
    bip: o.bip !== false,
    lasciato:
      eOggetto(l) && eId(l.id) && typeof l.a === 'number' && typeof l.quando === 'number'
        ? {
            id: l.id,
            a: l.a,
            quando: l.quando,
            ...(Array.isArray(l.giri) ? { giri: l.giri.filter((g): g is number => typeof g === 'number') } : {}),
          }
        : null,
  }
}
