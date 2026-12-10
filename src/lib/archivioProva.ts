import type { SollecitiCertificato } from './sollecitiCertificato'
import type { IdMetodo } from './metodiPagamento'
import { nascitaOggi } from './compleanni'
import type { Lettera } from './lettere'
import type { RicevutaCompenso } from './compensi'
import type { Segnalata } from './segnalate'
import type { Segnalazione } from './segnalazioni'
import type { StatoSito } from './sitoProva'
import type { ImmagineSito } from './sitoImmagini'
import type { Punto } from './sitoFoto'
import type { Cassa, CambioVoce, ChiusuraCassa, MovimentoManuale, VoceContabile } from './contabilita'
import type { SaldoBanca } from './quadraturaBanca'
import type { PagamentoNegozio } from './satispayScarico'
import type { CopertoBanca } from './importaBanca'
import type { Ruolo, StatoSessione } from './sala'
import type { PagamentoDiretto } from './pagamenti'
import type { EnteRicevuta, Ricevuta } from './ricevute'
import type { InvioRicevuta } from './ricevuteEmail'
import type { Anagrafica, FileSeg } from './segreteria'
import type { TesseraSeg } from './tessere'
import type { AtletaGara, Gara } from './gare'
import type { Verbale } from './verbali'
import { chiaveGiorno } from './sala'

/**
 * L'archivio della modalità prova: corsi, orari, persone e iscrizioni.
 *
 * Parte dall'orario vero della stagione 2026/27, con degli iscritti inventati,
 * e da lì la segreteria di prova lo cambia come farebbe col database: un corso
 * nuovo, un giorno in più, un iscritto che smette. I cambi restano su questo
 * dispositivo, in `localStorage`, e li vedono tutti quelli che leggono la
 * prova: l'appello, il tablet, la segreteria. È l'equivalente delle tabelle di
 * `01-schema.sql`, tenuto nella forma più comoda per chi lo legge qui.
 *
 * I nomi degli iscritti sono inventati. Se somigliano a qualcuno è un caso.
 */

const DOVE = 'ods-corsi:prova-archivio'   // vedi la nota in coda.ts
// 2: gli iscritti piccoli hanno la data di nascita (il certificato sotto i 6 anni non serve).
// 3: i corsi sono quelli del listino, senza corsi «prezzo da confermare».
const VERSIONE = 3

/** Quando cominciano e finiscono i corsi della stagione. */
export const STAGIONE = { dal: '2026-09-14', al: '2027-06-30' }

export interface RicorrenzaProva {
  /** Corso, giorno e ora: da qui viene l'id delle lezioni, che non deve cambiare. */
  id: string
  /** 0 = domenica, come `getDay()`. */
  giorno: number
  ora: string
  durata: number
  dal: string
  al?: string
  /** La sala di questo giorno, quando non è quella del corso. */
  sala?: string
  /** Cosa si fa in questo giorno, per id (vedi `Archivio.attivita`); le lezioni senza scelta a mano lo seguono. */
  attivitaId?: string
}

export interface CorsoProva {
  id: string
  nome: string
  colore: string
  sala: string
  /** Gli id delle persone che lo insegnano; il primo è quello di riferimento. */
  istruttori: string[]
  capienza?: number
  attivo: boolean
  /** Il giorno dell'archiviazione (`corsi.archiviato_il`). */
  archiviatoIl?: string
  /** Quale tessera chiede (FIJLKAM, FIPE…); senza, nessuna. */
  enteTessera?: string
  /** A lezione basta uno degli istruttori (`corsi.basta_uno`). */
  bastaUno?: boolean
  ricorrenze: RicorrenzaProva[]
}

export interface PersonaProva {
  id: string
  nome: string
  cognome: string
  ruolo: Ruolo
  /** Di segreteria o di amministrazione, e insegna anche (vedi `ruoli.ts`). */
  ancheIstruttore?: boolean
  /** Di segreteria, e cura anche i conti (vedi `ruoli.ts`). */
  ancheAmministrazione?: boolean
  /** Il suo segno, per riconoscerlo (vedi `kanji.ts`). */
  kanji?: string
  email?: string
  telefono?: string
  attiva: boolean
  creataIl: string
  /** Solo degli iscritti, e anche questi possono mancare in un archivio già salvato. */
  /** `file`: il nome di quello caricato nell'app; senza `caricatoIl` è di prima della nuova gestione. */
  /** `entro`: il termine scritto per portarlo (141), con chi l'ha spostato e quando. */
  certificato?: { scade?: string; file?: string; caricatoIl?: string; inAttesa?: { file: string; il: string }; entro?: string; spostatoDa?: string; spostatoIl?: string }
  /** La copia del documento d'identità è in segreteria. */
  documento?: boolean
  pagamento?: { stato: 'da_pagare' | 'in_parte' | 'pagato'; fino?: string; nota?: string }
  /** Il titolare del nucleo familiare di cui fa parte, per id; il titolare non ce l'ha (vedi `nucleo.ts`). */
  nucleo?: string
  /** Aggiunto dalla segreteria per fare da titolare ai figli, senza corsi (vedi `aggiungiGenitore`). */
  genitoreNonIscritto?: boolean
}

