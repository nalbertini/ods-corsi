import { conti, entroAnnuale, euroBreve, eVoceAnnuale, QUOTA, type Ricevuta } from './ricevute'
import { voceDelCorso, nomeCorso, type CorsoRef, type Listino } from './listino'
import { STAGIONE, type VoceCosto } from './costi'
import { dataLunga } from './sala'
import { CORSO_CHE_COPRE_TUTTI, ePiuCorsi } from './nucleo'
import type { PersonaSeg } from './segreteria'

/**
 * I corsi da pagare: «in regola» guarda solo la quota associativa
 * (`pagamentoDi`), ma chi ha finito il trimestre o l'annuale di un corso deve
 * pagare anche quello. Qui, per ogni iscrizione in corso a un corso a
 * pagamento, si dice se il corso è coperto dalle voci delle ricevute,
 * dall'eccezione scritta a mano o da Satispay. La quota non cambia.
 */

/** Una voce di corso (non la QUOTA) di una ricevuta non annullata; `mancano` in centesimi, 0 = pagata. */
export interface VoceCorso {
  descrizione: string
  dal?: string
  al?: string
  mancano: number
  /** Centesimi, quantità per prezzo: il timbro dice «pagati … su …». */
  totale?: number
  /** Il giorno della ricevuta: l'annuale si chiude entro il 31 dicembre di quell'anno. */
  data?: string
}

/**
 * Come `quoteDi`, per le altre voci: quel che manca non supera quel che resta della ricevuta. L'anticipo è la
 * prima rata dell'annuale (come in `rateAnnuale`): si toglie dalle voci «Annuale …», e quel che avanza resta alle
 * altre voci e alla quota, che lo vedono solo in `conti(r).netto`.
 */
export function vociCorsiDi(ricevute: Ricevuta[]): VoceCorso[] {
  const rate = ricevute
    .filter((r) => !r.annullataIl)
    .flatMap((r) => {
      const resta = conti(r).netto
      let anticipo = r.anticipo
      return r.voci
        .filter((v) => v.descrizione.trim().toUpperCase() !== QUOTA)
        .map((v) => {
          const pagata = v.pagamenti.reduce((s, p) => s + p.importo, 0)
          const dovuto = Math.max(0, v.quantita * v.prezzo - pagata)
          const dallAnticipo = eVoceAnnuale(v.descrizione) ? Math.min(anticipo, dovuto) : 0
          anticipo -= dallAnticipo
          return { voce: { descrizione: v.descrizione, dal: v.dal, al: v.al, mancano: Math.min(dovuto - dallAnticipo, resta), totale: v.quantita * v.prezzo, data: r.data }, anticipo: dallAnticipo }
        })
    })
  return sommaRate(rate)
}

type Rata = { voce: VoceCorso & { totale: number; data: string }; anticipo: number }

/**
 * Le rate dello stesso annuale (stesso corso, stessa scadenza) scritte su più ricevute sono un pagamento solo. Il
 * prezzo è il più alto: sulla seconda ricevuta la segreteria a volte scrive solo il resto o la rata. Data e nome sono
 * della prima, da cui conta il 31 dicembre. I trimestri restano separati: due uguali possono essere due acquisti.
 */
function sommaRate(rate: Rata[]): VoceCorso[] {
  const gruppi = new Map<string, Rata[]>()
  rate.forEach((r, i) => {
    const { descrizione, al } = r.voce
    const chiave = al && eVoceAnnuale(descrizione) ? `${nomeCorso(descrizione)}|${al}` : `sola|${i}`
    gruppi.set(chiave, [...(gruppi.get(chiave) ?? []), r])
  })
  return [...gruppi.values()].map((g) => {
    if (g.length === 1) return g[0].voce
    const inOrdine = [...g].sort((a, b) => a.voce.data.localeCompare(b.voce.data) || a.anticipo - b.anticipo)
    // L'anticipo è «già dato prima»: su una ricevuta successiva può essere la rata della ricevuta di prima, e non si conta due volte.
    const pagato = inOrdine.reduce((s, { voce, anticipo }) => Math.max(s, anticipo) + voce.totale - voce.mancano - anticipo, 0)
    const totale = Math.max(...g.map((r) => r.voce.totale))
    return { ...inOrdine[0].voce, totale, mancano: Math.max(0, totale - pagato) }
  })
}

