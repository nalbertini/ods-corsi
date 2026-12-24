/**
 * La proiezione di BILANCIO: quanto resta da incassare da chi paga a trimestre
 * e quanto costano ogni mese le voci segnate «costo fisso». È una stima per
 * sapere cosa entra e cosa esce, non il bilancio. Importi in centesimi.
 */
import { statoCorsi, vociDelCorso } from './corsiDaPagare'
import type { RigaMovimento, VoceContabile } from './contabilita'
import { stagioneDi } from './costi'
import { voceDelCorso, type CorsoRef, type Listino } from './listino'
import { fineTrimestre } from './ricevute'
import type { PersonaSeg } from './segreteria'

export interface MeseIncassi {
  mese: string
  importo: number
  persone: number
}

export interface ProiezioneIncassi {
  /** I trimestri già cominciati e non pagati, del tutto o in parte. */
  scaduti: { importo: number; persone: number }
  /** Dal mese di oggi a giugno, tutti, anche a zero: il trimestre conta nel mese in cui comincia. */
  mesi: MeseIncassi[]
  totale: number
  /** Chi ha un corso col trimestre e nessun pagamento: dal listino, fuori dal totale. */
  maiPagato: { persone: number; importo: number }
  /** Chi paga a trimestre un corso senza il prezzo né nella ricevuta né nel listino: fuori dal totale. */
  senzaPrezzo: number
}

export interface ProiezioneCostiFissi {
  dal: string
  al: string
  /** `come`: il mese dell'anno prima da cui viene la cifra. */
  mesi: Array<{ mese: string; importo: number; come: string }>
  /** Le voci contate, in ordine alfabetico; null se l'anno prima non hanno movimenti. */
  voci: Array<{ voce: string; totale: number | null; alMese: number | null }>
  totale: number
}