export interface IscrizioneProva {
  corsoId: string
  personaId: string
  dal: string
  al?: string
}

/** Quello che di una lezione si è deciso a mano, o una lezione in più. */
export interface LezioneProva {
  stato?: StatoSessione
  /** Il sostituto; `null` o assente vuol dire «come da corso». */
  istruttore?: string | null
  sala?: string | null
  /** Scelta a mano: `null` vuol dire «nessuna attività»; assente, quella del giorno. */
  attivitaId?: string | null
  straordinaria?: { corsoId: string; inizio: string; durata: number }
}

/** Come una riga di `attivita` (41-attivita.sql). */
export interface AttivitaProva {
  id: string
  nome: string
  attiva: boolean
}

export interface Archivio {
  versione: number
  sale: string[]
  corsi: CorsoProva[]
  persone: PersonaProva[]
  iscrizioni: IscrizioneProva[]
  /** Per id di lezione. */
  lezioni: Record<string, LezioneProva>
  /** Quelle che seguono sono venute dopo: in un archivio già salvato possono mancare. */
  capienzaSale?: Record<string, number>
  /** L'elenco delle attività; nell'archivio di partenza è vuoto, e uno salvato prima non l'ha. */
  attivita?: AttivitaProva[]
  /** I PIN del tablet cambiati dalla segreteria, per persona. */
  pin?: Record<string, string>
  impostazioni?: { mesiPresenze: number; giorniCalendario: number; inizioCorsi?: string | null; fineCorsi?: string | null; metodiSpenti?: IdMetodo[]; certificatoGiorni?: number; sollecitiCertificato?: SollecitiCertificato }
  /** Le liste della musica delle sale; `sala` nulla vuol dire tutte. */
  musica?: Array<{ id: string; nome: string; link: string; sala: string | null; disciplina?: string }>
  /** Il timer dei tablet di sala, uguale per tutti: lo cambia un tablet qualunque. */
  timerSale?: Record<string, unknown>
  /** La voce di sistema dei tablet, per nome. */
  voceSale?: string | null
  /** Il catalogo degli esercizi della palestra, se la segreteria ne ha fatto uno. */
  eserciziSale?: unknown[]
  /** Le discipline di prova; mancanti: quelle di partenza. */
  discipline?: unknown[]
  /** Gli istruttori entrati col PIN sul tablet durante una lezione. */
  presenzeIstruttori?: PresenzaIstruttoreProva[]
  /**
   * Da quando si propongono le lezioni tenute senza l'istruttore segnato
   * (`impostazioni.proposte_istruttori_dal`). Senza, l'ultima settimana.
   */
  proposteIstruttoriDal?: string
  /**
   * Il giorno in cui si sono scritte le date dei corsi: le lezioni di prima
   * il database le aveva già create, e il trigger non le toglie.
   */
  dateCorsiDal?: string
  /** Le gare e chi ci va, come `gare` e `gare_atleti` (117-gare.sql). */
  gare?: Gara[]
  gareAtleti?: AtletaGara[]
  /** I verbali delle riunioni, come `verbali` e le sue tabelle (127-verbali.sql). */
  verbali?: Verbale[]
  /** Le ricevute dei pagamenti, come le righe di `ricevute` (16-ricevute.sql). */
  ricevute?: Ricevuta[]
  /** I tentativi di mandare le ricevute per email, come `invii_ricevute` (76-ricevute-email.sql): in prova nessuna mail parte. */
  inviiRicevute?: InvioRicevuta[]
  /** I solleciti su WhatsApp segnati, come `solleciti` (85-solleciti.sql): in prova nessun messaggio parte. */
  solleciti?: Array<{ personaId: string; creatoIl: string; da: string; linkId?: string }>
  /** Chi ha i solleciti del certificato sospesi (`schede_iscritti.solleciti_sospesi`, 143). */
  sollecitiSospesi?: string[]
  /** I link per caricare il certificato (142-certificato-link.sql): in prova non si aprono. */
  linkCertificato?: Array<{ id: string; personaId: string; creatoIl: string }>
  /** Da quando le ricevute si mandano: la prima volta che si guarda, come il file SQL lanciato quel giorno. */
  ricevuteEmailDal?: string
  /** I pagamenti fatti a mano, senza ricevuta (54-pagamenti-diretti.sql). */
  pagamentiDiretti?: PagamentoDiretto[]
  /** La contabilità (59-contabilita.sql): le casse con i saldi iniziali, le voci, i movimenti a mano. Mancanti: quelle di partenza. */
  casse?: Cassa[]
  voci?: VoceContabile[]
  movimenti?: MovimentoManuale[]
  /** Le spunte «Stampato» dei movimenti (169-movimenti-stampati.sql), per id della riga. */
  movimentiStampati?: Record<string, { impronta: string; da?: string; il: string }>
  /** Le chiusure della palestra (118-chiusure.sql), con com'era ogni lezione che hanno annullato. */
  chiusurePalestra?: Array<{ id: string; dal: string; al: string; salaId: string | null; prima: Record<string, StatoSessione> }>
  /** Le chiusure della Cassa Contanti (60-chiusura-cassa.sql). */
  chiusure?: ChiusuraCassa[]
  /** I saldi dell'estratto della banca (123-quadratura-banca.sql). */
  saldiBanca?: SaldoBanca[]
  /** I pagamenti del negozio Satispay letti dallo scarico (97-satispay-scarico.sql): in prova sono d'esempio. */
  satispayNegozio?: PagamentoNegozio[]
  /** A che punto è lo scarico: il primo confermato, l'ultimo giro. */
  satispayScarico?: { primoFatto: boolean; ultimo: string | null; errore: string | null }
  /** I movimenti della banca abbinati da soli a uno già scritto (114-importazioni.sql). */
  bancaCoperti?: CopertoBanca[]
  /** I cambi di voce dei movimenti (67-cambia-voce.sql), dal più vecchio. */
  cambiVoce?: Array<CambioVoce & { movimentoId: string }>
  /** La traccia dei collegamenti dello storico alle persone (70-movimenti-persona.sql), dal più vecchio. */
  collegamentiPersona?: Array<{ movimentoId: string; prima?: string; dopo?: string; lotto?: string; quando: string }>
  /** I dati dell'associazione per le ricevute, se la segreteria li ha cambiati. */
  enteRicevute?: EnteRicevuta
  /** Gli indirizzi degli avvisi per email: in prova nessuna mail parte. */
  avvisiIndirizzi?: { a: string | null; cc: string | null }
  /** Nascita, residenza e genitore degli iscritti importati, per persona (18-anagrafiche.sql). */
  anagrafiche?: Record<string, Anagrafica & { cambiataIl?: string }>
  /** Le tariffe dei tecnici in centesimi l'ora, per persona e per corso (78-tariffe-tecnici.sql). */
  tariffe?: Record<string, Record<string, number>>
  /** Le lettere d'incarico dei tecnici (79-lettere-incarico.sql), dalla più vecchia. */
  lettere?: Lettera[]
  /** Le ricevute dei compensi dei tecnici (80-ricevute-compensi.sql), dalla più vecchia. */
  ricevuteCompensi?: RicevutaCompenso[]
  /** Chi è venuto a provare una lezione, come le righe di `prove` (21-prove.sql). */
  prove?: ProvaLezione[]
  /** Le tessere (61-tessere.sql); un archivio salvato prima non le ha. */
  tessere?: Array<TesseraSeg & { id: string; personaId: string }>
  /** Le coppie di schede segnate «non sono doppioni» (33-non-doppioni.sql), con la più piccola prima. */
  nonDoppioni?: [string, string][]
  /** Le presenze segnalate dagli iscritti, da accogliere o rifiutare (vedi `segnalate.ts`). */
  segnalate?: Segnalata[]
  /** Le segnalazioni della segreteria, coi loro messaggi (vedi `segnalazioni.ts`). */
  segnalazioni?: Segnalazione[]
  /** Le pagine, il menu e il footer del sito (vedi `sitoProva.ts`); nasce al primo uso. */
  sito?: StatoSito
  /** Le immagini del sito (vedi `sitoImmagini.ts`); nascono al primo uso. */
  sitoImmagini?: ImmagineSito[]
  /** Dove stanno le persone nelle foto del sito, per nome del file (vedi `sitoFoto.ts`). */
  sitoPunti?: Record<string, Punto>
}

