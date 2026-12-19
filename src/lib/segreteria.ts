import type { StatoPresenza, StatoSessione } from './sala'
import type { Ordine } from './vestiario'
import type { SollecitiCertificato, SollecitoAMano } from './sollecitiCertificato'
import { chiaveGiorno, dataLunga, dataVera, oraDi } from './sala'
import type { RuoloPersonale } from './ruoli'
import type { IdMetodo } from './metodiPagamento'
import type { Chiusura, ContoChiusura } from './chiusure'
import type { QuadraturaDaVerificare, SaldoBanca } from './quadraturaBanca'
import type { CopertoBanca, DatoImportBanca } from './importaBanca'
import type { Cassa, CambioVoce, ChiusuraCassa, DatiGiroconto, DatiMovimento, MovimentoManuale, Stampato, VoceContabile } from './contabilita'
import type { CandidatoPersona, EsitoCollegamento, RiepilogoCollegamenti, VoceStorico } from './movimentiPersona'
import type { IncassoPrima } from './pagatoPrima'
import type { DatiLettera, Lettera } from './lettere'
import type { DatiRicevutaCompenso, RicevutaCompenso } from './compensi'
import { haUnServer } from './dati'
import type { ListaMusica } from './musica'
import type { Esercizio } from '../../timer/src/lib/esercizi'
import type { Disciplina } from '../../timer/src/lib/discipline'
import type { StatoPresenzaIstruttore } from './tablet'
import type { DatiRicevuta, EnteRicevuta, IntestatarioRicevuta, QuotaRicevuta, Ricevuta } from './ricevute'
import type { RigaAssegnata } from './assegna'
import type { StoricoSollecito } from './certificatoLink'
import { euro, mancanoDatiSocio } from './ricevute'
import type { EsitoMandata, InvioRicevuta } from './ricevuteEmail'
import type { DatiPagamentoDiretto, PagamentoDiretto } from './pagamenti'
import type { Abbinato } from './abbinaMovimenti'
import type { PagamentoSatispay } from './satispay'
import type { ContiScarico, PagamentoNegozio, StatoScarico } from './satispayScarico'
import type { VoceCorso } from './corsiDaPagare'
import { STAGIONE, stagioneDi } from './costi'
import { ESTENSIONI, MASSIMO_FILE, anniScritti, minorenne } from './richieste'
import { cfNatoIl, cfSesso, cfValido } from './codiceFiscale'
import type { Listino, ListinoLetto } from './listino'
import { nomeProprio, paroleCercate, somiglia } from './nomi'
import type { SegnalataVista } from './segnalate'
import type { Categoria, Segnalazione } from './segnalazioni'
import type { PaginaSito, VoceMenu } from './sitoPagine'
import type { PezziPagina } from './sitoPezzi'
import type { ImmagineSito } from './sitoImmagini'
import type { Punto } from './sitoFoto'
import type { OrarioSito } from './sitoOrari'
import type { LetturaSito } from './sitoStatistiche'
import type { DaDove } from './provenienza'

export type { ListaMusica } from './musica'
import type { AnteprimaUnione, IndiziDoppioni } from './doppioni'
import type { EsitoImportTessere, RigaIncrocio, RigaRasd, TesseraSeg, TipoTessera } from './tessere'
import { parolaTessera } from './tessere'

/**
 * La segreteria: il calendario della settimana, i corsi con i loro orari, gli
 * iscritti.
 *
 * Come il resto dell'app, due implementazioni dietro la stessa interfaccia:
 * `segreteriaProva` cambia l'archivio di prova sul dispositivo,
 * `segreteriaSupabase` scrive sul database, dove le policy lasciano scrivere
 * solo chi ha il ruolo `staff` e le funzioni di `05-segreteria.sql` fanno
 * seguire alle lezioni i cambi dei corsi.
 */

export interface Sala {
  id: string
  nome: string
  capienza?: number
}

export interface Istruttore {
  id: string
  nome: string
}

export interface RicorrenzaSeg {
  id: string
  /** 0 = domenica, come `getDay()`. */
  giorno: number
  ora: string
  durata: number
  dal: string
  al?: string
  /** La sala di questo giorno, quando non è quella del corso. */
  salaId?: string
  sala?: string
  /** Cosa si fa in questo giorno (vedi `AttivitaSeg`); le lezioni future lo seguono. */
  attivitaId?: string
  attivita?: string
}

export interface CorsoSeg {
  id: string
  nome: string
  colore?: string
  /** La sala di partenza: quella dei giorni che non ne hanno una loro. */
  salaId?: string
  sala?: string
  /** Chi lo insegna; il primo è quello di riferimento. */
  istruttori: Istruttore[]
  capienza?: number
  attivo: boolean
  /** Il giorno in cui è stato archiviato: i corsi da pagare contano fino a lì (`150-corso-archiviato-il.sql`). */
  archiviatoIl?: string
  /** Quale tessera chiede il corso (FIJLKAM, FIPE…); senza, nessuna (`61-tessere.sql`). */
  enteTessera?: string
  /** Gli istruttori si alternano: a lezione basta uno, agli altri non si chiede la firma. Assente senza `82-manca-la-firma.sql`. */
  bastaUno?: boolean
  /** Solo quelle ancora in corso o future: quelle chiuse restano nel registro. */
  ricorrenze: RicorrenzaSeg[]
}

export interface LezioneSeg {
  id: string
  corsoId: string
  corso: string
  colore?: string
  salaId?: string
  sala?: string
  /** Il sostituto, se c'è: vale solo per questa lezione. */
  sostitutoId?: string
  /** Cosa si fa in questa lezione: quella del giorno, o una scelta a mano. */
  attivitaId?: string
  attivita?: string
  /** L'attività è stata scelta a mano, diversa da quella del giorno: il giorno che cambia non la tocca. */
  attivitaCambiata?: boolean
  /** Chi la fa: il sostituto, o chi insegna il corso. */
  istruttori: string
  inizio: string
  fine: string
  stato: StatoSessione
  straordinaria: boolean
  iscritti: number
  capienza?: number
  /** Tutti i presenti, chi prova compreso; di questi, `prove` non sono fra gli `iscritti` (come `LezioneSala`). */
  presenti: number
  prove?: number
  /** Quanti hanno un segno qualsiasi: zero vuol dire che l'appello non c'è. */
  segnati: number
}

/** Una voce dell'elenco «Attività», con su quanti giorni e quante lezioni è. */
export interface AttivitaSeg {
  id: string
  nome: string
  /** Fuori uso: resta dov'è già, ma non si offre più nei menu. */
  attiva: boolean
  giorni: number
  lezioni: number
}

export interface IscrizioneSeg {
  corsoId: string
  dal: string
  al?: string
}

export interface PersonaSeg {
  id: string
  nome: string
  cognome: string
  /** L'unica email: per entrare nell'app e per ricevute e avvisi. Gli iscritti possono condividerla, chi ha l'accesso no (`99-email-unica.sql`). */
  email?: string
  telefono?: string
  attiva: boolean
  creataIl: string
  /** Anche quelle terminate: dicono da quando a quando. */
  iscrizioni: IscrizioneSeg[]
  certificato: CertificatoSeg
  /** La copia del documento d'identità (anche per un minore è il suo, dai 6 anni) è in segreteria, su carta. */
  documento: boolean
  /** Pagato fuori dall'app: l'eccezione scritta a mano (vedi `pagamentoDi`). */
  pagamento: PagamentoSeg
  /** Le quote associative delle sue ricevute non annullate: da qui si sa se ha pagato. */
  quote?: QuotaRicevuta[]
  /** Le altre voci delle stesse ricevute, per i corsi da pagare (`corsiDaPagare.ts`); assente se non si sono lette. */
  vociCorsi?: VoceCorso[]
  /** Centesimi pagati con Satispay dal modulo e non ancora in una ricevuta (`73-satispay.sql`). */
  satispay?: number
  /** Quanto di `satispay` è arrivato con la carta (`115-carta.sql`). */
  carta?: number
  /** Centesimi del saldo della quota arrivati con Satispay e non ancora in una ricevuta (`102-saldo-satispay.sql`). */
  saldo?: number
  /** Quanto di `satispay` è la quota intera pagata dall'area iscritti (`105-paga-quota-satispay.sql`): non copre i corsi. */
  satispayQuota?: number
  /** I corsi pagati con Satispay e non ancora in una ricevuta (`106-paga-corso-satispay.sql`), per id: ognuno copre solo sé stesso. */
  satispayCorsi?: string[]
  /** Il titolare del nucleo familiare di cui fa parte, per id (vedi `nucleo.ts`); col database lo dà `100-nucleo.sql`. */
  nucleo?: string
  /** Il genitore aggiunto per fare da titolare ai figli, che non frequenta: niente corsi, quota né certificato (`113-genitore-non-iscritto.sql`). */
  genitoreNonIscritto?: boolean
  /** `AAAA-MM-GG`, dall'anagrafica; senza, l'età non si sa e il certificato serve (vedi `serveCertificato`). */
  natoIl?: string
  /** Le sue tessere: non le dà `persone()`, le attacca `conTessere` (vedi `tessere.ts`). */
  tessere?: TesseraSeg[]
}

/**
 * Il certificato medico: fino a quando vale, e il file caricato nell'app, che
 * apre solo la segreteria. La data la scrive la segreteria leggendo il foglio.
 */
export interface CertificatoSeg {
  scade?: string
  conFile: boolean
  /** Il file è di prima della nuova gestione (senza data di caricamento): si apre come gli altri. */
  vecchio?: boolean
  /** Il giorno in cui il file è stato caricato. Resta anche dopo che il file è stato cancellato (a scadenza + 30 giorni, o con la disattivazione): dice che un file c'è stato. */
  caricatoIl?: string
  /** Il giorno in cui l'iscritto ha mandato un file che nessuno ha ancora controllato (`102-certificato-iscritto.sql`). */
  inAttesaIl?: string
  /** La scadenza scritta da chi l'ha caricato dal link (`142-certificato-link.sql`): la conferma parte da lì. */
  inAttesaScade?: string
  /** Il termine per portarlo, quello che vale (`termineCertificato`): fino a quel giorno è `atteso`, non `manca`. */
  entro?: string
  /** Il termine scritto nella scheda (`certificato_entro`, 141): all'accoglimento o spostato dalla segreteria. */
  entroScritto?: string
  /** Chi l'ha spostato e quando (`AAAA-MM-GG`), se l'ha spostato la segreteria. */
  spostatoDa?: string
  spostatoIl?: string
}

/** Un certificato mandato dall'iscritto, da confermare con la scadenza o da rifiutare. */
export interface CertificatoDaControllare {
  personaId: string
  inviatoIl: string
}

export type StatoPagamento = 'da_pagare' | 'in_parte' | 'pagato'

/**
 * Il pagamento scritto a mano: da quando lo stato si ricava dalle ricevute,
 * è l'eccezione per chi ha pagato la quota fuori dall'app (prima dell'app,
 * con una ricevuta di carta). `da_pagare` vuol dire nessuna eccezione.
 */
export interface PagamentoSeg {
  stato: StatoPagamento
  /** Fin quando vale l'eccezione; senza, fino alla fine della stagione del listino (`STAGIONE.quota.al`). */
  fino?: string
  nota?: string
}

/**
 * Nascita, residenza e genitore di chi è entrato dall'import del modulo
 * Google, che una richiesta di iscrizione non ce l'ha (`18-anagrafiche.sql`).
 * Ogni campo può mancare: il modulo di prima non chiedeva tutto.
 */
export interface Anagrafica {
  /** `AAAA-MM-GG`. */
  natoIl?: string
  natoA?: string
  codiceFiscale?: string
  indirizzo?: string
  cap?: string
  comune?: string
  genitoreNome?: string
  genitoreCognome?: string
  genitoreCodiceFiscale?: string
  /** Luogo e data di nascita del genitore, come sono scritti nel modulo. */
  genitoreNato?: string
  /** Le sigle delle province e l'IBAN servono solo ai tecnici, per lettera d'incarico e compensi (`78-tariffe-tecnici.sql`). */
  provinciaNascita?: string
  provincia?: string
  iban?: string
}

/** Quanto prende un tecnico per un'ora di lezione in un corso. */
export interface Tariffa {
  corsoId: string
  corso: string
  centesimi: number
}

/** I dati anagrafici di una persona e da dove vengono: dal modulo dell'app o dall'import. */
export interface AnagraficaDi {
  dati: Anagrafica
  /** `segreteria`: dall'import o corretti dalla scheda (`anagrafiche`). */
  da: 'modulo' | 'segreteria'
}

/**
 * Le sigle delle province, anche quelle che non ci sono più (si nasce dove si
 * è nati), ed EE per l'estero: le stesse di `luoghi.json`. Una sigla
 * inventata finirebbe sulla lettera d'incarico.
 */
const PROVINCE = new Set(
  'AG AL AN AO AP AQ AR AT AV BA BG BI BL BN BO BR BS BT BZ CA CB CE CH CI CL CN CO CR CS CT CZ EE EN FC FE FG FI FM FO FR FU GE GO GR IM IS KR LC LE LI LO LT LU MB MC ME MI MN MO MS MT NA NO NU OG OR OT PA PC PD PE PG PI PL PN PO PR PS PT PU PV PZ RA RC RE RG RI RM RN RO SA SI SO SP SR SS SU SV TA TE TN TO TP TR TS TV UD VA VB VC VE VG VI VR VS VT VV ZA'.split(' '),
)

/** La forma e le due cifre di controllo (modulo 97): una cifra sbagliata a mano non passa. */
function ibanGiusto(iban: string): boolean {
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(iban)) return false
  const cifre = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (l) => String(l.charCodeAt(0) - 55))
  let resto = 0
  for (const c of cifre) resto = (resto * 10 + Number(c)) % 97
  return resto === 1
}

/** Il modulo di iscrizione non li chiede: sono sempre quelli scritti dalla segreteria. */
export const SOLO_SEGRETERIA: Array<keyof Anagrafica> = ['provinciaNascita', 'provincia', 'iban']

/**
 * Quando vince la richiesta di iscrizione (più recente), province e IBAN
 * restano quelli della segreteria: se no un MODIFICA partito da lì, che
 * sostituisce tutta la riga, li cancellerebbe. La stessa per il database e
 * per la prova.
 */
export function conDatiDellaSegreteria(vince: AnagraficaDi | null, daSegreteria: Anagrafica | null): AnagraficaDi | null {
  if (!vince || vince.da === 'segreteria' || !daSegreteria) return vince
  const tenuti = Object.fromEntries(SOLO_SEGRETERIA.flatMap((k) => (daSegreteria[k] ? [[k, daSegreteria[k]]] : [])))
  return { dati: { ...vince.dati, ...tenuti }, da: vince.da }
}

/** «Torino (TO)»: un luogo con la sigla della provincia, se c'è. Come va sulla lettera e sulla ricevuta. */
export const conProvincia = (luogo?: string, provincia?: string) => [luogo, provincia && `(${provincia})`].filter(Boolean).join(' ')

/** I limiti di `anagrafiche` (18-anagrafiche.sql), detti prima di salvare. `null` se va bene. */
export function cosaNonVaAnagrafica(a: Anagrafica, oggi = chiaveGiornoOggi()): string | null {
  if (a.natoIl && /^\d{4}-\d{2}-\d{2}$/.test(a.natoIl) && !dataVera(a.natoIl)) return 'Questa data di nascita non esiste: controlla giorno e mese'
  if (a.natoIl && (!dataVera(a.natoIl) || a.natoIl > oggi)) return 'La data di nascita non è giusta'
  if (a.codiceFiscale && !/^[A-Z0-9]{16}$/.test(a.codiceFiscale)) return 'Il codice fiscale ha sedici lettere e cifre'
  if (a.genitoreCodiceFiscale && !/^[A-Z0-9]{16}$/.test(a.genitoreCodiceFiscale)) return 'Il codice fiscale del genitore ha sedici lettere e cifre'
  if (a.cap && !/^\d{5}$/.test(a.cap)) return 'Il CAP ha cinque cifre'
  if ((a.provincia && !PROVINCE.has(a.provincia)) || (a.provinciaNascita && !PROVINCE.has(a.provinciaNascita))) return 'La provincia è la sigla di due lettere'
  if (a.iban && !ibanGiusto(a.iban)) return "L'IBAN non è giusto"
  const lunghi: Array<[keyof Anagrafica, number, string]> = [
    ['natoA', 80, 'Il luogo di nascita'], ['comune', 80, 'Il comune'], ['indirizzo', 160, "L'indirizzo"],
    ['genitoreNome', 80, 'Il nome del genitore'], ['genitoreCognome', 80, 'Il cognome del genitore'], ['genitoreNato', 120, 'La nascita del genitore'],
  ]
  for (const [k, n, cosa] of lunghi) if ((a[k]?.length ?? 0) > n) return `${cosa} è troppo lungo: al massimo ${n} caratteri`
  return null
}

/** Come si salva: spazi in più via, il nome del genitore come un nome, i codici fiscali in maiuscolo e senza spazi. */
export function pulisciAnagrafica(a: Anagrafica): Anagrafica {
  const x: Record<string, string> = {}
  for (const [k, v] of Object.entries(a)) if (typeof v === 'string' && v.trim()) x[k] = v.trim().replace(/\s+/g, ' ')
  for (const k of ['codiceFiscale', 'genitoreCodiceFiscale', 'cap', 'provincia', 'provinciaNascita', 'iban']) if (x[k]) x[k] = x[k].toUpperCase().replace(/\s/g, '')
  for (const k of ['genitoreNome', 'genitoreCognome']) if (x[k]) x[k] = nomeProprio(x[k])
  return x as Anagrafica
}

const chiaveGiornoOggi = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Un file da aprire: il link vale poco, col database dieci minuti. */
export interface FileSeg {
  url: string
  pdf: boolean
}

export interface Frequenza {
  presenti: number
  dovute: number
}