export type ComeCorso = 'pagato' | 'fuori_app' | 'satispay' | 'in_parte' | 'scaduto' | 'fuori_scaduto' | 'da_pagare' | 'da_controllare'

export interface StatoCorso {
  corsoId: string
  corso: string
  come: ComeCorso
  formula?: 'trimestre' | 'annuale'
  al?: string
  /** Centesimi, per `in_parte`. */
  mancano?: number
  /** Per un annuale `in_parte`: entro quando va chiuso (31 dicembre dell'anno della ricevuta). */
  entro?: string
  /** Passata quella data. */
  oltre?: boolean
  /** Centesimi: per `in_parte` il totale della voce, per `da_pagare` l'annuale del listino. */
  totale?: number
  /** Per `in_parte`: la voce, se copre più corsi. Il resto è uno solo (`restiUnaVolta`). */
  voce?: string
}

const PAGATI: ComeCorso[] = ['pagato', 'fuori_app', 'satispay']

// «Trimestre Judo 3», «Annuale Fitness 2 giorni», «Saldo Pilates»: le voci che scrive il modulo e la segreteria.
const FORMULA = /^(annuale|trimestre|saldo)\s+(.+)$/i

// «Annuale più corsi» (vedi `ePiuCorsi`) è l'annuale di tutti i corsi con l'annuale: non ha nomi suoi.
const formulaDi = (descrizione: string): { formula: 'trimestre' | 'annuale'; nomi: string[]; piu?: true } | undefined => {
  if (ePiuCorsi(descrizione)) return { formula: 'annuale', nomi: [], piu: true }
  const m = descrizione.trim().match(FORMULA)
  return m ? { formula: m[1].toLowerCase() === 'trimestre' ? 'trimestre' : 'annuale', nomi: [nomeCorso(m[2])] } : undefined
}

/** I nomi di una voce del listino, anche con l'etichetta di ogni riga («Fitness 2 giorni»). */
const nomiDellaVoce = (v: VoceCosto) => [v.corso, ...v.prezzi.flatMap((p) => (p.etichetta ? [`${v.corso} ${p.etichetta}`] : []))]

/**
 * I nomi con cui una voce di ricevuta può chiamare un corso: il suo, quelli della sua voce di listino e, se ha
 * l'annuale, «più corsi» (`VOCE_PIU_CORSI`). Judo agonisti paga ogni corso. Come `nomi_del_corso` (172).
 */
export function nomiDel(listino: Listino, c: CorsoRef): string[] {
  const v = voceDelCorso(listino.corsi, c)
  return [c.nome, ...(v ? nomiDellaVoce(v) : []), ...(conAnnuale(listino, c) ? ['più corsi'] : []), CORSO_CHE_COPRE_TUTTI].map(nomeCorso)
}

/** Un corso gratuito non si paga: senza voce nel listino, senza un prezzo, o «va bene senza prezzo». */
export function aPagamento(listino: Listino, c: CorsoRef): boolean {
  if (listino.senzaPrezzoVaBene?.includes(c.id)) return false
  const v = voceDelCorso(listino.corsi, c)
  return !!v && v.prezzi.some((p) => [p.annuale, p.trimestre, p.saldo].some((x) => (x ?? 0) > 0))
}

export const conAnnuale = (listino: Listino, c: CorsoRef) => !!voceDelCorso(listino.corsi, c)?.prezzi.some((p) => (p.annuale ?? 0) > 0)

const piuLontana = <T extends { al?: string }>(voci: T[]) => [...voci].sort((a, b) => (b.al ?? '9999').localeCompare(a.al ?? '9999'))[0]

const copreTutti = (descrizione: string) => {
  const f = formulaDi(descrizione)
  return !!f && (!!f.piu || f.nomi.includes(CORSO_CHE_COPRE_TUTTI))
}

/** Le voci di ricevuta che pagano il corso, con la loro formula: un annuale «più corsi» vale per ogni corso che ha l'annuale. */
export function vociDelCorso(voci: VoceCorso[], listino: Listino, c: CorsoRef): Array<VoceCorso & { formula: 'trimestre' | 'annuale' }> {
  const nomi = nomiDel(listino, c)
  return voci.flatMap((v) => {
    const f = formulaDi(v.descrizione)
    return f && (f.piu ? conAnnuale(listino, c) : f.nomi.some((n) => nomi.includes(n))) ? [{ ...v, formula: f.formula }] : []
  })
}