/** Come una riga di `prove` (21-prove.sql). */
export interface ProvaLezione {
  sessioneId: string
  personaId: string
  il: string
  /** Chi l'ha aggiunta, per id: l'istruttore, o la segreteria. */
  da?: string
  /** La persona è nata con questa prova (vedi `togli_prova_da`). */
  nuova: boolean
}

/** Come una riga di `presenze_istruttori` (15-presenze-istruttori.sql). */
export interface PresenzaIstruttoreProva {
  id: string
  sessioneId: string
  personaId: string
  stato: 'confermata' | 'da_confermare' | 'rifiutata'
  /** Era previsto su quella lezione quando ha messo il PIN. */
  prevista: boolean
  entratoIl: string
  /** La sala del tablet su cui ha messo il PIN. */
  sala: string
  gestitaDa?: string
  gestitaIl?: string
  /** Come è arrivata; senza, dal PIN, come le righe di prima. */
  come?: 'pin' | 'appello' | 'segreteria' | 'collega'
  /** Il collega che l'ha segnata dall'appello (`come` = 'collega'). */
  segnataDa?: string
}

// ---------------------------------------------------------------------------
// L'orario di partenza: il volantino «Corsi e attività», corretto dove il
// foglio dei costi dice altro (vale il foglio dei costi). Lunedì 1, venerdì 5.
// ---------------------------------------------------------------------------