/** «Viene poco»: meno di metà delle lezioni, su almeno tre che ha avuto. */
export const vienePoco = (f?: Frequenza) => !!f && f.dovute >= 3 && f.presenti / f.dovute < 0.5

/** Quanto è piena la barretta dei 30 GIORNI, da 0 a 100; senza lezioni avute niente barretta. */
export const percentualeBarra = (f?: Frequenza): number | null => (f && f.dovute ? Math.min(100, Math.round((f.presenti / f.dovute) * 100)) : null)

export interface StoricoSeg {
  sessioneId: string
  inizio: string
  corso: string
  stato: StatoPresenza | null
}

export interface DatiCorso {
  id?: string
  nome: string
  salaId?: string
  istruttori: string[]
  capienza?: number
  colore?: string
  /** In maiuscolo; vuoto o assente: il corso non chiede una tessera. */
  enteTessera?: string
  /** Assente: resta com'era (senza `82-manca-la-firma.sql` la colonna non c'è). */
  bastaUno?: boolean
}

/** Una lezione passata con il suo appello, per il resoconto delle presenze. */
export interface RigaRegistro {
  sessioneId: string
  corsoId: string
  corso: string
  sala?: string
  istruttori: string
  inizio: string
  stato: StatoSessione
  /** Gli iscritti di quel giorno, con il loro segno. */
  appello: Array<{ personaId: string; nome: string; cognome: string; stato: StatoPresenza | null }>
}

/** Chi è venuto a provare una lezione, per richiamarlo (21-prove.sql). */
export interface ProvaSeg {
  sessioneId: string
  personaId: string
  nome: string
  cognome: string
  telefono?: string
  corsoId: string
  corso: string
  inizio: string
  /** Chi l'ha aggiunta all'appello, quando si sa. */
  da?: string
  /** Da allora si è iscritto a un corso. */
  iscritto: boolean
}

/**
 * Una lezione già cominciata, coi suoi numeri: per STATISTICHE, che guarda
 * mesi interi e non vuole l'appello nome per nome (22-statistiche.sql).
 */
export interface LezioneStat {
  sessioneId: string
  corsoId: string
  corso: string
  colore?: string
  capienza?: number
  sala?: string
  inizio: string
  stato: StatoSessione
  /** Chi l'ha fatta: il sostituto, o chi insegna il corso. */
  istruttori: string[]
  sostituto: boolean
  /** Gli iscritti di quel giorno, e i loro segni: zero segni vuol dire che l'appello non c'è. */
  iscritti: number
  presenti: number
  assenti: number
  giustificati: number
  /** Presenti senza essere iscritti: chi è venuto a provare. */
  prove: number
}

/** Le ricevute di un mese, senza le annullate. Importi in centesimi. */
export interface IncassoMese {
  /** `AAAA-MM`. */
  mese: string
  ricevute: number
  totale: number
  pagato: number
}

export interface Statistiche {
  lezioni: LezioneStat[]
  /** `null` dove le ricevute non ci sono (16-ricevute.sql). */
  incassi: IncassoMese[] | null
}

export interface PersonaleSeg {
  id: string
  nome: string
  cognome: string
  email?: string
  ruolo: 'istruttore' | 'staff' | 'amministrazione'
  /** Di segreteria o di amministrazione, e insegna anche: vedi `ruoli.ts`. */
  ancheIstruttore: boolean
  /** Di segreteria, e cura anche i conti: vedi `ruoli.ts`. */
  ancheAmministrazione: boolean
  attiva: boolean
  /** Ha già fatto l'accesso almeno una volta: il suo account è legato. */
  collegato: boolean
  haPin: boolean
  corsi: string[]
  /** Il suo segno, per riconoscerlo a colpo d'occhio (vedi `kanji.ts`). */
  kanji?: string
}

/** Un timer arrivato in fondo (o fermato prima), sul tablet o sul telefono di un istruttore. */
export interface AllenamentoSeg {
  id: string
  nome: string
  finitoIl: string
  secondi: number
  completato: boolean
  /** La lezione in cui è partito, se c'era: il corso. */
  corso?: string
  /** Chi l'ha fatto partire: un istruttore, o il tablet di una sala. */
  chi: string
}

/**
 * Un istruttore entrato col PIN sul tablet di una sala durante una lezione:
 * confermata da sola se era previsto, se no da confermare qui.
 */
export interface PresenzaIstruttoreSeg {
  id: string
  sessioneId: string
  corso: string
  colore?: string
  inizio: string
  fine: string
  personaId: string
  nome: string
  /** Chi doveva farla: il sostituto, o chi insegna il corso. */
  previsti: string
  /** La sala del tablet su cui ha messo il PIN. */
  sala?: string
  stato: StatoPresenzaIstruttore
  /** Era previsto quando è entrato: la conferma è arrivata da sola. */
  prevista: boolean
  entratoIl: string
  gestitaIl?: string
  gestitaDa?: string
  /** Come è arrivata: dal PIN, dall'appello che ha fatto, o scelta dalla segreteria fra i previsti. */
  come: ComePresenzaIstruttore
  /** Il nome del collega che l'ha segnata dall'appello, se `come` è 'collega'. */
  segnataDa?: string
  /** Gli stessi di `previsti`, con l'id: per segnare «c'era» chi non ha una presenza. */
  previstiElenco?: Array<{ id: string; nome: string }>
  /** La lezione è stata annullata: non si segna più nessuno. */
  annullata?: boolean
  /** Il corso è di quelli dove a lezione basta uno (`Corso.bastaUno`). */
  bastaUno?: boolean
}

/**
 * I previsti senza una presenza su quella lezione, per il «+ Nome c'era» di
 * PRESENZE ISTRUTTORI: solo sulla prima riga della lezione fra quelle che si
 * vedono (`viste`, coi filtri e l'ordine), così due righe non lo ripetono; chi
 * ha già una presenza lo dicono `tutte`, anche quelle nascoste dai filtri.
 * Solo le lezioni già cominciate delle ultime due settimane: dove gli
 * istruttori si alternano chi non c'era resta senza presenza, e su mesi di
 * lezioni il link sarebbe ovunque.
 */
/** Per quanti giorni indietro la segreteria trova «+ Nome c'era». */
export const GIORNI_CERA = 14

export function previstiSenzaPresenza(x: PresenzaIstruttoreSeg, viste: PresenzaIstruttoreSeg[], tutte: PresenzaIstruttoreSeg[]): Array<{ id: string; nome: string }> {
  const inizio = new Date(x.inizio).getTime()
  if (inizio > Date.now() || inizio < Date.now() - GIORNI_CERA * 24 * 60 * 60_000) return []
  if (x.annullata || viste.find((y) => y.sessioneId === x.sessioneId)?.id !== x.id) return []
  return (x.previstiElenco ?? []).filter((p) => !tutte.some((y) => y.sessioneId === x.sessioneId && y.personaId === p.id))
}

/** Dal PIN, dall'appello che ha fatto, segnata da un collega nell'appello, o scelta dalla segreteria. */
export type ComePresenzaIstruttore = 'pin' | 'appello' | 'segreteria' | 'collega'

/**
 * Come è arrivata una presenza, per la riga di PRESENZE ISTRUTTORI: `come`
 * sotto l'ora d'entrata, `nota` sotto lo stato quando nessuno della
 * segreteria l'ha ancora guardata (chi l'ha guardata lo scrive la riga).
 */
export function comeArrivata(x: Pick<PresenzaIstruttoreSeg, 'come' | 'sala' | 'prevista' | 'segnataDa'>): { come: string; nota: string } {
  if (x.come === 'collega') {
    const chi = x.segnataDa ?? 'un collega'
    return { come: `segnata da ${chi} nell’appello`, nota: `da ${chi}: era prevista` }
  }
  if (x.come === 'segreteria') return { come: 'scelto in segreteria', nota: '' }
  const come = x.come === 'appello' ? 'ha fatto l’appello' : x.sala ? `tablet ${x.sala}` : 'col PIN'
  return { come, nota: x.prevista ? (x.come === 'appello' ? 'da sé: appello, era previsto' : 'da sé: era previsto') : '' }
}

/**
 * Una lezione tenuta (passata, con qualcuno presente) in cui nessun
 * istruttore ha una presenza: la segreteria sceglie chi c'era fra i previsti
 * (23-istruttori-dalle-lezioni.sql).
 */
export interface LezioneSenzaIstruttore {
  sessioneId: string
  corso: string
  colore?: string
  inizio: string
  fine: string
  sala?: string
  presenti: number
  /** Chi doveva farla; `stato` se ha già una presenza, col PIN o dall'appello. */
  previsti: Array<{ id: string; nome: string; stato?: StatoPresenzaIstruttore }>
}

export interface Impostazioni {
  mesiPresenze: number
  giorniCalendario: number
  /**
   * Il primo e l'ultimo giorno dei corsi, `AAAA-MM-GG`, o `null` se non
   * scritti. Con la fine il calendario si prepara fino a lì invece che per
   * `giorniCalendario`. `undefined` quando il database non li ha ancora
   * (`12-calendario-da-se.sql` da rilanciare).
   */
  inizioCorsi?: string | null
  fineCorsi?: string | null
  /**
   * I metodi di pagamento spenti da REGOLE → COME SI PAGA (`IdMetodo`);
   * `undefined` quando il database non ha ancora la colonna
   * (`126-metodi-pagamento.sql` da lanciare): sono tutti accesi.
   */
  metodiSpenti?: IdMetodo[]
  /** I giorni per portare il certificato (1–120); `undefined` senza `141-certificato-dopo.sql`. */
  certificatoGiorni?: number
  /** I solleciti del certificato per email; `undefined` senza `143-solleciti-certificato.sql`. */
  sollecitiCertificato?: SollecitiCertificato
}

export interface DatiPersona {
  id?: string
  nome: string
  cognome: string
  email?: string
  telefono?: string
}

/** Quando la segreteria ha aperto l'ultimo sollecito su WhatsApp, e chi (vuoto se non si sa). */
export interface UltimoSollecito {
  quando: string
  da: string
}

export interface DatiSegreteria {
  readonly modo: 'prova' | 'supabase'

  sale(): Promise<Sala[]>
  istruttori(): Promise<Istruttore[]>

  /** Le lezioni fra due giorni, estremi inclusi, anche annullate. */
  settimana(da: Date, a: Date): Promise<LezioneSeg[]>
  /** I giorni (`AAAA-MM-GG`) con almeno una lezione fra due date, anche annullata: per il calendario. Più leggera di `settimana`: legge solo le date, non scrive. */
  giorniConLezioni(da: Date, a: Date): Promise<string[]>
  aggiornaLezione(
    sessioneId: string,
    cambi: { stato?: StatoSessione; sostitutoId?: string | null; salaId?: string | null; attivitaId?: string | null },
  ): Promise<void>
  /** La lezione torna all'attività del suo giorno. */
  attivitaComeIlGiorno(sessioneId: string): Promise<void>
  /** Una lezione in più, fuori dalle ricorrenze. */
  straordinaria(corsoId: string, inizio: Date, durata: number): Promise<void>
  /** Toglie una lezione straordinaria; quelle con un appello restano. */
  togliLezione(sessioneId: string): Promise<void>
  /** Fin dove è pronto il calendario, e lo allunga di due mesi da oggi. */
  prontoFino(): Promise<string | null>
  rigenera(): Promise<number>
  /** Le chiusure della palestra (118-chiusure.sql); `null` se il file non è ancora lanciato. */
  chiusurePalestra(): Promise<Chiusura[] | null>
  /** Quante lezioni chiuderebbe il periodo, senza cambiare niente. */
  contaChiusura(dal: string, al: string, salaId: string | null): Promise<ContoChiusura>
  /** Annulla le lezioni del periodo e ricorda la chiusura. */
  chiudi(dal: string, al: string, salaId: string | null): Promise<{ id: string; lezioni: number }>
  /** Rimette com'erano le lezioni ancora annullate dalla chiusura, e la cancella: quante ne sono tornate. */
  togliChiusura(id: string): Promise<number>

  corsi(): Promise<CorsoSeg[]>
  salvaCorso(c: DatiCorso): Promise<string>
  archiviaCorso(corsoId: string, attivo: boolean): Promise<void>
  /** `rigenera: false` quando se ne aggiungono tante e il calendario si allunga dopo, una volta sola. */
  aggiungiRicorrenza(corsoId: string, r: { giorno: number; ora: string; durata: number; salaId?: string; attivitaId?: string }, opzioni?: { rigenera?: boolean }): Promise<void>
  /** Un giorno in un'altra sala; `null` lo rimette nella sala del corso. Le lezioni future lo seguono. */
  salaRicorrenza(ricorrenzaId: string, salaId: string | null): Promise<void>
  /** Un'attività per un giorno; `null` la toglie. Le lezioni future che la seguivano la cambiano con lui. */
  attivitaRicorrenza(ricorrenzaId: string, attivitaId: string | null): Promise<void>
  /**
   * L'elenco delle attività, in ordine. `manca` dice quale file va lanciato
   * quando il database non ce l'ha ancora: l'elenco è vuoto e nessuna lezione ne ha una.
   */
  attivita(): Promise<{ elenco: AttivitaSeg[]; manca?: string }>
  /** Una nuova, o con `id` la rinomina (una riga: il nome nuovo si vede ovunque). Dà l'id. */
  salvaAttivita(a: { id?: string; nome: string }): Promise<string>
  attivaAttivita(id: string, attiva: boolean): Promise<void>
  /** Solo una mai usata: se è su un giorno o su una lezione, il motivo dice cosa fare. */
  eliminaAttivita(id: string): Promise<void>
  togliRicorrenza(ricorrenzaId: string): Promise<void>

  persone(): Promise<PersonaSeg[]>
  /** Negli ultimi trenta giorni, per persona. */
  frequenze(): Promise<Map<string, Frequenza>>
  storico(personaId: string, quante: number): Promise<StoricoSeg[]>
  salvaPersona(p: DatiPersona): Promise<string>
  attivaPersona(personaId: string, attiva: boolean): Promise<void>
  /** `dal`: da quando, se non è oggi (l'import dei fogli usa il giorno della risposta). Vale per un'iscrizione nuova o ripresa, non per una in corso. */
  iscrivi(personaId: string, corsoId: string, dal?: string): Promise<void>
  termina(personaId: string, corsoId: string): Promise<void>
  /** «Cambia la data» / «Dai una data»: il termine per portare il certificato di una persona sola, fino a 120 giorni da oggi (141). */
  cambiaTermineCertificato(personaId: string, entro: string): Promise<void>
  /** Solo la data di scadenza del certificato: il file, se c'è, resta. */
  salvaCertificato(personaId: string, scade: string): Promise<void>
  /**
   * Il file del certificato e la data insieme, in un gesto solo: il file nuovo
   * prende il posto del vecchio, che si cancella. Se qualcosa non va non cambia niente.
   */
  caricaCertificato(personaId: string, file: File, scade: string): Promise<void>
  /** Toglie la data e il file. */
  togliCertificato(personaId: string): Promise<void>
  /** Il file del certificato, o `null` se non c'è: il link vale dieci minuti. */
  apriCertificato(personaId: string): Promise<FileSeg | null>
  /** I certificati mandati dagli iscritti e non ancora controllati, dal più vecchio. */
  certificatiDaControllare(): Promise<CertificatoDaControllare[]>
  /** Il file mandato dall'iscritto e non ancora confermato, o `null`: il link vale dieci minuti. */
  apriCertificatoInAttesa(personaId: string): Promise<FileSeg | null>
  /** Il file mandato diventa il certificato, con la scadenza scritta qui; quello di prima va via. */
  confermaCertificatoIscritto(personaId: string, scade: string): Promise<void>
  /** Il file mandato non va: si cancella, e l'iscritto può rimandarlo. */
  rifiutaCertificatoIscritto(personaId: string): Promise<void>
  /** Se la copia del documento d'identità è in segreteria. */
  salvaDocumento(personaId: string, inSegreteria: boolean): Promise<void>
  salvaPagamento(personaId: string, p: PagamentoSeg): Promise<void>

  /**
   * Le tessere di tutti (`61-tessere.sql`). `manca` dice che il database non ha
   * ancora il file: l'elenco è vuoto e l'app lo dice invece di mostrare «nessuna tessera».
   */
  tessere(): Promise<{ elenco: TesseraSeg[]; manca?: boolean }>
  /** Gli incassi del vecchio programma nella stagione, per il filtro «Pagato nel vecchio programma» (`71-pagato-vecchio-programma.sql`). `manca`: il database non ha il file, il filtro non si offre. */
  pagatoPrima(): Promise<{ elenco: IncassoPrima[]; manca?: boolean }>
  /** Il foglio del RASD: con `soloProva` dice cosa farebbe senza scrivere, se no scrive le nuove. */
  importaTessere(righe: RigaRasd[], soloProva: boolean): Promise<EsitoImportTessere>
  /** Una tessera scritta a mano; vale fino al 31 dicembre dell'anno di `dal`. */
  aggiungiTessera(t: { personaId: string; ente: string; tipo: TipoTessera; codice: string; dal: string; origine?: 'rasd' | 'manuale' }): Promise<void>
  /** Si toglie, non si cambia: l'import dell'RASD si rifà. */
  togliTessera(id: string): Promise<void>