/**
 * Uno stato per iscrizione in corso a un corso a pagamento, per nome del
 * corso. undefined se le ricevute non si sono lette (`vociCorsi` assente).
 */
export function statoCorsi(
  p: Pick<PersonaSeg, 'attiva' | 'pagamento' | 'iscrizioni' | 'vociCorsi' | 'satispay' | 'satispayQuota' | 'satispayCorsi'>,
  corsi: Array<CorsoRef & { attivo?: boolean; archiviatoIl?: string }>,
  listino: Listino,
  oggi: string,
): StatoCorso[] | undefined {
  const voci = p.vociCorsi
  if (!voci) return undefined
  if (!p.attiva) return []
  const conosciuti = new Set([...corsi.map((c) => c.nome), ...listino.corsi.flatMap(nomiDellaVoce)].map(nomeCorso))
  // Una voce scritta a mano che vale oggi potrebbe essere il corso: meglio guardarla che chiedere di pagare.
  const aMano = voci.some((v) => {
    const f = formulaDi(v.descrizione)
    return (!f || !f.nomi.every((n) => conosciuti.has(n))) && (!v.dal || v.dal <= oggi) && (!v.al || v.al >= oggi)
  })
  const ecc = p.pagamento
  const fino = ecc.fino || STAGIONE.quota.al

  // Judo agonisti pagato con Satispay, ricevuta ancora da fare: copre già gli altri corsi (`corso_importo`, 172).
  const agonistiSatispay = corsi.some((c) => nomeCorso(c.nome) === CORSO_CHE_COPRE_TUTTI && p.satispayCorsi?.includes(c.id))

  // Un corso archiviato si guarda al giorno dell'archiviazione: quel che era dovuto resta, dopo non matura più niente.
  const alGiorno = (c: { attivo?: boolean; archiviatoIl?: string }) => (c.attivo === false && c.archiviatoIl && c.archiviatoIl < oggi ? c.archiviatoIl : oggi)
  return corsi
    .filter((c) => aPagamento(listino, c) && p.iscrizioni.some((i) => i.corsoId === c.id && i.dal <= alGiorno(c) && (!i.al || i.al >= oggi)))
    .map((c): StatoCorso => {
      // Il termine dell'annuale (`oltre`) resta quello di oggi: si guarda a quel giorno solo quel che copre.
      const giorno = alGiorno(c)
      const sue = vociDelCorso(voci, listino, c)
      const base = { corsoId: c.id, corso: c.nome }
      // Anche un trimestre che parte domani, già pagato, copre: non si sollecita chi ha pagato in anticipo.
      const pagata = piuLontana(sue.filter((v) => v.mancano === 0 && (!v.al || v.al >= giorno)))
      if (pagata) return { ...base, come: 'pagato', formula: pagata.formula, al: pagata.al }
      const parte = sue.filter((v) => v.mancano > 0 && (!v.dal || v.dal <= giorno) && (!v.al || v.al >= giorno)).sort((a, b) => a.mancano - b.mancano)[0]
      if (parte) {
        const entro = parte.formula === 'annuale' && parte.data ? entroAnnuale(parte.data) : undefined
        return { ...base, come: 'in_parte', formula: parte.formula, al: parte.al, mancano: parte.mancano, ...(entro ? { entro, oltre: oggi > entro } : {}), ...(parte.totale ? { totale: parte.totale } : {}), ...(copreTutti(parte.descrizione) ? { voce: parte.descrizione } : {}) }
      }
      if (ecc.stato === 'pagato' && fino >= giorno) return { ...base, come: 'fuori_app', al: fino }
      // La quota pagata dall'area iscritti è dentro `satispay` ma non è l'iscrizione di prima: i corsi no.
      if ((p.satispay ?? 0) - (p.satispayQuota ?? 0) > 0 || (agonistiSatispay || p.satispayCorsi?.includes(c.id))) return { ...base, come: 'satispay' }
      const finita = piuLontana(sue.filter((v) => v.al && v.al < giorno))
      if (finita) return { ...base, come: 'scaduto', formula: finita.formula, al: finita.al }
      if (ecc.stato === 'pagato' && ecc.fino) return { ...base, come: 'fuori_scaduto', al: ecc.fino }
      if (aMano) return { ...base, come: 'da_controllare' }
      // Senza nessun pagamento il timbro dice quanto costa l'anno: la prima riga del listino che ha un annuale.
      const annuale = voceDelCorso(listino.corsi, c)?.prezzi.find((x) => x.annuale)?.annuale
      return { ...base, come: 'da_pagare', ...(annuale ? { totale: Math.round(annuale * 100) } : {}) }
    })
    .sort((a, b) => a.corso.localeCompare(b.corso, 'it'))
}