type Orario = [giorno: number, ora: string, durata: number]
const LMV = [1, 3, 5]
const MG = [2, 4]
const ogni = (giorni: number[], ora: string, durata: number): Orario[] => giorni.map((g) => [g, ora, durata])

// I colori seguono la disciplina, non il corso: da lontano si vede se è judo o lotta.
const JUDO = '#1b8ac4'
const LOTTA = '#8b5cc4'
const PESI = '#f4c31b'
const MOTRICITA = '#16a54a'

/** Gli istruttori che si conoscono. Del cognome non si sa ancora niente. */
const ISTRUTTORI: Record<string, string> = {
  maurizio: 'Maurizio',
  maura: 'Maura',
  federico: 'Federico',
  manuel: 'Manuel',
  tiziano: 'Tiziano',
  katia: 'Katia',
  fabio: 'Fabio',
}

/** I kanji degli istruttori di prova: a Fabio manca, per vedere com'è senza. */
const KANJI_ISTRUTTORI: Record<string, string> = {
  maurizio: '龍',
  maura: '桜',
  federico: '山',
  manuel: '拳',
  tiziano: '雷',
  katia: '鷹',
}

interface Definizione {
  id: string
  nome: string
  colore: string
  sala: string
  istruttori: string[]
  capienza: number
  orari: Orario[]
  /** Seme e quantità degli iscritti inventati. */
  iscritti: [seme: number, quanti: number]
}