  /** Le presenze segnalate dagli iscritti (vedi `segnalate.ts`); per ora solo in prova, col database non ci sono. */
  segnalate?(): Promise<SegnalataVista[]>
  gestisciSegnalata?(id: string, accogli: boolean): Promise<void>
  /** Le segnalazioni della segreteria, coi loro messaggi (vedi `segnalazioni.ts`). */
  segnalazioni(): Promise<Segnalazione[]>
  /** Apre una segnalazione e dice il suo id, così il filo nuovo si apre da sé. */
  apriSegnalazione(titolo: string, testo: string, categoria: Categoria, allegati?: File[]): Promise<string>
  /** Con `allegati`, se qualche file non parte il messaggio c'è lo stesso: lancia `AllegatiNonPartiti`. */
  rispondiSegnalazione(id: string, testo: string, allegati?: File[]): Promise<void>
  /** Toglie un allegato (solo chi l'ha mandato): file e riga, e nel filo resta la traccia. */
  togliAllegato(id: string): Promise<void>
  /** Un link per aprire un allegato: scade presto, se ne chiede uno nuovo ogni volta. */
  linkAllegato(id: string): Promise<string>
  /** La chiude, o con `false` la riapre. */
  chiudiSegnalazione(id: string, chiusa: boolean): Promise<void>
  /** Cambia la categoria di un filo: una scelta sbagliata non resta sbagliata. */
  categoriaSegnalazione(id: string, categoria: Categoria): Promise<void>

  /** Le pagine del sito della palestra, con bozza e pubblicato (vedi `sitoPagine.ts`). */
  sitoPagine(): Promise<PaginaSito[]>
  /** Il menu in alto e il footer del sito. */
  sitoMenu(): Promise<{ menu: VoceMenu[]; footer: VoceMenu[] }>
  /** Una pagina nuova, solo bozza; dice il suo id. Con `pezzi` nasce a pezzi (serve `62-sito-pezzi.sql`). */
  nuovaPaginaSito(titolo: string, slug: string, pezzi?: PezziPagina): Promise<string>
  /** Salva la bozza; `versione` è quella che si aveva in mano, e dice la nuova. Se nel frattempo è cambiata lancia un errore. */
  salvaBozzaSito(id: string, versione: number, dati: { titolo: string; descrizione: string; bozza: string }): Promise<number>
  /** Come `salvaBozzaSito` per una pagina a pezzi: salva i pezzi e il testo piatto che ne esce. */
  salvaBozzaPezziSito(id: string, versione: number, dati: { titolo: string; descrizione: string; pezzi: PezziPagina }): Promise<number>
  /** La bozza diventa il testo del sito. Dice la nuova versione. */
  pubblicaPaginaSito(id: string, versione: number): Promise<number>
  /** Cambia l'indirizzo; il vecchio porta al nuovo. */
  cambiaIndirizzoSito(id: string, slug: string): Promise<void>
  nascondiPaginaSito(id: string, nascosta: boolean): Promise<void>
  /** I corsi da cui viene l'orario della pagina (vuoto = orario scritto a mano). Non tocca la bozza: serve `68-sito-orario.sql`. */
  collegaCorsiSito(id: string, corsi: string[]): Promise<void>
  cancellaPaginaSito(id: string): Promise<void>
  /** Riscrive il menu o il footer con queste voci, nell'ordine dato. */
  salvaMenuSito(dove: 'menu' | 'footer', voci: VoceMenu[]): Promise<void>
  /** Le immagini caricate per le pagine del sito, la più recente prima (vedi `sitoImmagini.ts`). */
  sitoImmagini(): Promise<ImmagineSito[]>
  /** Carica un'immagine (JPEG, PNG o WebP; se pesa troppo la rimpicciolisce); il nome lo decide l'app. */
  caricaImmagineSito(file: File): Promise<ImmagineSito>
  /** Toglie l'immagine e, con lei, il suo punto. */
  cancellaImmagineSito(nome: string): Promise<void>
  /** Dove stanno le persone in ogni foto del sito, per nome del file (vedi `sitoFoto.ts`). */
  sitoPunti(): Promise<Record<string, Punto>>
  /** Salva (o sposta) il punto di una foto; un punto fuori da 0..100 si rifiuta. Il sito lo prende al giro dopo. */
  salvaPuntoSito(nome: string, punto: Punto): Promise<void>
  /** Gli orari che la pagina «Orari» del sito mostra (`orari_sito()`, vedi `sitoOrari.ts`): in prova, quelli del calendario di prova. */
  orariSito(): Promise<OrarioSito[]>

  /**
   * Il nucleo familiare (vedi `nucleo.ts`): mette una persona nel nucleo di
   * un titolare, la toglie, o la fa titolare al posto di quello di prima.
   * Col database sono le funzioni di `100-nucleo.sql`.
   */
  mettiNelNucleo(personaId: string, titolareId: string): Promise<void>
  togliDalNucleo(personaId: string): Promise<void>
  /**
   * Il genitore che non frequenta, titolare del nucleo di un figlio
   * minorenne: una persona nuova col segno `genitoreNonIscritto` e il codice
   * fiscale, e il figlio nel suo nucleo. Torna l'id. Col database è
   * `aggiungi_genitore` di `113-genitore-non-iscritto.sql`.
   */
  aggiungiGenitore(figlioId: string, genitore: { nome: string; cognome: string; codiceFiscale: string }): Promise<string>
  rendiTitolare(personaId: string): Promise<void>

  /** Le ricevute di una persona, o tutte, dalla più recente; anche le annullate. */
  ricevute(personaId?: string): Promise<Ricevuta[]>
  /** Il numero che prenderà la prossima ricevuta di quell'anno. */
  prossimoNumero(anno: number): Promise<number>
  /**
   * I dati del socio per una ricevuta nuova: quelli dell'ultima ricevuta,
   * se c'è; se no quelli di `anagraficaDi`; se no nome e cognome.
   */
  intestatarioDi(personaId: string): Promise<IntestatarioRicevuta>
  /**
   * Scrive i dati anagrafici che ci sono in `a`; quelli che mancano restano
   * com'erano, così un'altra risposta del modulo aggiunge e non cancella.
   * Con `sostituisci` (la MODIFICA della scheda) `a` è tutto: un campo vuoto
   * si cancella.
   */
  salvaAnagrafica(personaId: string, a: Anagrafica, sostituisci?: boolean): Promise<void>
  /**
   * Nascita, residenza e genitore da mostrare nella scheda e da mettere
   * sulle ricevute: i più recenti fra quelli della richiesta di iscrizione
   * accolta e quelli scritti in segreteria (dall'import o dalla scheda).
   * `null` se non ce ne sono.
   */
  anagraficaDi(personaId: string): Promise<AnagraficaDi | null>
  /** Le tariffe orarie di un tecnico, una per corso (`78-tariffe-tecnici.sql`). */
  tariffe(personaId: string): Promise<Tariffa[]>
  /** Scrive la tariffa di un corso in centesimi l'ora; `null` la toglie. */
  salvaTariffa(personaId: string, corsoId: string, centesimi: number | null): Promise<void>
  /** Le lettere d'incarico di un tecnico, dalla più nuova, anche le sostituite (`79-lettere-incarico.sql`). */
  lettere(personaId: string): Promise<Lettera[]>
  /** Fa la lettera; se ce n'è già una valida per la stagione, la sostituisce (`fai_lettera_incarico`). */
  faiLettera(dati: DatiLettera): Promise<Lettera>
  /** Il foglio firmato è tornato, o no: l'unica cosa che si cambia di una lettera fatta. */
  segnaFirmata(letteraId: string, firmata: boolean): Promise<void>
  /** Le ricevute dei compensi di un tecnico, o di tutti, dalla più nuova, anche le annullate (`80-ricevute-compensi.sql`). */
  ricevuteCompensi(personaId?: string): Promise<RicevutaCompenso[]>
  /** Fa la ricevuta del mese (`fai_ricevuta_compenso`); se ce n'è già una non annullata, dice di annullarla prima. */
  faiRicevutaCompenso(dati: DatiRicevutaCompenso): Promise<RicevutaCompenso>
  /** Fa una ricevuta di compenso extra, oltre a quella del mese (`fai_ricevuta_compenso_extra` in `96-compensi-extra.sql`): il tecnico dalla sua scheda. */
  faiRicevutaCompensoExtra(dati: { personaId: string; mese: string; descrizione: string; importo: number }): Promise<RicevutaCompenso>
  /** Cambia descrizione e importo di una extra finché non è pagata. */
  modificaRicevutaCompensoExtra(id: string, dati: { descrizione: string; importo: number }): Promise<RicevutaCompenso>
  annullaRicevutaCompenso(id: string): Promise<void>
  /** Il foglio firmato è tornato, o no: l'unica cosa che si cambia di una ricevuta fatta. */
  segnaFirmataCompenso(id: string, firmata: boolean): Promise<void>
  /** Paga una o più ricevute dello stesso tecnico con un movimento solo in CONTABILITÀ (`paga_compensi`). */
  pagaCompensi(ids: string[], data: string, cassaId: string): Promise<void>
  /** Paga le ricevute con un'uscita già nel Conto Corrente, invece di scriverne una (`abbina_compensi_movimento`, 154). */
  abbinaCompensiMovimento(ids: string[], movimentoId: string): Promise<void>
  /**
   * Fa la ricevuta, col suo numero (`emetti_ricevuta` in `16-ricevute.sql`). Con `pagamentoId` la fa da un pagamento
   * a mano e lo annulla insieme (`emetti_ricevuta_da_pagamento` in `89-pagamento-diventa-ricevuta.sql`).
   */
  emettiRicevuta(r: DatiRicevuta, satispayId?: string, pagamentoId?: string): Promise<Ricevuta>
  /**
   * I pagamenti Satispay dal modulo di iscrizione, anche in attesa e non
   * andati (`73-satispay.sql`); vuoto senza il file. Con `satispayId`,
   * `emettiRicevuta` fa la ricevuta col pagamento già dentro, una volta sola.
   */
  pagamentiSatispay(): Promise<PagamentoSatispay[]>
  /** La annulla: resta, col suo numero, e il PDF dice ANNULLATA. */
  annullaRicevuta(id: string): Promise<void>
  /**
   * Manda la ricevuta in PDF all'email della persona, lo stesso PDF che si scarica: l'indirizzo lo sceglie
   * il database (Edge Function `ricevuta-email`, `76-ricevute-email.sql`). Non lancia: com'è andata, anche quando manca
   * il file o la funzione, sta nell'esito, perché la ricevuta è già fatta e la mail è un di più.
   */
  mandaRicevuta(id: string): Promise<EsitoMandata>
  /** I tentativi di mandare le ricevute di una persona, dal più vecchio; vuoto senza 76-ricevute-email.sql. Li legge la segreteria. */
  inviiRicevute(personaId: string): Promise<InvioRicevuta[]>
  /** Data ed esito dei tentativi di una ricevuta, senza indirizzo: per l'amministrazione in IL PAGAMENTO. Vuoto senza il file. */
  esitiInvioRicevuta(id: string): Promise<InvioRicevuta[]>
  /** Da quando le ricevute si mandano per email; `null` senza 76-ricevute-email.sql. */
  ricevuteEmailDal(): Promise<string | null>
  /** Segna che la segreteria ha aperto il sollecito su WhatsApp di una persona attiva (`85-solleciti.sql`); `null` senza il file. */
  segnaSollecito(personaId: string): Promise<string | null>
  /** Lo stesso, col link per il certificato messo nel messaggio (`142-certificato-link.sql`). */
  segnaSollecitoLink(personaId: string, linkId: string): Promise<string | null>
  /** Il link per caricare il certificato senza password (Edge Function `certificato`); null senza 142 o se non si prepara: il messaggio parte senza. */
  linkCertificato(personaId: string): Promise<{ codice: string; id: string } | null>
  /** I solleciti di una persona, dal più recente, con canale e apertura del link; vuoto senza 142. */
  sollecitiDi(personaId: string): Promise<StoricoSollecito[]>
  /** DA FARE: chi aspetta un sollecito del certificato e non ha un'email; vuoto senza 143. */
  sollecitiAMano(): Promise<SollecitoAMano[]>
  /** Sospende o riattiva i solleciti per email di una persona (143). */
  sospendiSolleciti(personaId: string, sospesi: boolean): Promise<void>
  /** A chi va la mail del sollecito (il titolare) e se sono sospesi; null senza 143. */
  sollecitiEmailDi(personaId: string): Promise<{ a: string | null; sospesi: boolean } | null>
  /** L'ultimo sollecito segnato, col nome di chi; `null` se non ce n'è o senza `85-solleciti.sql`. */
  ultimoSollecito(personaId: string): Promise<UltimoSollecito | null>
  /** L'ultimo sollecito di ognuno, in un colpo, per l'elenco ISCRITTI; vuota senza `87-solleciti-elenco.sql`. */
  ultimiSolleciti(): Promise<Map<string, UltimoSollecito>>
  /** «Annulla»: toglie l'ultimo sollecito se l'ha segnato chi è collegato da meno di 15 minuti; falso se non l'ha tolto o senza il file. */
  togliSollecito(personaId: string): Promise<boolean>
  /** Il genitore di ognuno, in un colpo, con la regola di `anagraficaDi`: per il sollecito ai minorenni nell'elenco. */
  genitori(): Promise<Map<string, Pick<Anagrafica, 'genitoreNome' | 'genitoreCognome' | 'genitoreCodiceFiscale' | 'codiceFiscale'>>>
  /** I pagamenti fatti a mano, di una persona o di tutti, dal più recente; anche gli annullati (`54-pagamenti-diretti.sql`). */
  pagamentiDiretti(personaId?: string): Promise<PagamentoDiretto[]>
  /** Nome e cognome di chi ha pagato, e nient'altro: per chi segue i pagamenti senza vedere le persone (`55-amministrazione.sql`). */
  nomiPersone(ids: string[]): Promise<Array<{ id: string; nome: string; cognome: string }>>
  /** Chi ha pagato, cercato per nome: almeno tre lettere, al massimo otto, nome, cognome e ruolo (`cerca_pagatori`, il ruolo dal 158). */
  cercaPagatori(scritto: string): Promise<Array<{ id: string; nome: string; cognome: string; ruolo?: string }>>
  /**
   * Chi può aver pagato un movimento non identificato: un punteggio su nome, genitore, codice fiscale letto, storico, importo e corso (`121-punteggio-movimenti.sql`); `sicuro` solo sul primo che si preseleziona.
   * `corsi`: i corsi che costano quell'importo (`corsiConImporto`). Senza il file, ricade sul solo nome: lista vuota.
   */
  abbinaPagatori(movimentoId: string, corsi?: string[]): Promise<Abbinato[]>
  /** Per «Importa banca», prima di scrivere: chi ha nome e cognome interi, o il genitore, nel testo del bonifico (`160-abbina-pagatori-testo.sql`). Senza il file: lista vuota. */
  abbinaPagatoriTesto(testo: string): Promise<Abbinato[]>
  /** Per «Importa banca»: di questi movimenti già scritti, quali portano a persone col nome intero o col genitore nel testo. */
  abbinaTestoBanca(testo: string, movimentoIds: string[]): Promise<Array<{ movimentoId: string; come: 'nome intero' | 'genitore' }>>
  /** Le casse con il loro saldo iniziale (`59-contabilita.sql`). Solo per l'amministrazione, come tutto quello che segue. */
  casse(): Promise<Cassa[]>
  voci(): Promise<VoceContabile[]>
  /** I movimenti scritti a mano, anche gli annullati; gli incassi degli iscritti si ricavano da `ricevute` e `pagamentiDiretti`. */
  movimenti(): Promise<MovimentoManuale[]>
  salvaVoce(d: { nome: string; tipo: 'entrata' | 'uscita' }): Promise<string>
  rinominaVoce(id: string, nome: string): Promise<void>
  /** Una voce usata non si cancella: si disattiva e non si offre più per i movimenti nuovi. */
  attivaVoce(id: string, attiva: boolean): Promise<void>
  /** Il segno «costo fisso» di una voce di uscita (`171-voci-fisse.sql`). */
  fissaVoce(id: string, fissa: boolean): Promise<void>
  salvaSaldoCassa(id: string, saldo: number, dal?: string): Promise<void>
  registraMovimento(d: Omit<DatiMovimento, 'tipo'> & { tipo: 'entrata' | 'uscita' }): Promise<string>
  registraGiroconto(d: DatiGiroconto): Promise<string>
  /** Un movimento non si modifica né si cancella: si annulla e si rifà. */
  annullaMovimento(id: string): Promise<void>
  /** Le spunte «Stampato» per id della riga (169-movimenti-stampati.sql); `null` se il file non c'è ancora. */
  movimentiStampati(): Promise<Map<string, Stampato> | null>
  /** Spunta (o toglie) «Stampato»: tutti o nessuno. Un movimento annullato non si spunta. */
  segnaStampati(righe: { riga: string; impronta: string }[], stampato: boolean): Promise<void>
  /** Scrive i movimenti letti dal file della banca (`104-importa-banca.sql`); quelli con chiave già scritta restano fuori. Dice quanti ne ha scritti. */
  importaMovimentiBanca(dati: DatoImportBanca[]): Promise<number>
  /** Annulla in un colpo i movimenti della banca scritti insieme, riconosciuti dal momento in cui sono stati scritti. Dice quanti ne ha annullati. */
  annullaImportazioneBanca(creatoIl: string): Promise<number>
  /** A che punto è lo scarico del negozio Satispay (`97-satispay-scarico.sql`); null senza il file. */
  statoScaricoSatispay(): Promise<StatoScarico | null>
  /** «Scarica ora»; con `anteprima` legge tutto e dà i conti del primo scarico senza scrivere. Un guaio arriva come errore da mostrare. */
  scaricaSatispay(anteprima: boolean): Promise<ContiScarico>
  /** «Non è questo»: il pagamento lascia il movimento a mano e resta nel versamento (132). Non nei giorni chiusi. */
  scollegaSatispay(satispayId: string): Promise<void>
  /** I pagamenti del negozio Satispay di un mese (`AAAA-MM`), con l'esito dello scarico; vuoto senza il 97. */
  negozioSatispay(mese: string): Promise<PagamentoNegozio[]>
  /** I movimenti della banca abbinati da soli a uno già scritto; null senza `114-importazioni.sql`. */
  bancaCoperti(): Promise<CopertoBanca[] | null>
  /** Dopo l'import: salva i movimenti della banca abbinati da soli, per ricontrollarli. Senza il 114 non fa niente. */
  segnaCopertiBanca(righe: CopertoBanca[]): Promise<void>
  /** «Non è questo» per la banca: il movimento entra come un import normale (Conto Corrente, «Da classificare»). */
  nonEQuestoBanca(chiave: string): Promise<void>
  /** Solo la descrizione e la nota si correggono sul posto. */
  correggiTestoMovimento(id: string, descrizione: string, nota?: string): Promise<void>
  /**
   * Cambia solo la voce di un lotto di movimenti scritti qui o importati (al massimo `LIMITE_CAMBIO_VOCE`): tutti o nessuno,
   * anche nei giorni chiusi (`67-cambia-voce.sql`). Rende quanti sono cambiati e quanti avevano già la voce.
   */
  cambiaVoceMovimenti(ids: string[], voceId: string, personaId?: string): Promise<{ cambiati: number; giaCosi: number }>
  /** I cambi di voce di un movimento, dal più vecchio: chi, quando, la voce di prima e quella di dopo. */
  cambiVoceMovimento(id: string): Promise<CambioVoce[]>
  /** Quanti movimenti dello storico si collegherebbero a una persona e quanti no, prima di scrivere (`70-movimenti-persona.sql`). */
  riepilogoCollegamentiPersona(): Promise<RiepilogoCollegamenti>
  /** Per ogni movimento che si può collegare e non lo è ancora: una scheda sola col nome (`sicuro`), due o più (`omonimi`), nessuna. */
  esitiCollegamentiPersona(): Promise<Array<{ id: string; esito: EsitoCollegamento }>>
  /**
   * Un pacchetto del collegamento automatico: collega fino a `quanti` (al massimo 500) dei movimenti col nome di una sola scheda,
   * tutti con lo stesso `lotto`; `restano` dice se serve un altro giro. Cambia solo l'etichetta, mai i conti.
   */
  collegaSicuriPersona(lotto: string, quanti?: number): Promise<{ collegati: number; restano: number }>
  /** A mano: un lotto di movimenti (al massimo 500) a una persona, tutti o nessuno; un movimento già di un'altra persona passa a questa. */
  collegaMovimentiPersona(ids: string[], persona: string): Promise<{ collegati: number; giaCosi: number }>
  /** Toglie la persona a un lotto di movimenti (al massimo 500), tutti o nessuno. */
  scollegaMovimentiPersona(ids: string[]): Promise<{ scollegati: number; giaSenza: number }>
  /** Scollega i movimenti che quel lotto ha collegato e che hanno ancora quella persona; quelli cambiati a mano dopo non si toccano. */
  togliLottoCollegamenti(lotto: string): Promise<{ tolti: number }>
  /** Le persone col nome della causale di un movimento, con quel che le distingue: per scegliere a mano fra gli omonimi. */
  candidatiPersonaMovimento(movimento: string): Promise<CandidatoPersona[]>
  /** I movimenti collegati a una persona, non annullati, dal più recente: lo storico a parte della sua scheda. */
  storicoPersona(persona: string): Promise<VoceStorico[]>
  /** Le chiusure della Cassa Contanti, anche le annullate (`60-chiusura-cassa.sql`). */
  chiusure(): Promise<ChiusuraCassa[]>
  /** Fin quando è chiusa la Cassa Contanti (null: mai): la legge anche la segreteria, che le chiusure non le vede. */
  contantiChiusiFino(): Promise<string | null>
  /** Chiude la Cassa Contanti fino a un giorno: il previsto lo calcola il database, la differenza si scrive da sé. Rende l'id. */
  chiudiCassa(d: { cassaId: string; data: string; contato: number; nota?: string }): Promise<string>
  /** Si annulla solo l'ultima chiusura, con il suo movimento di differenza. */
  annullaChiusuraCassa(id: string): Promise<void>
  /** I saldi dell'estratto BancoPosta, mese per mese (`123-quadratura-banca.sql`); `null` se il file non è ancora lanciato. */
  saldiBanca(): Promise<SaldoBanca[] | null>
  /** Scrive il saldo di un mese: riscriverlo lo sostituisce e toglie la verifica, perché i numeri sono cambiati. */
  scriviSaldoBanca(s: SaldoBanca): Promise<void>
  /** Segna verificato il mese della quadratura, se `cosaNonVaVerifica` lo permette, con l'impronta dei suoi movimenti: chi verifica lo scrive il database. */
  verificaMeseBanca(q: QuadraturaDaVerificare, impronta: string): Promise<void>
  /**
   * Assegna un'entrata collegata a una persona a quota e corsi, anche dei fratelli del nucleo: ogni riga diventa un
   * pagamento a mano col movimento (`assegna_movimento` in `135-assegna-movimento.sql`). Tutte o nessuna. Con la
   * `chiave` dell'apertura del dialogo, ripetuta dopo una rete caduta non scrive di nuovo (`136-assegna-una-volta.sql`).
   */
  assegnaMovimento(movimentoId: string, righe: RigaAssegnata[], chiave?: string): Promise<void>
  /**
   * Gli ordini del vestiario non saldati né annullati, per «È questo ordine» nella finestra (`157-vestiario-dal-bonifico.sql`):
   * `null` se il database non ha ancora quel file, e allora la finestra non li propone.
   */
  ordiniVestiarioDaSaldare(): Promise<Ordine[] | null>
  /** La ricevuta di una persona dai soldi che le sono assegnati sul movimento, tali e quali; le sue assegnazioni si annullano insieme. */
  emettiRicevutaDaMovimento(dati: DatiRicevuta, movimentoId: string): Promise<Ricevuta>
  /** «Collegati prima»: una ricevuta fatta a parte prima di questo cambio diventa del movimento, che così non si conta due volte. */
  abbinaRicevutaMovimento(movimentoId: string, ricevutaId: string): Promise<void>
  /** Registra un pagamento fatto a mano, senza ricevuta. */
  registraPagamentoDiretto(d: DatiPagamentoDiretto): Promise<PagamentoDiretto>
  /** Lo annulla: resta in elenco, segnato annullato. */
  annullaPagamentoDiretto(id: string): Promise<void>
  /** I dati dell'associazione in testa alle ricevute. */
  enteRicevute(): Promise<EnteRicevuta>
  salvaEnteRicevute(e: EnteRicevuta): Promise<void>
  /** A chi vanno gli avvisi per email di richieste e pagamenti (`84-avvisi-segreteria.sql`); `a` vuoto: spenti. */
  avvisiIndirizzi(): Promise<{ a: string | null; cc: string | null }>
  /** Li cambia; un indirizzo sbagliato non si salva, e l'errore dice cosa correggere. */
  salvaAvvisiIndirizzi(x: { a: string; cc: string }): Promise<void>
  /** Quanti avvisi di oggi non sono partiti (il tetto di 50 al giorno). */
  avvisiNonMandatiOggi(): Promise<number>
  /** Il listino che vale: quello cambiato da LISTINO, o quello del foglio (`listino.ts`). */
  listino(): Promise<ListinoLetto>
  /** Lo salva per la pagina di iscrizione e le ricevute; `null` rimette quello del foglio. */
  salvaListino(l: Listino | null): Promise<void>

