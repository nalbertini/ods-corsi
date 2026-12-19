import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { tastoLinguette } from '../../lib/schedaSezioni'
import { createPortal } from 'react-dom'
import type { DatiSegreteria } from '../../lib/segreteria'
import {
  cambiabile,
  sceglibile,
  conStampati,
  improntaStampa,
  righeDaSegnare,
  testiStampato,
  originiMovimento, mancaDestinatario, testoConDestinatario,
  chiusuraNonPiuInRegola,
  chiusuraVisibile,
  cosaNonVaAnnulloChiusura,
  cosaNonVaAnnulloMovimento,
  cosaNonVaCambioVoce,
  cosaNonVaChiusura,
  cosaNonVaGiroconto,
  cosaNonVaImporto,
  cosaNonVaMovimento,
  cosaNonVaSaldoTesto,
  cosaNonVaVoce,
  cosaSalvoMovimento,
  csvMovimenti,
  dalDellaChiusura,
  descrizioneRiga,
  differenzaInParole,
  elencoMovimenti,
  esitoCambioVoce,
  giornoChiuso,
  giornoRoma,
  importoPerCassa,
  NOME_CASSA_CONTANTI,
  NOME_CASSA_CONTO,
  oggiARoma,
  pacchetti,
  riepilogoCambioVoce,
  soloTipo,
  riepilogoGiroconto,
  riepilogoMovimento,
  rigaAppenaScritta,
  ricevutaDoppione,
  perVoce,
  previstoCassa,
  primoMovimentoManuale,
  quanteUsate,
  residui,
  rettificheMancanti,
  saldoCambiato,
  righeDelPeriodo,
  serveConfermaDifferenza,
  SOGLIA_DIFFERENZA,
  totaleResidui,
  casseDeiSaldi,
  type Cassa,
  type ChiusuraCassa,
  type MovimentoManuale,
  type IconaConti,
  iconaCassa,
  lineaPersona,
  tipoMovimento,
  type RigaMovimento,
  type VoceContabile,
  ultimaChiusura,
  VOCE_DIFFERENZA,
  vociOfferte,
  vuolePersona,
  vuolePersonaRiga,
  SCEGLI_LA_PERSONA,
  UNA_RIGA_ALLA_VOLTA,
  vociPerLaScelta,
} from '../../lib/contabilita'
import { cosaNonVaCollegato, collegatoAMano, type CandidatoPersona } from '../../lib/movimentiPersona'
import { anniConMovimenti, conMostra, conPeriodo, conTipo, estrattoMostra, filtraMostra, filtriIniziali, filtriPer, nomeMese, nonSiVedra, puoSpostare, spostaMese, striscia, testoConto, vociDelFiltro, type FiltriElenco } from '../../lib/filtriMovimenti'
import { fraseDallaChat } from '../../lib/collega'
import { centesimi, dataRicevuta, euro } from '../../lib/ricevute'
import { ImportaBanca } from './ImportaBanca'
import { Campo, chiedi, DITO, FiltroMenu, Guaio, lasciare, MenuAzioni, messaggio, scaricaCsv, SchedaPiena, Segmenti, SegnoStato, suCarta, Testa, useAvviso, useBozza, useCarica, Tasto, TestaColonna } from './comune'
import { Icona, ICONE_CONTI, ICONE_SCHEDE } from '../Icons'
import { CampoPersona, CollegaAPersona, CollegaSicuri, SchedaCandidata } from './CollegaPersona'
import { useListino } from '../Costi'
import { cercaPersonaDelMovimento, confermaDi, motivoCandidati, parolaDelMovimento, suggerisciMovimento } from '../../lib/suggerimentoMovimento'
import { corsiConImporto } from '../../lib/abbinaMovimenti'
import { Bilancio } from './Bilancio'
import { rigaDaSistemare } from '../../lib/bilancio'
import { firmato, leggiSaldoBanca, type CampoSaldoBanca, cosaNonVaVerifica, improntaMese, meseInLettere, mesePrima, quadratura, riepilogoDifferenza, righeBanca, saldoInizialeProposto, segniDelConto, SENZA_SALDO_BANCA, type Quadratura, type RigaApp, type SaldoBanca, type StatoQuadratura } from '../../lib/quadraturaBanca'
import { segnaIncassiCoperti } from '../../lib/importaBanca'
import { iniziali as inizialiDi } from '../../lib/sitoLayout'
import { VOCE_DA_CLASSIFICARE } from '../../lib/importaPrimaNota'
import { NOME_CASSA_SATISPAY } from '../../lib/satispayScarico'
import { abbinaDaFinestra, apreChiEPerCosa, cosaNonVaMovimentoDaAssegnare, daSoli, elencoDaAssegnare, ricevutaPerChi, scriviChiEPerCosa } from '../../lib/assegna'
import { listinoUsabile } from '../../lib/listino'
import { ChiEPerCosa } from './ChiEPerCosa'
import type { PagamentoDiretto } from '../../lib/pagamenti'
import type { Ricevuta } from '../../lib/ricevute'
import { AssegnaMovimento, DaAssegnare } from './AssegnaMovimento'

type Scheda = 'movimenti' | 'bilancio' | 'voci' | 'casse'
const SCHEDE: readonly (readonly [Scheda, string])[] = [
  ['movimenti', 'Movimenti'],
  ['bilancio', 'Bilancio'],
  ['voci', 'Voci'],
  ['casse', 'Casse'],
]
type Fai = ReturnType<typeof useAvviso>['fai']
type Avvisa = ReturnType<typeof useAvviso>['avvisa']

/**
 * CONTABILITÀ, per chi cura i conti (`59-contabilita.sql`): i movimenti con i
 * residui delle casse, le voci, le casse con il saldo iniziale. Gli incassi
 * degli iscritti sono nell'elenco ma non si scrivono qui: si ricavano da
 * ricevute e pagamenti, e si correggono in PAGAMENTI.
 */
export function Contabilita({ d, movimento, onPersona, onImportazioni, conSegreteria }: { d: DatiSegreteria; movimento?: string; onPersona?: (personaId: string) => void; onImportazioni?: () => void; /** Obbligatorio: senza, il tasto «Proiezione» sparirebbe in silenzio. */ conSegreteria: boolean }) {
  const [scheda, setScheda] = useState<Scheda>('movimenti')
  const casse = useCarica(() => d.casse(), [d])
  const voci = useCarica(() => d.voci(), [d])
  const manuali = useCarica(() => d.movimenti(), [d])
  // Gli incassi degli iscritti non cambiano quando si scrive qui: si leggono una volta. Se non si leggono,
  // restano i movimenti a mano e il guaio si dice sopra l'elenco (i residui, allora, non li contano).
  // Senza 60-chiusura-cassa.sql la chiusura non c'è, ma i conti restano usabili: il guaio si dice nella scheda CASSE.
  const chiusure = useCarica(() => d.chiusure(), [d])
  const incassi = useCarica(async () => {
    const [ricevute, diretti, satispay] = await Promise.all([d.ricevute(), d.pagamentiDiretti(), d.pagamentiSatispay()])
    const chi = [...diretti.map((x) => x.personaId), ...satispay.flatMap((x) => (x.personaId ? [x.personaId] : []))]
    return { ricevute, diretti, satispay, nomi: chi.length ? await d.nomiPersone(chi) : [] }
  }, [d])
  const { avviso, fai, avvisa } = useAvviso()
  // Le azioni di MOVIMENTI stanno nella testata della pagina, accanto al titolo: il posto lo dà qui, i tasti li mette Movimenti.
  const [azioni, setAzioni] = useState<HTMLElement | null>(null)
  // «Apri ›» dal conto con la banca: un oggetto nuovo a ogni clic, così lo stesso movimento si riapre.
  const [apri, setApri] = useState<{ id: string } | null>(null)

  const daiConti = [casse, voci, manuali]
  const guaio = daiConti.map((x) => x.guaio).find(Boolean)
  const pronto = daiConti.every((x) => x.dato !== null) && (incassi.dato !== null || !!incassi.guaio) && (chiusure.dato !== null || !!chiusure.guaio)
  const rileggi = () => {
    void casse.ricarica()
    void voci.ricarica()
    void manuali.ricarica()
    void chiusure.ricarica()
    // Assegnare un bonifico cambia i pagamenti degli iscritti: si rileggono anche quelli.
    void incassi.ricarica()
  }
  const dateChiusure = chiusure.dato ?? []

  const elenco: RigaMovimento[] = pronto
    ? elencoMovimenti(incassi.dato?.ricevute ?? [], incassi.dato?.diretti ?? [], incassi.dato?.nomi ?? [], casse.dato ?? [], manuali.dato ?? [], voci.dato ?? [], incassi.dato?.satispay)
    : []
  // Una ricevuta in contanti annullata dopo la chiusura: il foglio già stampato non torna più coi conti.
  const nonInRegola = pronto ? dateChiusure.filter((k) => chiusuraNonPiuInRegola(k, casse.dato ?? [], elenco)) : []

  return (
    <div className="stack" style={{ gap: 18 }}>
      <Testa titolo="CONTABILITÀ" sotto="Le entrate e le uscite della palestra, nelle sue casse. Gli incassi degli iscritti ci sono già: si correggono nella scheda della persona.">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }} ref={setAzioni} />
      </Testa>
      <div
        role="tablist"
        aria-label="Contabilità"
        className="schede sg-schede"
        onKeyDown={(e) => {
          const dove = tastoLinguette(SCHEDE.map(([s]) => s), scheda, e.key)
          if (!dove) return
          e.preventDefault()
          setScheda(dove)
          // Il fuoco segue la scheda, come in IMPOSTAZIONI.
          e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[SCHEDE.findIndex(([s]) => s === dove)]?.focus()
        }}
      >
        {SCHEDE.map(([s, nome]) => {
          const Icona = ICONE_SCHEDE[s]
          return (
            <button key={s} type="button" role="tab" aria-selected={scheda === s} tabIndex={scheda === s ? 0 : -1} className="scheda" data-on={scheda === s} onClick={() => setScheda(s)}>
              <Icona size={18} />
              {nome}
            </button>
          )
        })}
      </div>
      {guaio && <Guaio testo={guaio} />}
      {nonInRegola.map((k) => (
        <div key={k.id} role="alert" className="sg-riquadro" style={{ borderColor: 'var(--rosso-testo)' }}>
          <span className="sg-etichetta" style={{ color: 'var(--rosso-testo)' }}>LA CHIUSURA DEL {dataRicevuta(k.data)} NON È PIÙ IN REGOLA</span>
          <span style={{ fontSize: 14 }}>Dopo la chiusura è cambiato un incasso in contanti di quei giorni. Il foglio già stampato resta com’era: scrivi una rettifica con una data dopo la chiusura, o annulla la chiusura se è l’ultima.</span>
          {scheda !== 'casse' && (
            <div>
              <button type="button" className="sg-btn sg-btn-linea" onClick={() => setScheda('casse')}>
                Vai alle casse
              </button>
            </div>
          )}
        </div>
      ))}
      {pronto && incassi.guaio && <Guaio testo={`Gli incassi degli iscritti non si leggono, e i residui non li contano. ${incassi.guaio}`} />}
      {!guaio && !pronto && <p className="sg-sotto">Sto leggendo i conti…</p>}
      {/* Le schede si nascondono, non si smontano: filtri e bozze restano dove sono. */}
      {pronto && (
        <>
          <div hidden={scheda !== 'movimenti'}><Movimenti d={d} azioni={scheda === 'movimenti' ? azioni : null} casse={casse.dato ?? []} voci={voci.dato ?? []} chiusure={dateChiusure} righe={elenco} fai={fai} avvisa={avvisa} onCambiato={rileggi} movimento={movimento} apriRiga={apri} onPersona={onPersona} manuali={manuali.dato ?? []} diretti={incassi.dato?.diretti ?? []} ricevute={incassi.dato?.ricevute ?? []} /></div>
          <div hidden={scheda !== 'bilancio'}><Bilancio d={d} casse={casse.dato ?? []} righe={elenco} voci={voci.dato ?? []} oggi={oggiARoma()} fai={fai} conSegreteria={conSegreteria} onVoci={() => setScheda('voci')} /></div>
          <div hidden={scheda !== 'voci'}><Voci d={d} voci={voci.dato ?? []} chiusure={dateChiusure} righe={elenco} fai={fai} onCambiato={rileggi} /></div>
          <div hidden={scheda !== 'casse'}><Casse d={d} casse={casse.dato ?? []} chiusure={dateChiusure} guaioChiusure={chiusure.guaio ?? undefined} righe={elenco} fai={fai} onCambiato={rileggi} onApri={(id) => { setApri({ id }); setScheda('movimenti') }} onImportazioni={onImportazioni} /></div>
        </>
      )}
      {avviso}
    </div>
  )
}

const soldi = (c: number) => `${euro(c)} €`
/** Quante righe dei movimenti in contanti si vedono aprendo la chiusura: il resto si apre a richiesta. */
const RIGHE_VISTE = 5
/** Quante righe mostra l'elenco dei movimenti: lo storico ne ha migliaia, il resto si apre a richiesta. */
const RIGHE_ELENCO = 50
const soldiConSegno = (c: number) => (c < 0 ? `− ${soldi(-c)}` : soldi(c))