const CORSI: Definizione[] = [
  { id: 'judo-2', nome: 'Judo 2', colore: JUDO, sala: 'Tatami', istruttori: ['maurizio'], capienza: 20, orari: ogni(LMV, '17:00', 60), iscritti: [1, 14] },
  { id: 'judo-3', nome: 'Judo 3', colore: JUDO, sala: 'Tatami', istruttori: ['maurizio'], capienza: 20, orari: ogni(LMV, '18:00', 60), iscritti: [2, 16] },
  { id: 'judo-adulti', nome: 'Judo adulti', colore: JUDO, sala: 'Tatami', istruttori: ['maurizio'], capienza: 20, orari: ogni(LMV, '19:00', 90), iscritti: [3, 12] },
  { id: 'judo-agonisti', nome: 'Judo agonisti', colore: JUDO, sala: 'Tatami', istruttori: ['maurizio'], capienza: 16, orari: ogni(MG, '18:00', 90), iscritti: [5, 10] },

  { id: 'psicomotricita', nome: 'Psicomotricità', colore: MOTRICITA, sala: 'Motricità', istruttori: [], capienza: 12, orari: [...ogni([5], '17:00', 50), ...ogni([5], '18:10', 50)], iscritti: [6, 9] },
  { id: 'giocomotricita', nome: 'Giocomotricità', colore: MOTRICITA, sala: 'Lotta', istruttori: [], capienza: 12, orari: ogni(MG, '17:00', 50), iscritti: [7, 8] },
  { id: 'avviamento', nome: 'Avviamento arti marziali 1', colore: MOTRICITA, sala: 'Tatami', istruttori: [], capienza: 14, orari: ogni(MG, '17:00', 60), iscritti: [8, 10] },

  { id: 'lotta-2', nome: 'Lotta 2', colore: LOTTA, sala: 'Lotta', istruttori: ['maura', 'federico'], capienza: 16, orari: ogni(LMV, '17:00', 60), iscritti: [9, 12] },
  { id: 'lotta-3', nome: 'Lotta 3', colore: LOTTA, sala: 'Lotta', istruttori: ['maura', 'federico'], capienza: 16, orari: ogni([1, 2, 3, 5], '18:00', 60), iscritti: [10, 13] },

  { id: 'pesistica', nome: 'Pesistica e Mobility', colore: PESI, sala: 'Pesi', istruttori: [], capienza: 10, orari: ogni(LMV, '17:00', 60), iscritti: [11, 8] },
  { id: 'pesi-agonisti', nome: 'Pesi agonisti', colore: PESI, sala: 'Pesi', istruttori: [], capienza: 10, orari: ogni(MG, '17:00', 60), iscritti: [14, 7] },

  { id: 'aikido-2', nome: 'Aikido 2', colore: MOTRICITA, sala: 'Motricità', istruttori: ['fabio'], capienza: 14, orari: ogni([1, 4], '17:00', 60), iscritti: [15, 8] },
  { id: 'aikido-3', nome: 'Aikido 3', colore: MOTRICITA, sala: 'Motricità', istruttori: ['fabio'], capienza: 14, orari: ogni([1, 4], '18:00', 60), iscritti: [16, 9] },

  { id: 'pre-pugilistica', nome: 'Prepugilistica', colore: LOTTA, sala: 'Pesi', istruttori: ['tiziano'], capienza: 14, orari: ogni([3], '19:00', 90), iscritti: [17, 10] },
  { id: 'mga', nome: 'MGA metodo globale autodifesa', colore: LOTTA, sala: 'Lotta', istruttori: [], capienza: 14, orari: ogni([5], '19:00', 60), iscritti: [18, 9] },

  { id: 'prep-atletica', nome: 'Preparazione atletica, pesi e Mobility', colore: PESI, sala: 'Pesi', istruttori: ['maurizio', 'katia', 'manuel'], capienza: 20, orari: [...ogni(LMV, '18:00', 60), ...ogni(MG, '18:00', 60), ...ogni(MG, '19:30', 60)], iscritti: [19, 14] },
]

/**
 * Gli iscritti inventati: nomi comuni messi insieme con un generatore che dà
 * sempre lo stesso risultato, così l'elenco di un corso non cambia da un
 * caricamento all'altro.
 */
const COGNOMI = ('Rossi Russo Ferrari Esposito Bianchi Romano Colombo Ricci Marino Greco Bruno Gallo Conti De_Luca Mancini ' +
  'Costa Giordano Rizzo Lombardi Moretti Barbieri Fontana Santoro Mariani Rinaldi Caruso Ferrara Galli Martini Leone ' +
  'Longo Gentile Martinelli Vitale Lombardo Serra Coppola De_Santis Cattaneo Bellini').split(' ').map((c) => c.replace('_', ' '))
const NOMI = ('Leonardo Francesco Alessandro Lorenzo Mattia Tommaso Gabriele Andrea Riccardo Edoardo Matteo Giuseppe ' +
  'Sofia Aurora Giulia Ginevra Alice Beatrice Emma Giorgia Vittoria Ludovica Anna Martina Chiara Nicolò Pietro Elena').split(' ')

function elenco(seme: number, quanti: number): Array<{ cognome: string; nome: string }> {
  let x = seme * 9301 + 49297
  const caso = () => (x = (x * 9301 + 49297) % 233280) / 233280
  const fatti = new Map<string, { cognome: string; nome: string }>()
  while (fatti.size < quanti) {
    const p = { cognome: COGNOMI[Math.floor(caso() * COGNOMI.length)], nome: NOMI[Math.floor(caso() * NOMI.length)] }
    fatti.set(`${p.cognome} ${p.nome}`, p)
  }
  return [...fatti.values()]
}

/** L'id di una persona inventata: resta quello di prima, o le presenze salvate si staccherebbero. */
const idPersona = (p: { cognome: string; nome: string }) => `p-${`${p.cognome} ${p.nome}`.toLowerCase().replace(/[^a-z]+/g, '-')}`
export const idRicorrenza = (corsoId: string, giorno: number, ora: string) => `${corsoId}~${giorno}~${ora}`

/**
 * Certificato e pagamento inventati, uguali a ogni partenza: quasi tutti in
 * regola, e qualcuno no, per far vedere i filtri. Le date contano dall'inizio
 * della stagione, non da oggi, così una prova rifatta dice le stesse cose.
 */