  /** Le lezioni già cominciate fra due giorni, con i loro appelli. */
  registro(da: Date, a: Date): Promise<RigaRegistro[]>
  /** Chi è venuto a provare nelle lezioni fra due giorni, dalla più recente (21-prove.sql). */
  prove(da: Date, a: Date): Promise<ProvaSeg[]>
  /** Le lezioni già cominciate fra due giorni in numeri, e gli incassi mese per mese. */
  statistiche(da: Date, a: Date): Promise<Statistiche>
  /**
   * I numeri del sito (GoatCounter) fra due giorni `AAAA-MM-GG` di Roma, per IL SITO in STATISTICHE: dalla funzione
   * `conti-sito`. Un guaio non è un'eccezione: il riquadro lo dice e gli altri restano.
   */
  statisticheSito(da: string, a: string): Promise<LetturaSito>
  /** Da dove arrivano le richieste arrivate fra due giorni, raggruppate (`74-provenienza-richieste.sql`); `null` finché il file non c'è. */
  richiesteDaDove(da: Date, a: Date): Promise<DaDove | null>
  /** I titoli delle pagine del sito per indirizzo, anche dai vecchi indirizzi: i nomi leggibili di da dove arriva una richiesta. Mai un errore: senza sito, vuoti. */
  titoliSito(): Promise<Record<string, string>>

  personale(): Promise<PersonaleSeg[]>
  salvaPersonale(p: DatiPersona & RuoloPersonale): Promise<string>
  impostaPin(personaId: string, pin: string): Promise<void>
  /** Il kanji della persona; `null` lo toglie. Due persone non possono avere lo stesso. */
  salvaKanji(personaId: string, kanji: string | null): Promise<void>
  /**
   * Manda l'invito per email: a chi non ha un account, quello per crearlo; a
   * chi ce l'ha ma non è mai entrato, il link per scegliere la password.
   * Va chiesto dalla funzione `invita` (`supabase/functions/invita`).
   */
  invita(personaId: string): Promise<'invito' | 'password'>
  /**
   * Elimina un istruttore o una persona di segreteria senza storia: la scheda
   * e l'account. Chi ha corsi, lezioni in calendario, presenze da istruttore o
   * righe nei registri (ricevute, pagamenti, cassa…) non si elimina
   * (`28-elimina-istruttore.sql`, `66-elimina-segreteria.sql`). Va chiesto
   * dalla funzione `elimina`.
   */
  eliminaIstruttore(personaId: string): Promise<void>
  /**
   * Quante presenze, prove, iscrizioni e ricevute della scheda `via` passano
   * a `resta` unendole; dice di no come `unisciPersone`, senza cambiare niente.
   */
  anteprimaUnione(resta: string, via: string): Promise<AnteprimaUnione>
  /** Unisce due schede della stessa persona: `via` se ne va, tutto il suo passa a `resta` (`29-unisci-doppioni.sql`). */
  unisciPersone(resta: string, via: string): Promise<void>
  /** Codici fiscali, nascite e coppie «non sono doppioni», per i possibili doppioni di ISCRITTI (`doppioni.ts`). */
  indiziDoppioni(): Promise<IndiziDoppioni>
  /** Due schede che non sono la stessa persona: non compaiono più fra i possibili doppioni (`33-non-doppioni.sql`). */
  segnaNonDoppioni(a: string, b: string): Promise<void>
  /** Toglie una coppia «non sono doppioni», in qualunque ordine; se non c'è, niente. */
  togliNonDoppioni(a: string, b: string): Promise<void>

  salvaSala(s: { id?: string; nome: string; capienza?: number }): Promise<string>
  /** La musica delle sale, per il tablet (vedi `musica.ts`). */
  listeMusica(): Promise<ListaMusica[]>
  /** `disciplina`: assente = non si tocca; nulla = nessuna. */
  salvaListaMusica(l: { id?: string; nome: string; link: string; salaId: string | null; disciplina?: string | null }): Promise<string>
  togliListaMusica(id: string): Promise<void>
  /** La voce di sistema dei tablet, per nome; `null` è la prima voce italiana del tablet. */
  voceSale(): Promise<string | null>
  salvaVoceSale(nome: string | null): Promise<void>
  /** Le clip della voce incisa per i tablet: le chiavi di quelle che ci sono. */
  clipSale(): Promise<string[]>
  salvaClip(chiave: string, clip: Blob): Promise<void>
  apriClip(chiave: string): Promise<Blob | null>
  togliClip(chiave: string): Promise<void>
  /** Il catalogo degli esercizi dei tablet; `null` se non se n'è mai fatto uno. */
  eserciziPalestra(): Promise<Esercizio[] | null>
  salvaEserciziPalestra(l: Esercizio[]): Promise<void>
  /** Le discipline della palestra (Judo, Lotta…): le tiene la segreteria, le usano tutti. */
  discipline(): Promise<Disciplina[]>
  salvaDiscipline(l: Disciplina[]): Promise<void>
  /**
   * Le presenze degli istruttori dal PIN del tablet: tutte quelle da
   * confermare, e le altre degli ultimi `giorni`, dalla più recente.
   */
  presenzeIstruttori(giorni: number): Promise<PresenzaIstruttoreSeg[]>
  /** Conferma, o rifiuta, una presenza di un istruttore. */
  gestisciPresenzaIstruttore(id: string, conferma: boolean): Promise<void>
  /** Elimina una presenza rifiutata: una confermata o da confermare si rifiuta prima. */
  eliminaPresenzaIstruttore(id: string): Promise<void>
  /** Le lezioni tenute in cui nessun istruttore ha una presenza, dalla più recente. */
  lezioniSenzaIstruttore(): Promise<LezioneSenzaIstruttore[]>
  /** Chi, fra i previsti senza presenza, ha fatto la lezione: confermati loro, rifiutati gli altri. */
  segnaIstruttoriLezione(sessioneId: string, presenti: string[]): Promise<void>
  /** Un previsto senza presenza c'era, anche se la lezione è già coperta da un collega: confermato. */
  segnaIstruttorePrevisto(sessioneId: string, personaId: string): Promise<void>
  /** «Non c'era»: una presenza rifiutata per un previsto senza firma, così COMPENSI non la chiede più. */
  segnaIstruttoreAssente(sessioneId: string, personaId: string): Promise<void>
  /** Gli ultimi timer fatti partire, dal più recente. */
  allenamenti(quanti: number): Promise<AllenamentoSeg[]>
  impostazioni(): Promise<Impostazioni>
  salvaImpostazioni(i: Partial<Impostazioni>): Promise<void>
  /**
   * Scrive inizio e fine dei corsi e toglie le lezioni da ricorrenza da domani
   * in poi fuori dalle date, tranne quelle con l'appello o una prova
   * (`35-date-corsi.sql`).
   */
  salvaDateCorsi(inizio: string | null, fine: string | null): Promise<EsitoDate>
  /** Quello che farebbe `salvaDateCorsi`, senza cambiare niente: per chiedere prima. */
  contaDateCorsi(inizio: string | null, fine: string | null): Promise<EsitoDate>
  /**
   * Quante presenze sono più vecchie del periodo, e la pulizia. Con `mesi`,
   * quante lo sarebbero con quel periodo: si conta e basta, non si salva.
   */
  scadute(mesi?: number): Promise<number>
  pulisci(): Promise<number>
  /** Tutto quello che si sa di una persona, per chi lo chiede (GDPR, art. 15). */
  esporta(personaId: string): Promise<unknown>
  /**
   * Le copie del database che fa GitHub (`.github/workflows/backup.yml`),
   * dalla più recente, e com'è andato l'ultimo lancio. Passa dalla funzione
   * `backup` (`supabase/functions/backup`), che ha il token di GitHub.
   */
  backup(): Promise<StatoBackup>
  /** Fa partire una copia adesso. */
  avviaBackup(): Promise<void>
  /** Da dove il browser scarica una copia: un indirizzo che vale un minuto. */
  scaricaBackup(id: number): Promise<{ link: string; nome: string }>
}

/** Una copia del database: uno zip con dentro il file cifrato. */
export interface CopiaBackup {
  id: number
  /** Il giorno della copia, `AAAA-MM-GG`. */
  giorno: string
  byte: number
  /** Quando GitHub la toglie: novanta giorni dopo. */
  scade: string
}

export interface StatoBackup {
  copie: CopiaBackup[]
  /** L'ultimo lancio del backup, con il link alla sua pagina su GitHub; `null` se non è mai partito. */
  ultimo: { stato: 'in_corso' | 'riuscito' | 'fallito'; quando: string; link: string } | null
}

/** Un'iscrizione vale oggi se è cominciata e non è finita. */
export const inCorso = (i: IscrizioneSeg, oggi: string) => i.dal <= oggi && (!i.al || i.al >= oggi)

/** Quanti giorni prima della scadenza un certificato si segna «in scadenza». */
export const AVVISO_CERTIFICATO = 30

export type ComeCertificato = 'manca' | 'scaduto' | 'in_scadenza' | 'valido'

/**
 * Senza data il certificato non c'è. La data la scrive
 * la segreteria quando ha il foglio in mano, quindi basta quella.
 */
export function comeCertificato(c: Pick<CertificatoSeg, 'scade'>, oggi: string): ComeCertificato {
  if (!c.scade) return 'manca'
  if (c.scade < oggi) return 'scaduto'
  return c.scade <= spostaGiorno(oggi, AVVISO_CERTIFICATO) ? 'in_scadenza' : 'valido'
}

/** Dal 6° compleanno il certificato serve; un mese prima (`AVVISO_CERTIFICATO`) la segreteria deve già saperlo. */
const ANNI_CERTIFICATO = 6

/** Il giorno in cui compie 6 anni, `AAAA-MM-GG`: quello in cui il certificato comincia a servire. */
export function dalCertificato(natoIl: string): string {
  const [a, m, g] = natoIl.split('-').map(Number)
  const d = new Date(a + ANNI_CERTIFICATO, m - 1, g)
  return chiaveGiorno(d)
}

/**
 * Chi ha meno di 6 anni non ha l'obbligo del certificato. `in_arrivo`: lo
 * avrà entro un mese. Senza una data di nascita valida l'età non si sa, e il
 * certificato serve come prima.
 */
export function serveCertificato(natoIl: string | undefined, oggi: string): 'serve' | 'in_arrivo' | 'non_serve' {
  if (!natoIl || !/^\d{4}-\d{2}-\d{2}$/.test(natoIl)) return 'serve'
  return serveCertificatoDal(dalCertificato(natoIl), oggi)
}

/** `serveCertificato` dal giorno dei 6 anni: la chat della segreteria ha quello, mai la data di nascita di un minore. */
export function serveCertificatoDal(dal: string, oggi: string): 'serve' | 'in_arrivo' | 'non_serve' {
  if (dal <= oggi) return 'serve'
  return dal <= spostaGiorno(oggi, AVVISO_CERTIFICATO) ? 'in_arrivo' : 'non_serve'
}