/** Il resto di una voce che copre più corsi è uno solo: una riga coi nomi dei corsi insieme, non una per corso. */
export function restiUnaVolta(stati: ReadonlyArray<StatoCorso>): StatoCorso[] {
  const fuori: StatoCorso[] = []
  for (const s of stati) {
    const i = s.voce ? fuori.findIndex((x) => x.voce === s.voce && x.al === s.al && x.mancano === s.mancano) : -1
    if (i < 0) fuori.push(s)
    else fuori[i] = { ...fuori[i], corso: `${fuori[i].corso} + ${s.corso}` }
  }
  return fuori
}

/** Fra gli stati, i corsi non coperti. */
export const nonPagati = (stati: StatoCorso[]): StatoCorso[] => stati.filter((s) => !PAGATI.includes(s.come))

/**
 * I corsi da chiedere: quelli che `righeDovute` dà non coperti. «Da controllare» è una voce a mano da guardare,
 * non da far pagare: resta nella scheda, non nei conti. [] per chi non è attivo, per il genitore non iscritto
 * o se le ricevute non si sono lette.
 */
export const corsiDaPagare = (p: PersonaSeg, corsi: CorsoRef[], listino: Listino, oggi: string): StatoCorso[] =>
  p.genitoreNonIscritto ? [] : nonPagati(statoCorsi(p, corsi, listino, oggi) ?? []).filter((s) => s.come !== 'da_controllare')

/**
 * Quante persone attive hanno almeno un corso da pagare: lo stesso numero in
 * DA FARE, COSA MANCA e nel filtro. undefined se nessuno ha le voci lette (il
 * riquadro non appare, senza errore).
 */
export function corsiScaduti(persone: PersonaSeg[], corsi: CorsoRef[], listino: Listino, oggi: string): number | undefined {
  if (!persone.some((p) => p.vociCorsi)) return undefined
  return persone.filter((p) => p.attiva && corsiDaPagare(p, corsi, listino, oggi).length > 0).length
}

/** La riga del corso nella scheda. */
export function testoCorso(s: StatoCorso): { testo: string; tono: 'sec' | 'rosso' | 'giallo' } {
  const d = dettaglioCorso(s)
  return { testo: `${s.corso}: ${d.testo}`, tono: d.tono }
}

/** Come sta il pagamento del corso, senza il nome del corso davanti. */
export function dettaglioCorso(s: StatoCorso): { testo: string; tono: 'sec' | 'rosso' | 'giallo' } {
  const al = s.al ? dataLunga(s.al) : ''
  const righe: Record<ComeCorso, [string, 'sec' | 'rosso' | 'giallo']> = {
    pagato: [al ? `pagato fino al ${al}` : 'pagato', 'sec'],
    fuori_app: [`pagato fuori dall’app fino al ${al}`, 'sec'],
    satispay: ['pagato con Satispay, ricevuta da fare', 'sec'],
    scaduto: [`scaduto il ${al}, da pagare`, 'rosso'],
    fuori_scaduto: [`pagata fuori dall’app fino al ${al}, ora da pagare`, 'rosso'],
    da_pagare: ['da pagare', 'rosso'],
    in_parte: s.entro && s.oltre
      ? [`l’annuale andava chiuso entro il ${dataLunga(s.entro)}, mancano ancora ${euroBreve(s.mancano ?? 0)}`, 'rosso']
      : [`pagato in parte, mancano ${euroBreve(s.mancano ?? 0)}${s.entro ? `, da chiudere entro il ${dataLunga(s.entro)}` : ''}`, 'giallo'],
    da_controllare: ['da controllare, c’è una voce scritta a mano', 'giallo'],
  }
  const [testo, tono] = righe[s.come]
  return { testo, tono }
}