function inRegolaDiProva(id: string): Pick<PersonaProva, 'certificato' | 'documento' | 'pagamento'> {
  const h = [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7)
  const giorno = (n: number) => {
    const [a, m, d] = STAGIONE.dal.split('-').map(Number)
    return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10)
  }
  const cert = h % 12
  const paga = (h >> 4) % 12
  return {
    // Qualcuno col file di prima della nuova gestione (in prova non si apre: i file stanno solo in memoria).
    certificato: cert === 0 ? undefined : { scade: giorno(cert === 1 ? -5 : cert === 2 ? 30 : 180 + cert * 20), file: cert === 3 ? 'certificato.pdf' : undefined },
    documento: (h >> 8) % 6 !== 0,
    pagamento:
      paga === 0
        ? { stato: 'da_pagare' }
        : paga === 1
          ? { stato: 'in_parte', nota: 'Manca il saldo del trimestre' }
          : paga === 2
            ? { stato: 'pagato', fino: giorno(-1) }
            : { stato: 'pagato', fino: paga % 2 ? STAGIONE.al : giorno(90) },
  }
}

/** Un giorno `AAAA-MM-GG` di tanti anni e giorni fa, da oggi: i piccoli di prova restano piccoli quando la prova si apre. */
function natoIlDa(anni: number, giorni: number): string {
  const d = new Date()
  const n = new Date(d.getFullYear() - anni, d.getMonth(), d.getDate() + giorni)
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
}

/** Come la mappa di `61-tessere.sql`: Judo, Lotta, Aikido, MGA e Avviamento chiedono FIJLKAM, la sala Pesi FIPE, gli altri niente. */
export function enteDelCorso(nome: string): string | undefined {
  if (/^(judo|lotta|aikido|mga|avviamento)/i.test(nome)) return 'FIJLKAM'
  if (/^(pesi|pesistica|preparazione atletica)/i.test(nome)) return 'FIPE'
  return undefined
}

/**
 * Le tessere di partenza: a chi è iscritto a un corso che la chiede, una tessera
 * valida fino a fine anno a quasi tutti, una scaduta a qualcuno, nessuna a un
 * altro, sempre uguali a ogni partenza (come `inRegolaDiProva`).
 */
function tessereDiProva(iscrizioni: IscrizioneProva[], corsi: Array<{ id: string; enteTessera?: string }>): NonNullable<Archivio['tessere']> {
  const ente = new Map(corsi.map((c) => [c.id, c.enteTessera]))
  const anno = Number(STAGIONE.dal.slice(0, 4))
  const fatte = new Map<string, NonNullable<Archivio['tessere']>[number]>()
  for (const i of iscrizioni) {
    const e = ente.get(i.corsoId)
    if (!e || fatte.has(`${i.personaId}|${e}`)) continue
    const h = [...i.personaId].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 11) % 10
    if (h === 0) continue
    const vecchia = h === 1
    fatte.set(`${i.personaId}|${e}`, {
      id: `t-${i.personaId}-${e}`,
      personaId: i.personaId,
      ente: e,
      tipo: h === 2 ? 'agonista' : 'praticante',
      codice: `${anno - (vecchia ? 1 : 0)}-${String(1000 + h * 97 + i.personaId.length).slice(-4)}`,
      dal: `${anno - (vecchia ? 1 : 0)}-09-01`,
      al: `${anno - (vecchia ? 1 : 0)}-12-31`,
      origine: 'rasd',
    })
  }
  return [...fatte.values()]
}