/** Dove si è scritta una data di nascita: la scheda della segreteria o la richiesta accolta. */
export interface FonteNascita {
  personaId: string
  da: 'segreteria' | 'modulo'
  /** Quando è stata scritta: vince la più recente, a parità la segreteria (come `anagrafica`). */
  quando: string
  natoIl?: string
}

/**
 * La data di nascita di ognuno: quella della fonte più recente, intera. Se
 * la più recente non ha la data, non c'è: come l'anagrafica della scheda,
 * che non passa a una fonte più vecchia.
 */
export function nascitaDelleFonti(fonti: FonteNascita[]): Map<string, string> {
  const vince = new Map<string, FonteNascita>()
  for (const f of fonti) {
    const prima = vince.get(f.personaId)
    if (!prima || f.quando > prima.quando || (f.quando === prima.quando && f.da === 'segreteria')) vince.set(f.personaId, f)
  }
  return new Map([...vince].flatMap(([id, f]) => (f.natoIl ? [[id, f.natoIl] as [string, string]] : [])))
}

export type StatoCertificato = ComeCertificato | 'non_serve' | 'in_arrivo' | 'atteso'

/** I giorni per portare il certificato, se IMPOSTAZIONI non dice altro (`impostazioni.certificato_giorni`, 141). */
export const GIORNI_CERTIFICATO = 30
export const GIORNI_CERTIFICATO_MAX = 120

/** «Cambia la data»: da oggi a 120 giorni da oggi, come `cambia_termine_certificato` (141). */
export const cosaNonVaTermineCertificato = (entro: string, oggi: string): string | undefined =>
  dataVera(entro) && entro >= oggi && entro <= spostaGiorno(oggi, GIORNI_CERTIFICATO_MAX) ? undefined : 'La data va da oggi a 120 giorni da oggi.'

/** Il numero di IMPOSTAZIONI › GLI AVVISI: lo stesso check del database. */
export const cosaNonVaGiorniCertificato = (n: number): string | undefined =>
  Number.isInteger(n) && n >= 1 && n <= GIORNI_CERTIFICATO_MAX ? undefined : `I giorni vanno da 1 a ${GIORNI_CERTIFICATO_MAX}.`

/**
 * Il termine che vale, come `certificato_termine` di `141-certificato-dopo.sql`:
 * il più lontano fra quello scritto, la scadenza + giorni (il rinnovo) e il 6°
 * compleanno + giorni, se lo compie da iscritto (dopo `creataIl`). Si calcola:
 * cambiare i giorni sposta rinnovo e compleanno, non quello scritto.
 */
export function termineCertificato(c: Pick<CertificatoSeg, 'scade' | 'entroScritto'>, natoIl: string | undefined, creataIl: string | undefined, giorni: number): string | undefined {
  const sei = natoIl && /^\d{4}-\d{2}-\d{2}$/.test(natoIl) ? dalCertificato(natoIl) : undefined
  const date = [c.entroScritto, c.scade && spostaGiorno(c.scade, giorni), sei && creataIl && sei > creataIl ? spostaGiorno(sei, giorni) : undefined]
  return date.filter((x): x is string => !!x).sort().at(-1)
}

/**
 * `comeCertificato` con l'età. Sotto i 6 anni non serve, anche se la
 * segreteria ne ha segnato uno; a un mese dal compleanno, senza certificato,
 * è `in_arrivo`. Mancante o scaduto ma nel termine (`entro`, il giorno stesso
 * compreso) è `atteso`: non vale, ma non è ancora rosso.
 */
export function statoCertificato(p: { certificato: Pick<CertificatoSeg, 'scade' | 'entro'>; natoIl?: string; seiAnni?: string }, oggi: string): StatoCertificato {
  const serve = p.seiAnni ? serveCertificatoDal(p.seiAnni, oggi) : serveCertificato(p.natoIl, oggi)
  if (serve === 'serve') {
    const come = comeCertificato(p.certificato, oggi)
    return (come === 'manca' || come === 'scaduto') && p.certificato.entro && oggi <= p.certificato.entro ? 'atteso' : come
  }
  if (serve === 'in_arrivo' && !p.certificato.scade) return 'in_arrivo'
  return 'non_serve'
}

// Il certificato si cerca fra chi è attivo: chi ha smesso non lo deve portare. Gli stessi conti di DA FARE.
// I rossi: `atteso` non c'è, sta in `certificatoAtteso`.
export const senzaCertificatoValido = (p: PersonaSeg, oggi: string) => p.attiva && ['manca', 'scaduto'].includes(statoCertificato(p, oggi))
/** Nel termine per portarlo: giallo, viene alle lezioni. */
export const certificatoAtteso = (p: PersonaSeg, oggi: string) => p.attiva && statoCertificato(p, oggi) === 'atteso'
export const certificatoInScadenza = (p: PersonaSeg, oggi: string) => p.attiva && statoCertificato(p, oggi) === 'in_scadenza'
/** Compie 6 anni entro un mese e non ha il certificato: da avvisare la famiglia. */
export const certificatoInArrivo = (p: PersonaSeg, oggi: string) => p.attiva && statoCertificato(p, oggi) === 'in_arrivo'

/** Senza certificato e senza data di nascita: non si sa se serve, e la segreteria deve saperlo. */
export const mancaLaData = (p: Pick<PersonaSeg, 'certificato' | 'natoIl'>) => !p.natoIl && !p.certificato.scade

/** Il riquadro CERTIFICATO delle statistiche: chi non ha l'obbligo non si conta. */
export function contaCertificati(persone: Array<Pick<PersonaSeg, 'certificato' | 'natoIl'>>, oggi: string) {
  const conto = { valido: 0, in_scadenza: 0, scaduto: 0, manca: 0, atteso: 0 }
  for (const p of persone) {
    const come = statoCertificato(p, oggi)
    if (come !== 'non_serve' && come !== 'in_arrivo') conto[come]++
  }
  return conto
}


export type StatoFileCertificato = 'nessuno' | 'valido' | 'in_scadenza' | 'scaduto_con_file' | 'scaduto_senza_file' | 'valido_senza_file' | 'file_vecchio'

/**
 * Lo stato del file e della data che dice la scheda (l'età la dice `statoCertificato`). Senza data il certificato non c'è, anche col
 * file: la data la scrive la segreteria. In scadenza e scaduto vengono prima
 * del file: lì conta cosa fare, non dov'è il foglio.
 */
export function statoFileCertificato(c: CertificatoSeg, oggi: string): StatoFileCertificato {
  if (!c.scade) return 'nessuno'
  if (c.scade < oggi) return c.conFile ? 'scaduto_con_file' : 'scaduto_senza_file'
  if (c.scade <= spostaGiorno(oggi, AVVISO_CERTIFICATO)) return 'in_scadenza'
  return !c.conFile ? 'valido_senza_file' : c.vecchio ? 'file_vecchio' : 'valido'
}

/** Quanti giorni dopo la scadenza il file si cancella da sé. */
export const GIORNI_FILE_DOPO_SCADENZA = 30

/** Il giorno in cui il file di un certificato che scade il `scade` si cancella. */
export const cancellaFileIl = (scade: string) => spostaGiorno(scade, GIORNI_FILE_DOPO_SCADENZA)

/** Il file di prima della nuova gestione: era da stampare, ora si apre come gli altri. */
export const certificatoDaStampare = (c: Pick<CertificatoSeg, 'conFile' | 'vecchio'>) => c.conFile && !!c.vecchio

/** Cosa dice il blocco CERTIFICATO MEDICO della scheda, e quale tasto offre. */
export interface PresentaCertificato {
  parola: string
  tono: Tono
  frase: string
  /** Il tasto che apre il gesto: file e data insieme. */
  tasto: string
  /** È la prima cosa da fare: il tasto è pieno. */
  primo: boolean
  /** Il giorno in cui il file si cancella da sé, se c'è un file di un certificato scaduto. */
  cancellaIl?: string
  /** Cosa dire al posto del file, quando non c'è. */
  nota?: string
  /** Si può caricare, sostituire, togliere: non per una persona disattivata. */
  puoCambiare: boolean
  /** Senza certificato e senza data di nascita non si sa se serve: da dire accanto alla frase. */
  senzaNascita?: string
}

export function presentaCertificato(c: CertificatoSeg, natoIl: string | undefined, oggi: string, attiva = true): PresentaCertificato {
  const stato = statoFileCertificato(c, oggi)
  // L'età la dice `statoCertificato`, la stessa di DA FARE, ISCRITTI e statistiche: sotto i 6 anni senza un certificato valido non serve.
  const eta = statoCertificato({ certificato: c, natoIl }, oggi)
  const nonServe = eta === 'non_serve' && comeCertificato(c, oggi) !== 'valido' && comeCertificato(c, oggi) !== 'in_scadenza'
  const inArrivo = eta === 'in_arrivo'
  const data = c.scade ? dataLunga(c.scade) : ''
  const fra = c.scade ? Math.round((Date.parse(c.scade) - Date.parse(oggi)) / 86_400_000) : 0
  const frase = {
    nessuno: c.conFile ? 'Il file c’è, ma manca la data: scrivila leggendo il foglio.' : 'Nessun certificato in segreteria.',
    valido: `Valido fino al ${data}.`,
    file_vecchio: `Valido fino al ${data}.`,
    // Una frase sola (niente nota sotto che la ripete). Disattivata non si carica più: non invita.
    valido_senza_file: attiva ? `Valido fino al ${data}. Il file non c’è: carica la copia.` : `Valido fino al ${data}.`,
    in_scadenza: `Scade il ${data}, ${fra === 0 ? 'oggi' : fra === 1 ? 'domani' : `fra ${fra} giorni`}.`,
    scaduto_con_file: `Scaduto il ${data}: va rinnovato.`,
    // «File cancellato» solo se un file c'è stato: la sola data scritta a mano non ne ha mai avuto.
    scaduto_senza_file: c.caricatoIl
      ? `Certificato scaduto, file cancellato. Scaduto il ${data}: ne serve uno nuovo.`
      : `Certificato scaduto il ${data}: ne serve uno nuovo.`,
  }[stato]
  const fileCancellato = !c.conFile && !!c.caricatoIl
  const nota = c.conFile
    ? undefined
    : fileCancellato
      ? c.scade && cancellaFileIl(c.scade) <= oggi
        ? 'Il file è stato cancellato 30 giorni dopo la scadenza, come previsto.'
        : !attiva
          ? 'File cancellato alla disattivazione.'
          : 'Il file è stato cancellato.'
      : stato === 'nessuno'
        ? 'Nessun file caricato.'
        : stato === 'valido_senza_file' && attiva
          ? undefined
          : 'Nessun file caricato: la data l’ha scritta la segreteria.'
  const parola = { nessuno: 'MANCA', valido: 'VALIDO', file_vecchio: 'VALIDO', valido_senza_file: 'VALIDO', in_scadenza: 'IN SCADENZA', scaduto_con_file: 'SCADUTO', scaduto_senza_file: 'SCADUTO' }[stato]
  const verde = stato === 'valido' || stato === 'file_vecchio' || stato === 'valido_senza_file'
  const tasto =
    c.conFile && !c.scade
      ? 'Scrivi la data'
      : stato === 'nessuno'
        ? 'Carica il certificato'
        : stato === 'scaduto_senza_file'
          ? 'Carica il nuovo'
          : stato === 'valido_senza_file'
            ? 'Carica il file'
            : 'Sostituisci'
  return {
    ...(nonServe
      ? {
          parola: 'NON SERVE',
          tono: 'spento' as Tono,
          frase: `Sotto i 6 anni il certificato non è obbligatorio.${c.scade ? ` In segreteria c’è, scaduto il ${data}.` : ''}`,
        }
      : eta === 'atteso' && c.entro
        ? { parola: 'DA PORTARE', tono: 'giallo' as Tono, frase: `Da portare entro il ${dataLunga(c.entro)}.` }
      : inArrivo
        ? { parola: 'SERVE DAL', tono: 'giallo' as Tono, frase: `Compie 6 anni il ${dataLunga(dalCertificato(natoIl!))}: da quel giorno serve il certificato. Meglio avvisare la famiglia.` }
        : { parola, tono: (verde ? 'verde' : stato === 'in_scadenza' ? 'giallo' : 'rosso') as Tono, frase }),
    tasto,
    // Il tasto pieno è uno solo: la prima cosa da fare.
    primo: !nonServe && !inArrivo && ['nessuno', 'scaduto_con_file', 'scaduto_senza_file', 'valido_senza_file'].includes(stato),
    cancellaIl: stato === 'scaduto_con_file' ? cancellaFileIl(c.scade ?? '') : undefined,
    nota,
    puoCambiare: attiva,
    senzaNascita: stato === 'nessuno' && mancaLaData({ certificato: c, natoIl }) ? 'Manca la data di nascita: sotto i 6 anni non serve.' : undefined,
  }
}

/** Come si apre il gesto CARICA / SOSTITUISCI: la data vuota, anche sostituendo un certificato che ne ha una (la vecchia è una trappola nel rinnovo). */
export const gestoIniziale = (_c: Pick<CertificatoSeg, 'scade'>): { file?: File; scade: string } => ({ scade: '' })

/**
 * SALVA è pronto quando c'è la data e c'è qualcosa da salvare: un file nuovo
 * scelto, o la data cambiata rispetto a quella già in scheda.
 */
export const certificatoPronto = (gesto: { file?: unknown; scade: string }, c: Pick<CertificatoSeg, 'scade'>) =>
  !!gesto.scade && (!!gesto.file || gesto.scade !== c.scade)

/** Cosa non va in un file di certificato e nella sua data, prima di mandarli: foto o PDF, 10 MB, e la data. */
export function cosaNonVaCertificato(file: Pick<File, 'type' | 'size'>, scade: string, oggi = chiaveGiorno(new Date())): string | null {
  if (!ESTENSIONI[file.type]) return 'Questo tipo di file non va: serve una foto o un PDF'
  if (file.size > MASSIMO_FILE) return 'Il file è troppo grande: al massimo 10 MB'
  return cosaNonVaScadenza(scade, oggi)
}

/** La data di scadenza: una data vera, e non più di tre anni avanti (quasi sempre vuol dire l'anno sbagliato). Come `salva_certificato`. */
export function cosaNonVaScadenza(scade: string, oggi = chiaveGiorno(new Date())): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scade)) return 'Serve la data di scadenza del certificato'
  if (!dataVera(scade)) return 'Questa data non esiste: controlla giorno e mese'
  if (scade > `${Number(oggi.slice(0, 4)) + 3}${oggi.slice(4)}`) return "La data è troppo lontana: controlla l'anno."
  return null
}

/** Cosa dire sotto la data del gesto CARICA / SOSTITUISCI, prima di salvare. */
export function avvisiGesto(gesto: { file?: unknown; scade: string }, c: Pick<CertificatoSeg, 'conFile'>, oggi: string): string[] {
  const x: string[] = []
  if (gesto.scade && gesto.scade < oggi) x.push('Questa data è già passata: il certificato risulterà scaduto.')
  // Col file che c'è (o che si sceglie), una scadenza di più di 30 giorni fa lo fa cancellare alla prima pulizia.
  if (gesto.scade && cancellaFileIl(gesto.scade) <= oggi && (gesto.file || c.conFile)) x.push('Sono passati più di 30 giorni dalla scadenza: il file verrà cancellato subito.')
  if (gesto.file && c.conFile) x.push('Salvando, il file vecchio si cancella: resta solo questo.')
  return x
}

/** La domanda prima di disattivare: le iscrizioni si chiudono, e col file del certificato dice che si cancella e che riattivare non lo riporta. */
export const confermaDisattiva = (nome: string, c: Pick<CertificatoSeg, 'conFile'>) =>
  `Disattivare ${nome}? Le sue iscrizioni si chiudono oggi e sparisce dal tablet. Si può riattivare, ma i corsi si rimettono con Iscrivi.${c.conFile ? ' Il file del certificato si cancella subito e riattivarla non lo riporta: la data resta.' : ''}`

/** La domanda prima di unire due schede: con un certificato da una delle due, dice quale resta. */
export const confermaUnione = (nomeVia: string, nomeResta: string, via: Pick<CertificatoSeg, 'scade' | 'conFile'>, resta: Pick<CertificatoSeg, 'scade' | 'conFile'>, perso = '') =>
  `Unire ${nomeVia} in ${nomeResta}? La scheda di ${nomeVia} se ne va, e non si torna indietro.${
    via.scade || via.conFile || resta.scade || resta.conFile ? ' Del certificato resta quello che scade più tardi, col suo file (se uno non ha il file, quello col file).' : ''
  }${perso}`

export type ComePaga = StatoPagamento | 'scaduto'

/** Com'è messo coi pagamenti, e perché: la ricevuta, o l'eccezione fuori dall'app. */
export interface StatoPaga {
  come: ComePaga
  fonte?: 'ricevuta' | 'fuori_app' | 'satispay'
  /** Fin quando è pagato; per `scaduto`, fin quando lo era. */
  fino?: string
  /** Centesimi che mancano, per `in_parte` da una ricevuta. */
  mancano?: number
  /** «12/2026», la ricevuta da cui viene. */
  ricevuta?: string
  nota?: string
  /** Centesimi arrivati con Satispay, per `fonte: 'satispay'`. */
  importo?: number
}

/**
 * In regola coi pagamenti vuol dire la quota associativa pagata: una
 * ricevuta non annullata con la QUOTA ASSOCIATIVA che vale oggi. I corsi si
 * guardano a parte. Senza ricevuta conta l'eccezione scritta a mano, fino
 * alla sua data. Una quota scaduta, o un'eccezione scaduta, è `scaduto`.
 */