const giornoDopo = (g: string) => new Date(Date.parse(`${g}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)

/** I mesi da `dal` ad `al` compresi, come `AAAA-MM`. */
function mesiDa(dal: string, al: string): string[] {
  const fuori: string[] = []
  let [a, m] = dal.split('-').map(Number)
  for (let x = dal; x <= al; x = `${a}-${String(m).padStart(2, '0')}`) {
    fuori.push(x)
    if (++m > 12) [a, m] = [a + 1, 1]
  }
  return fuori
}

/**
 * Da incassare da chi paga a trimestre: ogni trimestre pagato si rinnova allo
 * stesso prezzo fino a fine corsi, finché l'iscrizione e il corso durano.
 * undefined se le ricevute non si sono lette (senza persone non c'è niente da leggere: zero).
 */
export function proiezioneIncassi(
  persone: PersonaSeg[],
  corsi: Array<CorsoRef & { attivo?: boolean; archiviatoIl?: string }>,
  listino: Listino,
  oggi: string,
): ProiezioneIncassi | undefined {
  if (persone.length && !persone.some((p) => p.vociCorsi)) return undefined
  const stagione = stagioneDi(oggi).corsi
  const mesi = new Map(mesiDa(oggi.slice(0, 7), stagione.al.slice(0, 7)).map((m) => [m, { importo: 0, chi: new Set<string>() }]))
  const scaduti = { importo: 0, chi: new Set<string>() }
  const mai = { importo: 0, chi: new Set<string>() }
  const senza = new Set<string>()
  const delListino = (c: CorsoRef) => {
    const t = voceDelCorso(listino.corsi, c)?.prezzi.find((x) => x.trimestre)?.trimestre
    return t ? Math.round(t * 100) : undefined
  }

  for (const p of persone) {
    if (p.genitoreNonIscritto) continue
    // Una voce che copre più corsi (Judo agonisti) si paga una volta: ogni sua scadenza conta una volta sola.
    const contate = new Set<string>()
    const metti = (giorno: string, importo: number, diChe: string) => {
      const chiave = `${diChe}|${giorno}`
      if (contate.has(chiave)) return
      contate.add(chiave)
      const dove = giorno < oggi ? scaduti : mesi.get(giorno.slice(0, 7))
      if (!dove || !importo) return
      dove.importo += importo
      dove.chi.add(p.id)
    }
    for (const s of statoCorsi(p, corsi, listino, oggi) ?? []) {
      const c = corsi.find((x) => x.id === s.corsoId)
      if (!c) continue
      if (s.come === 'da_pagare') {
        const t = delListino(c)
        if (t) {
          mai.importo += t
          mai.chi.add(p.id)
        }
        continue
      }
      if (s.formula !== 'trimestre' || !s.al || !['pagato', 'in_parte', 'scaduto'].includes(s.come)) continue
      const voce = vociDelCorso(p.vociCorsi ?? [], listino, c).find((v) => v.formula === 'trimestre' && v.al === s.al)
      const diChe = voce ? `${voce.descrizione}|${voce.al}` : c.id
      if (s.come === 'in_parte') metti(oggi, s.mancano ?? 0, `resto ${diChe}`)
      // Un trimestre finito con dei soldi ancora da dare è arretrato anche lui.
      if (s.come === 'scaduto') metti(s.al, voce?.mancano ?? 0, `resto ${diChe}`)
      const prezzo = voce?.totale || delListino(c)
      if (!prezzo) {
        senza.add(p.id)
        continue
      }
      // Dopo la fine dell'iscrizione o l'archiviazione del corso non si rinnova più.
      const iscritto = p.iscrizioni.filter((i) => i.corsoId === c.id && (!i.al || i.al >= oggi)).map((i) => i.al ?? '9999-12-31').sort().pop() ?? oggi
      const limite = [stagione.al, iscritto, ...(c.attivo === false && c.archiviatoIl ? [c.archiviatoIl] : [])].sort()[0]
      const primo = giornoDopo(s.al)
      for (let g = primo < stagione.dal ? stagione.dal : primo; g <= limite; g = giornoDopo(fineTrimestre(g))) metti(g, prezzo, diChe)
    }
  }

  const elenco = [...mesi].map(([mese, x]) => ({ mese, importo: x.importo, persone: x.chi.size }))
  return {
    scaduti: { importo: scaduti.importo, persone: scaduti.chi.size },
    mesi: elenco,
    totale: scaduti.importo + elenco.reduce((t, x) => t + x.importo, 0),
    maiPagato: { persone: mai.chi.size, importo: mai.importo },
    senzaPrezzo: senza.size,
  }
}

const chiave = (nome: string) => nome.trim().replace(/\s+/g, ' ').toLocaleLowerCase('it')

/**
 * I costi fissi dal mese dopo oggi al 31 agosto: ogni mese vale le uscite
 * dello stesso mese dell'anno prima, solo per le voci di uscita attive segnate
 * «costo fisso».
 */
export function proiezioneCostiFissi(righe: RigaMovimento[], voci: VoceContabile[], oggi: string): ProiezioneCostiFissi {
  const [a, m] = oggi.split('-').map(Number)
  const [da, dm] = m === 12 ? [a + 1, 1] : [a, m + 1]
  const dal = `${da}-${String(dm).padStart(2, '0')}`
  const al = `${dm <= 8 ? da : da + 1}-08`
  const mesi = mesiDa(dal, al)
  const annoPrima = (mese: string) => `${Number(mese.slice(0, 4)) - 1}${mese.slice(4)}`

  const fisse = voci.filter((v) => v.tipo === 'uscita' && v.attiva && v.fissa === true).sort((x, y) => x.nome.localeCompare(y.nome, 'it'))
  const nomeDi = new Map(fisse.map((v) => [chiave(v.nome), v.nome]))
  const meseDi = new Map(mesi.map((x) => [annoPrima(x), x]))
  const perMese = new Map<string, number>()
  const perVoce = new Map<string, number>()
  for (const r of righe) {
    if (r.tipo !== 'uscita' || r.annullato || !r.voce) continue
    const nome = nomeDi.get(chiave(r.voce))
    const mese = meseDi.get(r.data.slice(0, 7))
    if (!nome || !mese) continue
    perMese.set(mese, (perMese.get(mese) ?? 0) + r.importo)
    perVoce.set(nome, (perVoce.get(nome) ?? 0) + r.importo)
  }

  return {
    dal,
    al,
    mesi: mesi.map((mese) => ({ mese, importo: perMese.get(mese) ?? 0, come: annoPrima(mese) })),
    voci: fisse.map((v) => {
      const t = perVoce.get(v.nome)
      return { voce: v.nome, totale: t ?? null, alMese: t === undefined ? null : Math.round(t / mesi.length) }
    }),
    totale: [...perMese.values()].reduce((t, x) => t + x, 0),
  }
}