function iniziale(): Archivio {
  const persone = new Map<string, PersonaProva>()
  for (const [id, nome] of Object.entries(ISTRUTTORI)) {
    persone.set(`i-${id}`, { id: `i-${id}`, nome, cognome: '', ruolo: 'istruttore', kanji: KANJI_ISTRUTTORI[id], attiva: true, creataIl: STAGIONE.dal })
  }
  // Chi usa la prova: la segreteria che vede tutto.
  persone.set('s-prova', { id: 's-prova', nome: 'Segreteria', cognome: 'di prova', ruolo: 'staff', email: 'segreteria@esempio.it', attiva: true, creataIl: STAGIONE.dal })
  persone.set('a-prova', { id: 'a-prova', nome: 'Amministrazione', cognome: 'di prova', ruolo: 'amministrazione', email: 'amministrazione@esempio.it', attiva: true, creataIl: STAGIONE.dal })
  const iscrizioni: IscrizioneProva[] = []
  for (const c of CORSI) {
    for (const p of elenco(...c.iscritti)) {
      const id = idPersona(p)
      if (!persone.has(id)) {
        // Un'email a due su tre, come nei fogli veri: agli altri la segreteria telefona.
        const conEmail = id.length % 3 !== 0
        persone.set(id, {
          id,
          ...p,
          ruolo: 'iscritto',
          email: conEmail ? `${p.nome}.${p.cognome}`.toLowerCase().replace(/[^a-z.]+/g, '') + '@esempio.it' : undefined,
          attiva: true,
          creataIl: STAGIONE.dal,
          ...inRegolaDiProva(id),
        })
      }
      iscrizioni.push({ corsoId: c.id, personaId: id, dal: STAGIONE.dal })
    }
  }
  // Nei corsi dei piccoli: due di 5 anni senza certificato, e uno che compie 6 anni fra due settimane.
  const anagrafiche: NonNullable<Archivio['anagrafiche']> = {}
  const piccoli = iscrizioni.filter((i) => ['psicomotricita', 'giocomotricita'].includes(i.corsoId)).map((i) => i.personaId)
  piccoli.slice(0, 2).forEach((id) => (anagrafiche[id] = { natoIl: natoIlDa(5, -120) }))
  // Un adulto del primo corso compie gli anni oggi, così nella prova il segno COMPLEANNO si vede.
  const festeggiato = iscrizioni.find((i) => !piccoli.includes(i.personaId))
  if (festeggiato) anagrafiche[festeggiato.personaId] = { natoIl: nascitaOggi(28, new Date()) }
  // ...e Maura, che fa le lezioni di Lotta, così si vede anche il segno accanto a chi insegna.
  anagrafiche['i-maura'] = { natoIl: nascitaOggi(41, new Date()) }
  // Il primo senza certificato (NON SERVE), il secondo con quello valido già segnato.
  if (piccoli[0]) persone.get(piccoli[0])!.certificato = undefined
  if (piccoli[2]) {
    // Col genitore: il sollecito su WhatsApp per un minorenne si scrive a lui.
    anagrafiche[piccoli[2]] = { natoIl: natoIlDa(6, 14), genitoreNome: 'Laura', genitoreCognome: persone.get(piccoli[2])!.cognome }
    // Senza certificato: è quello che l'avviso di DA FARE deve far vedere.
    // `piccoli` viene dalle iscrizioni, che hanno sempre la persona.
    persone.get(piccoli[2])!.certificato = undefined
  }
  // Caruso Anna si è iscritta dieci giorni fa: nella prova si vede l'etichetta accanto al nome dei nuovi.
  const anna = persone.get('p-caruso-anna')
  if (anna) anna.creataIl = natoIlDa(0, -10)
  return {
    versione: VERSIONE,
    anagrafiche,
    sale: ['Tatami', 'Lotta', 'Pesi', 'Motricità'],
    corsi: CORSI.map((c) => ({
      id: c.id,
      nome: c.nome,
      colore: c.colore,
      sala: c.sala,
      istruttori: c.istruttori.map((i) => `i-${i}`),
      capienza: c.capienza,
      attivo: true,
      enteTessera: enteDelCorso(c.nome),
      ricorrenze: c.orari.map(([giorno, ora, durata]) => ({
        id: idRicorrenza(c.id, giorno, ora),
        giorno,
        ora,
        durata,
        dal: STAGIONE.dal,
        al: STAGIONE.al,
      })),
    })),
    persone: [...persone.values()],
    iscrizioni,
    lezioni: {},
    tessere: tessereDiProva(iscrizioni, CORSI.map((c) => ({ id: c.id, enteTessera: enteDelCorso(c.nome) }))),
    ...gareDiProva(iscrizioni),
  }
}