export function pagamentoDi(p: Pick<PersonaSeg, 'pagamento' | 'quote' | 'satispay' | 'saldo'>, oggi: string): StatoPaga {
  const quote = p.quote ?? []
  const valgono = quote.filter((q) => (!q.dal || q.dal <= oggi) && (!q.al || q.al >= oggi))
  // Numero 0: la quota assegnata da un bonifico senza ricevuta (`quoteConAssegnazioni`), che un numero non ce l'ha.
  const numero = (q: QuotaRicevuta) => (q.numero ? `${q.numero}/${q.anno}` : undefined)
  const pagata = valgono.filter((q) => q.mancano === 0).sort((a, b) => (b.al ?? '9999').localeCompare(a.al ?? '9999'))[0]
  if (pagata) return { come: 'pagato', fonte: 'ricevuta', fino: pagata.al, ricevuta: numero(pagata) }

  const m = p.pagamento
  const fino = m.fino || STAGIONE.quota.al
  const eccezione = m.stato !== 'da_pagare' && fino >= oggi
  if (eccezione && m.stato === 'pagato') return { come: 'pagato', fonte: 'fuori_app', fino, nota: m.nota }
  // Pagata dal modulo con Satispay, quota compresa: manca solo la ricevuta, e non è da chiamare.
  if (p.satispay) return { come: 'pagato', fonte: 'satispay', fino: stagioneDi(oggi).quota.al, importo: p.satispay }
  const parte = [...valgono].sort((a, b) => a.mancano - b.mancano)[0]
  if (parte) {
    // Il saldo arrivato con Satispay toglie da quel che manca; finché la segreteria non fa la ricevuta nuova la ricevuta dice ancora «Manca».
    const resta = parte.mancano - (p.saldo ?? 0)
    if (p.saldo && resta <= 0) return { come: 'pagato', fonte: 'satispay', fino: parte.al, importo: p.saldo }
    return { come: 'in_parte', fonte: 'ricevuta', fino: parte.al, mancano: Math.max(0, resta), ricevuta: numero(parte) }
  }
  if (eccezione) return { come: 'in_parte', fonte: 'fuori_app', fino, nota: m.nota }

  const finite = [...quote.map((q) => q.al).filter((x): x is string => !!x && x < oggi), ...(m.stato !== 'da_pagare' && m.fino && m.fino < oggi ? [m.fino] : [])].sort()
  return finite.length ? { come: 'scaduto', fino: finite[finite.length - 1] } : { come: 'da_pagare' }
}

/** La quota in una parola, per il riquadro QUOTA della scheda. */
export const etichettaQuota = (come: ComePaga) => (come === 'pagato' ? 'PAGATA' : come === 'in_parte' ? 'IN PARTE' : come === 'scaduto' ? 'SCADUTA' : 'DA PAGARE')

export const comePaga = (p: Pick<PersonaSeg, 'pagamento' | 'quote' | 'satispay' | 'saldo'>, oggi: string): ComePaga => pagamentoDi(p, oggi).come

/** In regola: certificato valido (anche se in scadenza) e quota pagata. */
export const inRegola = (p: Pick<PersonaSeg, 'certificato' | 'pagamento' | 'quote' | 'satispay' | 'saldo' | 'natoIl'>, oggi: string) =>
  !['manca', 'scaduto', 'atteso'].includes(statoCertificato(p, oggi)) && comePaga(p, oggi) === 'pagato'

/** Chi è attivo e ha il certificato o la quota da sistemare: il bottone CHI NON È IN REGOLA delle statistiche. */
export const fuoriRegola = (p: PersonaSeg, oggi: string) => p.attiva && !inRegola(p, oggi)

export type Tono = 'rosso' | 'giallo' | 'verde' | 'spento'

/** Una parola grande col suo colore: un bollino in elenco, un timbro nella scheda. */
export interface ParolaStato {
  tono: Tono
  parola: string
}

/** Un timbro in cima alla scheda; una riga senza tono prende quello del testo. */
export interface Timbro extends ParolaStato {
  righe: Array<{ testo: string; tono?: Tono }>
  /** La parola in elenco, quando quella del timbro è troppo lunga per la colonna. */
  inElenco?: string
}

export interface TimbriScheda {
  certificato: Timbro
  quota: Timbro
  documento: Timbro
  /** Disattivata: i timbri sono spenti, le parole restano. */
  disattivata?: boolean
}

/** «12/10», da una data `AAAA-MM-GG`. */
const dataCorta = (g: string) => `${g.slice(8, 10)}/${g.slice(5, 7)}`

/** «12/10/2026»: nei timbri l'anno c'è, la scheda si legge anche fra un anno. */
export const dataTimbro = (g: string) => `${dataCorta(g)}/${g.slice(0, 4)}`

/**
 * «AL 31/07/2027», ma «ALL’11/07/2027»: l'1, l'8 e l'11 cominciano per
 * vocale. Lì il giorno va senza zero, se no «ALL’08» non si legge.
 */
export function alGiorno(g: string): string {
  const giorno = Number(g.slice(8, 10))
  return [1, 8, 11].includes(giorno) ? `ALL’${giorno}${dataTimbro(g).slice(2)}` : `AL ${dataTimbro(g)}`
}

function timbroCertificato(c: CertificatoSeg, oggi: string, natoIl?: string): Timbro {
  // Il file non cambia il timbro: né un DA STAMPARE, né un altro colore (la scheda dice com'è il file).
  const file: Timbro['righe'] = []
  const stato = statoCertificato({ certificato: c, natoIl }, oggi)
  if (stato === 'non_serve') {
    const nonServe = [{ testo: 'NON SERVE SOTTO I 6 ANNI' }, ...file]
    // Un certificato già segnato si vede com'è, ma senza rosso: non serve.
    if (c.scade && c.scade < oggi) return { tono: 'spento', parola: `SCADUTO IL ${dataTimbro(c.scade)}`, inElenco: 'Certificato scaduto', righe: nonServe }
    if (c.scade) return { tono: 'verde', parola: `VALIDO FINO ${alGiorno(c.scade)}`, righe: nonServe }
    return { tono: 'spento', parola: 'NON SERVE', righe: [{ testo: 'SOTTO I 6 ANNI' }, ...file], inElenco: 'Non serve il certificato' }
  }
  if (stato === 'in_arrivo') {
    // `in_arrivo` c'è solo con una data di nascita valida.
    const dal = dalCertificato(natoIl!)
    const fra = Math.round((Date.parse(dal) - Date.parse(oggi)) / 86_400_000)
    return {
      tono: 'giallo',
      parola: `SERVE DAL ${dataTimbro(dal)}`,
      inElenco: `Serve dal ${dataCorta(dal)}`,
      righe: [{ testo: fra === 1 ? 'DOMANI' : `FRA ${fra} GIORNI` }, ...file],
    }
  }
  const righe = file
  // Nel termine viene alle lezioni: giallo, con la data. Dopo, rosso: la presenza si segna lo stesso.
  if (stato === 'atteso' && c.entro) return { tono: 'giallo', parola: `DA PORTARE ENTRO IL ${dataTimbro(c.entro)}`, inElenco: 'Da portare', righe }
  if (!c.scade && c.entro) return { tono: 'rosso', parola: `DOVEVA PORTARLO ENTRO IL ${dataTimbro(c.entro)}`, inElenco: 'Doveva portarlo', righe }
  // La data di nascita mancante la dice COSA MANCA: qui solo quel che conta alla porta.
  if (!c.scade) return { tono: 'rosso', parola: 'MANCA', inElenco: 'Manca il certificato', righe: [{ testo: 'SENZA NON ENTRA' }, ...righe] }
  if (stato === 'scaduto') return { tono: 'rosso', parola: `SCADUTO IL ${dataTimbro(c.scade)}`, inElenco: 'Certificato scaduto', righe }
  if (stato === 'in_scadenza') {
    if (c.scade === oggi) return { tono: 'giallo', parola: 'SCADE OGGI', inElenco: 'Scade oggi', righe }
    const fra = Math.round((Date.parse(c.scade) - Date.parse(oggi)) / 86_400_000)
    return {
      tono: 'giallo',
      parola: `SCADE IL ${dataTimbro(c.scade)}`,
      // In elenco la colonna è stretta: la data senza l'anno.
      inElenco: `Scade il ${dataCorta(c.scade)}`,
      righe: [{ testo: fra === 1 ? 'DOMANI' : `FRA ${fra} GIORNI` }, ...righe],
    }
  }
  return { tono: 'verde', parola: `VALIDO FINO ${alGiorno(c.scade)}`, righe }
}

/** «fuori app · fino al 31/07/2027», in una riga: su due il timbro QUOTA era più alto degli altri. */
export function rigaFuoriApp(s: Pick<StatoPaga, 'fonte' | 'fino'>): string | null {
  if (s.fonte !== 'fuori_app') return null
  return s.fino ? `fuori app · fino ${alGiorno(s.fino).toLowerCase()}` : 'fuori app'
}

function timbroQuota(s: StatoPaga, prezzo?: PrezzoQuota): Timbro {
  const fuori = rigaFuoriApp(s)
  const fino = s.fino ? [{ testo: `FINO ${alGiorno(s.fino)}` }] : []
  const daFino = fuori ? [{ testo: fuori.toUpperCase() }] : [...(s.ricevuta ? [{ testo: `RICEVUTA ${s.ricevuta}` }] : []), ...fino]
  if (s.come === 'pagato') return { tono: 'verde', parola: 'PAGATA', righe: daFino }
  if (s.come === 'in_parte')
    return { tono: 'giallo', parola: 'IN PARTE', inElenco: 'Pagata in parte', righe: s.fonte === 'ricevuta' ? [{ testo: `MANCANO ${euro(s.mancano ?? 0)} €` }, ...(s.ricevuta ? [{ testo: `RICEVUTA ${s.ricevuta}` }] : [])] : daFino }
  if (s.come === 'scaduto') return { tono: 'rosso', parola: 'QUOTA SCADUTA', inElenco: 'Quota scaduta', righe: s.fino ? [{ testo: `VALEVA FINO ${alGiorno(s.fino)}` }] : [] }
  // Col listino la scheda dice quanto chiedere (centesimi, come voceQuota); senza, niente: mai una riga falsa che poi cambia.
  const righe = prezzo === 'leggo' ? [{ testo: 'STO LEGGENDO IL LISTINO…' }] : prezzo === undefined ? [] : [{ testo: `${euro(prezzo)} €` }]
  return { tono: 'rosso', parola: 'DA PAGARE', inElenco: 'Da pagare', righe }
}

export function timbroDocumento(documento: boolean): Timbro {
  return {
    tono: documento ? 'verde' : 'giallo',
    parola: documento ? 'IN SEGRETERIA' : 'DA PORTARE',
    // Del genitore, per un minore: la scheda non sa l'età, lo dice la sezione DOCUMENTO.
    righe: [{ testo: 'NON SERVE PER ENTRARE' }],
  }
}

/** Il prezzo della quota per il timbro: i centesimi del listino, 'leggo' mentre si legge, undefined se non si è letto. */
export type PrezzoQuota = number | 'leggo'

/** Dalla lettura del listino (come la dà useCarica) al prezzo per il timbro: una lettura fallita non è «sto leggendo». */
export function prezzoQuotaDi<T>(lettura: { dato: T | null; guaio: string | null }, prezzo: (dato: T) => number): PrezzoQuota | undefined {
  if (lettura.dato !== null) return prezzo(lettura.dato)
  return lettura.guaio ? undefined : 'leggo'
}

/**
 * I tre timbri in cima alla scheda: certificato, quota, documento. Il
 * documento si vede ma non conta per «in regola» (vedi `inRegola`). Chi è
 * disattivato li ha spenti, con le stesse parole.
 */
export function timbriScheda(p: Pick<PersonaSeg, 'attiva' | 'certificato' | 'documento' | 'pagamento' | 'quote' | 'natoIl'>, oggi: string, prezzoQuota?: PrezzoQuota): TimbriScheda {
  const t = {
    certificato: timbroCertificato(p.certificato, oggi, p.natoIl),
    quota: timbroQuota(pagamentoDi(p, oggi), prezzoQuota),
    documento: timbroDocumento(p.documento),
  }
  if (p.attiva) return t
  const spegni = (x: Timbro): Timbro => ({ ...x, tono: 'spento', righe: x.righe.map(({ testo }) => ({ testo })) })
  return { certificato: spegni(t.certificato), quota: spegni(t.quota), documento: spegni(t.documento), disattivata: true }
}

export type VoceAltro = 'unisci' | 'esporta' | 'disattiva' | 'riattiva'

/**
 * Le voci del menu «Altro» in testata alla scheda: le azioni rare. In
 * modifica non c'è, come il piede di prima: si salva o si lascia stare.
 */
export function vociAltro(p: Pick<PersonaSeg, 'attiva'>, inModifica: boolean): VoceAltro[] {
  if (inModifica) return []
  return ['unisci', 'esporta', p.attiva ? 'disattiva' : 'riattiva']
}

/**
 * La quota nel menu «Altro»: la sezione QUOTA non c'è più, la si paga con la
 * ricevuta. Restano l'eccezione «pagata fuori dall'app», da segnare se non è
 * pagata, e da togliere se c'è.
 */
export function vociQuota(p: Pick<PersonaSeg, 'pagamento' | 'quote' | 'satispay' | 'saldo'>, oggi: string): Array<'segna' | 'togli'> {
  if (p.pagamento.stato !== 'da_pagare') return ['togli']
  return pagamentoDi(p, oggi).come === 'pagato' ? [] : ['segna']
}

/**
 * Cosa sta in testata accanto al nome. Mentre si unisce o si fa una ricevuta
 * niente: le azioni porterebbero fuori da quel che si sta facendo. Il tasto
 * giallo è uno: «Segna un pagamento» se c'è da incassare o niente da
 * sollecitare (la scheda si apre soprattutto per incassare), se no il
 * sollecito. In modifica e per chi fa solo da genitore il pagamento non c'è.
 */
export function azioniTestata(
  p: Pick<PersonaSeg, 'attiva'>,
  daSollecitare: boolean,
  { modifica = false, unendo = false, pagando = false, soloGenitore = false, daPagare = false }: { modifica?: boolean; unendo?: boolean; pagando?: boolean; soloGenitore?: boolean; daPagare?: boolean },
): { pieno: 'pagamento' | 'sollecito' | null; pagamento: boolean; sollecito: boolean; altro: VoceAltro[] } {
  if (unendo || pagando) return { pieno: null, pagamento: false, sollecito: false, altro: [] }
  const pagamento = !modifica && !soloGenitore
  const pieno = pagamento && (daPagare || !daSollecitare) ? 'pagamento' : daSollecitare ? 'sollecito' : null
  return { pieno, pagamento, sollecito: daSollecitare, altro: vociAltro(p, modifica) }
}

/**
 * Il tasto pieno della scheda, a riposo: uno solo, quello di quel che c'è da
 * fare per primo. Prima ciò che tiene fuori di sala o è da incassare, poi
 * l'avviso. Con tutto a posto resta la quota: la scheda si apre soprattutto
 * per incassare. Il documento non conta, come per «in regola».
 */
export function tastoPrincipale(p: Pick<PersonaSeg, 'attiva' | 'certificato' | 'pagamento' | 'quote' | 'natoIl'>, oggi: string): 'certificato' | 'quota' | null {
  if (!p.attiva) return null
  const cert = statoCertificato(p, oggi)
  const quota = pagamentoDi(p, oggi).come
  if (cert === 'manca' || cert === 'scaduto') return 'certificato'
  if (quota !== 'pagato') return 'quota'
  return cert === 'in_scadenza' || cert === 'atteso' ? 'certificato' : 'quota'
}

/**
 * La colonna IN REGOLA dell'elenco: le parole dei timbri che non vanno, o
 * IN REGOLA; poi FUORI APP, perché prima o poi va una ricevuta. Il
 * certificato in scadenza si vede, anche se è ancora in regola.
 */
export function paroleInRegola(p: Pick<PersonaSeg, 'certificato' | 'pagamento' | 'quote' | 'satispay' | 'saldo' | 'natoIl'>, oggi: string): ParolaStato[] {
  const s = pagamentoDi(p, oggi)
  const cert = timbroCertificato(p.certificato, oggi, p.natoIl)
  // Sotto i 6 anni, senza un certificato valido: non è un guaio, ma si dice perché non c'è.
  const nonServe = statoCertificato(p, oggi) === 'non_serve' && cert.tono === 'spento'
  const quota = timbroQuota(s)
  const fuori: ParolaStato[] = s.fonte === 'fuori_app' ? [{ tono: 'spento', parola: 'Fuori app' }] : []
  const guai = (nonServe ? [quota] : [cert, quota]).filter((t) => t.tono !== 'verde').map((t): ParolaStato => ({ tono: t.tono, parola: t.inElenco ?? t.parola }))
  const inRegola: ParolaStato = { tono: 'verde', parola: 'In regola' }
  const segno: ParolaStato[] = nonServe
    ? [{ tono: 'spento', parola: 'Non serve il certificato' }]
    : mancaLaData(p)
      ? [{ tono: 'spento', parola: 'Senza data' }]
      : []
  return [...(guai.length ? guai : [inRegola]), ...segno, ...fuori]
}

/** Un segno di una colonna dell'elenco ISCRITTI; `nota` è il grigio di quel che non è un guaio. */
export interface Segno {
  tono: Tono | 'nota'
  parola: string
}

const PAROLA_QUOTA: Record<ComePaga, [corta: string, intera: string]> = {
  pagato: ['In regola', 'In regola'],
  da_pagare: ['Da pagare', 'Quota da pagare'],
  scaduto: ['Scaduta', 'Quota scaduta'],
  in_parte: ['In parte', 'Quota pagata in parte'],
}

/** Un segno con la parola corta della colonna e quella intera che al telefono, senza la testata sopra, dice da sola di cosa parla. */
type VoceSegno = Segno & { intera: string }

const voce = (tono: Segno['tono'], parola: string, intera = parola): VoceSegno => ({ tono, parola, intera })