/** La cella CORSI dell'elenco filtrato: corta, la data senza l'anno. */
export function testoCorsoBreve(s: StatoCorso): string {
  const al = s.al ? dataLunga(s.al, false) : ''
  const dopo = {
    pagato: al ? `pagato fino al ${al}` : 'pagato',
    fuori_app: `pagato fuori dall’app fino al ${al}`,
    // Nell'elenco filtrato sono tutti da pagare: basta dire fin quando valeva.
    fuori_scaduto: `pagato fuori dall’app fino al ${al}`,
    satispay: 'pagato con Satispay',
    scaduto: `scaduto il ${al}`,
    da_pagare: 'da pagare',
    in_parte: `mancano ${euroBreve(s.mancano ?? 0)}`,
    da_controllare: 'da controllare',
  }[s.come]
  return `${s.corso}: ${dopo}`
}


/** Gialla, cioè in scadenza, una quota che finisce entro questi giorni da oggi. */
export const GIORNI_IN_SCADENZA = 15

const numeroGiorno = (g: string) => {
  const [a, m, d] = g.split('-').map(Number)
  return Date.UTC(a, m - 1, d) / 86_400_000
}

/** Un corso pagato fino al giorno `al` scade entro 15 giorni (non ancora finito). */
export const inScadenzaCorso = (al: string, oggi: string) => al >= oggi && numeroGiorno(al) - numeroGiorno(oggi) <= GIORNI_IN_SCADENZA

const MESI_BREVI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']
const dataCorta = (g: string) => `${Number(g.slice(8, 10))} ${MESI_BREVI[Number(g.slice(5, 7)) - 1]}`

export interface ScadenzaCorsi {
  /** Corta, sotto i nomi dei corsi: «fino al 14 dic», «scaduto il 30 nov», «da pagare». */
  testo: string
  tono: 'rosso' | 'giallo' | 'nota'
  /** Tutte, una per corso, per il title. */
  titolo: string
  /** Per ordinare la colonna CORSI: prima i rossi, poi la data più vicina. */
  ordine: string
}

const ROSSI: ComeCorso[] = ['scaduto', 'fuori_scaduto', 'da_pagare']
const CON_DATA: ComeCorso[] = ['pagato', 'fuori_app']
// Un annuale pagato in parte e non chiuso entro il 31 dicembre è rosso come in `dettaglioCorso`.
const eRosso = (s: StatoCorso) => ROSSI.includes(s.come) || (s.come === 'in_parte' && !!s.oltre)

/**
 * La scadenza più vicina dei corsi di una persona, per l'elenco ISCRITTI: fra un corso
 * e l'altro la segreteria deve vedere subito chi è scaduto o sta per scadere.
 * null se nessun corso ha una scadenza da dire (Satispay senza data, da controllare).
 */
export function scadenzaCorsi(stati: StatoCorso[] | undefined, oggi: string): ScadenzaCorsi | null {
  const conScadenza = (stati ?? []).filter((s) => ROSSI.includes(s.come) || s.come === 'in_parte' || (CON_DATA.includes(s.come) && s.al))
  if (!conScadenza.length) return null
  // Prima i rossi, i da pagare senza data in cima; poi i pagati in parte, poi la data più vicina.
  const chiave = (s: StatoCorso) => (eRosso(s) ? `0 ${s.al ?? ''}` : s.come === 'in_parte' ? `1 ${oggi}` : `1 ${s.al}`)
  const prima = [...conScadenza].sort((a, b) => chiave(a).localeCompare(chiave(b)))[0]
  // Il pagato in parte dice quanto manca: «fino al» si leggerebbe come pagato.
  const dice = (s: StatoCorso, data: (g: string) => string) =>
    s.come === 'in_parte' ? `mancano ${euroBreve(s.mancano ?? 0)}` : !s.al ? 'da pagare' : ROSSI.includes(s.come) ? `scaduto il ${data(s.al)}` : `fino al ${data(s.al)}`
  const tono = eRosso(prima) ? 'rosso' : prima.come === 'in_parte' || inScadenzaCorso(prima.al ?? '', oggi) ? 'giallo' : 'nota'
  const titolo = restiUnaVolta(conScadenza).map((s) => `${s.corso} ${dice(s, dataLunga)}`).join(' · ')
  return { testo: dice(prima, dataCorta), tono, titolo, ordine: chiave(prima) }
}