/** Tre gare attorno a oggi: una passata, una vicina con atleti e quota, una annullata. */
function gareDiProva(iscrizioni: IscrizioneProva[]): Pick<Archivio, 'gare' | 'gareAtleti'> {
  const fra = (giorni: number) => {
    const d = new Date()
    return chiaveGiorno(new Date(d.getFullYear(), d.getMonth(), d.getDate() + giorni))
  }
  const di = (corso: string) => iscrizioni.filter((i) => i.corsoId === corso).map((i) => i.personaId)
  const agonisti = [...new Set([...di('judo-agonisti').slice(0, 4), ...di('lotta-3').slice(0, 2)])]
  const gare: Gara[] = [
    { id: 'gara-passata', nome: 'Coppa d’autunno', dal: fra(-35), luogo: 'Palazzetto di Alessandria', organizzatore: 'FIJLKAM Piemonte', annullata: false, voci: [{ voce: 'Iscrizione', importo: 2500 }], accompagnatori: ['i-maurizio'] },
    {
      id: 'gara-vicina', nome: 'Trofeo Città di Varese', dal: fra(20), al: fra(21), luogo: 'PalaWhirlpool, Varese', indirizzo: 'Piazzale Gramsci, Varese', organizzatore: 'FIJLKAM Lombardia', annullata: false,
      voci: [{ voce: 'Iscrizione', importo: 3000 }, { voce: 'Trasferimento in pullman', importo: 1500 }, { voce: 'Hotel, una notte', importo: 4500 }],
      accompagnatori: ['i-maurizio', 'i-maura'],
    },
    { id: 'gara-annullata', nome: 'Torneo di Natale', dal: fra(60), luogo: 'Palestra Ods, Torino', organizzatore: 'FIJLKAM Piemonte', annullata: true, voci: [], accompagnatori: [] },
  ]
  const gareAtleti: AtletaGara[] = [
    ...agonisti.slice(0, 3).map((personaId) => ({ garaId: 'gara-passata', personaId })),
    ...agonisti.map((personaId, i) => ({ garaId: 'gara-vicina', personaId, ...(i === 0 ? { pagamento: { importo: 9000, voci: gare[1].voci.map((v) => ({ ...v })), metodo: 'Contanti', data: fra(-2) } } : {}) })),
  ]
  return { gare, gareAtleti }
}

function leggi(): Archivio {
  try {
    const g = localStorage.getItem(DOVE)
    const a = g ? (JSON.parse(g) as Archivio) : null
    // Un archivio di un'altra versione si butta: è una prova, non un registro.
    if (a && a.versione === VERSIONE && Array.isArray(a.corsi) && Array.isArray(a.persone)) {
      // Un archivio salvato prima delle tessere: la mappa dei corsi e le tessere di partenza, una volta sola.
      if (!a.tessere) {
        a.corsi = a.corsi.map((c) => ({ ...c, enteTessera: c.enteTessera ?? enteDelCorso(c.nome) }))
        a.tessere = tessereDiProva(a.iscrizioni ?? [], a.corsi)
      }
      // Un archivio salvato prima delle gare: quelle di esempio, una volta sola.
      if (!a.gare) Object.assign(a, gareDiProva(a.iscrizioni ?? []))
      // Un archivio di prima dell'email unica: il contatto era dove arrivava la posta, e diventa l'email.
      // `as` perché il campo non esiste più nel tipo: lo si legge solo dall'archivio salvato.
      a.persone = a.persone.map((p) => {
        const { emailContatto, ...resto } = p as typeof p & { emailContatto?: string }
        return emailContatto ? { ...resto, email: emailContatto } : resto
      })
      return a
    }
  } catch {
    /* si riparte da capo */
  }
  return iniziale()
}

/** L'archivio, uno per pagina: chi lo cambia chiama `salva()`. */
export const archivio = {
  dati: leggi(),
  salva() {
    try {
      localStorage.setItem(DOVE, JSON.stringify(this.dati))
    } catch {
      /* resta per questa sessione */
    }
  },
  /** Torna all'orario di partenza. */
  azzera() {
    this.dati = iniziale()
    try {
      localStorage.removeItem(DOVE)
    } catch {
      /* pazienza */
    }
  },
}

/** Il nome di un istruttore, o della persona: per le liste e le intestazioni. */
export const nomeDi = (p: Pick<PersonaProva, 'nome' | 'cognome'>) => (p.cognome ? `${p.nome} ${p.cognome}` : p.nome)

/**
 * I file dei certificati, per persona: come quelli delle richieste restano
 * solo finché la pagina è aperta, perché `localStorage` non li tiene. In
 * archivio resta che il file c'era.
 */
export const certificatiProva = new Map<string, FileSeg>()

/** Quelli mandati dall'iscritto e non ancora confermati: stesso destino, e uno solo per persona. */
export const certificatiInAttesaProva = new Map<string, FileSeg>()

export function scordaInAttesa(personaId: string) {
  const vecchio = certificatiInAttesaProva.get(personaId)
  if (vecchio?.url && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(vecchio.url)
  certificatiInAttesaProva.delete(personaId)
}

export function scordaCertificato(personaId: string) {
  const vecchio = certificatiProva.get(personaId)
  if (vecchio?.url && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(vecchio.url)
  certificatiProva.delete(personaId)
}