/**
 * Le voci di certificato, quota e tessere di una persona, decise una volta
 * sola per l'elenco e per il telefono: le due letture cambiano le parole,
 * non i guai. Chi è archiviato non ne ha.
 */
function vociDi(p: Pick<PersonaSeg, 'attiva' | 'certificato' | 'pagamento' | 'quote' | 'satispay' | 'natoIl'>, oggi: string, righe: RigaIncrocio[]): { certificato: VoceSegno; quota: VoceSegno[] } {
  if (!p.attiva) return { certificato: voce('spento', 'Archiviato'), quota: [] }
  const stato = statoCertificato(p, oggi)
  const t = timbroCertificato(p.certificato, oggi, p.natoIl)
  const certificato: VoceSegno =
    stato === 'atteso' ? voce('giallo', 'Da portare', 'Certificato da portare')
    : stato === 'manca' && p.certificato.entro ? voce('rosso', 'Doveva portarlo', 'Doveva portare il certificato')
    : stato === 'manca' ? voce('rosso', 'Manca', 'Manca il certificato')
    : stato === 'scaduto' ? voce('rosso', 'Scaduto', 'Certificato scaduto')
    : stato === 'non_serve' && t.tono !== 'verde' ? voce('nota', 'Non serve')
    : t.tono !== 'verde' ? voceCertificato(t.tono, t.inElenco ?? t.parola)
    // Senza la data di nascita non si sa se fra poco servirà: da guardare, anche se è valido.
    : !p.natoIl ? voce('giallo', 'Senza data', 'Manca la data di nascita')
    // Il file del vecchio programma è da archiviare: lo dice la colonna, non un tag sotto il nome.
    : certificatoDaStampare(p.certificato) ? voce('giallo', 'Da archiviare', 'Certificato da archiviare')
    : voce('verde', 'In regola')
  const come = pagamentoDi(p, oggi)
  const [corta, intera] = PAROLA_QUOTA[come.come]
  const quota = voce(timbroQuota(come).tono, corta, intera)
  const tessere: VoceSegno[] = []
  for (const r of righe) {
    if (r.esito === 'non_iscritto') continue
    // In elenco la tessera che manca è da fare, non un rosso: chi entra in sala non lo blocca.
    const s = r.esito === 'manca' ? { tono: 'giallo' as const, parola: 'Tessera da fare' } : parolaTessera(r.esito, r.tesseraAl)
    // «Tessera scaduta», «Tessera da fare»: la parola dice già di cosa parla.
    if (s && !tessere.some((x) => x.parola === s.parola)) tessere.push(voce(s.tono, s.parola))
  }
  const guai = [quota, ...tessere].filter((s) => s.tono !== 'verde')
  return { certificato, quota: guai.length ? guai : [quota] }
}

/** «Scade il 12/11» del timbro diventa «Certificato: scade il 12/11»; una parola che dice già «certificato» resta com'è. */
function voceCertificato(tono: Segno['tono'], parola: string): VoceSegno {
  return voce(tono, parola, /certificato/i.test(parola) ? parola : `Certificato: ${parola.charAt(0).toLowerCase()}${parola.slice(1)}`)
}

const soloSegno = ({ tono, parola }: VoceSegno): Segno => ({ tono, parola })

/**
 * Le colonne CERTIFICATO e QUOTA dell'elenco ISCRITTI: parole corte, la
 * testata dice già di cosa si parla. La quota mostra solo i guai, poi quelli
 * della tessera; il verde resta se non c'è altro. «Fuori app» non si vede
 * qui (la scheda lo dice): la quota è pagata. Chi è archiviato non ha guai.
 */
export function statoPerElenco(p: Pick<PersonaSeg, 'attiva' | 'certificato' | 'pagamento' | 'quote' | 'satispay' | 'natoIl'>, oggi: string, righe: RigaIncrocio[]): { certificato: Segno; quota: Segno[] } {
  const v = vociDi(p, oggi, righe)
  return { certificato: soloSegno(v.certificato), quota: v.quota.map(soloSegno) }
}

/** Quante parole sotto il nome al telefono: con tre o più la riga andrebbe a capo e l'elenco non si scorre più a colpo d'occhio. */
const PAROLE_AL_TELEFONO = 2

/**
 * ISCRITTI al telefono: le colonne CERTIFICATO e QUOTA non ci stanno, e le
 * parole vanno sotto il nome. Senza la testata sopra devono dire da sole di
 * cosa parlano, e si vedono solo i guai, prima i rossi: i primi due, poi
 * «+1 altro» o «+N altri», che si leggono nella scheda. Un verde solo se non
 * c'è altro. «Non serve» (sotto i 6 anni) non è un guaio e non si dice.
 */
export function paroleTelefono(p: Pick<PersonaSeg, 'attiva' | 'certificato' | 'pagamento' | 'quote' | 'satispay' | 'natoIl'>, oggi: string, righe: RigaIncrocio[]): { parole: Segno[]; altri: string } {
  const v = vociDi(p, oggi, righe)
  if (v.certificato.tono === 'spento') return { parole: [soloSegno(v.certificato)], altri: '' }
  const guai = [v.certificato, ...v.quota]
    .filter((s) => s.tono === 'rosso' || s.tono === 'giallo')
    // sort è stabile: fra due rossi resta l'ordine certificato, quota, tessere.
    .sort((a, b) => Number(b.tono === 'rosso') - Number(a.tono === 'rosso'))
    .map((s): Segno => ({ tono: s.tono, parola: s.intera }))
  if (!guai.length) return { parole: [{ tono: 'verde', parola: 'In regola' }], altri: '' }
  const resto = guai.length - PAROLE_AL_TELEFONO
  return { parole: guai.slice(0, PAROLE_AL_TELEFONO), altri: resto <= 0 ? '' : resto === 1 ? '+1 altro' : `+${resto} altri` }
}

/** Una riga del tab ISCRITTI di un corso: chi è, da quando, e le parole di certificato e quota. */
export interface RigaIscrittoCorso {
  persona: PersonaSeg
  /** Da quando è iscritta a questo corso (l'iscrizione in corso, non una vecchia già finita). */
  dal: string
  certificato: ParolaStato
  quota: ParolaStato
}

/**
 * Chi è iscritto oggi a un corso: attivo e con l'iscrizione in corso (gli
 * archiviati e le iscrizioni finite o future restano fuori), per cognome e nome.
 */
export function iscrittiDelCorso(persone: PersonaSeg[], corsoId: string, oggi: string): RigaIscrittoCorso[] {
  const righe: RigaIscrittoCorso[] = []
  for (const persona of persone) {
    const iscrizione = persona.attiva ? persona.iscrizioni.find((i) => i.corsoId === corsoId && inCorso(i, oggi)) : undefined
    if (!iscrizione) continue
    const cert = timbroCertificato(persona.certificato, oggi, persona.natoIl)
    const quota = timbroQuota(pagamentoDi(persona, oggi))
    righe.push({
      persona,
      dal: iscrizione.dal,
      certificato: { tono: cert.tono, parola: cert.inElenco ?? cert.parola },
      quota: { tono: quota.tono, parola: quota.inElenco ?? quota.parola },
    })
  }
  return righe.sort((a, b) => a.persona.cognome.localeCompare(b.persona.cognome, 'it') || a.persona.nome.localeCompare(b.persona.nome, 'it'))
}

/** Non in regola come nella pagina ISCRITTI (`fuoriRegola`): certificato rosso o quota non pagata, IN PARTE compresa; il giallo del certificato no. */
export const nonInRegola = (r: RigaIscrittoCorso) => r.certificato.tono === 'rosso' || r.quota.tono !== 'verde'

/** Il corso a cui riporta «‹ CORSO» dalla scheda di una persona: quello di provenienza, se è ancora in calendario. */
export const corsoDiProvenienza = (daCorso: string | undefined, corsi: { id: string; attivo: boolean }[]) =>
  daCorso && corsi.some((c) => c.attivo && c.id === daCorso) ? daCorso : undefined

/** Il chip NON IN REGOLA del tab ISCRITTI. */
export const soloNonInRegola = (righe: RigaIscrittoCorso[]) => righe.filter(nonInRegola)

/**
 * La riga sopra l'elenco: il conto, poi cosa non va (certificato rosso, quota non pagata) o TUTTO IN REGOLA.
 * Conta tutto il corso, qualunque ricerca o filtro. I posti si dicono solo a corso pieno o oltre: il resto è nel conto.
 */
export function riepilogoCorso(righe: RigaIscrittoCorso[], capienza?: number): { testo: string; tono: 'neutro' | 'giallo' | 'rosso' | 'verde' }[] {
  const n = righe.length
  const conto = contoCorso(n, capienza)
  const voci: { testo: string; tono: 'neutro' | 'giallo' | 'rosso' | 'verde' }[] = capienza
    ? [{ testo: conto.testo, tono: conto.tono }]
    : [{ testo: n === 1 ? '1 ISCRITTO' : `${n} ISCRITTI`, tono: 'neutro' }]
  if (capienza && n === capienza) voci.push({ testo: 'CORSO PIENO', tono: 'giallo' })
  if (capienza && n > capienza) voci.push({ testo: `${n - capienza} IN PIÙ DEI POSTI`, tono: 'rosso' })
  const senza = righe.filter((r) => r.certificato.tono === 'rosso').length
  const pagare = righe.filter((r) => r.quota.tono !== 'verde').length
  if (senza) voci.push({ testo: `${senza} SENZA CERTIFICATO`, tono: 'rosso' })
  if (pagare) voci.push({ testo: `${pagare} DA PAGARE`, tono: 'rosso' })
  if (!senza && !pagare) voci.push({ testo: 'TUTTO IN REGOLA', tono: 'verde' })
  return voci
}

/** Il campo CERCA del tab ISCRITTI: come la ricerca delle persone (apostrofi, trattini, accenti e maiuscole non contano); vuoto = tutte. */
export function cercaFraGliIscritti(righe: RigaIscrittoCorso[], scritto: string): RigaIscrittoCorso[] {
  const parole = paroleCercate(scritto)
  return parole.length ? righe.filter((r) => somiglia(r.persona, parole)) : righe
}

// Rosso in cima quando si ordina per certificato o per quota: chi ha il guaio si vede per primo.
const rango = (t: Tono) => (t === 'rosso' ? 0 : t === 'giallo' ? 1 : 2)

/** I valori su cui ordina un'intestazione del tab ISCRITTI (per `useOrdina`). */
export const valoriIscrittoCorso = (r: RigaIscrittoCorso) => ({
  cognome: r.persona.cognome,
  nome: r.persona.nome,
  dal: r.dal,
  certificato: rango(r.certificato.tono),
  quota: rango(r.quota.tono),
})

/** Il conto di un corso, «14/20»: giallo a corso pieno, rosso oltre la capienza; «—» finché le persone non sono lette (non «0»). */
export function contoCorso(n: number | null, capienza?: number): { testo: string; tono: 'neutro' | 'giallo' | 'rosso' } {
  if (n === null) return { testo: '—', tono: 'neutro' }
  if (!capienza) return { testo: String(n), tono: 'neutro' }
  return { testo: `${n}/${capienza}`, tono: n > capienza ? 'rosso' : n === capienza ? 'giallo' : 'neutro' }
}

/** La frase sotto l'elenco quando il corso è pieno o oltre: si può iscrivere lo stesso, ma si sa. */
export function avvisoPosti(n: number | null, capienza?: number): string | null {
  if (n === null || !capienza || n < capienza) return null
  const come = n === capienza ? `Il corso è pieno (${capienza} posti)` : `Il corso ha ${n} iscritti su ${capienza} posti`
  return `${come}: puoi iscrivere ancora, ma i posti sono finiti.`
}

/** Un giorno `AAAA-MM-GG` spostato di tanti giorni, senza passare dai fusi. */
export function spostaGiorno(g: string, giorni: number) {
  const [a, m, d] = g.split('-').map(Number)
  const x = new Date(Date.UTC(a, m - 1, d + giorni))
  return x.toISOString().slice(0, 10)
}

// Niente rosso: in segreteria vuol dire che qualcosa manca (supabase/26-colori-corsi.sql).
export const COLORI = [
  { nome: 'Blu', hex: '#1b8ac4' },
  { nome: 'Viola', hex: '#8b5cc4' },
  { nome: 'Giallo', hex: '#f4c31b' },
  { nome: 'Verde', hex: '#16a54a' },
]

export const GIORNI_LUNGHI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato']

let unico: Promise<DatiSegreteria> | null = null

export function datiSegreteria(): Promise<DatiSegreteria> {
  if (!unico) {
    unico = (haUnServer
      ? Promise.all([import('./segreteriaSupabase'), import('./supabase')]).then(([m, s]) => m.creaSegreteriaSupabase(s.clientSupabase()))
      : Promise.all([import('./segreteriaProva'), import('./esempiProva')]).then(([m, e]) => (e.seminaEsempi(), m.creaSegreteriaProva())))
      // Se il pezzo non arriva (rete, o un aggiornamento pubblicato nel
      // frattempo), la volta dopo si riprova invece di restare rotti.
      .catch((e) => {
        unico = null
        throw e
      })
  }
  return unico
}

/**
 * Chi esce scrivendo in «Cerca iscritto»: chi somiglia allo scritto
 * (`somiglia`), prima chi è attivo e poi per cognome, al massimo otto.
 */
export function trovaIscritti(persone: PersonaSeg[], scritto: string): PersonaSeg[] {
  const parole = paroleCercate(scritto)
  if (!parole.length) return []
  return persone
    .filter((p) => somiglia(p, parole))
    .sort((a, b) => Number(b.attiva) - Number(a.attiva) || a.cognome.localeCompare(b.cognome, 'it'))
    .slice(0, 8)
}

/**
 * Il nome di una voce di sistema senza la lingua: «Grandma», non «Grandma
 * (Italiano (Italia))». Le voci della tendina sono già tutte italiane. Le
 * marcature di qualità («Enhanced», «Premium») restano, perché si scelgono per
 * quelle; se due voci dopo il taglio si chiamerebbero uguali, restano intere.
 * Si mostra e basta: si salva il nome intero, che il tablet cerca così.
 */
export function nomeVoce(nome: string, tutte: string[]): string {
  const corto = (n: string) =>
    n
      .replace(/\s*\([^()]*\([^()]*\)\)$/, '')
      .replace(/\s+-\s+[^-()]*\([^()]*\)$/, '')
      .trim() || n
  const mio = corto(nome)
  return tutte.some((v) => v !== nome && corto(v) === mio) ? nome : mio
}

/** Cosa ha fatto SALVA LE DATE: le lezioni tolte, e quelle rimaste fuori dalle date coi loro giorni. */
export interface EsitoDate {
  tolte: number
  restano: number
  prima: string | null
  ultima: string | null
  /** Le prime tre rimaste fuori, col nome del corso e l'inizio. */
  rimaste?: Array<{ corso: string; inizio: string }>
  /** Il database senza `35-date-corsi.sql`: le date sono salvate, niente è tolto, e cosa fare. */
  manca?: string
}

/**
 * Prima di SALVA LE DATE: quante lezioni se ne andrebbero. Niente da togliere
 * (o il database che non toglie) si salva subito; senza il conto (`null`) si
 * chiede lo stesso, senza numero.
 */
export function confermaDateCorsi(e: EsitoDate | null): { testo: string; tasto: string } | null {
  if (!e) return { testo: 'Salvare le date? Da domani le lezioni fuori dalle date se ne vanno, tranne quelle con l’appello o una prova.', tasto: 'Salva le date' }
  if (e.manca || !e.tolte) return null
  const quante = e.tolte === 1 ? '1 lezione' : `${e.tolte} lezioni`
  const restano = !e.restano ? '' : e.restano === 1 ? ' Resta 1 lezione con l’appello o una prova.' : ` Restano ${e.restano} lezioni con l’appello o una prova.`
  return { testo: `Togliere ${quante} fuori dalle date?${restano}`, tasto: `Sì, togli ${quante}` }
}

/**
 * Quello che si dice dopo SALVA LE DATE: quante lezioni sono sparite, e perché
 * qualcuna è rimasta, così una lezione isolata dopo la fine non sembra un
 * errore. Corto: l'avviso dura otto secondi.
 */