/** Un riquadro che si apre in fondo alla pagina (il tasto è lì) non si vede: all'apertura si porta in vista. */
function InVista({ children }: { children: ReactNode }) {
  const qui = useRef<HTMLDivElement>(null)
  useEffect(() => {
    qui.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [])
  return <div ref={qui} style={{ scrollMarginTop: 12 }}>{children}</div>
}

/** L'icona dei conti accanto a un nome (una cassa, una voce): senza icona, niente. */
function IconaConto({ nome }: { nome: IconaConti | 'frecce' | null }) {
  if (!nome) return null
  const Icona = ICONE_CONTI[nome]
  return <Icona size={18} />
}

/** Un saldo nella striscia sopra l'elenco: cifra da 28px perché un milione stia in un quarto di riga. */
function Saldo({ nome, icona, valore, sotto, rosso }: { nome: string; icona: IconaConti | null; valore: string; sotto: string[]; rosso?: boolean }) {
  return (
    <div className="sg-saldo" style={rosso ? { borderColor: 'var(--rosso-testo)', background: 'var(--tinta-rosso)' } : undefined}>
      <span className="sg-etichetta sg-cella-icona"><IconaConto nome={icona} />{nome.toUpperCase()}</span>
      <span className="num sg-saldo-cifra">{valore}</span>
      <span className="sg-saldo-sotto">{sotto.map((x) => <span key={x}>{x}</span>)}</span>
    </div>
  )
}

function Movimenti({ d, azioni, casse, voci, chiusure, righe: righeLette, fai, avvisa, onCambiato, movimento, apriRiga, onPersona, manuali, diretti, ricevute }: { d: DatiSegreteria; azioni: HTMLElement | null; casse: Cassa[]; voci: VoceContabile[]; chiusure: ChiusuraCassa[]; righe: RigaMovimento[]; fai: Fai; avvisa: Avvisa; onCambiato: () => void; movimento?: string; apriRiga?: { id: string } | null; onPersona?: (personaId: string) => void; manuali: MovimentoManuale[]; diretti: PagamentoDiretto[]; ricevute: Ricevuta[] }) {
  const oggi = oggiARoma()
  // La spunta «Stampato» (169-movimenti-stampati.sql): null finché il file non è lanciato, e allora né casella né «Da stampare».
  const stampatiLetti = useCarica(() => d.movimentiStampati(), [d])
  const conStampa = !!stampatiLetti.dato
  const righe = useMemo(() => conStampati(righeLette, stampatiLetti.dato ?? new Map()), [righeLette, stampatiLetti.dato])
  const [f, setF] = useState<FiltriElenco>(() => filtriIniziali(oggi))
  const metti = (x: Partial<FiltriElenco>) => setF((y) => ({ ...y, ...x }))
  const [perVoci, setPerVoci] = useState(false)
  const [scrivo, setScrivo] = useState<'movimento' | 'giroconto' | 'banca' | null>(null)
  // Dopo aver scritto un movimento che i filtri nascondono: se no sembra perso.
  const [appena, setAppena] = useState<RigaMovimento | null>(null)
  // Arrivando dalla scheda di una persona («Apri in contabilità») il movimento è già aperto.
  const [aperto, setAperto] = useState<RigaMovimento | null>(() => righe.find((r) => r.id === movimento) ?? null)
  // CHI HA PAGATO E PER COSA?, dalla riga: la stessa finestra dell'import e del movimento.
  const [chiPerCosa, setChiPerCosa] = useState<MovimentoManuale | null>(null)
  // Le persone col nome della causale, come nell'import della banca: senza, la finestra offre solo la ricerca a mano.
  const suggeriteChi = useCarica(async () => (chiPerCosa ? d.candidatiPersonaMovimento(chiPerCosa.id) : []), [d, chiPerCosa?.id])
  const anagrafe = useCarica(async () => {
    if (f.mostra !== 'da_assegnare') return null
    const [persone, corsi, letto] = await Promise.all([d.persone(), d.corsi(), d.listino()])
    return { persone, corsi, listino: listinoUsabile(letto.listino, corsi) }
  }, [d, f.mostra])
  const perche = useMemo(() => (anagrafe.dato ? daSoli({ manuali, diretti, ricevute, casse, voci, ...anagrafe.dato, oggi }).perche : {}), [anagrafe.dato, manuali, diretti, ricevute, casse, voci, oggi])
  const apreFinestra = (r: RigaMovimento) => {
    const m = r.origine === 'movimento' ? manuali.find((x) => x.id === r.id) : undefined
    return !!m && apreChiEPerCosa(m, casse, voci, diretti, ricevute, oggi)
  }
  const ricevutaPer = (m: MovimentoManuale, personaId: string) => ricevutaPerChi(m, personaId, { manuali, diretti, ricevute, casse, voci, persone: anagrafe.dato?.persone ?? [], oggi })
  // Solo al clic su «Apri ›»: le righe che si rileggono non devono riaprire niente.
  useEffect(() => {
    if (apriRiga) setAperto(righe.find((r) => r.id === apriRiga.id) ?? null)
  }, [apriRiga])
  // Il movimento aperto com'è nelle righe rilette: salvando il destinatario il popup resta aperto e mostra il testo nuovo.
  const rigaAperta = aperto && (righe.find((r) => r.id === aperto.id) ?? aperto)
  const [viste, setViste] = useState(RIGHE_ELENCO)
  const [scelti, setScelti] = useState<Set<string>>(new Set())
  const [cambio, setCambio] = useState(false)
  // Lo storico collegato alla persona (70-movimenti-persona.sql): cosa si può dire di ogni movimento senza persona, e i nomi dei collegati.
  const [collegando, setCollegando] = useState<'sicuri' | 'mano' | null>(null)
  const statoElenco = useRef<HTMLSpanElement>(null)
  const esitiLetti = useCarica(() => d.esitiCollegamentiPersona(), [d])
  const esiti = useMemo(() => Object.fromEntries((esitiLetti.dato ?? []).map((e) => [e.id, e.esito] as const)), [esitiLetti.dato])
  const idPersone = useMemo(() => [...new Set(righe.map((r) => r.personaId).filter((x): x is string => !!x))].sort().join(','), [righe])
  const nomiLetti = useCarica(() => (idPersone ? d.nomiPersone(idPersone.split(',')) : Promise.resolve([])), [d, idPersone])
  const nomiPersone = useMemo(() => new Map((nomiLetti.dato ?? []).map((p) => [p.id, `${p.cognome} ${p.nome}`] as const)), [nomiLetti.dato])
  // «Da assegnare» guarda anche i soldi ancora da dividere fra le quote: quel che dice la scheda Da assegnare.
  const idDaAssegnare = useMemo(() => new Set(elencoDaAssegnare(manuali, diretti, ricevute, casse, voci, oggi).righe.map((r) => r.movimentoId)), [manuali, diretti, ricevute, casse, voci, oggi])
  const ctx = { ids: idDaAssegnare, esiti, nomePersona: (id: string) => nomiPersone.get(id) }
  const quantiDaAssegnare = filtraMostra(righe, 'da_assegnare', ctx).length
  const quantiDaStampare = conStampa ? filtraMostra(righe, 'da_stampare', ctx).length : 0
  // Sotto «Da stampare» la riga appena spuntata resta in vista finché non si cambia filtro: si vede cosa si è fatto e si torna indietro.
  const [restano, setRestano] = useState<Set<string>>(new Set())
  const estratto = estrattoMostra(righe, casse, f, { ...ctx, restano })
  const totali = striscia(estratto, f)
  const trovate = estratto.righe.map((x) => x.riga)
  const dellEstratto = new Map(estratto.righe.map((x) => [x.riga.id, x] as const))
  // Cambiando i filtri la scelta si svuota e l'elenco riparte dalle prime righe: quel che si è scelto non si perde di vista.
  const chiave = [f.testo, f.mese, f.anno, f.mostra, f.tipo].join('|')
  useEffect(() => {
    setScelti(new Set())
    setRestano(new Set())
    setViste(RIGHE_ELENCO)
    setCambio(false)
    setCollegando(null)
  }, [chiave])
  const perStampa = f.mostra === 'da_stampare'
  const scegliibili = trovate.filter((r) => sceglibile(r, perStampa))
  const idScelti = righe.filter((r) => scelti.has(r.id) && sceglibile(r, perStampa)).map((r) => r.id)
  const daSegnare = conStampa ? righeDaSegnare(righe, new Set(idScelti), true) : []
  const segna = (righeSegno: { riga: string; impronta: string }[], stampato: boolean, fatto: string) =>
    void fai(() => d.segnaStampati(righeSegno, stampato), fatto, () => {
      if (perStampa) setRestano((x) => new Set([...x, ...righeSegno.map((y) => y.riga)]))
      void stampatiLetti.ricarica()
    })
  const sceltiDelTipo = (t: 'entrata' | 'uscita') => righe.filter((r) => scelti.has(r.id) && r.tipo === t).map((r) => r.id)
  const sceltaRiep = riepilogoCambioVoce(idScelti, righe, '', voci)
  const sceltiRighe = righe.filter((r) => scelti.has(r.id) && cambiabile(r))
  const collegabili = sceltiRighe.length > 0 && sceltiRighe.every((r) => !cosaNonVaCollegato(r))
  const dellaPersona = sceltiRighe.filter((r) => r.personaId).map((r) => r.id)
  const scollega = async () => {
    const quanti = dellaPersona.length
    const si = await chiedi(
      `Togli la persona ${quanti === 1 ? 'al movimento scelto' : `ai ${quanti} movimenti scelti`}? Importi e casse non cambiano; per ricollegarli serve scegliere di nuovo la persona.`,
      quanti === 1 ? 'Sì, scollega' : `Sì, scollega i ${quanti}`,
    )
    if (!si) return
    void fai(async () => { for (const lotto of pacchetti(dellaPersona)) await d.scollegaMovimentiPersona(lotto) }, quanti === 1 ? 'Movimento scollegato' : `${quanti} movimenti scollegati`, collegamentoFatto)
  }
  // Dopo un collegamento: l'elenco si rilegge, gli esiti e i nomi pure, e la scelta si svuota.
  const collegamentoFatto = () => {
    setCollegando(null)
    setScelti(new Set())
    onCambiato()
    void esitiLetti.ricarica()
    // Il tasto premuto sparisce: il fuoco passa alla riga «N trovati», se no da tastiera si riparte dall'inizio della pagina.
    window.setTimeout(() => statoElenco.current?.focus(), 0)
  }
  const chiudiCollega = () => {
    setCollegando(null)
    window.setTimeout(() => statoElenco.current?.focus(), 0)
  }
  const nonSiCollega = sceltiRighe.map((r) => cosaNonVaCollegato(r)).find(Boolean) ?? null
  const alterna = (id: string) => setScelti((x) => { const y = new Set(x); if (y.has(id)) y.delete(id); else y.add(id); return y })
  const conti = residui(casse, righe)
  const nomeCassa = (id?: string) => casse.find((c) => c.id === id)?.nome ?? ''
  const chiudi = () => {
    setScrivo(null)
    setAperto(null)
  }
  const fatto = (nuova?: RigaMovimento) => {
    chiudi()
    setAppena(nuova ?? null)
    onCambiato()
    window.setTimeout(() => statoElenco.current?.focus(), 0)
  }
  const mostralo = (r: RigaMovimento) => {
    setF(filtriPer(r))
    setAppena(null)
    window.setTimeout(() => statoElenco.current?.focus(), 0)
  }
  const iniziali = filtriIniziali(oggi)
  // Con il modulo aperto è lui la pagina: l'elenco e i filtri restano com'erano (lo stato sta qui) e si ritrovano tornando.
  const tornaDalModulo = async () => {
    if (!(await lasciare())) return
    chiudi()
    window.setTimeout(() => statoElenco.current?.focus(), 0)
  }
  const fuori = !!appena && nonSiVedra(appena, f)
  // Le azioni stanno nella testata, in vista anche col dettaglio aperto: prima si chiede se lasciare la correzione.
  const apri = async (cosa: 'movimento' | 'giroconto' | 'banca') => {
    if (!(await lasciare())) return
    setAperto(null)
    setCambio(false)
    setCollegando(null)
    setAppena(null)
    setScrivo(cosa)
  }
  // Il cambio di voce rilegge da sé quando finisce: tornando all'elenco si chiude e si svuota la scelta, senza rileggere ancora.
  const cambioFinito = () => {
    setCambio(false)
    setScelti(new Set())
  }
  const collegaSicuri = async () => {
    if (!(await lasciare())) return
    setAperto(null)
    setScrivo(null)
    setCambio(false)
    setCollegando('sicuri')
  }
  // Dal dettaglio si esce chiedendo prima, se c'è una correzione non salvata.
  const torna = async () => {
    if (await lasciare()) setAperto(null)
  }

  // L'importazione è una pagina intera: il file ha decine di righe, ognuna con la sua voce e la sua persona.
  if (scrivo === 'banca') {
    return (
      <SchedaPiena etichetta="Importa dalla banca" torna="I movimenti" onTorna={() => void tornaDalModulo()}>
        <ImportaBanca d={d} casse={casse} voci={voci} righe={righe} fai={fai} onRileggi={onCambiato} onVedi={() => { chiudi(); setF(conMostra(iniziali, 'da_assegnare')) }} />
      </SchedaPiena>
    )
  }

  if (scrivo) {
    // La cassa Satispay è chiusa: i soldi arrivano col versamento in Conto Corrente.
    const casseAperte = casse.filter((c) => c.nome !== NOME_CASSA_SATISPAY)
    return (
      <InVista>
      <div className="stack" style={{ gap: 18 }}>
        <div>
          <button type="button" className="sg-btn sg-btn-linea" onClick={() => void tornaDalModulo()}>
            ← I movimenti
          </button>
        </div>
        {scrivo === 'movimento' ? (
          <NuovoMovimento d={d} voci={voci} casse={casseAperte} righe={righe} chiusure={chiusure} fai={fai} onFatto={fatto} onChiudi={() => void tornaDalModulo()} />
        ) : (
          <NuovoGiroconto d={d} casse={casseAperte} chiusure={chiusure} fai={fai} onFatto={fatto} onChiudi={() => void tornaDalModulo()} />
        )}
      </div>
      </InVista>
    )
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      {azioni && createPortal(
        <>
          <MenuAzioni etichetta="Altre azioni">
            {!esitiLetti.guaio && <button type="button" role="menuitem" onClick={() => void collegaSicuri()}>Collega i casi sicuri</button>}
            <button type="button" role="menuitem" onClick={() => void apri('banca')}>Importa dalla banca</button>
            <button type="button" role="menuitem" onClick={() => void apri('giroconto')}>Giroconto</button>
            <button type="button" role="menuitem" disabled={!trovate.length} onClick={() => scaricaCsv(`movimenti-${oggi}.csv`, csvMovimenti(trovate, casse))}>Esporta CSV</button>
          </MenuAzioni>
          <Tasto tono="pieno" icona="aggiungi" onClick={() => void apri('movimento')}>
            Nuovo movimento
          </Tasto>
        </>,
        azioni,
      )}
      <div className="sg-saldi" role="group" aria-label="Saldi delle casse">
        {casseDeiSaldi(casse, conti).map((c) => {
          const r = conti.find((x) => x.cassaId === c.id)
          return <Saldo key={c.id} nome={c.nome} icona={iconaCassa(c.nome)} valore={soldiConSegno(r?.residuo ?? 0)} sotto={[`entrate ${soldi(r?.entrate ?? 0)}`, `uscite ${soldi(r?.uscite ?? 0)}`]} />
        })}
        <Saldo nome="Totale" icona={null} valore={soldiConSegno(totaleResidui(conti))} sotto={['saldi iniziali compresi']} />
      </div>

      {cambio && idScelti.length > 0 && sceltaRiep.tipo !== 'misto' && <InVista><CambiaVoce d={d} ids={idScelti} righe={righe} voci={voci} onRileggi={onCambiato} onFatto={cambioFinito} onChiudi={() => setCambio(false)} /></InVista>}
      {collegando === 'sicuri' && <InVista><CollegaSicuri d={d} onRileggi={() => { onCambiato(); void esitiLetti.ricarica() }} onVediDaDecidere={() => { setCollegando(null); setF(conMostra(iniziali, 'da_assegnare')) }} onChiudi={chiudiCollega} /></InVista>}
      {collegando === 'mano' && sceltiRighe.length > 0 && <InVista><CollegaAPersona d={d} righe={sceltiRighe} fai={fai} onFatto={collegamentoFatto} onChiudi={chiudiCollega} /></InVista>}
      {rigaAperta && (
        <SchedaPiena key={rigaAperta.id} etichetta={`Movimento: ${rigaAperta.descrizione}`} torna="I movimenti" onTorna={() => void torna()}>
          <MovimentoAperto d={d} voci={voci} righe={righe} riga={rigaAperta} chiusure={chiusure} cassa={nomeCassa(rigaAperta.cassaId)} cassaA={nomeCassa(rigaAperta.cassaAId)} nomePersona={rigaAperta.personaId ? nomiPersone.get(rigaAperta.personaId) : undefined} fai={fai} avvisa={avvisa} casse={casse} manuali={manuali} diretti={diretti} ricevute={ricevute} onFatto={() => { fatto(); void esitiLetti.ricarica() }} onRileggi={() => { onCambiato(); void esitiLetti.ricarica() }} onPersona={onPersona} />
        </SchedaPiena>
      )}

      {fuori && (
        <div className="row sg-riquadro" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' }} role="status">
          <span style={{ fontSize: 15, fontWeight: 600 }}>Non lo vedi nell’elenco: è fuori dai filtri.</span>
          <button type="button" className="sg-btn sg-btn-linea" onClick={() => appena && mostralo(appena)}>Mostralo</button>
        </div>
      )}

      <section className="sg-elenco" aria-label="Filtri ed elenco dei movimenti">
        <div className="sg-elenco-barra sg-elenco-barra-movimenti" role="group" aria-label="Filtri dei movimenti">
          <label htmlFor="cerca-movimenti" className="vh">
            Cerca nella descrizione, nel nome o nell’importo
          </label>
          <input id="cerca-movimenti" className="sg-campo sg-elenco-cerca" type="search" placeholder="Cerca nella descrizione, nel nome o nell’importo" value={f.testo} onChange={(e) => metti({ testo: e.target.value })} />
          <div role="group" aria-label="Periodo" className="sg-periodo">
            <button type="button" className="sg-btn sg-btn-linea sg-tasto-quadro" aria-label="Mese prima" disabled={!puoSpostare(f, -1, oggi)} onClick={() => setF(spostaMese(f, -1))}><Icona nome="indietro" /></button>
            <FiltroMenu id="filtro-mese" nome="Mese" value={String(f.mese)} opzioni={[['0', 'Tutti i mesi'], ...Array.from({ length: 12 }, (_, i) => [String(i + 1), nomeMese(i + 1).replace(/^./, (c) => c.toUpperCase())] as const)]} onChange={(v) => setF(conPeriodo(f, { mese: Number(v) }, oggi))} />
            <FiltroMenu id="filtro-anno" nome="Anno" value={String(f.anno)} opzioni={[['0', 'Tutti gli anni'], ...anniConMovimenti(righe, oggi).map((a) => [String(a), String(a)] as const)]} onChange={(v) => setF(conPeriodo(f, { anno: Number(v) }, oggi))} />
            <button type="button" className="sg-btn sg-btn-linea sg-tasto-quadro" aria-label="Mese dopo" disabled={!puoSpostare(f, 1, oggi)} onClick={() => setF(spostaMese(f, 1))}><Icona nome="avanti" /></button>
          </div>
          <span className="sg-filtro-gruppo">
            <span className="sg-etichetta" aria-hidden="true">MOSTRA</span>
            <Segmenti
              etichetta="Quali movimenti"
              voci={[
                ['da_assegnare', `Da assegnare · ${quantiDaAssegnare}`],
                ...(conStampa ? [['da_stampare', `Da stampare · ${quantiDaStampare}`] as const] : []),
                ['tutti', 'Tutti'],
                ['annullati', 'Annullati'],
              ]}
              scelta={f.mostra}
              onScegli={(v) => setF(conMostra(f, v))}
            />
          </span>
          <span className="sg-filtro-gruppo">
            <span className="sg-etichetta" aria-hidden="true">TIPO</span>
            <Segmenti
              etichetta="Entrate o uscite"
              voci={[
                ['entrata', 'Entrate'],
                ['uscita', 'Uscite'],
                ['', 'Tutti'],
              ]}
              scelta={f.tipo}
              onScegli={(v) => setF(conTipo(righe, f, v))}
            />
          </span>
          <FiltroMenu id="filtro-voce" nome="Voce" value={f.voce} opzioni={[['', 'Tutte'], ...vociDelFiltro(righe, f.tipo).map((n) => [n, n] as const)]} onChange={(v) => metti({ voce: v })} />
        </div>
        {esitiLetti.guaio && <span className="sg-sotto" role="status" style={{ padding: '0 16px 12px' }}>{esitiLetti.guaio}</span>}
        {stampatiLetti.guaio && <span className="sg-sotto" role="status" style={{ padding: '0 16px 12px' }}>Le spunte «Stampato» non si leggono: ricarica la pagina. {stampatiLetti.guaio}</span>}

        <div className="sg-elenco-stato">
          <span role="status" ref={statoElenco} tabIndex={-1}>
            <b>{testoConto(trovate.length, f)}</b>
            {idScelti.length > 0 && ` · ${idScelti.length} ${idScelti.length === 1 ? 'scelto' : 'scelti'}`}
          </span>
          <span style={{ flex: 1 }} />
          <span className="sg-etichetta" aria-hidden="true">VISTA</span>
          <Segmenti
            etichetta="Vista"
            voci={[
              ['elenco', 'Elenco'],
              ['voce', 'Per voce'],
            ]}
            scelta={perVoci ? 'voce' : 'elenco'}
            onScegli={(v) => setPerVoci(v === 'voce')}
          />
        </div>
        <div className="sg-totali" role="group" aria-label="Totali del periodo" data-quanti={totali.length}>
          {totali.map((t) => (
            <div key={t.nome}><span className="sg-etichetta">{t.nome}</span><b className="num" style={{ color: t.entrata ? 'var(--verde-testo)' : undefined }}>{t.cifra}</b></div>
          ))}
        </div>
      {/* Da assegnare: in cima i bonifici che si assegnano da soli e quelli con la ricevuta già fatta (era la scheda DA ASSEGNARE). */}
      {f.mostra === 'da_assegnare' && (
        <DaAssegnare d={d} manuali={manuali} diretti={diretti} ricevute={ricevute} casse={casse} voci={voci} fai={fai} onCambiato={onCambiato} soloRiquadri onApri={(id) => { const r = righe.find((x) => x.id === id); if (r) setAperto(r) }} />
      )}
      {chiPerCosa && (
        <ChiEPerCosa
          d={d} data={chiPerCosa.data} testo={chiPerCosa.descrizione} importo={chiPerCosa.importo} suggerite={suggeriteChi.dato ?? []} personaIniziale={chiPerCosa.personaId} gia={{ diretti, ricevute }}
          ricevutaDi={(id) => ricevutaPer(chiPerCosa, id)}
          onRicevuta={(id, p) => {
            const m = chiPerCosa
            setChiPerCosa(null)
            void fai(() => abbinaDaFinestra(d, m, p.personaId, id, voci), 'Bonifico abbinato alla ricevuta', onCambiato)
          }}
          onConferma={(x) => {
            const m = chiPerCosa
            setChiPerCosa(null)
            void fai(() => scriviChiEPerCosa(d, m, x, voci), x.righe.length ? 'Bonifico assegnato' : 'Persona collegata', onCambiato)
          }}
          onChiudi={() => setChiPerCosa(null)}
        />
      )}

      {perVoci ? (
        <div role="table" aria-label="Totali per voce" className="sg-tabella">
          <div className="sg-tabella-corpo">
            {perVoce(trovate).length === 0 && <div role="row"><p role="cell" className="sg-sotto" style={{ padding: '12px 14px' }}>Nessun movimento nel periodo.</p></div>}
            {perVoce(trovate).map((g) => (
              <div key={`${g.tipo}|${g.voce}`} role="row" className="row" style={{ gap: 14, padding: '10px 14px', borderBottom: '1px solid var(--line-soft)', alignItems: 'center' }}>
                <span role="cell" style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{g.voce}</span>
                <span role="cell" className="sg-etichetta">{g.tipo === 'entrata' ? 'ENTRATA' : 'USCITA'}</span>
                <span role="cell" className="num" style={{ fontSize: 16, fontWeight: 700, color: g.tipo === 'entrata' ? 'var(--verde-testo)' : undefined }}>{g.tipo === 'entrata' ? '+ ' : '− '}{soldi(g.totale)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div role="table" aria-label="Movimenti" className="sg-tabella" data-con-stampato={conStampa}>
          <div role="row" className="sg-lista-testa sg-riga-movimento">
            <span role="columnheader" className="sg-scelta-riga">
              <input type="checkbox" disabled={!scegliibili.length}
                checked={idScelti.length > 0 && scegliibili.every((r) => scelti.has(r.id))}
                onChange={(e) => setScelti(e.target.checked ? new Set(scegliibili.map((r) => r.id)) : new Set())}
                aria-label={!scegliibili.length ? 'Nessun movimento da scegliere' : scegliibili.length === 1 ? 'Scegli il movimento che si può cambiare' : scegliibili.length === trovate.length ? `Scegli i ${scegliibili.length} movimenti trovati` : `Scegli i ${scegliibili.length} movimenti che si possono cambiare`}
              />
            </span>
            <TestaColonna icona="calendario">DATA</TestaColonna>
            <TestaColonna icona="documento">DESCRIZIONE</TestaColonna>
            <TestaColonna icona="movimenti">TIPO</TestaColonna>
            <TestaColonna icona="banca">CASSA</TestaColonna>
            <TestaColonna icona="euro" destra>ENTRATE</TestaColonna>
            <TestaColonna icona="euro" destra>USCITE</TestaColonna>
            {conStampa && <span role="columnheader" className="sg-etichetta sg-stampato">STAMPATO</span>}
          </div>
          <div className="sg-tabella-corpo">
            {trovate.length === 0 && (
              <div role="row">
                <p role="cell" className="sg-sotto" style={{ padding: '12px 14px' }}>
                  {righe.length === 0 ? 'Nessun movimento: compaiono qui gli incassi degli iscritti e quelli che scrivi tu.' : 'Nessun movimento corrisponde ai filtri.'}
                </p>
              </div>
            )}
            {trovate.slice(0, viste).map((r) => {
              const e = dellEstratto.get(r.id)
              const persona = lineaPersona(r, r.personaId ? nomiPersone.get(r.personaId) ?? (collegatoAMano(r) ? 'Persona collegata' : '') : '')
              return (
              <div key={r.id} role="row" className="sg-riga-movimento sg-iscritto" data-spento={r.annullato} data-scelto={aperto?.id === r.id} data-scelta={scelti.has(r.id)} data-senza-casella={!sceglibile(r, perStampa)} data-da-sistemare={rigaDaSistemare(r)} onClick={() => { if (r.origine !== 'movimento' && r.personaId && onPersona) onPersona(r.personaId); else { setScrivo(null); setAperto(r) } }}>
                <span role="cell" className="sg-scelta-riga" onClick={(e) => e.stopPropagation()}>
                  {sceglibile(r, perStampa) && <input type="checkbox" checked={scelti.has(r.id)} onChange={() => alterna(r.id)} aria-label={`Scegli ${r.descrizione} del ${dataRicevuta(r.data)}`} />}
                </span>
                <span role="cell" style={{ fontSize: 13, color: 'var(--sec)' }}>{dataRicevuta(r.data)}</span>
                <span role="cell" style={{ fontSize: 15, fontWeight: 600, textDecoration: r.annullato ? 'line-through' : undefined }}>
                  <button type="button" className="sg-riga-apri">{r.descrizione}</button>
                  {/* Gli stati stanno accanto alla descrizione, pallino e parola come in ogni elenco. */}
                  <span className="sg-stati-riga">
                    {r.annullato && <SegnoStato tono="rosso" parola="Annullato" />}
                    {/* Lo stato del collegamento alla persona sta accanto alla descrizione: la colonna PERSONA non c'è più. */}
                    {r.personaId && collegatoAMano(r) && <SegnoStato tono="verde" parola="Collegato" />}
                    {!r.personaId && esiti[r.id] === 'omonimi' && <SegnoStato tono="giallo" parola="Omonimi" />}
                    {!r.personaId && esiti[r.id] === 'nessuna' && <SegnoStato tono="spento" parola="Senza scheda" />}
                    {!r.personaId && esiti[r.id] === 'sicuro' && <SegnoStato tono="spento" parola="Da collegare" />}
                  </span>
                  <span className="sg-sotto-movimento">
                    <span className="sg-solo-telefono">{[tipoMovimento(r).nome, r.tipo === 'giroconto' ? '' : `${r.tipo === 'entrata' ? '+ ' : '− '}${soldi(r.importo)}`, dataRicevuta(r.data), r.tipo === 'giroconto' ? `${nomeCassa(r.cassaId)} → ${nomeCassa(r.cassaAId)}` : nomeCassa(r.cassaId)].filter(Boolean).join(' · ')}</span>
                    {persona && <span>{persona}</span>}
                    {r.sotto && <span className={persona ? 'sg-sotto-extra' : undefined}>{r.sotto}</span>}
                  </span>
                  {perche[r.id] && <span className="sg-sotto" data-tono="aspetta" style={{ display: 'block', fontWeight: 400 }}>{perche[r.id]}</span>}
                  {apreFinestra(r) && (
                    <span style={{ display: 'block', paddingTop: 4 }} onClick={(e) => e.stopPropagation()}>
                      <Tasto tono={r.personaId ? 'linea' : 'pieno'} aria-label={`Chi ha pagato e per cosa: ${r.descrizione} del ${dataRicevuta(r.data)}`} onClick={() => setChiPerCosa(manuali.find((m) => m.id === r.id) ?? null)}>Chi e per cosa</Tasto>
                    </span>
                  )}
                </span>
                <span role="cell" className="sg-cella-icona">
                  <IconaConto nome={tipoMovimento(r).icona} />
                  {tipoMovimento(r).nome}
                </span>
                <span role="cell" className="sg-cella-icona">
                  <IconaConto nome={r.tipo === 'giroconto' ? 'frecce' : iconaCassa(nomeCassa(r.cassaId))} />
                  {r.tipo === 'giroconto' ? `${nomeCassa(r.cassaId)} → ${nomeCassa(r.cassaAId)}` : nomeCassa(r.cassaId)}
                </span>
                <span role="cell" className="num" style={{ fontSize: 16, fontWeight: 700, textAlign: 'right', textDecoration: r.annullato ? 'line-through' : undefined, color: 'var(--verde-testo)' }}>
                  {e?.entrata ? `+ ${soldi(e.entrata)}` : r.annullato && r.tipo === 'entrata' ? soldi(r.importo) : ''}
                </span>
                <span role="cell" className="num" style={{ fontSize: 16, fontWeight: 700, textAlign: 'right', textDecoration: r.annullato ? 'line-through' : undefined }}>
                  {e?.uscita ? `− ${soldi(e.uscita)}` : r.annullato && r.tipo === 'uscita' ? soldi(r.importo) : ''}
                </span>
                {conStampa && <CasellaStampato riga={r} stampato={r.stampato} onCambia={(si) => segna([{ riga: r.id, impronta: improntaStampa(r) }], si, si ? 'Segnato come stampato' : 'Tolta la spunta «Stampato»')} />}
              </div>
              )
            })}
          </div>
          {trovate.length > viste && (
            <div role="row" className="row" style={{ gap: 10, padding: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              <div role="cell">
                <button type="button" className="sg-btn sg-btn-linea" onClick={() => setViste(viste + RIGHE_ELENCO)}>
                  Mostra altre {Math.min(RIGHE_ELENCO, trovate.length - viste)} righe
                </button>
              </div>
              <span role="cell" className="sg-sotto">ne vedi {viste} su {trovate.length}</span>
            </div>
          )}
        </div>
      )}
      </section>

      {idScelti.length > 0 && !aperto && !cambio && !collegando && (
        <div className="sg-barra-scelta" role="region" aria-label="Movimenti scelti">
          <span className="ob" style={{ fontSize: 22, fontWeight: 700 }}>{idScelti.length} {idScelti.length === 1 ? 'SCELTO' : 'SCELTI'}</span>
          <span className="sg-sotto">
            {perStampa ? `${daSegnare.length} da segnare come stampati` : sceltaRiep.tipo === 'misto' ? 'Scegli solo entrate o solo uscite' : `${sceltaRiep.tipo === 'entrata' ? 'entrate' : 'uscite'} · ${sceltaRiep.tipo === 'entrata' ? '+ ' : '− '}${soldi(sceltaRiep.totale)}`}
          </span>
          {!perStampa && sceltaRiep.tipo !== 'misto' && !collegabili && nonSiCollega && esitiLetti.dato && (
            <span className="sg-sotto" role="note">Non si collega a una persona: {nonSiCollega.charAt(0).toLowerCase()}{nonSiCollega.slice(1)}</span>
          )}
          <div className="row sg-barra-tasti">
            {conStampa && daSegnare.length > 0 && (
              <button type="button" className={`sg-btn ${perStampa ? 'sg-btn-pieno' : 'sg-btn-linea'}`} onClick={() => { segna(daSegnare, true, daSegnare.length === 1 ? 'Segnato come stampato' : `${daSegnare.length} movimenti segnati come stampati`); setScelti(new Set()) }}>Segna come stampati</button>
            )}
            {perStampa ? null : sceltaRiep.tipo === 'misto' ? (
              <>
                <button type="button" className="sg-btn sg-btn-linea" onClick={() => setScelti(new Set(sceltiDelTipo('entrata')))}>{soloTipo(sceltiDelTipo('entrata').length, 'entrata')}</button>
                <button type="button" className="sg-btn sg-btn-linea" onClick={() => setScelti(new Set(sceltiDelTipo('uscita')))}>{soloTipo(sceltiDelTipo('uscita').length, 'uscita')}</button>
              </>
            ) : (
              <>
                <button type="button" className="sg-btn sg-btn-pieno" onClick={() => { setScrivo(null); setAperto(null); setCambio(true) }}>Cambia voce</button>
                {esitiLetti.dato && collegabili && (
                  <button type="button" className="sg-btn sg-btn-linea" onClick={() => { setScrivo(null); setAperto(null); setCambio(false); setCollegando('mano') }}>Collega a una persona</button>
                )}
                {esitiLetti.dato && dellaPersona.length > 0 && (
                  <button
                    type="button"
                    className="sg-btn sg-btn-linea"
                    onClick={() => void scollega()}
                  >
                    Scollega
                  </button>
                )}
              </>
            )}
            <button type="button" className="sg-btn sg-btn-linea" onClick={() => { setScelti(new Set()); setCambio(false) }}>Deseleziona</button>
          </div>
        </div>
      )}

      <span className="sg-sotto">
        I giroconti e gli annullati non contano in entrate e uscite. Un incasso degli iscritti apre la scheda della persona, dove nasce; qui non si cambia. Contanti vanno in Cassa Contanti, tutto il resto in Conto Corrente. I pagamenti Satispay del negozio non entrano qui: arrivano col versamento in banca.
      </span>
    </div>
  )
}

/** La spunta «Stampato» sulla riga: si cambia senza aprire il movimento; sotto chi e quando. Un annullato non si stampa. */
function CasellaStampato({ riga, stampato, onCambia }: { riga: RigaMovimento; stampato: RigaMovimento['stampato']; onCambia: (si: boolean) => void }) {
  const testi = stampato && testiStampato(stampato)
  return (
    <label role="cell" className="sg-stampato" title={riga.annullato ? 'Annullato: non si stampa' : testi ? testi.lungo : 'Da stampare'} onClick={(e) => e.stopPropagation()}>
      <input type="checkbox" checked={!!stampato} disabled={riga.annullato} onChange={(e) => onCambia(e.target.checked)} aria-label={`Stampato: ${riga.descrizione} del ${dataRicevuta(riga.data)}${testi ? ` (${testi.etichetta})` : ''}`} />
      {testi && <span className="sg-stampato-chi">{testi.corto}</span>}
    </label>
  )
}

/** Il riepilogo di un cambio di voce: niente si scrive finché non si dice sì. Va a pacchetti, ognuno tutto o niente. */
function CambiaVoce({ d, ids, righe, voci, onRileggi, onFatto, onChiudi }: { d: DatiSegreteria; ids: string[]; righe: RigaMovimento[]; voci: VoceContabile[]; onRileggi: () => void; onFatto: () => void; onChiudi: () => void }) {
  const [voceId, setVoceId] = useState('')
  const [lavoro, setLavoro] = useState<number | null>(null)
  // Un secondo tocco prima che lo schermo cambi non deve ripartire: lo stato arriva dopo, il riferimento subito.
  const inCorso = useRef(false)
  const [esito, setEsito] = useState<string | null>(null)
  const [fermo, setFermo] = useState<string | null>(null)
  const offerte = vociPerLaScelta(ids, righe, voci)
  const riep = riepilogoCambioVoce(ids, righe, voceId, voci)
  // Il controllo scorre l'elenco intero: si rifà solo se cambia la scelta o la voce, non a ogni pacchetto scritto.
  const nomeVoce = voci.find((v) => v.id === voceId)?.nome
  // Qui la persona non si sceglie: anche un movimento a mano solo verso una quota o un corso si cambia dal dettaglio.
  const guaio = useMemo(() => {
    if (!voceId) return null
    const scelti = new Set(ids)
    if (righe.some((r) => scelti.has(r.id) && r.origine === 'movimento' && vuolePersonaRiga(r, nomeVoce))) return UNA_RIGA_ALLA_VOLTA
    return pacchetti(ids).map((p) => cosaNonVaCambioVoce(p, righe, voci, voceId)).find(Boolean) ?? null
  }, [ids, righe, voci, voceId, nomeVoce])
  const cambia = async () => {
    if (inCorso.current) return
    inCorso.current = true
    const lotti = pacchetti(ids)
    let cambiati = 0
    let giaCosi = 0
    let fatti = 0
    setFermo(null)
    setLavoro(0)
    try {
      for (const lotto of lotti) {
        const r = await d.cambiaVoceMovimenti(lotto, voceId)
        cambiati += r.cambiati
        giaCosi += r.giaCosi
        fatti += lotto.length
        setLavoro(fatti)
      }
      setEsito(`Voce «${nomeVoce ?? ''}»: ${esitoCambioVoce(cambiati, giaCosi)}`)
      onRileggi()
    } catch (e) {
      setFermo(`${lotti.length > 1 ? `Cambiati ${fatti} su ${ids.length}. ` : ''}${messaggio(e, 'Non è cambiato niente: riprova.')}${lotti.length > 1 ? ' Quel pacchetto e i seguenti non sono cambiati: togli il movimento che non va dalla scelta e riprova.' : ''}`)
      onRileggi()
    } finally {
      inCorso.current = false
      setLavoro(null)
    }
  }
  if (esito)
    return (
      <section aria-label="Voce cambiata" className="sg-riquadro">
        <span className="sg-etichetta">FATTO</span>
        <span className="sg-riquadro-titolo ob" role="status">{esito}</span>
        <span className="sg-sotto">I totali per voce sono già aggiornati. Ogni cambio resta nel movimento: chi, quando, la voce di prima.</span>
        <div className="row" style={{ gap: 10 }}>
          <button type="button" className="sg-btn sg-btn-pieno" onClick={onFatto}>Torna all’elenco</button>
        </div>
      </section>
    )
  return (
    <section aria-label="Cambia la voce" className="sg-riquadro">
      <span className="sg-etichetta">NIENTE SI SCRIVE FINCHÉ NON DICI SÌ</span>
      <span className="sg-riquadro-titolo ob">CAMBIA LA VOCE A {ids.length} {ids.length === 1 ? 'MOVIMENTO' : 'MOVIMENTI'}</span>
      <div className="stack" style={{ gap: 0 }}>
        {([
          ['MOVIMENTI', `${riep.quanti} ${riep.tipo === 'entrata' ? 'entrate' : 'uscite'} · ${riep.tipo === 'entrata' ? '+ ' : '− '}${soldi(riep.totale)}`],
          ['VOCE ATTUALE', riep.daVoci.map((x) => `${x.voce} (${x.quanti})`).join(', ')],
          ['SALDI', 'restano uguali'],
        ] as const).map(([k, v]) => (
          <div key={k} className="row" style={{ gap: 14, padding: '8px 0', borderBottom: '1px solid var(--line-soft)', alignItems: 'baseline' }}>
            <span className="sg-etichetta" style={{ width: 130, flexShrink: 0 }}>{k}</span>
            <span style={{ fontSize: 15, minWidth: 0, overflowWrap: 'anywhere' }}>{v}</span>
          </div>
        ))}
      </div>
      <Campo id="cv-voce" etichetta="NUOVA VOCE" manca={!voceId} nota={offerte.length ? { testo: 'Non c’è la voce? Si crea in VOCI.', guaio: false } : { testo: 'Scegli solo entrate o solo uscite.', guaio: false }}>
        <select id="cv-voce" className="sg-campo" value={voceId} onChange={(e) => setVoceId(e.target.value)} disabled={lavoro !== null}>
          <option value="">Scegli la voce</option>
          {offerte.map((v) => (
            <option key={v.id} value={v.id}>{v.nome}</option>
          ))}
        </select>
      </Campo>
      <span className="sg-sotto">
        Cambia solo la voce: importo, data, cassa e testo restano come sono, anche nei giorni già chiusi (la chiusura non cambia).
        {voceId && riep.giaCosi > 0 && ` ${riep.giaCosi} ${riep.giaCosi === 1 ? 'ha già' : 'hanno già'} questa voce: ${riep.giaCosi === 1 ? 'resta' : 'restano'} come ${riep.giaCosi === 1 ? 'è' : 'sono'}.`}
        {ids.length > 500 && ` Vanno a pacchetti da 500, ognuno tutto o niente.`}
      </span>
      {guaio && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>{guaio}</span>}
      {fermo && <div role="alert" className="sg-riquadro" style={{ borderColor: 'var(--rosso-testo)', fontSize: 15 }}>{fermo}</div>}
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="sg-btn sg-btn-pieno" disabled={!voceId || !!guaio || lavoro !== null} onClick={() => void cambia()}>
          {lavoro !== null ? `Cambio… ${lavoro} su ${ids.length}` : `Sì, cambia la voce${nomeVoce ? ` in «${nomeVoce}»` : ''}`}
        </button>
        <button type="button" className="sg-btn sg-btn-linea" disabled={lavoro !== null} onClick={onChiudi}>
          No, torna all’elenco
        </button>
      </div>
    </section>
  )
}

function NuovoMovimento({ d, voci, casse, righe, chiusure, fai, onFatto, onChiudi }: { d: DatiSegreteria; voci: VoceContabile[]; casse: Cassa[]; righe: RigaMovimento[]; chiusure: ChiusuraCassa[]; fai: Fai; onFatto: (nuova: RigaMovimento) => void; onChiudi: () => void }) {
  const oggi = oggiARoma()
  const [tipo, setTipo] = useState<'entrata' | 'uscita'>('uscita')
  const [data, setData] = useState(oggi)
  const [importo, setImporto] = useState('')
  const [cassaId, setCassaId] = useState(casse[0]?.id ?? '')
  const [voceId, setVoceId] = useState('')
  const [descrizione, setDescrizione] = useState('')
  const [nota, setNota] = useState('')
  const [persona, setPersona] = useState<CandidatoPersona | null>(null)
  useBozza(importo !== '' || descrizione !== '' || nota !== '' || !!persona, 'Il movimento')
  const dellaScelta = vociOfferte(voci, tipo)
  const cent = centesimi(importo)
  const conPersona = vuolePersona(tipo, voci.find((v) => v.id === voceId)?.nome)
  const personaId = conPersona ? persona?.id : undefined
  const guaio = cosaNonVaImporto(importo, '40,00') ?? (cent === null ? null : cosaNonVaMovimento({ tipo, data, importo: cent, voceId, cassaId, descrizione, nota, personaId }, voci, casse, oggi, chiusure))
  const manca = cent === null || !!guaio || !voceId || !descrizione.trim()
  // Un avviso, non un blocco: la stessa quota forse è già una ricevuta o un pagamento in PAGAMENTI.
  const doppione = personaId && cent !== null ? ricevutaDoppione(righe, personaId, cent, data) : null
  return (
    <section aria-label="Nuovo movimento" className="sg-riquadro">
      <span className="sg-etichetta">ENTRATA O USCITA</span>
      <span className="sg-riquadro-titolo ob">NUOVO MOVIMENTO</span>
      <div className="row" style={{ gap: 10 }}>
        {(['uscita', 'entrata'] as const).map((t) => (
          <button key={t} type="button" className="num sg-chip" aria-pressed={tipo === t} onClick={() => { setTipo(t); setVoceId('') }}>
            {t.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="sg-due sg-scheda-campi">
        <Campo id="mv-data" etichetta="DATA">
          <input id="mv-data" className="sg-campo" type="date" value={data} max={oggi} onChange={(e) => setData(e.target.value)} />
        </Campo>
        <Campo id="mv-importo" etichetta="IMPORTO" manca={importo === ''}>
          <input id="mv-importo" className="sg-campo" inputMode="decimal" placeholder="40,00" value={importo} onChange={(e) => setImporto(e.target.value)} aria-invalid={(importo !== '' && cent === null) || undefined} />
        </Campo>
        <Campo id="mv-cassa" etichetta="CASSA">
          <select id="mv-cassa" className="sg-campo" value={cassaId} onChange={(e) => setCassaId(e.target.value)}>
            {casse.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </Campo>
        <Campo id="mv-voce" etichetta="VOCE" manca={!voceId} nota={dellaScelta.length ? undefined : { testo: `Non c’è nessuna voce di ${tipo === 'entrata' ? 'entrata' : 'uscita'}: si crea in VOCI.`, guaio: false }}>
          <select id="mv-voce" className="sg-campo" value={voceId} onChange={(e) => setVoceId(e.target.value)}>
            <option value="">Scegli la voce</option>
            {dellaScelta.map((v) => (
              <option key={v.id} value={v.id}>{v.nome}</option>
            ))}
          </select>
        </Campo>
        {conPersona && (
          <div style={{ gridColumn: '1 / -1' }}>
            <CampoPersona d={d} scelta={persona} onScegli={setPersona} manca="Scegli la persona: una quota o un corso si registra sempre con la sua scheda." />
          </div>
        )}
        <Campo id="mv-descrizione" etichetta="DESCRIZIONE" largo manca={!descrizione.trim()}>
          <input id="mv-descrizione" className="sg-campo" maxLength={200} value={descrizione} onChange={(e) => setDescrizione(e.target.value)} />
        </Campo>
        <Campo id="mv-nota" etichetta="NOTA · FACOLTATIVA" largo>
          <textarea id="mv-nota" className="sg-campo" rows={2} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} />
        </Campo>
      </div>
      {giornoChiuso(chiusure, [cassaId], data) && <span role="status" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>Quel giorno la cassa è già chiusa: scegli una data dopo la chiusura.</span>}
      {doppione && persona && (
        <div role="status" className="sg-riquadro" data-avviso="true" style={{ borderColor: 'var(--giallo-testo)', gap: 4 }}>
          <span className="sg-etichetta" style={{ color: 'var(--giallo-testo)' }}>FORSE GIÀ NEGLI INCASSI</span>
          <span style={{ fontSize: 15 }}>
            {persona.cognome} {persona.nome} ha già {doppione.origine === 'ricevuta' ? 'una ricevuta' : 'un pagamento'} di {soldi(doppione.importo)} del {dataRicevuta(doppione.data)} fra gli incassi. Se è la stessa quota, non scriverla qui: c’è già.
          </span>
        </div>
      )}
      <span className="sg-sotto">Un solo importo, senza IVA. Registrato, non si cambia: si annulla e si rifà (la descrizione, la nota e la persona sì). Niente dati personali che non servono.</span>
      {guaio && guaio !== SCEGLI_LA_PERSONA && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>{guaio}</span>}
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="sg-btn sg-btn-pieno"
          disabled={manca}
          onClick={async () => {
            if (cent === null) return
            const dati = { tipo, data, importo: cent, voceId, cassaId, descrizione: descrizione.trim(), nota: nota.trim() || undefined, personaId }
            const riepilogo = riepilogoMovimento(dati, voci.find((v) => v.id === voceId)?.nome ?? '', casse.find((c) => c.id === cassaId)?.nome ?? '')
            if (personaId && persona) riepilogo.push(`Persona: ${persona.cognome} ${persona.nome}`)
            if (!(await chiedi(`Registrare questo movimento?\n${riepilogo.join('\n')}`, 'Sì, registra il movimento', { no: 'No, torna al modulo' }))) return
            void fai(() => d.registraMovimento(dati), 'Movimento registrato', () => onFatto(rigaAppenaScritta({ tipo, data, importo: cent, descrizione: dati.descrizione, voce: voci.find((v) => v.id === voceId)?.nome ?? null, cassaId, personaId })))
          }}
        >
          Registra il movimento
        </button>
        <button type="button" className="sg-btn sg-btn-linea" onClick={onChiudi}>
          No, torna indietro
        </button>
      </div>
    </section>
  )
}

function NuovoGiroconto({ d, casse, chiusure, fai, onFatto, onChiudi }: { d: DatiSegreteria; casse: Cassa[]; chiusure: ChiusuraCassa[]; fai: Fai; onFatto: (nuova: RigaMovimento) => void; onChiudi: () => void }) {
  const oggi = oggiARoma()
  const [da, setDa] = useState(casse[0]?.id ?? '')
  const [a, setA] = useState(casse[1]?.id ?? '')
  const [data, setData] = useState(oggi)
  const [importo, setImporto] = useState('')
  const [nota, setNota] = useState('')
  useBozza(importo !== '' || nota !== '', 'Il giroconto')
  const cent = centesimi(importo)
  const guaio = cosaNonVaImporto(importo, '1000,00') ?? (cent === null ? null : cosaNonVaGiroconto({ daCassaId: da, aCassaId: a, data, importo: cent, nota }, casse, oggi, chiusure))
  const manca = cent === null || !!guaio
  const scelta = (id: string, valore: string, set: (v: string) => void, etichetta: string) => (
    <Campo id={id} etichetta={etichetta}>
      <select id={id} className="sg-campo" value={valore} onChange={(e) => set(e.target.value)}>
        {casse.map((c) => (
          <option key={c.id} value={c.id}>{c.nome}</option>
        ))}
      </select>
    </Campo>
  )
  return (
    <section aria-label="Giroconto" className="sg-riquadro">
      <span className="sg-etichetta">PER IL VERSAMENTO IN BANCA</span>
      <span className="sg-riquadro-titolo ob">GIROCONTO FRA LE CASSE</span>
      <div className="sg-due sg-scheda-campi">
        {scelta('gc-da', da, setDa, 'DA')}
        {scelta('gc-a', a, setA, 'A')}
        <Campo id="gc-data" etichetta="DATA">
          <input id="gc-data" className="sg-campo" type="date" value={data} max={oggi} onChange={(e) => setData(e.target.value)} />
        </Campo>
        <Campo id="gc-importo" etichetta="IMPORTO" manca={importo === ''}>
          <input id="gc-importo" className="sg-campo" inputMode="decimal" placeholder="1000,00" value={importo} onChange={(e) => setImporto(e.target.value)} aria-invalid={(importo !== '' && cent === null) || undefined} />
        </Campo>
        <Campo id="gc-nota" etichetta="NOTA · FACOLTATIVA" largo>
          <textarea id="gc-nota" className="sg-campo" rows={2} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} />
        </Campo>
      </div>
      {giornoChiuso(chiusure, [da, a], data) && <span role="status" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>Quel giorno una delle casse è già chiusa: scegli una data dopo la chiusura.</span>}
      <span className="sg-sotto">Sposta soldi fra le casse: non è un’entrata né un’uscita, e non entra nei totali per voce. Si annulla come un movimento.</span>
      {guaio && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>{guaio}</span>}
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="sg-btn sg-btn-pieno"
          disabled={manca}
          onClick={async () => {
            if (cent === null) return
            const dati = { daCassaId: da, aCassaId: a, data, importo: cent, nota: nota.trim() || undefined }
            const riepilogo = riepilogoGiroconto(dati, casse.find((c) => c.id === da)?.nome ?? '', casse.find((c) => c.id === a)?.nome ?? '')
            if (!(await chiedi(`Registrare questo giroconto?\n${riepilogo.join('\n')}`, 'Sì, registra il giroconto', { no: 'No, torna al modulo' }))) return
            await fai(() => d.registraGiroconto(dati), 'Giroconto registrato', () => onFatto(rigaAppenaScritta({ tipo: 'giroconto', data, importo: cent, descrizione: `Giroconto da ${casse.find((c) => c.id === da)?.nome ?? ''} a ${casse.find((c) => c.id === a)?.nome ?? ''}`, cassaId: da, cassaAId: a })))
          }}
        >
          Registra il giroconto
        </button>
        <button type="button" className="sg-btn sg-btn-linea" onClick={onChiudi}>
          No, torna indietro
        </button>
      </div>
    </section>
  )
}

/** Un movimento aperto dall'elenco: a mano si annulla e se ne correggono voce, descrizione e nota; un incasso degli iscritti si guarda e basta. Si chiude con la ✕ della scheda. */
function MovimentoAperto({ d, voci, righe, riga, chiusure, cassa, cassaA, nomePersona, fai, avvisa, casse, manuali, diretti, ricevute, onFatto, onRileggi, onPersona }: { d: DatiSegreteria; voci: VoceContabile[]; righe: RigaMovimento[]; riga: RigaMovimento; chiusure: ChiusuraCassa[]; cassa: string; cassaA: string; nomePersona?: string; fai: Fai; avvisa: Avvisa; casse: Cassa[]; manuali: MovimentoManuale[]; diretti: PagamentoDiretto[]; ricevute: Ricevuta[]; onFatto: () => void; onRileggi: () => void; onPersona?: (personaId: string) => void }) {
  const manuale = riga.origine === 'movimento'
  // Un bonifico collegato su quota o corsi si assegna da qui; con una ricevuta fatta da lì, si annulla prima quella.
  const comeManuale = manuale ? manuali.find((m) => m.id === riga.id) : undefined
  const daAssegnareQui = comeManuale && cosaNonVaMovimentoDaAssegnare(comeManuale, casse, voci, oggiARoma()) === null ? comeManuale : undefined
  const ricevutaDelMovimento = manuale ? ricevute.find((r) => r.movimentoId === riga.id && !r.annullataIl) : undefined
  const giro = riga.tipo === 'giroconto'
  const chiuso = cosaNonVaAnnulloMovimento(riga, chiusure)
  const dallaChat = fraseDallaChat(riga)
  const [descrizione, setDescrizione] = useState(riga.descrizione)
  const [nota, setNota] = useState(riga.nota ?? '')
  const [chiedendo, setChiedendo] = useState(false)
  const [destinatario, setDestinatario] = useState('')
  useBozza(destinatario.trim() !== '', 'Il destinatario')
  // La nota com'è nel campo qui sotto: salvando il destinatario non si perde la correzione.
  const testoDestinatario = testoConDestinatario(riga.descrizione, nota, destinatario)
  // Il popup resta aperto: dopo il destinatario si sceglie ancora voce e persona. I campi prendono il testo salvato, se no «Salva» lo riscriverebbe vecchio.
  const destinatarioSalvato = () => {
    setDescrizione(testoDestinatario.descrizione)
    setNota(testoDestinatario.nota)
    setDestinatario('')
    onRileggi()
    requestAnimationFrame(() => document.getElementById(cambiabile(riga) ? 'ma-voce' : 'ma-nota')?.focus())
  }
  // La voce si cambia anche nei giorni chiusi: non tocca i soldi. La traccia dice chi l'ha cambiata e quando.
  const offerte = riga.tipo === 'entrata' || riga.tipo === 'uscita' ? vociOfferte(voci, riga.tipo) : []
  const voceAttuale = voci.find((v) => v.nome === riga.voce && v.tipo === riga.tipo)
  const [voceId, setVoceId] = useState(voceAttuale?.id ?? '')
  const voceNuova = voci.find((v) => v.id === voceId)
  // Una riga a mano che va su una quota o un corso ci va con la persona: quella che ha già, o quella scelta qui.
  const conPersona = !!voceId && voceId !== voceAttuale?.id && vuolePersonaRiga(riga, voceNuova?.nome)
  const [personaScelta, setPersonaScelta] = useState<CandidatoPersona | null>(null)
  const personaId = personaScelta?.id ?? riga.personaId
  const voceGuaio = voceId && voceId !== voceAttuale?.id ? cosaNonVaCambioVoce([riga.id], [riga], voci, voceId, personaId) : null
  const [collegando, setCollegando] = useState(false)
  // Chiuso «Collega», il fuoco torna sulla persona: se no finisce in cima alla pagina.
  const quiPersona = useRef<HTMLDivElement>(null)
  const chiudiCollega = () => { setCollegando(false); requestAnimationFrame(() => quiPersona.current?.focus()) }
  // Il suggerimento: la voce dalle righe uguali, la persona dal nome nel testo. Propone e basta: si scrive solo con «Conferma».
  const cerca = manuale && cercaPersonaDelMovimento(riga)
  const parola = manuale ? parolaDelMovimento(riga) : null
  // Il listino serve alla voce dall'importo e ai corsi di quell'importo: finché non arriva il blocco non c'è, per non proporre «fuori listino» a torto.
  const listino = useListino()
  // Prima gli abbinamenti del database (nome, genitore, codice fiscale, importo e corso); se non trova nessuno, il solo nome.
  const trovate = useCarica(async () => {
    if (!cerca || listino === null) return { nomi: [], abbinati: [] }
    const abbinati = await d.abbinaPagatori(riga.id, corsiConImporto(riga.importo, listino.listino.corsi))
    return { nomi: abbinati.length || !parola ? [] : await d.cercaPagatori(parola), abbinati }
  }, [d, cerca, parola, riga.id, riga.importo, listino])
  const sug = useMemo(() => cerca && (trovate.dato === null || trovate.guaio || listino === null) ? null : suggerisciMovimento(riga, righe, voci, trovate.dato?.nomi ?? [], listino?.listino, trovate.dato?.abbinati ?? []), [riga, righe, voci, cerca, trovate.dato, trovate.guaio, listino])
  const [sugScelta, setSugScelta] = useState<string | null>(null)
  const [daSolo, setDaSolo] = useState(false)
  const confermaSug = sug ? confermaDi(sug, sugScelta) : null
  const sugGuaio = confermaSug ? cosaNonVaCambioVoce([riga.id], [riga], voci, confermaSug.voceId, confermaSug.personaId) : null
  const scegliTu = () => {
    if (!sug) return
    if (sug.voce) setVoceId(sug.voce.voceId)
    const c = sug.candidati.find((x) => x.id === (sugScelta ?? sug.preselezionato))
    if (c) setPersonaScelta({ id: c.id, nome: c.nome, cognome: c.cognome, corsi: [] })
    setDaSolo(true)
  }
  const scollega = async () => {
    const si = await chiedi(`Scollegare «${riga.descrizione}» da ${nomePersona ?? 'questa persona'}? Il movimento resta com'è, senza persona.`, 'Sì, scollega', { no: 'No, lascialo' })
    if (si) void fai(() => d.scollegaMovimentiPersona([riga.id]), 'Movimento scollegato', onFatto)
  }
  const traccia = useCarica(() => (manuale && !giro ? d.cambiVoceMovimento(riga.id) : Promise.resolve([])), [d, riga.id, manuale, giro])
  const annulla = async () => {
    if (chiedendo) return
    setChiedendo(true)
    const domanda = `Annullare «${riga.descrizione}» da ${soldi(riga.importo)} del ${dataRicevuta(riga.data)}? Resta in elenco, annullato, ma non conta più nei saldi.${diretti.some((x) => x.movimentoId === riga.id && !x.annullatoIl) ? ' Anche quel che è assegnato si annulla: quei pagamenti tornano da fare.' : ''}`
    const si = await chiedi(domanda, 'Sì, annulla il movimento', { no: 'No, lascialo', pericolo: true })
    setChiedendo(false)
    if (!si) return
    void fai(() => d.annullaMovimento(riga.id), 'Movimento annullato', onFatto)
  }
  // Un solo «Salva»: scrive la voce, il testo o tutti e due, solo quel che è cambiato.
  const cosa = cosaSalvoMovimento(riga, { voceCambiata: !!voceId && voceId !== voceAttuale?.id, descrizione, nota })
  const nienteDaSalvare = !cosa.voce && !cosa.testo
  useBozza(!nienteDaSalvare, 'La correzione')
  const salva = () => void fai(async () => {
    if (cosa.voce) await d.cambiaVoceMovimenti([riga.id], voceId, conPersona ? personaId : undefined)
    if (!cosa.testo) return
    try {
      await d.correggiTestoMovimento(riga.id, descrizione, nota.trim() || undefined)
    } catch (e) {
      // La voce è già scritta: l'elenco la deve mostrare anche se il testo non è passato.
      if (cosa.voce) onRileggi()
      throw e
    }
  }, 'Movimento salvato', onFatto)
  const origine = originiMovimento(riga)
  const tipoParola = riga.tipo === 'giroconto' ? 'Giroconto' : riga.tipo === 'entrata' ? 'Entrata' : 'Uscita'
  const vuoleChi = riga.tipo !== 'giroconto' && vuolePersona(riga.tipo, riga.voce ?? undefined)
  const lucchetto = `Importo, data e cassa non si cambiano: per correggerli annulla il movimento e rifallo.${giro ? ' La descrizione di un giroconto la scrive il sistema.' : ''}`
  const siCambia = manuale && !riga.annullato
  // La persona si cambia o si scollega solo su una riga a mano: un incasso degli iscritti cambia nella scheda della persona.
  const azioniPersona = siCambia && !collegando
  const descrizioneSiCorregge = siCambia && !giro
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="sg-sotto row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {manuale ? `Movimento${origine ? ` ${origine.toLowerCase()}` : ''}` : 'Incasso di un iscritto'} · {riga.tipo === 'giroconto' ? `da ${cassa} a ${cassaA}` : cassa} · {dataRicevuta(riga.data)}
          {!cambiabile(riga) && riga.tipo !== 'giroconto' && ` · ${riga.voce ?? 'senza voce'}`}
          {siCambia && (
            // Il perché del lucchetto: al passaggio del mouse (title) e a chi legge lo schermo (aria-label).
            <span title={lucchetto} role="img" aria-label={lucchetto} style={{ display: 'inline-flex' }}>
              <Icona nome="lucchetto" misura={16} />
            </span>
          )}
        </span>
        <div className="row" style={{ gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <b className="num sg-movimento-cifra">{soldi(riga.importo)}</b>
          <SegnoStato tono={riga.tipo === 'entrata' ? 'verde' : 'nota'} parola={tipoParola} />
        </div>
      </div>
      <div ref={quiPersona} tabIndex={-1} className="stack" style={{ gap: 14, outline: 'none' }}>
      {riga.tipo !== 'giroconto' && riga.personaId && (
        <div className="sg-movimento-persona">
          <div className="sg-movimento-chi">
            <span className="sg-iniziali" aria-hidden="true">{nomePersona ? inizialiDi(nomePersona) : '…'}</span>
            <b style={{ fontSize: 20, overflowWrap: 'anywhere', flex: '1 1 160px', minWidth: 0 }}>{nomePersona ?? '…'}</b>
            <div className="row" style={{ gap: 8, alignItems: 'center' }}>
              {onPersona && <button type="button" className="sg-link" style={DITO} onClick={() => onPersona(riga.personaId ?? '')}>Apri scheda →</button>}
              {azioniPersona && (
                <MenuAzioni etichetta="⋯" nome={`Altro su ${nomePersona ?? 'la persona'}`}>
                  <button type="button" role="menuitem" onClick={() => setCollegando(true)}>Cambia persona</button>
                  <button type="button" role="menuitem" onClick={() => void scollega()}>Scollega</button>
                </MenuAzioni>
              )}
            </div>
          </div>
          {daAssegnareQui && !collegando && <AssegnaMovimento d={d} m={daAssegnareQui} manuali={manuali} casse={casse} voci={voci} diretti={diretti} ricevute={ricevute} fai={fai} avvisa={avvisa} onFatto={onFatto} onRileggi={onRileggi} />}
        </div>
      )}
      {riga.tipo !== 'giroconto' && !riga.personaId && (
        <div className="row" style={{ gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={vuoleChi && !collegando ? { color: 'var(--rosso-testo)' } : { color: 'var(--dim)' }}>Nessuna persona collegata</span>
          {azioniPersona && <Tasto onClick={() => setCollegando(true)}>Collega una persona</Tasto>}
        </div>
      )}
      {collegando && <CollegaAPersona d={d} righe={[riga]} fai={fai} onFatto={onFatto} onChiudi={chiudiCollega} />}
      </div>
      {!manuale && <span style={{ fontSize: 16, overflowWrap: 'anywhere' }}>{riga.descrizione}</span>}
      {mancaDestinatario(riga) && !riga.annullato && (
        <div className="stack" style={{ gap: 14, padding: '18px 20px', border: '2px solid var(--giallo)', background: 'var(--bg)' }}>
          <span className="sg-etichetta">MANCANO DEI DATI</span>
          <b style={{ fontSize: 18 }}>A chi hai pagato questi {soldi(riga.importo).replace(' €', ' €')}?</b>
          <span className="sg-sotto">La banca ci dà solo il numero della distinta. Scrivi il destinatario: la scritta della banca resta nella nota.</span>
          <Campo id="ma-destinatario" etichetta="DESTINATARIO" largo>
            <input id="ma-destinatario" className="sg-campo" maxLength={200} placeholder="A chi hai fatto il bonifico" value={destinatario} onChange={(e) => setDestinatario(e.target.value)} />
          </Campo>
          {testoDestinatario.nota.length > 300 && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>La nota è troppo lunga per tenere anche la scritta della banca: accorciala qui sotto e salva, poi scrivi il destinatario.</span>}
          <div className="row sg-movimento-gruppo">
            <Tasto disabled={!destinatario.trim() || testoDestinatario.nota.length > 300} onClick={() => void fai(() => d.correggiTestoMovimento(riga.id, testoDestinatario.descrizione, testoDestinatario.nota), 'Destinatario salvato', destinatarioSalvato)}>
              Salva il destinatario
            </Tasto>
          </div>
        </div>
      )}
      {manuale && !riga.annullato && sug && sug.caso !== 'D' && !daSolo && (
        <div className="stack" style={{ gap: 14, padding: '16px 18px', border: '2px solid var(--giallo)', background: 'var(--bg)' }}>
          <span className="sg-etichetta">SUGGERITO · CONFERMA TU</span>
              {/* Il testo accanto al suggerimento: si confronta senza aprire lo storico. */}
              <div className="stack" style={{ gap: 4 }}>
                <span className="sg-etichetta">{origine === 'Dalla banca' ? 'TESTO DELLA BANCA' : 'DESCRIZIONE'}</span>
                <span style={{ fontSize: 15, overflowWrap: 'anywhere' }}>{riga.descrizione}</span>
              </div>
              <div className="sg-sug-colonne">
              <div className="stack" style={{ gap: 4 }}>
                <span className="sg-etichetta">VOCE</span>
                {sug.voce ? (
                  <>
                    <b style={{ fontSize: 18 }}>{sug.voce.nome}</b>
                    <span className="sg-sotto" style={sug.voce.avviso ? { color: 'var(--giallo-testo)', fontWeight: 600 } : undefined}>{sug.voce.motivo}.</span>
                  </>
                ) : (
                  <span className="sg-sotto">Non so la voce: scegli tu.</span>
                )}
              </div>
              <div className="stack" style={{ gap: 8 }}>
                <span className="sg-etichetta">{sug.caso === 'B' ? 'PERSONA · PIÙ DI UNA, SCEGLI' : 'PERSONA'}</span>
                {sug.persona === 'candidati' && (
                  <div className="stack" style={{ gap: 8 }} role="radiogroup" aria-label="Persona suggerita">
                    {sug.candidati.map((c) => (
                      <SchedaCandidata key={c.id} nome="persona-suggerita" c={{ id: c.id, nome: c.nome, cognome: c.cognome, corsi: c.giaIscritto ? ['già iscritta o iscritto in quel giorno'] : [] }} scelta={c.id === (sugScelta ?? sug.preselezionato)} onScegli={() => setSugScelta(c.id)} />
                    ))}
                    <span className="sg-sotto">{motivoCandidati(sug.candidati)}</span>
                  </div>
                )}
                {sug.persona === 'nessuna-spesa' && <span className="sg-sotto">Nessuna: è una spesa, non serve.</span>}
                {sug.persona === 'nessuna-senza-persona' && <span className="sg-sotto">Nessuna: questa voce non ha una persona.</span>}
                {sug.persona === 'gia-collegata' && <span className="sg-sotto">Già collegata: cambia solo la voce.</span>}
                {sug.persona === 'da-scegliere' && <span className="sg-sotto">Da scegliere: nessuna scheda ha il nome che c'è nel testo.</span>}
              </div>
              </div>
              {sug.persona === 'candidati' && <span className="sg-sotto">Collega la voce e la persona. Non crea una ricevuta: la quota resta da pagare finché non registri l’incasso nella scheda della persona.</span>}
              {sugGuaio && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>{sugGuaio}</span>}
              <div className="row sg-movimento-gruppo">
                <button type="button" className="sg-btn sg-btn-linea" disabled={!confermaSug || !!sugGuaio} onClick={() => confermaSug && void fai(() => d.cambiaVoceMovimenti([riga.id], confermaSug.voceId, confermaSug.personaId), `Voce cambiata in «${sug.voce?.nome ?? ''}»`, onFatto)}>
                  {sug.persona === 'candidati' ? 'Conferma voce e persona' : 'Conferma la voce'}
                </button>
                <button type="button" className="sg-btn sg-btn-linea" onClick={scegliTu}>Scegli tu</button>
              </div>
        </div>
      )}
      {manuale && !riga.annullato && (
        <>
          <div className="sg-due sg-scheda-campi" style={{ maxWidth: 'none' }}>
            {cambiabile(riga) && (
              <Campo id="ma-voce" etichetta="VOCE" largo>
                <select id="ma-voce" className="sg-campo" value={voceId} onChange={(e) => setVoceId(e.target.value)}>
                  {!voceId && <option value="">Scegli la voce</option>}
                  {voceAttuale && !offerte.some((v) => v.id === voceAttuale.id) && <option value={voceAttuale.id}>{voceAttuale.nome}</option>}
                  {offerte.map((v) => (
                    <option key={v.id} value={v.id}>{v.nome}</option>
                  ))}
                </select>
              </Campo>
            )}
            <Campo id="ma-nota" etichetta="NOTA" largo>
              <textarea id="ma-nota" className="sg-campo" rows={2} maxLength={300} placeholder="Facoltativa: chi la legge capisce il perché." value={nota} onChange={(e) => setNota(e.target.value)} />
            </Campo>
          </div>
          {conPersona && !riga.personaId && (
            <CampoPersona d={d} scelta={personaScelta} onScegli={setPersonaScelta} manca="Scegli la persona: una quota o un corso si sposta sempre con la sua scheda." />
          )}
          {chiuso && <span className="sg-sotto">{chiuso}</span>}
          {voceGuaio && voceGuaio !== SCEGLI_LA_PERSONA && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>{voceGuaio}</span>}
          {dallaChat && <span className="sg-sotto">{dallaChat}</span>}
        </>
      )}
      {!manuale && <span className="sg-sotto">Si cambia nella scheda della persona, dove nasce: se la ricevuta o il pagamento cambia o si annulla, cambia da sé anche qui.</span>}
      {manuale && riga.annullato && <span className="sg-sotto"><SegnoStato tono="rosso" parola="Annullato" /> Resta in elenco ma non conta più nei saldi.</span>}
      {manuale && (
        // Il testo com'è arrivato e la storia dei cambi: servono di rado, e chiusi non ripetono quel che la testata dice già.
        <details className="sg-spiega">
          <summary>{origine === 'Dalla banca' ? 'TESTO DELLA BANCA E STORICO' : 'DESCRIZIONE E STORICO'}</summary>
          <div className="stack" style={{ gap: 14, paddingTop: 8 }}>
            {descrizioneSiCorregge ? (
              <Campo id="ma-descrizione" etichetta="DESCRIZIONE" largo>
                <input id="ma-descrizione" className="sg-campo" maxLength={200} value={descrizione} onChange={(e) => setDescrizione(e.target.value)} />
              </Campo>
            ) : (
              <span style={{ fontSize: 15, overflowWrap: 'anywhere' }}>{riga.descrizione}</span>
            )}
            {!giro && (
              <div className="stack" style={{ gap: 6 }}>
                <span className="sg-etichetta">COSA È CAMBIATO</span>
                {traccia.guaio && <span className="sg-sotto">{traccia.guaio}</span>}
                {traccia.dato?.length === 0 && <span className="sg-sotto">Niente, finora.</span>}
                {traccia.dato?.map((c, i) => (
                  <span key={i} style={{ fontSize: 15 }}>{dataRicevuta(giornoRoma(c.quando))} · {c.chi}: <span style={{ color: 'var(--dim)' }}>{c.prima}</span> → {c.dopo}</span>
                ))}
              </div>
            )}
          </div>
        </details>
      )}
      {siCambia && (!chiuso || !nienteDaSalvare) && (
        <div className="sg-movimento-piede">
          <div className="sg-movimento-gruppo">
            {!chiuso && ricevutaDelMovimento && (
              <span className="sg-sotto">Annulla prima la ricevuta n. {ricevutaDelMovimento.numero}/{ricevutaDelMovimento.anno}: poi si annulla il movimento.</span>
            )}
            {!chiuso && !ricevutaDelMovimento && (
              <button type="button" className="sg-link sg-pericolo" style={DITO} disabled={chiedendo} onClick={() => void annulla()}>
                Annulla movimento
              </button>
            )}
          </div>
          {/* Il Salva c'è solo quando c'è qualcosa da salvare: per chiudere c'è la ✕ in alto. */}
          {!nienteDaSalvare && (
            <div className="sg-movimento-gruppo">
              <Tasto tono="pieno" disabled={(cosa.voce && !!voceGuaio) || (cosa.testo && !descrizione.trim())} onClick={salva}>
                Salva
              </Tasto>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Voci({ d, voci, chiusure, righe, fai, onCambiato }: { d: DatiSegreteria; voci: VoceContabile[]; chiusure: ChiusuraCassa[]; righe: RigaMovimento[]; fai: Fai; onCambiato: () => void }) {
  const usate = (v: VoceContabile) => quanteUsate(righe, v)
  // Dopo una chiusura, per correggere un giorno chiuso serve una voce di rettifica: si crea in un tocco.
  const mancano = chiusure.some((k) => !k.annullataIl) ? rettificheMancanti(voci) : []
  const colonna = (tipo: 'entrata' | 'uscita', titolo: string) => (
    <ColonnaVoci key={tipo} d={d} tipo={tipo} titolo={titolo} voci={voci} usate={usate} fai={fai} onCambiato={onCambiato} />
  )
  return (
    <div className="stack" style={{ gap: 18 }}>
      {mancano.length > 0 && (
        <section aria-label="Voce di rettifica" className="sg-riquadro">
          <span className="sg-etichetta">PER CORREGGERE UN GIORNO CHIUSO</span>
          <span style={{ fontSize: 15 }}>Dopo la chiusura della cassa uno sbaglio si corregge con un movimento che ha una voce di rettifica: ne manca una {mancano.length === 2 ? 'di entrata e una di uscita' : `di ${mancano[0] === 'entrata' ? 'entrata' : 'uscita'}`}.</span>
          <div>
            <Tasto tono="pieno" icona="aggiungi" onClick={() => void fai(async () => { for (const tipo of mancano) await d.salvaVoce({ nome: 'Rettifica', tipo }) }, 'Voce «Rettifica» creata', onCambiato)}>
              Crea la voce «rettifica»
            </Tasto>
          </div>
        </section>
      )}
      <div className="row" style={{ gap: 28, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {colonna('entrata', 'VOCI DI ENTRATA')}
        {colonna('uscita', 'VOCI DI USCITA')}
      </div>
      <span className="sg-sotto">
        Ogni voce è solo di entrata o solo di uscita. Una voce usata non si cancella: si disattiva, resta sui movimenti vecchi e non si offre per i nuovi. Quelle di sistema (gli incassi degli iscritti e la differenza della chiusura di cassa) non si cambiano. «Costo fisso» vuol dire che torna ogni mese, come affitto, utenze e compensi: la proiezione in BILANCIO conta solo queste. Non c’è «Varie»: se la crei, non farci finire spese diverse.
      </span>
    </div>
  )
}

function ColonnaVoci({ d, tipo, titolo, voci, usate, fai, onCambiato }: { d: DatiSegreteria; tipo: 'entrata' | 'uscita'; titolo: string; voci: VoceContabile[]; usate: (v: VoceContabile) => number; fai: Fai; onCambiato: () => void }) {
  const [nome, setNome] = useState('')
  useBozza(nome !== '', `Una voce di ${tipo}`)
  const dellaColonna = voci.filter((v) => v.tipo === tipo).sort((x, y) => Number(y.attiva) - Number(x.attiva) || Number(y.diSistema) - Number(x.diSistema) || x.nome.localeCompare(y.nome, 'it'))
  const guaio = nome.trim() === '' ? null : cosaNonVaVoce(nome, tipo, voci)
  return (
    <section className="stack grow" style={{ gap: 8, minWidth: 280, flexBasis: 320 }} aria-label={titolo}>
      <span className="sg-etichetta">{titolo}</span>
      {dellaColonna.map((v) => (
        <div key={v.id} className="sg-voce-elenco" style={{ opacity: v.attiva ? 1 : 0.55 }}>
          <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>
            {v.nome}
            {v.diSistema && <span style={{ marginLeft: 8 }}><SegnoStato tono="nota" parola="Sistema" /></span>}
            {!v.attiva && <span style={{ marginLeft: 8 }}><SegnoStato tono="spento" parola="Non in uso" /></span>}
          </span>
          <span style={{ fontSize: 13, color: 'var(--dim)' }}>{v.diSistema ? (v.nome === VOCE_DIFFERENZA ? 'scritta dalla chiusura di cassa' : v.tipo === 'uscita' ? 'pagamenti degli istruttori' : 'incassi degli iscritti') : usate(v) ? `${usate(v)} ${usate(v) === 1 ? 'movimento' : 'movimenti'}` : 'mai usata'}</span>
          {tipo === 'uscita' && v.nome !== VOCE_DIFFERENZA && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, padding: '0 6px', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap' }}>
              <input type="checkbox" checked={!!v.fissa} onChange={(e) => void fai(() => d.fissaVoce(v.id, e.target.checked), e.target.checked ? 'Ora è un costo fisso' : 'Non è più un costo fisso', onCambiato)} />
              Costo fisso
            </label>
          )}
          {!v.diSistema && (
            <button
              type="button"
              className={v.attiva ? 'sg-link sg-pericolo' : 'sg-link'}
              style={{ fontSize: 15, minHeight: 44, display: 'inline-flex', alignItems: 'center', padding: '0 6px' }}
              onClick={async () => {
                if (v.attiva && !(await chiedi(`Disattivare la voce «${v.nome}»? Non si può più scegliere nei movimenti nuovi; quelli già scritti restano.`, 'Disattiva la voce', { pericolo: true }))) return
                void fai(() => d.attivaVoce(v.id, !v.attiva), v.attiva ? 'Voce disattivata' : 'Voce riattivata', onCambiato)
              }}
            >
              {v.attiva ? 'Disattiva' : 'Riattiva'}
            </button>
          )}
        </div>
      ))}
      <form
        className="row"
        style={{ gap: 10, paddingTop: 6 }}
        onSubmit={(e) => {
          e.preventDefault()
          if (guaio || !nome.trim()) return
          void fai(() => d.salvaVoce({ nome, tipo }), 'Voce creata', () => {
            setNome('')
            onCambiato()
          })
        }}
      >
        <label htmlFor={`nuova-voce-${tipo}`} className="vh">Nome della nuova voce di {tipo}</label>
        <input id={`nuova-voce-${tipo}`} className="sg-campo grow" placeholder="Nome della voce" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} aria-invalid={!!guaio || undefined} />
        <Tasto type="submit" icona="aggiungi" disabled={!nome.trim() || !!guaio}>
          Nuova voce
        </Tasto>
      </form>
      {guaio && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>{guaio}</span>}
    </section>
  )
}

function Casse({ d, casse, chiusure, guaioChiusure, righe, fai, onCambiato, onApri, onImportazioni }: { d: DatiSegreteria; casse: Cassa[]; chiusure: ChiusuraCassa[]; guaioChiusure?: string; righe: RigaMovimento[]; fai: Fai; onCambiato: () => void; onApri: (id: string) => void; onImportazioni?: () => void }) {
  const conti = residui(casse, righe)
  const banca = useBanca(d, casse, righe)
  const contanti = casse.find((c) => c.nome === NOME_CASSA_CONTANTI)
  const [chiudo, setChiudo] = useState(false)
  const chiusureRef = useRef<HTMLDivElement>(null)
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="row" style={{ gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {casse.map((c) => (
          <SaldoCassa
            key={c.id}
            d={d}
            cassa={c}
            righe={righe}
            chiusura={c.id === contanti?.id ? ultimaChiusura(chiusure, c.id) : undefined}
            conto={conti.find((x) => x.cassaId === c.id)}
            fai={fai}
            onCambiato={onCambiato}
            onChiudi={c.id === contanti?.id && !guaioChiusure ? () => setChiudo(true) : undefined}
            nonSiChiude={c.id === contanti?.id ? motivoNonSiChiude(c, ultimaChiusura(chiusure, c.id)) : undefined}
            segni={c.id === banca.conto?.id ? <SegniDelConto segni={banca.segni} /> : undefined}
          />
        ))}
      </div>
      {guaioChiusure && <Guaio testo={guaioChiusure} />}
      {banca.conto && <ContoConLaBanca d={d} b={banca} righe={righe} fai={fai} onApri={onApri} onImportazioni={onImportazioni} />}
      {chiudo && contanti && (
        <InVista>
          <ChiudiCassa d={d} cassa={contanti} casse={casse} chiusure={chiusure} righe={righe} fai={fai} onFatto={() => { setChiudo(false); onCambiato(); window.setTimeout(() => chiusureRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 150) }} onRileggi={onCambiato} onChiudi={() => setChiudo(false)} />
        </InVista>
      )}
      <div ref={chiusureRef} style={{ scrollMarginTop: 12 }}>{contanti && chiusure.length > 0 && <ElencoChiusure d={d} cassa={contanti} casse={casse} chiusure={chiusure} righe={righe} fai={fai} onCambiato={onCambiato} />}</div>
      <span className="sg-sotto">Il saldo iniziale cambia solo da qui e solo dall’amministrazione, e non dopo una chiusura. Il Conto Corrente non si conta: si confronta con l’estratto della banca.</span>
    </div>
  )
}

/** Come si dice ogni stato del mese nella griglia e nei segni, e il suo colore. */
const STATI: Record<StatoQuadratura, { testo: string; tono: 'verde' | 'rosso' | 'giallo' | null }> = {
  'non ancora finito': { testo: 'Non ancora finito', tono: null },
  'saldo da scrivere': { testo: 'Saldo da scrivere', tono: 'giallo' },
  'CSV del mese mancante': { testo: 'CSV mancante', tono: 'giallo' },
  verificato: { testo: 'Verificato', tono: 'verde' },
  'cambiato dopo la verifica': { testo: 'Cambiato dopo la verifica', tono: 'rosso' },
  'non torna': { testo: 'Non torna', tono: 'rosso' },
  'da classificare': { testo: 'Da classificare', tono: 'giallo' },
  torna: { testo: 'Torna', tono: 'verde' },
}
const SIMBOLO = { verde: '✓ ', rosso: '✕ ', giallo: '… ' }
const COLORE = { verde: 'var(--verde-testo)', rosso: 'var(--rosso-testo)', giallo: 'var(--giallo-testo)' }
/** Quanti segni stanno sulla tessera del Conto Corrente: il resto è «+ altri N». */
const SEGNI_VISTI = 3

const meseCorto = (mese: string) => new Date(`${mese}-15T12:00:00Z`).toLocaleDateString('it-IT', { month: 'short', timeZone: 'UTC' }).replace('.', '').toUpperCase()
const ultimoGiorno = (mese: string) => {
  const [a, m] = mese.split('-').map(Number)
  return `${String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, '0')}/${mese.slice(5)}`
}
const conSegno = (c: number) => (c < 0 ? `-${euro(-c)}` : euro(c))

/** I saldi della banca, le sue righe e la quadratura di ogni mese, letta una volta per mese finché non cambia niente. */
function useBanca(d: DatiSegreteria, casse: Cassa[], righe: RigaMovimento[]) {
  const conto = casse.find((c) => c.nome === NOME_CASSA_CONTO)
  const letti = useCarica(async () => {
    const [saldi, coperti] = await Promise.all([d.saldiBanca(), d.bancaCoperti()])
    return { saldi, coperti }
  }, [d])
  const oggi = oggiARoma()
  const dati = useMemo(() => {
    const saldi = letti.dato?.saldi
    if (!conto || !saldi) return null
    const banca = righeBanca(righe, letti.dato?.coperti ?? null)
    // Una ricevuta o un pagamento a mano coperto da una riga della banca si abbina a quella, come un movimento a mano.
    const conCoperti = segnaIncassiCoperti(righe, letti.dato?.coperti ?? [])
    const fatte = new Map<string, Quadratura>()
    const di = (mese: string) => {
      const q = fatte.get(mese) ?? quadratura({ mese, oggi, contoId: conto.id, casse, righe: conCoperti, banca, saldo: saldi.find((s) => s.mese === mese) ?? null, saldoPrima: saldi.find((s) => s.mese === mesePrima(mese)) ?? null })
      fatte.set(mese, q)
      return q
    }
    return { saldi, banca, di }
  }, [conto, casse, righe, letti.dato, oggi])
  const ultimi: string[] = []
  for (let m = mesePrima(oggi.slice(0, 7)); ultimi.length < 12; m = mesePrima(m)) ultimi.push(m)
  const segni = dati ? segniDelConto(ultimi.map(dati.di), dati.saldi) : []
  return { conto, letti, oggi, dati, segni }
}
type Banca = ReturnType<typeof useBanca>

function SegniDelConto({ segni }: { segni: Banca['segni'] }) {
  if (!segni.length) return null
  return (
    <div className="row" style={{ gap: 6, flexWrap: 'wrap' }} role="group" aria-label="Il conto con la banca">
      {segni.slice(0, SEGNI_VISTI).map((s) => (
        <span key={s.mese} className="sg-segno-regola" data-tono={s.tono}>{meseInLettere(s.mese).toUpperCase()}: {STATI[s.stato].testo.toUpperCase()}</span>
      ))}
      {segni.length > SEGNI_VISTI && <span className="sg-sotto">+ altri {segni.length - SEGNI_VISTI}</span>}
    </div>
  )
}

/**
 * IL CONTO CON LA BANCA: ogni mese il Conto Corrente dell'app contro il saldo dell'estratto BancoPosta, e le righe
 * che spiegano la differenza (`quadraturaBanca.ts`). La vede chi vede CONTABILITÀ: è l'amministrazione, come nel database.
 */
function ContoConLaBanca({ d, b, righe, fai, onApri, onImportazioni }: { d: DatiSegreteria; b: Banca; righe: RigaMovimento[]; fai: Fai; onApri: (id: string) => void; onImportazioni?: () => void }) {
  const { conto, letti, oggi, dati } = b
  const ultimoFinito = mesePrima(oggi.slice(0, 7))
  const [mese, setMese] = useState(ultimoFinito)
  const [anno, setAnno] = useState(Number(ultimoFinito.slice(0, 4)))
  if (letti.guaio) return <Guaio testo={letti.guaio} />
  if (!letti.dato) return <p className="sg-sotto">Sto leggendo il conto con la banca…</p>
  if (!dati || !conto) return <Guaio testo={SENZA_SALDO_BANCA} />
  // reduce e non Math.min(...): gli anni di BancoPosta sono migliaia di righe, troppi argomenti.
  const primoAnno = [...dati.saldi.map((s) => s.mese), ...dati.banca.map((x) => x.data)].reduce((min, x) => Math.min(min, Number(x.slice(0, 4))), Number(ultimoFinito.slice(0, 4)))
  // Cambiare mese o anno chiude il saldo che si sta scrivendo: prima si chiede.
  const vaiA = (f: () => void) => void lasciare().then((si) => si && f())
  const ultimoAnno = Number(oggi.slice(0, 4))
  const mesi = Array.from({ length: 12 }, (_, i) => `${anno}-${String(i + 1).padStart(2, '0')}`)
  return (
    <section aria-label="Il conto con la banca" className="sg-riquadro sg-banca">
      <div className="row" style={{ gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <span className="sg-riquadro-titolo ob">IL CONTO CON LA BANCA</span>
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          <button type="button" className="sg-btn sg-btn-linea" aria-label="L’anno prima" disabled={anno <= primoAnno} onClick={() => vaiA(() => setAnno(anno - 1))}>‹</button>
          <span className="num" style={{ fontWeight: 700, minWidth: 48, textAlign: 'center' }}>{anno}</span>
          <button type="button" className="sg-btn sg-btn-linea" aria-label="L’anno dopo" disabled={anno >= ultimoAnno} onClick={() => vaiA(() => setAnno(anno + 1))}>›</button>
        </div>
      </div>
      <span className="sg-sotto">Ogni mese il saldo del Conto Corrente qui contro il saldo finale dell’estratto BancoPosta. Scegli un mese per vedere le righe che non tornano.</span>
      <div role="group" aria-label={`I mesi del ${anno}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 8 }}>
        {mesi.map((m) => {
          const q = dati.di(m)
          const s = STATI[q.stato]
          const testo = q.stato === 'non torna' && q.differenza !== null ? soldiConSegno(q.differenza) : s.testo
          return (
            <button
              key={m}
              type="button"
              aria-pressed={m === mese}
              aria-label={`${meseInLettere(m)}: ${q.stato === 'non torna' ? `non torna di ${testo}` : s.testo}`}
              onClick={() => vaiA(() => setMese(m))}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, padding: '10px 12px', textAlign: 'left', background: m === mese ? 'var(--tinta-neutro)' : 'var(--surface)', border: `${m === mese ? 2 : 1}px solid ${m === mese ? 'var(--sec)' : 'var(--line-soft)'}`, borderRadius: 'inherit', cursor: 'pointer', font: 'inherit', color: 'inherit' }}
            >
              <span className="sg-etichetta">{meseCorto(m)}</span>
              <span className="num" style={{ fontSize: 13, fontWeight: 600, color: s.tono ? COLORE[s.tono] : 'var(--sec)' }}>{s.tono ? SIMBOLO[s.tono] : ''}{testo}</span>
            </button>
          )
        })}
      </div>
      {mese.startsWith(String(anno)) && <MeseConLaBanca key={mese} d={d} q={dati.di(mese)} saldi={dati.saldi} banca={dati.banca} righe={righe} contoId={conto.id} oggi={oggi} fai={fai} onRileggi={() => void letti.ricarica()} onApri={onApri} onImportazioni={onImportazioni} />}
    </section>
  )
}

function MeseConLaBanca({ d, q, saldi, banca, righe, contoId, oggi, fai, onRileggi, onApri, onImportazioni }: { d: DatiSegreteria; q: Quadratura; saldi: SaldoBanca[]; banca: { data: string }[]; righe: RigaMovimento[]; contoId: string; oggi: string; fai: Fai; onRileggi: () => void; onApri: (id: string) => void; onImportazioni?: () => void }) {
  const { mese, differenza } = q
  const saldo = saldi.find((s) => s.mese === mese) ?? null
  const [scrivo, setScrivo] = useState(false)
  const [vediDaClassificare, setVediDaClassificare] = useState(false)
  const nome = meseInLettere(mese)
  const bancaDelMese = banca.filter((x) => x.data.startsWith(mese)).map((x) => x.data).sort()
  const r = riepilogoDifferenza(q, saldo)
  const motivo = cosaNonVaVerifica(q)
  const futuro = mese > oggi.slice(0, 7)
  const daClassificare = righe.filter((x) => !x.annullato && x.cassaId === contoId && x.data.startsWith(mese) && x.voce === VOCE_DA_CLASSIFICARE)
  const rigaApp = (x: { riga: RigaApp; causa: string | null }) => ({ chiave: x.riga.id, data: x.riga.data, descrizione: x.riga.descrizione, importo: firmato(x.riga), nota: x.causa ?? 'nessuna riga simile in banca', azione: { testo: 'Apri ›', fai: () => onApri(x.riga.id) } })
  return (
    <div className="stack" style={{ gap: 14, borderTop: '1px solid var(--line-soft)', paddingTop: 14 }}>
      <span className="sg-riquadro-titolo ob">{nome.toUpperCase()}</span>
      <div className="sg-saldi" role="group" aria-label={`Il conto di ${nome}`}>
        <Saldo nome={`Nell’app · ${ultimoGiorno(mese)}`} icona={null} valore={soldiConSegno(q.app.saldoFinale)} sotto={[`inizio ${soldiConSegno(q.app.saldoIniziale)}`, `+ entrate ${soldi(q.app.entrate)}`, `− uscite ${soldi(q.app.uscite)}`]} />
        <Saldo nome={`In banca · ${ultimoGiorno(mese)}`} icona={null} valore={saldo ? soldiConSegno(saldo.saldoFinale) : '—'} sotto={[saldo ? `dall’estratto di ${nome}` : 'saldo da scrivere']} />
        <Saldo
          nome="Differenza"
          icona={null}
          valore={differenza === null ? '—' : differenza ? `✕ ${soldiConSegno(differenza)}` : soldiConSegno(differenza)}
          rosso={!!differenza}
          sotto={[differenza === null ? 'manca il saldo della banca' : differenza > 0 ? `nell’app ci sono ${soldi(differenza)} in più che in banca` : differenza < 0 ? `in banca ci sono ${soldi(-differenza)} in più che nell’app` : 'il conto torna con la banca']}
        />
      </div>
      {!scrivo && (
        <div>
          <Tasto disabled={futuro} onClick={() => setScrivo(true)}>{saldo ? 'Cambia il saldo dell’estratto' : 'Scrivi il saldo dell’estratto'}</Tasto>
          {futuro && <span className="sg-sotto" style={{ display: 'block', paddingTop: 6 }}>{nome} non è ancora cominciato.</span>}
        </div>
      )}
      {scrivo && <InVista><ScriviSaldoBanca d={d} mese={mese} saldo={saldo} saldi={saldi} oggi={oggi} fai={fai} onFatto={() => { setScrivo(false); onRileggi() }} onChiudi={() => void lasciare().then((si) => si && setScrivo(false))} /></InVista>}
      {q.avvisi.map((a) => (
        <div key={a.tipo} role="status" style={{ background: 'var(--tinta-giallo)', borderLeft: '4px solid var(--giallo-testo)', padding: '10px 14px', fontSize: 14 }}>{a.testo}</div>
      ))}
      {daClassificare.length > 0 && (
        <div role="status" style={{ background: 'var(--tinta-giallo)', borderLeft: '4px solid var(--giallo-testo)', padding: '10px 14px', fontSize: 14 }} className="stack">
          <span>{daClassificare.length === 1 ? 'C’è 1 riga' : `Ci sono ${daClassificare.length} righe`} «Da classificare» in {nome}: dagli una voce prima di segnare il mese verificato.</span>
          <div><button type="button" className="sg-link" onClick={() => setVediDaClassificare(!vediDaClassificare)}>{vediDaClassificare ? 'Nascondi' : `Vedi ${daClassificare.length === 1 ? 'la riga' : `le ${daClassificare.length} righe`}`}</button></div>
          {vediDaClassificare && <RigheBanca titolo="DA CLASSIFICARE" righe={daClassificare.map((x) => ({ chiave: x.id, data: x.data, descrizione: x.descrizione, importo: x.tipo === 'uscita' ? -x.importo : x.importo, nota: null, azione: { testo: 'Apri ›', fai: () => onApri(x.id) } }))} />}
        </div>
      )}
      {bancaDelMese.length > 0 ? (
        <span className="sg-sotto">CSV della banca importato: {bancaDelMese.length === 1 ? '1 riga' : `${bancaDelMese.length} righe`} dal {dataRicevuta(bancaDelMese[0])} al {dataRicevuta(bancaDelMese[bancaDelMese.length - 1])} ✓</span>
      ) : (
        !futuro && q.stato !== 'non ancora finito' && (
          <div className="row" style={{ gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14 }}>Mancano le righe della banca di {nome}: scarica la «Lista movimenti» del mese da BancoPosta e importala.</span>
            {onImportazioni && <Tasto onClick={onImportazioni}>Importa</Tasto>}
          </div>
        )
      )}
      {r && differenza !== 0 && (
        <div className="stack" style={{ gap: 4 }} aria-label="Da dove viene la differenza">
          <span className="sg-etichetta">DA DOVE VIENE LA DIFFERENZA</span>
          {([
            ['Righe nell’app che in banca non ci sono', r.soloApp],
            ['Righe in banca che nell’app non ci sono', r.soloBanca],
            ['Saldo iniziale diverso', r.inizioDiverso],
            ['Righe a cavallo con l’altro mese', r.altroMese],
            ['Non spiegato dalle righe', r.nonSpiegato],
          ] as const).filter(([, v]) => v !== 0).map(([testo, v]) => (
            <div key={testo} className="row" style={{ gap: 12, justifyContent: 'space-between', fontSize: 14, maxWidth: 520 }}>
              <span>{testo}</span>
              <span className="num">{v > 0 ? '+ ' : ''}{soldiConSegno(v)}</span>
            </div>
          ))}
        </div>
      )}
      {q.soloApp && q.soloApp.length > 0 && <RigheBanca titolo={`NELL’APP, NON IN BANCA · ${q.soloApp.length}`} righe={q.soloApp.map(rigaApp)} />}
      {q.soloBanca && q.soloBanca.length > 0 && (
        <RigheBanca
          titolo={`IN BANCA, NON NELL’APP · ${q.soloBanca.length}`}
          righe={q.soloBanca.map((x) => ({ chiave: x.riga.chiave, data: x.riga.data, descrizione: x.riga.descrizione, importo: firmato(x.riga), nota: x.causa ?? 'nessuna riga simile nell’app', azione: onImportazioni ? { testo: 'Registra ›', fai: onImportazioni } : null }))}
        />
      )}
      {q.dataDiversa && q.dataDiversa.length > 0 && (
        <RigheBanca
          titolo={`CON LA DATA DIVERSA · ${q.dataDiversa.length} · NON MANCANO`}
          righe={q.dataDiversa.map((c) => ({ chiave: c.app.id, data: c.app.data, descrizione: c.app.descrizione, importo: firmato(c.app), nota: `in banca il ${dataRicevuta(c.banca.data)}`, azione: { testo: 'Apri ›', fai: () => onApri(c.app.id) } }))}
        />
      )}
      {q.abbinate && q.abbinate.length > 0 && (
        <RigheBanca
          titolo={`ABBINATE · ${q.abbinate.length === 1 ? '1 RIGA' : `${q.abbinate.length} RIGHE`}`}
          sotto="Le righe che ci sono nell’app e in banca, con lo stesso importo entro due giorni: vanno bene così."
          chiusa
          righe={q.abbinate.map((c) => ({ chiave: c.app.id, data: c.app.data, descrizione: c.app.descrizione, importo: firmato(c.app), nota: null, azione: { testo: 'Apri ›', fai: () => onApri(c.app.id) } }))}
        />
      )}
      {saldo?.verificatoIl ? (
        <span className="sg-sotto" style={{ color: q.stato === 'verificato' ? 'var(--verde-testo)' : 'var(--rosso-testo)' }}>
          {q.stato === 'verificato' ? '✓ Verificato' : '✕ Verificato, ma poi è cambiata una riga del mese: ricontrolla e segnalo di nuovo'} · {saldo.verificatoDa ?? '—'}, {dataRicevuta(saldo.verificatoIl.slice(0, 10))}
        </span>
      ) : null}
      {q.stato !== 'verificato' && q.stato !== 'non ancora finito' && (
        <div>
          <Tasto tono="pieno" disabled={!!motivo} onClick={() => void fai(() => d.verificaMeseBanca(q, improntaMese(righe, contoId, mese)), `${nome} è segnato come verificato`, onRileggi)}>
            Segna {nome} come verificato
          </Tasto>
          <span className="sg-sotto" style={{ display: 'block', paddingTop: 6 }}>{motivo ?? 'Resta scritto chi l’ha verificato e quando. Se poi cambia una riga del mese, qui lo vedi.'}</span>
        </div>
      )}
    </div>
  )
}

type RigaDaMostrare = { chiave: string; data: string; descrizione: string; importo: number; nota: string | null; azione: { testo: string; fai: () => void } | null }

/** Una lista di righe del mese: data, descrizione, importo col segno, cosa può essere e cosa farne. Lunga si apre a richiesta. */
function RigheBanca({ titolo, sotto, righe, chiusa }: { titolo: string; sotto?: string; righe: RigaDaMostrare[]; chiusa?: boolean }) {
  const [aperta, setAperta] = useState(!chiusa)
  const [viste, setViste] = useState(RIGHE_VISTE * 4)
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="row" style={{ gap: 12, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <span className="sg-etichetta">{titolo}</span>
        {chiusa && <button type="button" className="sg-link" aria-expanded={aperta} onClick={() => setAperta(!aperta)}>{aperta ? 'Nascondi' : 'Mostra'}</button>}
      </div>
      {sotto && <span className="sg-sotto">{sotto}</span>}
      {aperta && (
        <>
          <ul className="stack" style={{ gap: 0, listStyle: 'none', margin: 0, padding: 0 }}>
            {righe.slice(0, viste).map((x) => (
              <li key={x.chiave} className="row" style={{ gap: 12, columnGap: 16, alignItems: 'baseline', flexWrap: 'wrap', padding: '8px 0', borderBottom: '1px solid var(--line-soft)', fontSize: 14 }}>
                <span className="num" style={{ minWidth: 84 }}>{dataRicevuta(x.data)}</span>
                <span style={{ flex: '1 1 220px', minWidth: 0, overflowWrap: 'anywhere' }}>{x.descrizione}</span>
                <span className="num" style={{ fontWeight: 600, whiteSpace: 'nowrap', color: x.importo < 0 ? 'var(--rosso-testo)' : undefined }}>{x.importo > 0 ? '+ ' : ''}{soldiConSegno(x.importo)}</span>
                {x.nota && <span className="sg-segno-regola" data-tono="giallo" style={{ whiteSpace: 'normal' }}>{x.nota}</span>}
                {x.azione && <button type="button" className="sg-link" onClick={x.azione.fai}>{x.azione.testo}</button>}
              </li>
            ))}
          </ul>
          {righe.length > viste && <div><button type="button" className="sg-link" onClick={() => setViste(righe.length)}>… altre {righe.length - viste}</button></div>}
        </>
      )}
    </div>
  )
}

/** I quattro numeri del riepilogo dell'estratto, scritti a mano: il database rifiuta quelli che non tornano fra loro. */
function ScriviSaldoBanca({ d, mese, saldo, saldi, oggi, fai, onFatto, onChiudi }: { d: DatiSegreteria; mese: string; saldo: SaldoBanca | null; saldi: SaldoBanca[]; oggi: string; fai: Fai; onFatto: () => void; onChiudi: () => void }) {
  const proposto = saldo ? null : saldoInizialeProposto(saldi, mese)
  const prima = {
    iniziale: saldo ? conSegno(saldo.saldoIniziale) : proposto !== null ? conSegno(proposto) : '',
    finale: saldo ? conSegno(saldo.saldoFinale) : '',
    entrate: saldo ? euro(saldo.entrate) : '',
    uscite: saldo ? euro(saldo.uscite) : '',
  }
  const [t, setT] = useState(prima)
  const nome = meseInLettere(mese)
  useBozza(JSON.stringify(t) !== JSON.stringify(prima), `Il saldo dell’estratto di ${nome}`)
  const { saldo: s, errore: guaio, campi } = leggiSaldoBanca(t, mese, oggi)
  const vuoto = Object.values(t).some((x) => !x.trim())
  // Sapendo quale campo sbaglia, l'errore sta sotto quel campo; se no in un riquadro sotto i quattro.
  const sulCampo = (k: CampoSaldoBanca) => (guaio && campi.includes(k) ? { testo: guaio, guaio: true } : undefined)
  const campo = (k: CampoSaldoBanca, etichetta: string, nota?: string) => (
    <Campo id={`banca-${k}`} etichetta={etichetta} nota={sulCampo(k)} manca={!!sulCampo(k)}>
      <input id={`banca-${k}`} className="sg-campo" inputMode="decimal" value={t[k]} onChange={(e) => setT({ ...t, [k]: e.target.value })} aria-invalid={(!!guaio && (campi.length ? campi.includes(k) : !!t[k].trim())) || undefined} aria-describedby={sulCampo(k) ? `banca-${k}-nota` : undefined} />
      {nota && !sulCampo(k) && <span className="sg-sotto">{nota}</span>}
    </Campo>
  )
  return (
    <section aria-label={`Il saldo dell’estratto di ${nome}`} className="sg-riquadro">
      <span className="sg-riquadro-titolo ob">ESTRATTO DI {nome.toUpperCase()}</span>
      <span className="sg-sotto">Copia i quattro numeri dal riepilogo dell’estratto BancoPosta di {nome}.</span>
      <div className="sg-due sg-scheda-campi">
        {campo('iniziale', 'SALDO INIZIALE', proposto !== null ? `dal finale di ${meseInLettere(mesePrima(mese))}` : undefined)}
        {campo('finale', 'SALDO FINALE')}
        {campo('entrate', 'ENTRATE')}
        {campo('uscite', 'USCITE')}
      </div>
      {guaio && !campi.length && (
        <div role="alert" className="stack" style={{ gap: 4, background: 'var(--tinta-rosso)', borderLeft: '4px solid var(--rosso-testo)', padding: '10px 14px', fontSize: 14 }}>
          <strong>Il saldo non si può salvare così</strong>
          {guaio}
        </div>
      )}
      {saldo?.verificatoIl && <span className="sg-sotto">Salvando, {nome} torna da verificare.</span>}
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
        <Tasto onClick={onChiudi}>Annulla</Tasto>
        <Tasto tono="pieno" disabled={vuoto || !!guaio || !s} onClick={() => s && void fai(() => d.scriviSaldoBanca(s), 'Saldo dell’estratto salvato', onFatto)}>Salva il saldo</Tasto>
      </div>
    </section>
  )
}

/** Perché per ora non c'è niente da chiudere: manca il giorno di partenza, o è già chiusa fino a oggi. */
const motivoNonSiChiude = (cassa: Cassa, ultima: ChiusuraCassa | undefined): string | undefined => {
  if (!cassa.dal) return 'Prima imposta il saldo iniziale e il giorno di partenza, qui sotto.'
  if (ultima && ultima.data >= oggiARoma()) return 'Già chiusa fino a oggi.'
  return undefined
}

/** Chiudere la Cassa Contanti fino a un giorno: l'app dice quanto c'è «secondo i conti», si scrive quanto si è contato. */
function ChiudiCassa({ d, cassa, casse, chiusure, righe, fai, onFatto, onRileggi, onChiudi }: { d: DatiSegreteria; cassa: Cassa; casse: Cassa[]; chiusure: ChiusuraCassa[]; righe: RigaMovimento[]; fai: Fai; onFatto: () => void; onRileggi: () => void; onChiudi: () => void }) {
  const oggi = oggiARoma()
  const ultima = ultimaChiusura(chiusure, cassa.id)
  const dal = dalDellaChiusura(cassa, ultima)
  const [data, setData] = useState(oggi)
  const [contati, setContati] = useState('')
  const [nota, setNota] = useState('')
  const [tutte, setTutte] = useState(false)
  useBozza(contati !== '' || nota !== '', 'La chiusura di cassa')
  // Alla cieca: il previsto e la differenza compaiono solo dopo aver scritto quanto si è contato.
  const previsto = previstoCassa(casse, righe, cassa.id, data)
  const dentro = righeDelPeriodo(righe, { dal, data }, cassa.id)
  const cent = centesimi(contati)
  const visibile = chiusuraVisibile(contati, previsto)
  const differenza = visibile?.differenza ?? null
  const guaio = cosaNonVaImporto(contati, '1.235,00') ?? (cent === null ? null : cosaNonVaChiusura({ cassaId: cassa.id, data, contato: cent, nota }, casse, chiusure, oggi))
  const manca = cent === null || !!guaio
  const chiudi = async () => {
    if (cent === null || differenza === null) return
    // Si chiede sempre conferma: una chiusura si annulla, ma chi la fa per errore non deve doverla cercare.
    const sopra = serveConfermaDifferenza(differenza)
    const domanda = sopra
      ? `Differenza di ${differenzaInParole(differenza)}, sopra i ${soldi(SOGLIA_DIFFERENZA)}. ${nota.trim() ? '' : 'Scrivi nella nota perché. '}Chiudo la cassa fino al ${dataRicevuta(data)}, contati ${soldi(cent)}?`
      : `Chiudo la cassa fino al ${dataRicevuta(data)}: contati ${soldi(cent)}, ${differenza === 0 ? 'i conti tornano' : differenzaInParole(differenza)}?`
    if (!(await chiedi(domanda, 'Sì, chiudi la cassa', { no: 'No, controllo ancora' }))) return
    // Se la risposta si perde ma la chiusura è stata scritta, rileggere l'elenco la mostra: il riprova non sembra un errore a vuoto.
    void fai(() => d.chiudiCassa({ cassaId: cassa.id, data, contato: cent, nota: nota.trim() || undefined }), 'Cassa chiusa', onFatto).then((fatto) => !fatto && onRileggi())
  }
  return (
    <section aria-label="Chiusura di cassa" className="sg-riquadro">
      <span className="sg-etichetta">CHIUSURA DI CASSA</span>
      <span className="sg-riquadro-titolo ob">CASSA CONTANTI</span>
      <div className="sg-due sg-scheda-campi">
        <div className="stack" style={{ gap: 6 }}>
          <Campo id="ch-data" etichetta="FINO AL">
            <input id="ch-data" className="sg-campo" type="date" value={data} min={dal} max={oggi} onChange={(e) => setData(e.target.value)} />
          </Campo>
          <span className="sg-sotto">{ultima ? `Da ${dataRicevuta(dal)}, dopo l’ultima chiusura.` : `Dall’inizio della cassa, il ${dataRicevuta(dal)}.`} Il giorno scelto è compreso.</span>
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <Campo id="ch-contati" etichetta="CONTANTI CONTATI" manca={contati === ''}>
            <input id="ch-contati" className="sg-campo" inputMode="decimal" style={{ fontSize: 28, fontWeight: 700 }} value={contati} onChange={(e) => setContati(e.target.value)} aria-invalid={(contati !== '' && cent === null) || undefined} />
          </Campo>
          <span className="sg-sotto">Un solo totale, con i centesimi. Conta tutto quello che c’è nella cassa.</span>
        </div>
      </div>
      {visibile && (
        <>
          <div className="sg-due sg-scheda-campi">
            <div className="stack" style={{ gap: 4 }}>
              <span className="sg-etichetta">IN CASSA SECONDO I CONTI</span>
              <span className="num" style={{ fontSize: 40, fontWeight: 700 }}>{soldiConSegno(visibile.previsto)}</span>
              {visibile.previsto < 0 && <span className="sg-sotto" style={{ color: 'var(--rosso-testo)' }}>Meno di zero: controlla prima i movimenti.</span>}
            </div>
            <div className="stack" style={{ gap: 4 }}>
              <span className="sg-etichetta">DIFFERENZA</span>
              <span className="num" style={{ fontSize: 28, fontWeight: 700, color: visibile.differenza === 0 ? 'var(--verde-testo)' : 'var(--rosso-testo)' }}>{visibile.differenza === 0 ? 'Tornano' : `${visibile.differenza < 0 ? '− ' : '+ '}${soldi(Math.abs(visibile.differenza))} · ${visibile.differenza < 0 ? 'in meno' : 'in più'}`}</span>
            </div>
          </div>
            <div className="stack" style={{ gap: 0 }}>
              <span className="sg-etichetta">COSA C’È DENTRO · {dentro.length} {dentro.length === 1 ? 'MOVIMENTO' : 'MOVIMENTI'} IN CONTANTI</span>
              {dentro.length === 0 && <span className="sg-sotto" style={{ paddingTop: 6 }}>Nessun movimento in contanti nel periodo{ultima ? ': il previsto è quello della chiusura di prima' : ''}.</span>}
              {(tutte ? dentro : dentro.slice(-RIGHE_VISTE)).map((r) => {
                const c = importoPerCassa(r, cassa.id)
                return (
                  <div key={r.id} className="row" style={{ gap: 14, padding: '8px 0', borderBottom: '1px solid var(--line-soft)', alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, color: 'var(--sec)', minWidth: 80, flexShrink: 0 }}>{dataRicevuta(r.data)}</span>
                    <span style={{ fontSize: 15, flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{descrizioneRiga(r)}</span>
                    <span className="num" style={{ fontSize: 16, fontWeight: 700, color: c > 0 ? 'var(--verde-testo)' : undefined }}>{c < 0 ? '− ' : '+ '}{soldi(Math.abs(c))}</span>
                  </div>
                )
              })}
              {dentro.length > RIGHE_VISTE && (
                <button type="button" className="sg-link" style={{ fontSize: 15, minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }} onClick={() => setTutte(!tutte)}>
                  {tutte ? 'Mostra solo gli ultimi' : `${dentro.length - RIGHE_VISTE === 1 ? 'Un altro movimento' : `Altri ${dentro.length - RIGHE_VISTE} movimenti`} · Mostra tutti`}
                </button>
              )}
            </div>
        </>
      )}
      <Campo id="ch-nota" etichetta="NOTA · FACOLTATIVA" largo>
        <textarea id="ch-nota" className="sg-campo" rows={2} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} />
      </Campo>
      <span className="sg-sotto">
        Se i conti non tornano, la differenza si scrive da sola nei conti come «Differenza di cassa» del {dataRicevuta(data)}, e a fine giorno «in cassa» è quanto hai contato. Fino a quel giorno non si registrano né si annullano più movimenti: per correggere si scrive un movimento con una data dopo la chiusura e una voce di rettifica (da domani, se chiudi oggi).
      </span>
      {guaio && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>{guaio}</span>}
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="sg-btn sg-btn-pieno" disabled={manca} onClick={() => void chiudi()}>
          Chiudi la cassa
        </button>
        <button type="button" className="sg-btn sg-btn-linea" onClick={onChiudi}>
          No, torna indietro
        </button>
      </div>
    </section>
  )
}

/** Le chiusure della Cassa Contanti, dalla più recente: chi, quando, la differenza, il foglio PDF e (solo l'ultima) l'annullo. */
function ElencoChiusure({ d, cassa, casse, chiusure, righe, fai, onCambiato }: { d: DatiSegreteria; cassa: Cassa; casse: Cassa[]; chiusure: ChiusuraCassa[]; righe: RigaMovimento[]; fai: Fai; onCambiato: () => void }) {
  const dellaCassa = chiusure.filter((k) => k.cassaId === cassa.id).sort((x, y) => y.data.localeCompare(x.data) || y.chiusaIl.localeCompare(x.chiusaIl))
  const foglio = async (k: ChiusuraCassa, carta?: Uint8Array) => {
    const ente = await d.enteRicevute()
    const { scaricaChiusuraCassa } = await import('../../lib/chiusuraCassaPdf')
    await scaricaChiusuraCassa({ ente, cassa: cassa.nome, chiusura: k, righe, nonPiuInRegola: chiusuraNonPiuInRegola(k, casse, righe), carta }, `chiusura-cassa-${k.data}.pdf`)
  }
  const annulla = async (k: ChiusuraCassa) => {
    const domanda = `Annullare la chiusura del ${dataRicevuta(k.data)}? Si toglie anche la sua «Differenza di cassa» e i giorni tornano aperti. Il foglio PDF già stampato non vale più.`
    if (!(await chiedi(domanda, 'Sì, annulla la chiusura', { no: 'No, lasciala', pericolo: true }))) return
    void fai(() => d.annullaChiusuraCassa(k.id), 'Chiusura annullata', onCambiato).then((fatto) => !fatto && onCambiato())
  }
  return (
    <section aria-label="Le chiusure" className="sg-riquadro">
      <span className="sg-etichetta">LE CHIUSURE</span>
      {dellaCassa.map((k) => (
        <div key={k.id} className="row" style={{ gap: 14, padding: '10px 0', borderBottom: '1px solid var(--line-soft)', alignItems: 'center', flexWrap: 'wrap', color: k.annullataIl ? 'var(--dim)' : undefined }}>
          <span style={{ fontSize: 15, fontWeight: 600, minWidth: 190, whiteSpace: 'nowrap' }}>
            {dataRicevuta(k.dal)} → {dataRicevuta(k.data)}
            {k.annullataIl && <span style={{ marginLeft: 8 }}><SegnoStato tono="rosso" parola="Annullata" /></span>}
          </span>
          <span style={{ fontSize: 14, color: 'var(--sec)', flex: 1, minWidth: 220 }}>
            Contati {soldi(k.contato)} · {differenzaInParole(k.differenza)} · {k.chiusaDa ?? '—'}, {dataRicevuta(giornoRoma(k.chiusaIl))}
            {k.annullataIl && ` · annullata${k.annullataDa ? ` da ${k.annullataDa}` : ''}`}
            {k.nota && <span style={{ display: 'block', paddingTop: 2 }}>Nota: {k.nota}</span>}
          </span>
          <button type="button" className="sg-btn sg-btn-linea" onClick={() => void fai(() => suCarta(fai, (c) => foglio(k, c)), 'Foglio PDF scaricato')}>
            PDF
          </button>
          {cosaNonVaAnnulloChiusura(k.id, chiusure) === null && (
            <Tasto tono="rosso" onClick={() => void annulla(k)}>
              Annulla
            </Tasto>
          )}
        </div>
      ))}
      <span className="sg-sotto">Si annulla solo l’ultima chiusura. Una chiusura non si cambia: si annulla e si rifà.</span>
    </section>
  )
}

function SaldoCassa({ d, cassa, conto, righe, chiusura, fai, onCambiato, onChiudi, nonSiChiude, segni }: { d: DatiSegreteria; cassa: Cassa; righe: RigaMovimento[]; chiusura?: ChiusuraCassa; conto?: { entrate: number; uscite: number; residuo: number }; fai: Fai; onCambiato: () => void; onChiudi?: () => void; nonSiChiude?: string; segni?: ReactNode }) {
  const [saldo, setSaldo] = useState(euro(cassa.saldoIniziale))
  const [dal, setDal] = useState(cassa.dal ?? '')
  const cent = centesimi(saldo)
  useBozza(saldoCambiato(saldo, cassa.saldoIniziale) || dal !== (cassa.dal ?? ''), `Il saldo di ${cassa.nome}`)
  const guaio = cosaNonVaSaldoTesto(saldo, dal || null, { oggi: oggiARoma(), primoMovimento: primoMovimentoManuale(righe, cassa.id), chiusa: !!chiusura })
  return (
    <section aria-label={cassa.nome} className="sg-riquadro" style={{ flex: '1 1 340px', maxWidth: 520 }}>
      <span className="sg-etichetta">CASSA</span>
      <span className="sg-riquadro-titolo ob">{cassa.nome.toUpperCase()}</span>
      <div className="row" style={{ gap: 8, columnGap: 24, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <span className="sg-etichetta">{cassa.nome === NOME_CASSA_CONTANTI ? 'IN CASSA SECONDO I CONTI' : 'SUL CONTO'}</span>
        <span className="num" style={{ fontSize: 40, fontWeight: 700, whiteSpace: 'nowrap' }}>{soldiConSegno(conto?.residuo ?? 0)}</span>
      </div>
      <span className="sg-sotto">entrate {soldi(conto?.entrate ?? 0)} · uscite {soldi(conto?.uscite ?? 0)}</span>
      {segni}
      {chiusura && <span className="sg-sotto">Ultima chiusura: {dataRicevuta(chiusura.data)} · {chiusura.chiusaDa ?? '—'}</span>}
      {onChiudi && (
        <div>
          <button type="button" className="sg-btn sg-btn-pieno" disabled={!!nonSiChiude} onClick={onChiudi}>
            Chiudi la cassa
          </button>
          {nonSiChiude && <span className="sg-sotto" style={{ display: 'block', paddingTop: 6 }}>{nonSiChiude}</span>}
        </div>
      )}
      <div className="sg-due sg-scheda-campi">
        <Campo id={`saldo-${cassa.id}`} etichetta="SALDO INIZIALE">
          <input id={`saldo-${cassa.id}`} className="sg-campo" inputMode="decimal" value={saldo} onChange={(e) => setSaldo(e.target.value)} aria-invalid={(!!guaio && !chiusura) || undefined} disabled={!!chiusura} />
        </Campo>
        <Campo id={`dal-${cassa.id}`} etichetta="DAL">
          <input id={`dal-${cassa.id}`} className="sg-campo" type="date" value={dal} disabled={!!chiusura} onChange={(e) => setDal(e.target.value)} />
        </Campo>
      </div>
      <span className="sg-sotto">Da questa data si contano i movimenti e gli incassi: quelli più vecchi non entrano nei conti, e un movimento più vecchio non si registra. Quanto c’è = saldo iniziale + entrate − uscite.</span>
      {guaio && !chiusura && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>{guaio}</span>}
      {chiusura && <span className="sg-sotto">La cassa ha una chiusura: per cambiare il saldo iniziale annullala prima.</span>}
      <div>
        <Tasto disabled={!!guaio || cent === null || !!chiusura} onClick={() => cent !== null && void fai(() => d.salvaSaldoCassa(cassa.id, cent, dal || undefined), 'Saldo iniziale salvato', onCambiato)}>
          Salva il saldo iniziale
        </Tasto>
      </div>
    </section>
  )
}