export function testoDateSalvate({ tolte, restano, prima, ultima, rimaste, manca }: EsitoDate): string {
  if (manca) return `Date salvate, ma per togliere le lezioni fuori dalle date ${manca}`
  const fatto = `Date salvate${tolte ? `: ${tolte === 1 ? 'tolta 1 lezione' : `tolte ${tolte} lezioni`}` : ''}`
  if (!restano || !prima) return fatto
  const fine = ultima ?? prima
  const giorno = (g: string, mese = true) => new Date(`${g}T12:00:00`).toLocaleDateString('it-IT', mese ? { day: 'numeric', month: 'long' } : { day: 'numeric' })
  const chiave = (iso: string) => chiaveGiorno(new Date(iso))
  // Poche: si dice quali, col corso e l'ora, così si sa chi chiamare.
  const elenco = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(', ')} e ${x.at(-1)}` : x[0])
  const stessoGiorno = !!rimaste && rimaste.length > 1 && rimaste.every((r) => chiave(r.inizio) === chiave(rimaste[0].inizio))
  const quali =
    rimaste?.length && rimaste.length === restano
      ? `${restano === 1 ? 'Resta' : 'Restano'} ${
          stessoGiorno
            ? `${elenco(rimaste.map((r) => `${r.corso} alle ${oraDi(r.inizio)}`))} del ${giorno(chiave(rimaste[0].inizio))}`
            : elenco(rimaste.map((r) => `${r.corso} del ${giorno(chiave(r.inizio))} alle ${oraDi(r.inizio)}`))
        }`
      : restano === 1
      ? `Resta la lezione del ${giorno(prima)}`
      : prima === fine
        ? `Restano ${restano} lezioni del ${giorno(prima)}`
        : restano === 2
          ? `Restano le lezioni del ${giorno(prima, prima.slice(0, 7) !== fine.slice(0, 7))} e del ${giorno(fine)}`
          : `Restano ${restano} lezioni fra il ${giorno(prima)} e il ${giorno(fine)}`
  return `${fatto}. ${quali}: ${restano === 1 ? 'ha' : 'hanno'} l’appello o una prova`
}

/**
 * Prima di accorciare per quanto si tengono le presenze: quante se ne vanno.
 * Allungare non toglie niente e si salva subito; accorciare senza presenze da
 * togliere pure. Altrimenti si chiede, e si dice quando si cancellano: col
 * database vero il primo del mese (il lavoro `pulizia`), in prova solo con
 * CANCELLA ORA. Senza il conteggio (`null`) si chiede lo stesso, senza numero.
 */
export function confermaMesiPresenze({
  prima,
  dopo,
  scadute,
  modo,
}: {
  prima: number
  dopo: number
  scadute: number | null
  modo: 'prova' | 'supabase'
}): { testo: string; tasto: string } | null {
  if (dopo >= prima || scadute === 0) return null
  const una = scadute === 1
  const quante = `${scadute === null ? 'le presenze' : una ? '1 presenza' : `${scadute} presenze`} più ${una ? 'vecchia' : 'vecchie'} di ${dopo} mesi`
  const dopoCosa =
    modo === 'supabase'
      ? `Il primo del mese si ${una ? 'cancella' : 'cancellano'} ${quante}`
      : `${quante[0].toUpperCase()}${quante.slice(1)} si ${una ? 'potrà' : 'potranno'} cancellare con CANCELLA ORA`
  const testo = `Accorciare a ${dopo} mesi? ${dopoCosa}: non si recuperano.`
  return { testo, tasto: `Sì, accorcia a ${dopo} mesi` }
}

const istruttoriDetti = ([primo, ...altri]: string[]) => [primo, ...altri.sort()].join()

/**
 * C'è qualcosa da perdere uscendo dalla scheda di un corso? La bozza si
 * confronta con quel che è salvato; per un corso nuovo (`corso` null) con come
 * si apre: vuoto, la prima sala (`salaIniziale`) e il primo colore. Degli
 * istruttori conta chi è il primo, quello di riferimento; l'ordine degli altri
 * no: il database non lo tiene, e dopo SALVA tornano in un altro ordine.
 */
export function corsoCambiato(corso: CorsoSeg | null, bozza: DatiCorso, salaIniziale?: string): boolean {
  const salvato = {
    nome: corso?.nome ?? '',
    salaId: corso ? corso.salaId : salaIniziale,
    istruttori: corso?.istruttori.map((i) => i.id) ?? [],
    capienza: corso?.capienza,
    colore: corso?.colore ?? COLORI[0].hex,
    enteTessera: corso?.enteTessera ?? '',
  }
  return (
    bozza.nome.trim() !== salvato.nome.trim() ||
    (bozza.salaId ?? '') !== (salvato.salaId ?? '') ||
    istruttoriDetti(bozza.istruttori) !== istruttoriDetti(salvato.istruttori) ||
    bozza.capienza !== salvato.capienza ||
    (bozza.colore ?? COLORI[0].hex) !== salvato.colore ||
    // Senza tessera è vuota o assente, lo stesso.
    (bozza.enteTessera ?? '') !== salvato.enteTessera ||
    (bozza.bastaUno ?? false) !== (corso?.bastaUno ?? false)
  )
}

export type RicorrenzaNuova = { giorno: number; ora: string; durata: number; salaId?: string; attivitaId?: string }

/** Il giorno nuovo (+ AGGIUNGI UN GIORNO) si apre con l'ora e i minuti del primo giorno del corso. */
export function ricorrenzaIniziale(corso: CorsoSeg): RicorrenzaNuova {
  return { giorno: 1, ora: corso.ricorrenze[0]?.ora ?? '17:00', durata: corso.ricorrenze[0]?.durata ?? 60 }
}

/** C'è da perdere qualcosa nel giorno nuovo? Sì se è diverso da come si è aperto. */
export function ricorrenzaCambiata(corso: CorsoSeg, ric: RicorrenzaNuova): boolean {
  const i = ricorrenzaIniziale(corso)
  return ric.giorno !== i.giorno || ric.ora !== i.ora || ric.durata !== i.durata || !!ric.salaId || !!ric.attivitaId
}

/** C'è qualcosa da perdere uscendo da MODIFICA nella scheda di un istruttore? */
export function personaCambiata(
  salvata: Pick<PersonaleSeg, 'nome' | 'cognome' | 'email'>,
  modifica: { nome: string; cognome: string; email: string },
): boolean {
  return (
    modifica.nome.trim() !== salvata.nome.trim() ||
    modifica.cognome.trim() !== salvata.cognome.trim() ||
    modifica.email.trim() !== (salvata.email ?? '').trim()
  )
}

const MAX_ATTIVITA = 40
const chiaveNome = (s: string) => s.trim().toLocaleLowerCase('it')

/**
 * Cosa non va in un nome di attività: `null` se va bene. Maiuscole e spazi
 * intorno non contano, come l'indice unico del database; `id` è la voce che si sta rinominando.
 */
export function cosaNonVaAttivita(nome: string, altre: Array<{ id?: string; nome: string }>, id?: string): string | null {
  const n = nome.trim()
  if (!n) return 'Scrivi il nome dell’attività'
  if (n.length > MAX_ATTIVITA) return `Il nome è lungo al massimo ${MAX_ATTIVITA} caratteri`
  if (altre.some((a) => a.id !== id && chiaveNome(a.nome) === chiaveNome(n))) return "C'è già un'attività con questo nome"
  return null
}

/** In ordine alfabetico, senza badare a maiuscole e accenti. */
export function ordinaAttivita<T extends { nome: string }>(elenco: T[]): T[] {
  return [...elenco].sort((a, b) => a.nome.localeCompare(b.nome, 'it', { sensitivity: 'base' }))
}

/** Quello che si offre nei menu di un giorno e di una lezione: solo le attività in uso, in ordine. */
export function attivitaPerMenu<T extends { nome: string; attiva: boolean }>(elenco: T[]): T[] {
  return ordinaAttivita(elenco.filter((a) => a.attiva))
}

/**
 * Le voci di un menu di attività: quelle in uso, in ordine, più quella che il
 * giorno o la lezione hanno già (`correnteId`) se nel frattempo è uscita
 * dall'uso, in fondo e marcata: il menu non deve mentire su cosa c'è adesso.
 */
export function vociAttivita<T extends { id: string; nome: string; attiva: boolean }>(elenco: T[], correnteId: string | null | undefined): Array<T & { fuoriUso: boolean }> {
  const inUso = attivitaPerMenu(elenco).map((a) => ({ ...a, fuoriUso: false }))
  const corrente = elenco.find((a) => !a.attiva && a.id === correnteId)
  return corrente ? [...inUso, { ...corrente, fuoriUso: true }] : inUso
}

/** Perché un'attività non si elimina, o `null` se non è su niente. */
export function motivoAttivitaUsata(giorni: number, lezioni: number): string | null {
  if (!giorni && !lezioni) return null
  const g = giorni === 1 ? '1 giorno' : `${giorni} giorni`
  const l = lezioni === 1 ? '1 lezione' : `${lezioni} lezioni`
  return `È su ${g} e ${l}: toglila dai giorni, oppure usa NON PIÙ IN USO`
}

/**
 * Una lezione ha un'attività diversa da quella del suo giorno? Allora l'ha
 * scelta qualcuno a mano. Una straordinaria non ha un giorno, quindi mai.
 */
export function attivitaCambiataAMano(lezione: { attivitaId?: string | null; straordinaria: boolean }, giorno?: { attivitaId?: string | null }): boolean {
  if (lezione.straordinaria) return false
  return (lezione.attivitaId ?? null) !== (giorno?.attivitaId ?? null)
}

/**
 * Il giorno può ancora cambiare l'attività di questa lezione? Solo se è futura,
 * senza appello e non straordinaria: come il trigger di `41-attivita.sql`, che
 * non riscrive mai lo storico.
 */
function seguiIlGiorno(l: { straordinaria: boolean; inizio: string; segnati: number }, adesso: Date): boolean {
  return !l.straordinaria && new Date(l.inizio) > adesso && !l.segnati
}

/**
 * `attivitaCambiataAMano`, ma solo per le lezioni che il giorno può ancora
 * cambiare: una passata o con l'appello ha l'attività che aveva, e se il giorno
 * ne ha presa un'altra poi non è una scelta di nessuno.
 */
export function attivitaCambiata(
  lezione: { attivitaId?: string | null; straordinaria: boolean; inizio: string; segnati: number },
  giorno: { attivitaId?: string | null } | undefined,
  adesso: Date = new Date(),
): boolean {
  return seguiIlGiorno(lezione, adesso) && attivitaCambiataAMano(lezione, giorno)
}

export const COME_IL_GIORNO = 'giorno'
export const NESSUNA_ATTIVITA = 'nessuna'

/**
 * Cosa mostra il menu dell'attività di una lezione: `valore` è la voce scelta,
 * `segue` che la lezione si aggiorna col giorno, `conGiorno` che il giorno la
 * può ancora cambiare (e quindi si offre «Come il giorno»).
 */
export function sceltaAttivitaLezione(
  l: { attivitaId?: string | null; attivitaCambiata?: boolean; straordinaria: boolean; inizio: string; segnati: number },
  adesso: Date = new Date(),
): { valore: string; segue: boolean; conGiorno: boolean } {
  const conGiorno = seguiIlGiorno(l, adesso)
  const segue = conGiorno && !l.attivitaCambiata
  return { valore: segue ? COME_IL_GIORNO : (l.attivitaId ?? NESSUNA_ATTIVITA), segue, conGiorno }
}

/**
 * Il nome dell'attività del giorno a cui appartiene una lezione, trovato dal
 * giorno della settimana e dall'ora: assente se il giorno non c'è più o non ne ha.
 */
export function attivitaDelGiorno(corsi: CorsoSeg[], lezione: { corsoId: string; inizio: string }): string | undefined {
  const i = new Date(lezione.inizio)
  const ora = `${String(i.getHours()).padStart(2, '0')}:${String(i.getMinutes()).padStart(2, '0')}`
  return corsi.find((c) => c.id === lezione.corsoId)?.ricorrenze.find((r) => r.giorno === i.getDay() && r.ora.slice(0, 5) === ora)?.attivita
}

/**
 * Le lezioni che cambiano insieme al loro giorno: future, senza appello né
 * prove, e ancora con l'attività che il giorno aveva prima (`prima`).
 */
export function lezioniCheSeguonoIlGiorno(
  lezioni: Array<{ id: string; inizio: string; attivitaId?: string | null; segnati: number; prove: number }>,
  prima: string | null | undefined,
  adesso: Date,
): string[] {
  return lezioni
    .filter((l) => new Date(l.inizio) > adesso && !l.segnati && !l.prove && (l.attivitaId ?? null) === (prima ?? null))
    .map((l) => l.id)
}

/**
 * Il database non ha ancora le attività (`41-attivita.sql` non lanciato)?
 * Lo dicono la colonna, la tabella o il legame che mancano: in lettura si
 * legge come prima, senza attività.
 */
export function mancaAttivita(e: { code?: string; message?: string } | null | undefined): boolean {
  return !!e && ['42703', 'PGRST200', 'PGRST205', '42P01', '42883'].includes(e.code ?? '') && /attivita/.test(e.message ?? '')
}

/** La forma di un indirizzo, la stessa delle richieste di iscrizione (06-iscrizioni.sql). */
const FORMA_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export const EMAIL_SBAGLIATA = 'L’email non sembra un indirizzo: scrivila come nome@esempio.it, al massimo 160 lettere.'

/** Il database dove il 99 non è ancora passato rifiuta l'email già di un altro iscritto: cosa serve, non il testo grezzo. */
export const SERVE_IL_99 = 'Questo indirizzo è già di un’altra persona. Per metterlo a più iscritti serve l’aggiornamento 99-email-unica.sql sul database.'

/** Perché un'email non va bene, per chi usa l'app; `null` se va (o se è vuota: è facoltativa). */
export function emailNonValida(email?: string): string | null {
  const e = email?.trim()
  return e && (!FORMA_EMAIL.test(e) || e.length > 160) ? EMAIL_SBAGLIATA : null
}

/** L'errore di un salvataggio che riguarda l'email (e sta sotto il suo campo), `''` se è di un altro campo. */
export const erroreDellEmail = (guaio: string) => (/\b(email|indirizzo)\b/i.test(guaio) ? guaio : '')

/** Una scheda dell'elenco ISCRITTI per quello che si è scritto in CERCA: nome in un verso o nell'altro, email. */
export function cercaNellElenco(p: PersonaSeg, testo: string): boolean {
  const ago = testo.trim().toLowerCase()
  return !ago || `${p.cognome} ${p.nome} ${p.nome} ${p.cognome} ${p.email ?? ''}`.toLowerCase().includes(ago)
}

/** «Solo senza email»: chi non ha un indirizzo a cui scrivere. */
export const senzaEmail = (p: PersonaSeg) => !p.email

/**
 * La data di nascita che vale per la scheda, come per la ricevuta: letti i
 * dati anagrafici, la loro data, se no quella del codice fiscale (come
 * `mancanoDatiSocio`). Finché non sono letti (`a` null), quella dell'elenco,
 * che può venire da una fonte più vecchia. `null`: non si sa.
 */
export function natoIlDi(p: Pick<PersonaSeg, 'natoIl'>, a: Pick<Anagrafica, 'natoIl' | 'codiceFiscale'> | null, oggi: Date): string | null {
  if (!a) return p.natoIl || null
  return a.natoIl || cfNatoIl(String(a.codiceFiscale ?? '').toUpperCase().replace(/\s/g, ''), oggi)
}

/** L'etichetta della data di nascita: NATA IL se il codice fiscale è di una donna. */
export const etichettaNatoIl = (codiceFiscale: string | undefined): string => (cfSesso(codiceFiscale ?? '') === 'F' ? 'NATA IL' : 'NATO IL')

/** Il codice fiscale del genitore come lo legge la ricevuta: maiuscolo, senza spazi, e se è giusto. */
export function cfGenitoreDaMostrare(a: Pick<Anagrafica, 'genitoreCodiceFiscale'>): { codice: string; giusto: boolean } {
  const codice = String(a.genitoreCodiceFiscale ?? '').toUpperCase().replace(/\s/g, '')
  return { codice, giusto: cfValido(codice) }
}

/** Senza una data da nessuna parte vale da adulto, come per la ricevuta. */
export function eMinorenne(p: Pick<PersonaSeg, 'natoIl'>, a: Pick<Anagrafica, 'natoIl' | 'codiceFiscale'> | null, oggi: Date): boolean {
  const natoIl = natoIlDi(p, a, oggi)
  return !!natoIl && minorenne(natoIl, oggi)
}

/** Sotto il nome: «14 anni · in elenco dal 6 ottobre 2026». */
export function sottoNome(natoIl: string | null, creataIl: string, oggi: Date): string {
  const dal = `in elenco dal ${dataLunga(creataIl)}`
  return natoIl ? `${anniScritti(natoIl, oggi)} · ${dal}` : dal[0].toUpperCase() + dal.slice(1)
}

/**
 * Le righe di COSA MANCA in cima alla scheda. Prima quello che blocca la
 * ricevuta, con le stesse regole di `mancanoDatiSocio` (un codice sbagliato
 * vale come vuoto); poi la data di nascita, che decide se è minorenne; poi i
 * contatti in una riga sola; per ultimo il documento, che non ha più un timbro
 * suo. L'email di accesso e l'indirizzo non mancano: la prima la sceglie chi
 * entra, il secondo la ricevuta lo lascia vuoto.
 * Con `a` null (i dati anagrafici non si leggono) restano contatti e documento.
 */
export type RigaCheManca = { cosa: string; perche?: string }

export function cosaManca(p: Pick<PersonaSeg, 'nome' | 'cognome' | 'natoIl' | 'email' | 'telefono' | 'documento'>, a: Anagrafica | null, oggi: Date): RigaCheManca[] {
  const maiuscola = (t: string) => t[0].toUpperCase() + t.slice(1)
  const senzaTel = !p.telefono?.trim()
  const senzaEmail = !p.email?.trim()
  // Ne basta uno dei due: senza tutti e due la riga chiede «o».
  const righeContatti = senzaTel || senzaEmail ? [{ cosa: senzaTel && senzaEmail ? 'Telefono o email' : senzaTel ? 'Telefono' : 'Email', perche: 'per ricevute e avvisi' }] : []
  const documento = p.documento === false ? [{ cosa: 'Documento d’identità', perche: 'da portare in segreteria, non serve per entrare' }] : []
  if (!a) return [...righeContatti, ...documento]
  // Come `intestatarioDaRichiesta`: senza il nome del genitore il suo codice non conta.
  const genitore = [a.genitoreNome, a.genitoreCognome].filter(Boolean).join(' ')
  const { blocca } = mancanoDatiSocio(
    { nome: p.nome, cognome: p.cognome, natoIl: a.natoIl, codiceFiscale: a.codiceFiscale, genitore, genitoreCodiceFiscale: genitore ? a.genitoreCodiceFiscale : undefined },
    oggi,
  )
  const ricevuta = blocca.map((x) => ({
    // «il codice fiscale del socio»: nella scheda è dell'iscritto.
    cosa: x.campo === 'genitore' ? 'Nome del genitore' : maiuscola(x.testo.replace(/^il /, '').replace(' del socio', '')),
    perche: 'serve per la ricevuta',
  }))
  const data = natoIlDi(p, a, oggi) ? [] : [{ cosa: 'Data di nascita', perche: 'serve anche per il certificato' }]
  return [...ricevuta, ...data, ...righeContatti, ...documento]
}
