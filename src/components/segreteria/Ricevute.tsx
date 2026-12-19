import { accesi } from '../../lib/metodiPagamento'
import { cosaNonVaMetodo, cosaNonVaSatispay, cosaNonVaSatispayAMano, fraseDalModulo, metodiRicevuta, metodoDi, satispayDaUsare, soldi } from '../../lib/satispay'
import { cartaSePuoi } from '../../lib/cartaPdf'
import { pagatoNellaStagione, primeRighe, righeDaAssegnare, storicoPagamenti, type RigaBonifico, type RigaDaAssegnare } from '../../lib/schedeIscritto'
import { StoricoPersona } from './CollegaPersona'
import { listinoUsabile, type CorsoRef } from '../../lib/listino'
import { useEffect, useRef, useState } from 'react'
import type { DatiSegreteria, PersonaSeg } from '../../lib/segreteria'
import { pagamentoDi } from '../../lib/segreteria'
import { avvisoCassaChiusa, contantiInGiornoChiuso, oggiARoma } from '../../lib/contabilita'
import { cosaNonVaDaPagamento, cosaNonVaDiretto, datiDaPagamento, statoDiretto, domandaAnnullaPagamento, domandaAnnullaRicevuta, importoNonVa, METODI_A_MANO, righeDaRicevute, righeDirette, notaRicevutaDaPagamento, riepilogoPagamentoDiretto, tastoRicevutaDaPagamento, voceDaPagamento, vociSuggerite, type DatiPagamentoDiretto, type PagamentoDiretto, type RigaPagamento } from '../../lib/pagamenti'
import {
  centesimi,
  conti,
  cosaNonVa,
  avvisoDoppione,
  eVoceAnnuale,
  rateAnnuale,
  enteCambiato,
  euro,
  METODI,
  nomeFileRicevuta,
  mancanoDatiSocio,
  domandaRicevuta,
  motivoBlocca,
  ricevutaPer,
  QUOTA,
  quoteDi,
  vociDelCorso,
  vociInDueGruppi,
  type DatiRicevuta,
  type EnteRicevuta,
  type IntestatarioRicevuta,
  type Ricevuta,
  type VoceRicevuta,
  dataRicevuta,
} from '../../lib/ricevute'
import { abbonamentiDalleRicevute, descrizioneScontata, doveVaLoSconto, importoSconto, scontoDellaVoce, SCONTO_FAMIGLIA, type Abbonamento } from '../../lib/nucleo'
import { chiaveGiorno } from '../../lib/sala'
import { bonificiDaAssegnare, bonificiLiberi, bonificiPerRicevuta, conGenitori, cosaNonVaRicevutaDaMovimento, euroAssegna, movimentoDaClassificareAbbinabile, voceDaRicevuta, vociDaMovimento } from '../../lib/assegna'
import { vociCorsiDi } from '../../lib/corsiDaPagare'
import { nuovoId } from '../../lib/prove'
import { avvisoDopoRicevuta, avvisoManda, confermaEmail, daMandare, domandaManda, genitoreDellaMail, restaDopoManda, restaDopoRicevuta, siRiprova, statoPosta, ultimaMandata } from '../../lib/ricevuteEmail'
import { chiedi, chiediSpunta, Campo, dataLunga, Guaio, Riga, suCarta, useAvviso, useBozza, useCarica, Tasto } from './comune'

type Fai = ReturnType<typeof useAvviso>['fai']
type Avvisa = ReturnType<typeof useAvviso>['avvisa']

/**
 * MANDA PER EMAIL, dallo storico o dall'avviso dopo FAI LA RICEVUTA: prima la domanda con l'indirizzo, che è quello
 * della scheda, lo stesso che sceglie il database (se è sbagliato si risponde no e si corregge in PERSONA); poi com'è
 * andata, il guaio in rosso perché qui la mail era tutto. `giaMandata`: l'ultima volta che è partita.
 */
const chiediEManda = async (d: DatiSegreteria, r: Ricevuta, email: string | null | undefined, giaMandata: string | null, fai: Fai, avvisa: Avvisa, poi?: () => unknown) => {
  const a = email?.trim()
  if (!a) return
  const q = domandaManda(r, a, genitoreDellaMail(r), giaMandata)
  if (!(await chiedi(`${q.domanda} ${q.resto}`, q.si))) return
  void fai(
    async () => {
      const e = await d.mandaRicevuta(r.id)
      avvisa(avvisoManda(r, e), restaDopoManda(e))
    },
    undefined,
    poi,
  )
}

/** Il PDF si fa solo quando serve: pdf-lib pesa, e l'elenco non ne ha bisogno. */
export const scarica = async (r: Ricevuta, carta?: Uint8Array) => (await import('../../lib/ricevutaPdf')).scaricaRicevuta(r, nomeFileRicevuta(r), carta)

/**
 * Lo storico dei pagamenti di un iscritto, nella sua scheda: ogni ricevuta con
 * i suoi pagamenti sotto, poi quelli registrati a mano senza ricevuta. Le
 * ricevute si riscaricano e si annullano da qui, e da qui si fa la ricevuta
 * nuova o si registra un pagamento fatto a mano.
 */
export function StoricoIscritto({
  d,
  p,
  corsi,
  fai,
  avvisa,
  onCambiato,
  contabilita,
  riprendi,
  onRicevuta,
  onMovimento,
  onNuova,
}: {
  d: DatiSegreteria
  p: PersonaSeg
  corsi: string[]
  fai: Fai
  avvisa: Avvisa
  onCambiato: () => void
  /** Chi vede CONTABILITÀ: la conferma dice dove entra l'incasso. */
  contabilita?: boolean
  /** Un pagamento a mano tornato dalla ricevuta non fatta: il modulo si riapre con quei dati. */
  riprendi?: DatiPagamentoDiretto
  /** Il pagamento a mano diventa una ricevuta: la apre la scheda, già compilata. */
  onRicevuta?: (dati: DatiPagamentoDiretto) => void
  /** Un pagamento assegnato da un bonifico: la ricevuta si fa dal movimento, in CONTABILITÀ. */
  onMovimento?: (movimentoId: string) => void
  /** «+ Fai la ricevuta»: la apre la scheda. */
  onNuova?: () => void
}) {
  const ricevute = useCarica(() => d.ricevute(p.id), [d, p.id])
  // La mail delle ricevute: se non si legge, lo storico non ne dice niente, come senza 76-ricevute-email.sql.
  const posta = useCarica(() => Promise.all([d.inviiRicevute(p.id), d.ricevuteEmailDal()]), [d, p.id])
  const [invii, dal] = posta.dato ?? [[], null]
  // Senza 54-pagamenti-diretti.sql le ricevute si vedono lo stesso: il guaio si dice, ma non ferma lo storico.
  const diretti = useCarica(() => d.pagamentiDiretti(p.id), [d, p.id])
  const [registrando, setRegistrando] = useState(!!riprendi)
  const [tutte, setTutte] = useState(false)
  // Aperto il modulo, si porta in vista: sul telefono sta sotto lo schermo.
  const modulo = useRef<HTMLDivElement>(null)
  // Anche quando arriva lo storico: riaperto tornando dalla ricevuta, il modulo scende sotto le ricevute appena lette.
  const letto = ricevute.dato !== undefined && diretti.dato !== undefined
  useEffect(() => {
    if (registrando) modulo.current?.scrollIntoView({ block: 'center' })
  }, [registrando, letto])
  // Annullata una ricevuta con la quota che nessun'altra copre: la quota torna da pagare, o era pagata fuori dall'app?
  const [scoperta, setScoperta] = useState<{ numero: string; al?: string } | null>(null)
  const annulla = async (r: Ricevuta) => {
    const avviso = avvisoCassaChiusa(r.voci.flatMap((v) => v.pagamenti), await d.contantiChiusiFino().catch(() => null))
    if (!(await chiedi(`${domandaAnnullaRicevuta(r, diretti.dato ?? [])}${avviso ? ` ${avviso}` : ''}`, 'Sì, annulla la ricevuta', { no: 'No, lasciala', pericolo: true }))) return
    const oggi = chiaveGiorno(new Date())
    const altre = (ricevute.dato ?? []).filter((x) => x.id !== r.id)
    const quota = quoteDi([r]).find((q) => (!q.dal || q.dal <= oggi) && (!q.al || q.al >= oggi))
    const dopo = pagamentoDi({ pagamento: p.pagamento, quote: quoteDi(altre) }, oggi)
    void fai(() => d.annullaRicevuta(r.id), 'Ricevuta annullata', async () => {
      // Un pagamento a mano diventato questa ricevuta torna SENZA RICEVUTA: si rilegge anche lui.
      await Promise.all([ricevute.ricarica(), diretti.ricarica()])
      onCambiato()
      if (quota && dopo.come !== 'pagato') setScoperta({ numero: `${r.numero}/${r.anno}`, al: quota.al })
    })
  }
  const annullaPagamento = async (x: PagamentoDiretto) => {
    const avviso = avvisoCassaChiusa([x], await d.contantiChiusiFino().catch(() => null))
    if (!(await chiedi(`${domandaAnnullaPagamento(x)}${avviso ? ` ${avviso}` : ''}`, 'Sì, annulla il pagamento', { no: 'No, lascialo', pericolo: true }))) return
    void fai(() => d.annullaPagamentoDiretto(x.id), 'Pagamento annullato', () => diretti.ricarica())
  }

  const oggi = chiaveGiorno(new Date())
  // I movimenti di CONTABILITÀ a suo nome: danno data e ordinante ai bonifici, e dicono quali sono ancora da assegnare.
  const st = useCarica(() => d.storicoPersona(p.id), [d, p.id])
  const storico = st.dato ?? []
  // Pagamenti e ricevute di tutti (un bonifico si divide anche sui fratelli) si leggono solo se c'è un bonifico che può
  // averne bisogno: le schede senza bonifici non pagano la lettura.
  const candidati = bonificiDaAssegnare(storico, [], [], oggi).map((b) => b.movimentoId).join()
  const contiTutti = useCarica(() => (candidati ? Promise.all([d.pagamentiDiretti(), d.ricevute()]) : Promise.resolve(null)), [d, candidati])
  const bonificiAperti = contiTutti.dato ? bonificiDaAssegnare(storico, contiTutti.dato[0], contiTutti.dato[1], oggi) : []
  const daAssegnare = righeDaAssegnare(bonificiAperti, storico)
  const tutteRicevute = ricevute.dato ?? []
  const aMano = diretti.dato ?? []
  const elenco = primeRighe(storicoPagamenti(tutteRicevute, aMano, storico), tutte)
  const vuoto = ricevute.dato !== null && tutteRicevute.length === 0 && aMano.length === 0 && daAssegnare.length === 0

  return (
    <div className="stack" style={{ gap: 8 }}>
      <Riga titolo="PAGAMENTI">
        {!registrando && (
          <button type="button" className="num sg-chip" onClick={() => setRegistrando(true)}>
            + Aggiungi incasso
          </button>
        )}
        {onNuova && (
          <button type="button" className="num sg-chip sg-chip-pieno" data-primo onClick={onNuova}>
            + Fai la ricevuta
          </button>
        )}
      </Riga>
      {registrando && (
        <div ref={modulo}>
        <RegistraPagamento
          d={d}
          p={p}
          corsi={corsi}
          fai={fai}
          iniziale={riprendi}
          contabilita={contabilita}
          // Con un Satispay arrivato la ricevuta va fatta con quei soldi (`cosaNonVaMetodo`): un altro pagamento resta senza.
          onRicevuta={p.satispay ? undefined : onRicevuta}
          onFatto={() => {
            setRegistrando(false)
            void diretti.ricarica()
          }}
          onChiudi={() => setRegistrando(false)}
        />
        </div>
      )}
      {ricevute.guaio && <Guaio testo={ricevute.guaio} />}
      {diretti.guaio && <Guaio testo={diretti.guaio} />}
      {st.guaio && <span className="sg-sotto" role="status">I movimenti di contabilità a suo nome non si leggono: {st.guaio}</span>}
      {contiTutti.guaio && <span className="sg-sotto" role="status">Non si riesce a controllare se ci sono bonifici da assegnare: {contiTutti.guaio}</span>}
      {!vuoto && ricevute.dato && diretti.dato && <span className="sg-sotto">{euro(pagatoNellaStagione(tutteRicevute, aMano, oggi))} € pagati in questa stagione.</span>}
      {daAssegnare.map((x) => <RigaDaAssegnareVista key={x.movimentoId} x={x} onAssegna={onMovimento ? () => onMovimento(x.movimentoId) : undefined} />)}
      {vuoto &&
        (p.satispay ? (
          <span className="sg-sotto" data-tono="fatto">{fraseDalModulo(p.satispay, p.carta)}</span>
        ) : (
          <span className="sg-sotto">Nessun pagamento registrato. Fai la ricevuta quando paga, o aggiungi un incasso già fatto: lo trovi qui.</span>
        ))}
      {elenco.righe.map((riga) => {
        if (riga.tipo === 'bonifico') return <RigaBonificoVista key={riga.movimentoId} riga={riga} onApri={onMovimento ? () => onMovimento(riga.movimentoId) : undefined} />
        if (riga.tipo === 'diretto') {
          const suo = riga.x
          const x = righeDirette([suo], () => `${p.cognome} ${p.nome}`)[0]
          // Con un Satispay arrivato la ricevuta va fatta con quei soldi: dal pagamento a mano no, come con «Fai anche la ricevuta».
          const fanne = !x.annullato && onRicevuta && !p.satispay ? () => onRicevuta(datiDaPagamento(suo, nuovoId())) : undefined
          return <RigaDelloStorico key={x.id} riga={x} aMano stato={statoDiretto(suo, tutteRicevute)} diventato={!!suo.ricevutaId} onFanne={fanne} onAnnulla={x.annullato ? undefined : () => annullaPagamento(suo)} />
        }
        const r = riga.r
        const manca = r.annullataIl ? 0 : conti(r).netto
        const righe = righeDaRicevute([r])
        const rate = rateAnnuale(r, oggi)
        const suoi = invii.filter((i) => i.ricevutaId === r.id)
        const stato = statoPosta(r, suoi, p.email ?? null, dal)
        return (
          <div key={r.id} className="stack" style={{ gap: 6 }}>
            <div className="sg-voce-elenco" style={{ flexWrap: 'wrap' }}>
              {/* Base zero: il testo lungo di una annullata non deve mandare a capo il PDF. */}
              <span className="stack grow" style={{ minWidth: 0, flexBasis: 0 }}>
                {/* Annullata è storia, non qualcosa che manca: barrata e in grigio, non in rosso. */}
                <span style={{ fontSize: 15, fontWeight: 700, textDecoration: r.annullataIl ? 'line-through' : undefined, color: r.annullataIl ? 'var(--dim)' : undefined }}>
                  N. {r.numero}/{r.anno} · {dataLunga(r.data)}
                  {manca > 0 && <span className="num sg-tag" data-tipo="presto" style={{ marginLeft: 8, textDecoration: 'none' }}>Manca {euro(manca)} €</span>}
                  {r.annullataIl && <span className="num sg-tag" data-tipo="manca" style={{ marginLeft: 8, textDecoration: 'none' }}>Annullata</span>}
                </span>
                <span style={{ fontSize: 12, color: 'var(--dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {r.annullataIl ? `Annullata il ${dataLunga(r.annullataIl.slice(0, 10))} · ` : ''}
                  {r.voci.map((v) => v.descrizione).join(', ')} · totale {euro(r.totale)} €{r.anticipo > 0 ? ` · anticipo ${euro(r.anticipo)} €` : ''}
                </span>
                {stato && (
                  <span className="sg-sotto" data-tono={stato.tono ?? undefined} style={{ marginTop: 2, overflowWrap: 'anywhere' }}>
                    {stato.testo}
                  </span>
                )}
              </span>
              <button type="button" className="num sg-chip" onClick={() => void fai(() => suCarta(fai, (c) => scarica(r, c)), 'PDF scaricato')}>
                PDF
              </button>
              {/* La mail sopra, ANNULLA sotto su una riga sua: sul telefono, affiancati, un dito sbagliato annullerebbe. */}
              {!r.annullataIl && stato?.tasto && (
                <div className="row" style={{ flexBasis: '100%', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
                  {stato.motivo && <span style={{ flex: '1 1 200px', fontSize: 13, color: 'var(--dim)', textAlign: 'right' }}>{stato.motivo}</span>}
                  <button type="button" className="num sg-chip" disabled={stato.spento} onClick={() => void chiediEManda(d, r, p.email, ultimaMandata(suoi), fai, avvisa, () => posta.ricarica())}>
                    {stato.tasto}
                  </button>
                </div>
              )}
              {/* Raro e senza ritorno: su una riga sua, a sinistra, lontano dal tasto che si preme, e non più grande del PDF che si preme ogni giorno. */}
              {!r.annullataIl && (
                <div className="row" style={{ flexBasis: '100%', justifyContent: 'flex-start' }}>
                  <button type="button" className="num sg-chip sg-pericolo" onClick={() => annulla(r)}>
                    Annulla ricevuta
                  </button>
                </div>
              )}
            </div>
            {/* L'anticipo non è un pagamento con la sua data: sta qui, come prima rata, per far tornare 500 − 150 − 150. */}
            {rate && r.anticipo > 0 && (
              <div className="sg-voce-elenco sg-pagamento" style={{ flexWrap: 'wrap' }}>
                <span className="stack grow" style={{ minWidth: 0, flex: '1 1 200px' }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>Già dato prima · rata 1</span>
                  <span style={{ fontSize: 12, color: 'var(--dim)' }}>Anticipo scritto sulla ricevuta</span>
                </span>
                <span className="num" style={{ fontSize: 18, fontWeight: 700, whiteSpace: 'nowrap', color: 'var(--verde-testo)' }}>{euro(r.anticipo)} €</span>
              </div>
            )}
            {righe.map((x) => (
              <RigaDelloStorico
                key={x.id}
                riga={x}
                // Stessa numerazione di rateAnnuale: l'anticipo è la 1, poi i pagamenti dell'annuale nell'ordine in cui sono scritti.
                rata={rate && x.importo > 0 && eVoceAnnuale(x.voce) ? (r.anticipo > 0 ? 1 : 0) + righe.slice(0, righe.indexOf(x) + 1).filter((y) => y.importo > 0 && eVoceAnnuale(y.voce)).length : undefined}
              />
            ))}
            {rate && (
              <span className="sg-sotto" style={{ marginBottom: 8 }} data-tono={rate.mancano > 0 ? (rate.scaduta || rate.troppe ? 'guaio' : 'aspetta') : 'fatto'}>
                {rate.pagate} {rate.pagate === 1 ? 'rata pagata' : 'rate pagate'} su {rate.totali}
                {rate.mancano > 0 && ` · manca ${rate.totali - rate.pagate === 1 ? '1 rata' : `${rate.totali - rate.pagate} rate`} da ${euro(rate.mancano)} € ${rate.scaduta ? `(andava chiusa entro il ${dataLunga(rate.entro)})` : `entro il ${dataLunga(rate.entro)}`}`}
                {rate.troppe && ' · l’annuale si paga in al massimo 3 rate'}
              </span>
            )}
          </div>
        )
      })}
      {elenco.altre > 0 && (
        <button type="button" className="num sg-chip" style={{ alignSelf: 'flex-start' }} onClick={() => setTutte(true)}>
          Mostra altre {elenco.altre}
        </button>
      )}
      {st.dato && <StoricoPersona storico={st.dato} diretti={aMano} giaDetti={bonificiAperti} onMovimento={onMovimento} />}
      {scoperta && (
        <div className="sg-prima">
          <span className="sg-etichetta" data-manca>LA QUOTA NON È PIÙ PAGATA</span>
          <span style={{ fontSize: 15, lineHeight: 1.4 }}>
            La ricevuta {scoperta.numero} aveva la quota associativa, e nessun’altra ricevuta la copre: per l’app {p.nome} torna da pagare.
          </span>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="sg-btn sg-btn-linea" onClick={() => setScoperta(null)}>
              Resta da pagare
            </button>
            <button
              type="button"
              className="sg-btn sg-btn-linea"
              onClick={() =>
                void fai(
                  () => d.salvaPagamento(p.id, { stato: 'pagato', fino: scoperta.al, nota: `Pagata: la ricevuta ${scoperta.numero} è stata annullata` }),
                  'Quota segnata pagata fuori dall’app',
                  () => {
                    setScoperta(null)
                    onCambiato()
                  },
                )
              }
            >
              Era pagata fuori dall’app
            </button>
          </div>
          <span className="sg-sotto">Se ne fai subito un’altra giusta, scegli «Resta da pagare»: la nuova ricevuta la rimette pagata.</span>
        </div>
      )}
    </div>
  )
}

/** Un pagamento nello storico: la data e come, a cosa serve, l'importo. */
function RigaDelloStorico({ riga, rata, aMano, stato, diventato, onFanne, onAnnulla }: { riga: RigaPagamento; rata?: number; aMano?: boolean; stato?: string; diventato?: boolean; onFanne?: () => void; onAnnulla?: () => void }) {
  const barrato = riga.annullato ? 'line-through' : undefined
  return (
    <div className="sg-voce-elenco sg-pagamento" data-amano={aMano || undefined} data-annullato={riga.annullato || undefined} style={{ flexWrap: 'wrap' }}>
      {/* Base 200: sul telefono il testo non si schiaccia accanto all'importo. */}
      <span className="stack grow" style={{ minWidth: 0, flex: '1 1 200px' }}>
        <span style={{ fontSize: 15, fontWeight: 600, textDecoration: barrato, color: riga.annullato ? 'var(--dim)' : undefined }}>
          {dataLunga(riga.data)} · {riga.metodo}{rata ? <span style={{ whiteSpace: 'nowrap' }}> · rata {rata}</span> : null}
        </span>
        <span style={{ fontSize: 12, color: 'var(--dim)', overflowWrap: 'anywhere' }}>
          {[riga.voce, riga.nota].filter(Boolean).join(' · ')}
          {aMano && <span className="num sg-tag" data-tipo={diventato ? 'fatto' : riga.annullato ? 'manca' : undefined} style={diventato ? { display: 'block', width: 'fit-content', marginTop: 4 } : { marginLeft: 8 }}>{stato ?? (riga.annullato ? 'Annullato' : 'Senza ricevuta')}</span>}
        </span>
      </span>
      <span className="num" style={{ fontSize: 18, fontWeight: 700, whiteSpace: 'nowrap', textDecoration: barrato, color: riga.annullato ? 'var(--dim)' : 'var(--verde-testo)' }}>
        {euro(riga.importo)} €
      </span>
      {/* Come per la ricevuta: quel che si preme spesso sulla riga, l'annullo raro su una riga sua; a capo, a sinistra. */}
      {onFanne && (
        <button type="button" className="num sg-chip" style={{ marginLeft: 'auto' }} onClick={onFanne}>
          Fanne la ricevuta
        </button>
      )}
      {onAnnulla && (
        <div className="row" style={{ flexBasis: '100%', justifyContent: 'flex-start' }}>
          <button type="button" className="num sg-chip sg-pericolo" onClick={onAnnulla}>
            Annulla pagamento
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Un bonifico assegnato: una riga per movimento, l'importo arrivato e sotto come è stato diviso. Ricevuta e annullo
 * si fanno dal movimento (`SOLO_DAL_MOVIMENTO`): qui c'è solo «Apri in contabilità».
 */
function RigaBonificoVista({ riga, onApri }: { riga: RigaBonifico; onApri?: () => void }) {
  const valide = riga.parti.filter((x) => !x.annullatoIl)
  // Tutte le parti annullate: resta come storia, barrato, senza tag.
  const finito = valide.length === 0
  const senzaRicevuta = valide.some((x) => !x.ricevutaId)
  return (
    <div className="sg-movimento" data-annullato={finito || undefined}>
      <div className="sg-movimento-testa">
        <span className="stack" style={{ gap: 2, flex: '1 1 0', minWidth: 160 }}>
          <span style={{ fontSize: 15, fontWeight: 600, textDecoration: finito ? 'line-through' : undefined, color: finito ? 'var(--dim)' : undefined }}>{dataLunga(riga.data)} · Bonifico</span>
          {riga.da && <span style={{ fontSize: 12, color: 'var(--dim)', overflowWrap: 'anywhere' }}>da {riga.da}</span>}
        </span>
        {senzaRicevuta && <span className="num sg-tag" data-tipo="presto">Senza ricevuta</span>}
        <span className="num" style={{ fontSize: 18, fontWeight: 700, whiteSpace: 'nowrap', color: finito ? 'var(--dim)' : 'var(--verde-testo)' }}>{euro(riga.importo)} €</span>
        {onApri && (
          <button type="button" className="num sg-chip" onClick={onApri}>
            Apri in contabilità
          </button>
        )}
      </div>
      <div className="sg-movimento-parti">
        {riga.parti.map((x) => (
          <span key={x.id} className="row" style={{ justifyContent: 'space-between', gap: 12, fontSize: 14, textDecoration: x.annullatoIl ? 'line-through' : undefined, color: x.annullatoIl ? 'var(--dim)' : undefined }}>
            <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{x.voce}</span>
            <span className="num" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{euro(x.importo)} €</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/** Un bonifico non ancora assegnato: giallo, non conta nel pagato finché non si dice a cosa va. */
function RigaDaAssegnareVista({ x, onAssegna }: { x: RigaDaAssegnare; onAssegna?: () => void }) {
  const sotto = [x.da ? `da ${x.da}` : '', x.causale ? `«${x.causale}»` : ''].filter(Boolean).join(' · ')
  return (
    <div className="sg-movimento" data-da-assegnare>
      <div className="sg-movimento-testa">
        <span className="stack" style={{ gap: 2, flex: '1 1 300px', minWidth: 0 }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>{dataLunga(x.data)} · Bonifico</span>
          {sotto && <span style={{ fontSize: 12, color: 'var(--dim)', overflowWrap: 'anywhere' }}>{sotto}</span>}
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--giallo-testo)' }}>Da assegnare: finché non dici a cosa va, non conta come pagato.</span>
        </span>
        <span className="num" style={{ fontSize: 18, fontWeight: 700, whiteSpace: 'nowrap', color: 'var(--giallo-testo)' }}>{euroAssegna(x.importo)}</span>
        {onAssegna && (
          <button type="button" className="sg-btn" onClick={onAssegna}>
            Assegna ›
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * Un pagamento già avvenuto senza ricevuta (in palestra, in contanti, prima
 * dell'app). Resta nello storico, SENZA RICEVUTA, e non cambia se è in regola.
 * La persona serve solo per registrare: il modulo va anche senza la sua scheda
 * (l'amministrazione).
 */
export function RegistraPagamento({
  d,
  p,
  corsi,
  fai,
  onFatto,
  onChiudi,
  iniziale,
  contabilita,
  onRicevuta,
}: {
  d: DatiSegreteria
  /** `satispay`: i centesimi arrivati dal modulo e non ancora in una ricevuta, se la scheda li conosce. */
  p: { id: string; nome: string; cognome: string; satispay?: number; carta?: number }
  corsi: string[]
  fai: Fai
  onFatto: () => void
  onChiudi: () => void
  /** I dati di un pagamento già scritto: tornato dalla ricevuta non fatta. */
  iniziale?: DatiPagamentoDiretto
  /** Chi vede CONTABILITÀ: il riepilogo dice dove entra l'incasso. */
  contabilita?: boolean
  /** Con la scheda della persona: la conferma chiede se farne la ricevuta. Senza (l'amministrazione) resta senza. */
  onRicevuta?: (dati: DatiPagamentoDiretto) => void
}) {
  const oggi = oggiARoma()
  const [data, setData] = useState(iniziale?.data ?? oggi)
  const [fino, setFino] = useState<string | null>(null)
  useEffect(() => { void d.contantiChiusiFino().then(setFino).catch(() => undefined) }, [d])
  const [importo, setImporto] = useState(iniziale ? euro(iniziale.importo) : '')
  const spenti = useCarica(() => d.impostazioni(), [d]).dato?.metodiSpenti ?? []
  const scelte = accesi(METODI_A_MANO, spenti, iniziale?.metodo)
  const [scelto, setMetodo] = useState(iniziale?.metodo ?? METODI_A_MANO[0])
  // Un metodo spento nel frattempo non resta scelto: vale il primo acceso, o niente.
  const metodo = scelte.includes(scelto) ? scelto : scelte[0] ?? ''
  const [voce, setVoce] = useState(iniziale?.voce ?? '')
  const [nota, setNota] = useState(iniziale?.nota ?? '')
  // Lasciarlo a metà chiede prima di perderlo, come il resto della scheda.
  useBozza(importo !== '' || nota !== '', 'Il pagamento a mano')
  const cent = centesimi(importo)
  const guaio = importo === '' ? null : cent === null ? 'L’importo non si capisce: scrivi un numero, per esempio 40,00.' : (cosaNonVaDiretto({ personaId: p.id, data, importo: cent, metodo, voce, nota }, oggi, fino) ?? cosaNonVaSatispayAMano(metodo, (p.satispay ?? 0) - (p.carta ?? 0), p.carta))
  const manca = cent === null || !!guaio || !voce.trim()
  return (
    <section aria-label="Pagamento fatto a mano" className="sg-riquadro">
      <span className="sg-etichetta">PAGAMENTO FATTO A MANO</span>
      <span className="sg-riquadro-titolo ob">{p.cognome} {p.nome}</span>
      <span className="sg-sotto">Per un pagamento già avvenuto senza ricevuta: in palestra, in contanti, prima dell’app. Resta nello storico e si può annullare.</span>
      <div className="sg-due sg-scheda-campi">
        <Campo id="pd-data" etichetta="DATA">
          <input id="pd-data" className="sg-campo" type="date" max={oggi} value={data} onChange={(e) => setData(e.target.value)} />
        </Campo>
        <Campo id="pd-importo" etichetta="IMPORTO" manca={importo === ''}>
          <input id="pd-importo" className="sg-campo" inputMode="decimal" placeholder="40,00" value={importo} onChange={(e) => setImporto(e.target.value)} aria-invalid={(cent === null || importoNonVa({ personaId: p.id, data, importo: cent, metodo, voce, nota }, oggi, fino)) || undefined} />
        </Campo>
        <Campo id="pd-metodo" etichetta="COME HA PAGATO">
          <select id="pd-metodo" className="sg-campo" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
            {scelte.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Campo>
        <Campo id="pd-voce" etichetta="A COSA SERVE" manca={voce.trim() === ''}>
          <input id="pd-voce" className="sg-campo" list="pd-voci" placeholder="Quota, annuale, trimestre…" value={voce} onChange={(e) => setVoce(e.target.value)} />
          <datalist id="pd-voci">
            {vociSuggerite(corsi).map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        </Campo>
        <Campo id="pd-nota" etichetta="NOTA · FACOLTATIVA" largo>
          <textarea id="pd-nota" className="sg-campo" rows={2} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Pagato direttamente in palestra" />
        </Campo>
      </div>
      {guaio && <span role="alert" style={{ fontSize: 14, color: 'var(--rosso-testo)' }}>{guaio}</span>}
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="sg-btn sg-btn-pieno"
          disabled={manca}
          onClick={async () => {
            if (cent === null) return
            const dati = { personaId: p.id, data, importo: cent, metodo, voce: voce.trim(), nota: nota.trim() || undefined }
            const riepilogo = riepilogoPagamentoDiretto(dati, `${p.cognome} ${p.nome}`, { contabilita, ricevuta: !!onRicevuta })
            const { si, spuntata } = await chiediSpunta(
              `Registrare questo pagamento?\n${riepilogo.join('\n')}`,
              'Sì, registra il pagamento',
              { no: 'No, torna al modulo' },
              // Tornati dalla ricevuta non fatta, si riparte senza: il messaggio dice di registrarlo senza ricevuta.
              onRicevuta ? { testo: 'Fai anche la ricevuta', nota: notaRicevutaDaPagamento, si: tastoRicevutaDaPagamento, spuntata: !iniziale } : undefined,
            )
            if (!si) return
            // Con la ricevuta il pagamento a mano non si scrive: sta nella ricevuta, una volta sola.
            // Ripreso dopo «Lascia stare», la stessa chiave: se la ricevuta era già fatta (rete caduta), torna quella.
            if (onRicevuta && spuntata) return onRicevuta({ ...dati, chiaveRicevuta: iniziale?.chiaveRicevuta ?? nuovoId() })
            // La chiave del modulo ripreso: se la ricevuta in realtà era fatta, il database non lo registra una seconda volta.
            void fai(() => d.registraPagamentoDiretto({ ...dati, chiaveRicevuta: iniziale?.chiaveRicevuta }), 'Pagamento registrato', onFatto)
          }}
        >
          Registra il pagamento
        </button>
        <button type="button" className="sg-btn sg-btn-linea" onClick={onChiudi}>
          No, torna indietro
        </button>
      </div>
    </section>
  )
}

/** Una voce mentre la si scrive: gli importi come li batte la segreteria. */
interface Bozza {
  chiave: number
  descrizione: string
  quantita: string
  prezzo: string
  dal: string
  al: string
  pagato: string
  /** Finché nessuno lo tocca, il pagato segue il prezzo. */
  pagatoAMano: boolean
  /** Lo sconto famiglia messo dall'app: il prezzo pieno, in centesimi. */
  pieno?: number
}

let prossimaChiave = 1
const bozzaDa = (v: Omit<VoceRicevuta, 'pagamenti'>): Bozza => ({
  chiave: prossimaChiave++,
  descrizione: v.descrizione,
  quantita: String(v.quantita),
  prezzo: euro(v.prezzo),
  dal: v.dal ?? '',
  al: v.al ?? '',
  pagato: euro(v.prezzo * v.quantita),
  pagatoAMano: false,
})

/** Il pagato di una voce dopo un cambio di prezzo: lo segue, se non è scritto a mano. */
const seguePagato = (b: Bozza): Bozza => {
  const pr = centesimi(b.prezzo)
  const q = Number(b.quantita)
  return !b.pagatoAMano && pr !== null && Number.isInteger(q) ? { ...b, pagato: euro(pr * q) } : b
}

/** Una voce senza lo sconto famiglia messo dall'app: descrizione e prezzo pieni. */
const senzaScontoApp = (b: Bozza): Bozza => {
  if (b.pieno === undefined) return b
  const { pieno, ...x } = b
  return seguePagato({ ...x, descrizione: scontoDellaVoce(b.descrizione)?.descrizione ?? b.descrizione, prezzo: euro(pieno) })
}

/** Un annuale della ricevuta, per il conto dello sconto; quello scontato a mano conta come già scontato. */
type AnnualeQui = Abbonamento & { chiave: number }
function annualiQui(voci: Bozza[], chi: string): AnnualeQui[] {
  return voci.flatMap((b): AnnualeQui[] => {
    const prezzo = centesimi(b.prezzo)
    const q = Number(b.quantita)
    if (!/^annuale /i.test(b.descrizione.trim()) || prezzo === null || q !== 1) return []
    const s = scontoDellaVoce(b.descrizione.trim())
    const corso = (s?.descrizione ?? b.descrizione.trim()).replace(/^annuale /i, '')
    return [s ? { chiave: b.chiave, chi, corso, importo: s.pieno, scontato: true } : { chiave: b.chiave, chi, corso, importo: prezzo }]
  })
}

/**
 * Le voci con lo sconto famiglia dove va (vedi `doveVaLoSconto`): sull'annuale
 * di questa ricevuta che costa meno nel nucleo, se non l'ha già avuto un altro.
 * Il prezzo della voce scende del 20%, e la descrizione dice su quanto.
 */
function conSconto(voci: Bozza[], altri: Abbonamento[], chi: string, si: boolean): Bozza[] {
  const pulite = voci.map(senzaScontoApp)
  if (!si) return pulite
  const qui = annualiQui(pulite, chi)
  const dove = doveVaLoSconto(qui, altri)
  const voce = qui.find((a) => a === dove)
  if (!voce || voce.scontato) return pulite
  return pulite.map((b) =>
    b.chiave === voce.chiave
      ? seguePagato({ ...b, pieno: voce.importo, descrizione: descrizioneScontata(b.descrizione.trim(), voce.importo), prezzo: euro(voce.importo - importoSconto(voce.importo)) })
      : b,
  )
}

/** Da quello che si vede a quello che si salva; `null` dove un importo non si capisce. */
function daBozze(voci: Bozza[], data: string, metodo: string): VoceRicevuta[] | string {
  const fatte: VoceRicevuta[] = []
  for (const b of voci) {
    const nome = b.descrizione.trim() || 'una voce'
    const prezzo = centesimi(b.prezzo)
    if (prezzo === null) return `L’importo di «${nome}» non si capisce`
    const pagato = b.pagato.trim() ? centesimi(b.pagato) : 0
    if (pagato === null) return `Il pagato di «${nome}» non si capisce`
    const quantita = Number(b.quantita)
    fatte.push({
      descrizione: b.descrizione.trim(),
      quantita: Number.isInteger(quantita) ? quantita : NaN,
      prezzo,
      dal: b.dal || undefined,
      al: b.al || undefined,
      pagamenti: pagato ? [{ data, importo: pagato, metodo }] : [],
    })
  }
  return fatte
}

/**
 * Un pagamento nuovo, e la sua ricevuta. Si parte da quello che si sa: i dati
 * del socio dell'ultima ricevuta o del modulo di iscrizione, la quota se in
 * questa stagione non è ancora pagata, l'annuale dei corsi che fa, e lo
 * sconto famiglia se tocca a uno di questi annuali (lo si può togliere). Tutto
 * si cambia prima di fare la ricevuta; dopo, la ricevuta non si cambia più.
 */
export function NuovaRicevuta({
  d,
  p,
  nucleo = [],
  corsi,
  fai,
  avvisa: dillo,
  onFatta,
  onLasciaStare,
  daPagamento,
  onDaPagamento,
  daMovimento,
  onMovimento,
}: {
  d: DatiSegreteria
  p: PersonaSeg
  /** APRI IL BONIFICO: il movimento in CONTABILITÀ, per fare la ricevuta da lì. */
  onMovimento?: (movimentoId: string) => void
  /**
   * Da REGISTRA IL PAGAMENTO, o da FANNE LA RICEVUTA (con `pagamentoId`): una voce sola, già pagata, con la data e il
   * modo del modulo o del pagamento a mano.
   */
  daPagamento?: DatiPagamentoDiretto
  /**
   * FAI LA RICEVUTA da un bonifico assegnato (CONTABILITÀ): le voci sono le assegnazioni della persona, pagate con quel
   * bonifico, nel suo giorno. Data e modo non si cambiano: si cambiano gli importi tornando ad ASSEGNA.
   */
  daMovimento?: { movimentoId: string; data: string; sue: PagamentoDiretto[] }
  /** FANNE LA RICEVUTA da un pagamento a mano della persona, scelto in cima alla ricevuta. */
  onDaPagamento?: (dati: DatiPagamentoDiretto) => void
  /** Gli altri del suo nucleo familiare: dalle loro ricevute, lo sconto famiglia. */
  nucleo?: PersonaSeg[]
  /** I corsi che fa adesso: le loro voci vengono prima. */
  corsi: CorsoRef[]
  fai: Fai
  avvisa: Avvisa
  onFatta: () => void
  onLasciaStare: () => void
}) {
  // Il giorno di Roma, come `contabilita_oggi()`: oltre, la ricevuta è nel futuro.
  const oggi = oggiARoma()
  // Una per modulo aperto (o quella del pagamento a mano): ripremendo dopo una risposta persa torna la ricevuta già
  // fatta, non ne nasce un'altra.
  const [chiave] = useState(() => daPagamento?.chiaveRicevuta ?? nuovoId())
  const [data, setData] = useState(daMovimento?.data ?? daPagamento?.data ?? oggi)
  const anno = Number(data.slice(0, 4)) || Number(oggi.slice(0, 4))
  const prossimo = useCarica(() => d.prossimoNumero(anno), [d, anno])
  // Fin quando è chiusa la cassa contanti: il rifiuto sotto al modulo, prima di farla. Senza, decide il database.
  const chiusaFino = useCarica(() => d.contantiChiusiFino().catch(() => null), [d])
  const partenza = useCarica(
    () => Promise.all([d.intestatarioDi(p.id), d.enteRicevute(), d.ricevute(p.id), d.listino().then(async (x) => ({ ...x, listino: listinoUsabile(x.listino, await d.corsi()) })), Promise.all(nucleo.map((x) => d.ricevute(x.id))),
      // Dal bonifico: le altre assegnazioni della persona, perché la «più corsi» costi il tetto meno gli annuali già assegnati.
      daMovimento ? d.pagamentiDiretti(p.id) : Promise.resolve([])]),
    [d, p.id, nucleo.map((x) => x.id).join()],
  )
  const [numero, setNumero] = useState('')
  const spenti = useCarica(() => d.impostazioni(), [d]).dato?.metodiSpenti ?? []
  const [scelto, setMetodo] = useState<string>(daPagamento?.metodo.trim() ?? METODI[0])
  const [voci, setVoci] = useState<Bozza[] | null>(null)
  const [socio, setSocio] = useState<IntestatarioRicevuta | null>(null)
  const [ente, setEnte] = useState<EnteRicevuta | null>(null)
  const [anticipo, setAnticipo] = useState('')
  const [note, setNote] = useState(daPagamento?.nota ?? '')
  const [aggiungi, setAggiungi] = useState('')
  const [scontoSi, setScontoSi] = useState(true)
  // I DATI DEL SOCIO aperti o chiusi si decide una volta, quando arrivano: poi
  // li apre e chiude chi scrive. Se si chiudessero da sé appena è tutto a
  // posto, si chiuderebbero sotto le dita, col fuoco e le lettere dopo persi.
  const [socioAperto, setSocioAperto] = useState(false)
  // Pagata dal modulo con Satispay: quei soldi entrano in questa ricevuta, una volta sola (`emetti_ricevuta_satispay`).
  const satispay = useCarica(() => d.pagamentiSatispay(), [d])
  // Dal bonifico i soldi sono quelli: un Satispay arrivato non c'entra.
  const sp = daMovimento ? undefined : satispayDaUsare(satispay.dato ?? [], p.id)
  // Un metodo spento nel frattempo non resta scelto: vale il primo acceso.
  const scelte = daMovimento ? ['Bonifico'] : metodiRicevuta(sp, daPagamento?.metodo, spenti)
  const metodo = scelte.includes(scelto) ? scelto : scelte[0] ?? ''
  // I pagamenti a mano ancora SENZA RICEVUTA: se sono gli stessi soldi, la ricevuta si fa da lì (se no contano due volte).
  const diretti = useCarica(() => (daPagamento || daMovimento || sp ? Promise.resolve([]) : d.pagamentiDiretti(p.id)), [d, p.id, !!sp])
  // Quelli assegnati da un bonifico la ricevuta la fanno dal movimento (`SOLO_DAL_MOVIMENTO`).
  const senzaRicevuta = (diretti.dato ?? []).filter((x) => !x.annullatoIl && !x.movimentoId)
  // Un bonifico collegato e non ancora assegnato può essere questo pagamento: fatta da qui, i soldi conterebbero due volte
  // (il movimento e la ricevuta). Si dice, non si blocca: può anche essere un altro pagamento.
  const bonifici = useCarica(
    () => (daPagamento || daMovimento ? Promise.resolve([]) : Promise.all([d.storicoPersona(p.id), d.pagamentiDiretti(), d.ricevute()]).then(([st, tutti, ric]) => bonificiDaAssegnare(st, tutti, ric, oggi))),
    [d, p.id],
  )
  // I bonifici già nel Conto Corrente che possono essere questi soldi (151): chi ha CONTABILITÀ (`onMovimento`) può
  // abbinare la ricevuta al bonifico appena fatta, e i soldi contano una volta sola. Gli altri non leggono i movimenti.
  const inBanca = useCarica(
    () => (!onMovimento || daPagamento || daMovimento ? Promise.resolve(null) : Promise.all([d.movimenti(), d.pagamentiDiretti(), d.ricevute(), d.casse(), d.voci(), d.persone(), d.genitori().catch(() => new Map())])),
    [d, p.id, !!onMovimento],
  )
  const [abbinaA, setAbbinaA] = useState<string | null>(null)
  useEffect(() => {
    // Da un pagamento a mano il modo è quello del modulo: se c'è anche un Satispay, lo dice `cosaNonVaMetodo`.
    if (sp && !daPagamento) setMetodo(metodoDi(sp))
  }, [sp?.id])
  // Il pagamento da mettere in questa ricevuta: c'è, e si paga col suo metodo (Satispay o Carta).
  // Dal pagamento a mano i soldi sono quelli: un Satispay arrivato non entra nella stessa ricevuta.
  const conSatispay = sp && metodo === metodoDi(sp) && !daPagamento?.pagamentoId ? sp : undefined

  const listino = partenza.dato?.[3].listino
  const gruppi = listino ? vociInDueGruppi(corsi, data, listino) : { primi: [], altri: [] }
  const pronte = [...gruppi.primi, ...gruppi.altri]

  // Gli annuali che il nucleo ha già pagato, questa persona compresa.
  const chi = `${p.nome} ${p.cognome}`
  const nomeDi = (id: string) => {
    const x = [p, ...nucleo].find((y) => y.id === id)
    return x ? `${x.nome} ${x.cognome}` : ''
  }
  const altri = partenza.dato ? abbonamentiDalleRicevute([...partenza.dato[2], ...partenza.dato[4].flat()], nomeDi, data) : []
  const metti = (v: Bozza[], si = scontoSi) => setVoci(conSconto(v, altri, chi, si))

  // La prima volta che arriva quello che si sa, si compila il modulo.
  useEffect(() => {
    if (!partenza.dato || voci) return
    const [intestatario, e, fatte, { listino: l }, , altre] = partenza.dato
    setSocio(intestatario)
    const prima = mancanoDatiSocio(intestatario, new Date(data || oggi))
    setSocioAperto(prima.blocca.length + prima.avvisa.length > 0)
    setEnte(e)
    // Da un pagamento a mano: la voce scritta lì, pagata per intero, senza quota e annuali del listino.
    if (daPagamento) return setVoci([{ ...bozzaDa(voceDaPagamento(daPagamento)), pagatoAMano: true }])
    // Dal bonifico: le voci assegnate, col pagato di quel bonifico (un parziale resta parziale).
    if (daMovimento)
      return setVoci(
        vociDaMovimento(daMovimento.sue, daMovimento.data, l, vociCorsiDi(fatte), altre).map((v) => ({ ...bozzaDa(v), pagato: euro(v.pagamenti.reduce((t, x) => t + x.importo, 0)), pagatoAMano: true })),
      )
    const quotaPagata = fatte.some((r) => !r.annullataIl && r.voci.some((v) => v.descrizione.toUpperCase() === QUOTA && (!v.al || v.al >= oggi)))
    metti([
      ...(quotaPagata ? [] : [bozzaDa(pronte[0].voce(data || oggi))]),
      ...corsi.flatMap((c) => vociDelCorso(c, data, l).slice(0, 1)).map((v) => bozzaDa(v.voce(data || oggi))),
    ])
  }, [partenza.dato])

  if (partenza.guaio)
    return (
      <div className="stack" style={{ gap: 12 }}>
        <Guaio testo={`Non si riesce a preparare la ricevuta: ${partenza.guaio}`} />
        {/* Da un pagamento a mano: l'unica strada per riaverlo nel modulo. */}
        {daPagamento && (
          <button type="button" className="sg-btn sg-btn-linea" onClick={onLasciaStare}>
            Torna al pagamento
          </button>
        )}
      </div>
    )
  if (!voci || !socio || !ente) return <span className="sg-sotto">Un momento…</span>

  const cambia = (chiave: number, c: Partial<Bozza>) =>
    setVoci(
      voci.map((b) => {
        if (b.chiave !== chiave) return b
        const x = { ...b, ...c }
        // Cambiata a mano, lo sconto di questa voce è di chi l'ha cambiata.
        if (c.prezzo !== undefined || c.quantita !== undefined || c.descrizione !== undefined) delete x.pieno
        // Il pagato segue prezzo e quantità, finché non lo si scrive a mano.
        return c.prezzo !== undefined || c.quantita !== undefined ? seguePagato(x) : x
      }),
    )

  const fatte = daBozze(voci, data, metodo)
  const anticipoCent = anticipo.trim() ? centesimi(anticipo) : 0
  const n = numero.trim() ? Number(numero) : undefined
  const dati: DatiRicevuta | null =
    typeof fatte === 'string' || anticipoCent === null
      ? null
      : { data, personaId: p.id, numero: n, ente, intestatario: socio, voci: fatte, anticipo: anticipoCent, note: note.trim() || undefined, chiave }
  const guaio =
    typeof fatte === 'string' ? fatte : anticipoCent === null ? 'L’anticipo non si capisce' : dati ? (cosaNonVa(dati, oggi, prossimo.dato ?? undefined) ?? cosaNonVaMetodo(metodo, sp) ?? (conSatispay ? cosaNonVaSatispay(dati.voci, conSatispay) : null) ?? (daPagamento?.pagamentoId ? cosaNonVaDaPagamento(dati.voci, dati.data, daPagamento) : null) ?? (daMovimento ? cosaNonVaRicevutaDaMovimento(dati.voci, dati.data, daMovimento.data, daMovimento.sue) : null) ?? contantiInGiornoChiuso(dati.voci.flatMap((v) => v.pagamenti), dati.data, chiusaFino.dato ?? null, daPagamento?.pagamentoId ? daPagamento : undefined)) : null
  const c = dati ? conti(dati) : null
  const pagatoQui = dati ? dati.voci.reduce((t, v) => t + v.pagamenti.reduce((u, x) => u + x.importo, 0), 0) : 0
  const possibili =
    inBanca.dato && dati && metodo === 'Bonifico' && pagatoQui > 0
      ? bonificiPerRicevuta(bonificiLiberi(inBanca.dato[0], inBanca.dato[1], inBanca.dato[2], inBanca.dato[3], inBanca.dato[4], oggi), { personaId: p.id, data: dati.data, voci: dati.voci, pagato: pagatoQui }, conGenitori(inBanca.dato[5], inBanca.dato[6]))
      : []
  // Il bonifico scelto vale finché è ancora fra i possibili: cambiati importo o data, la scelta cade.
  const abbinato = possibili.find((m) => m.id === abbinaA)
  const daClassificare = (m: Parameters<typeof movimentoDaClassificareAbbinabile>[0]) => !!inBanca.dato && movimentoDaClassificareAbbinabile(m, inBanca.dato[3], inBanca.dato[4], oggi)

  // Lo sconto famiglia: dove è, o perché non è qui.
  const scontata = voci.find((b) => b.pieno !== undefined)
  const dove = doveVaLoSconto(annualiQui(voci.map(senzaScontoApp), chi), altri)
  const percento = Math.round(SCONTO_FAMIGLIA * 100)

  // Se ha pagato lo dice la quota nella ricevuta (`pagamentoDi`): la scheda non si segna più a mano.
  const conQuota = (dati?.voci ?? []).some((v) => v.descrizione.trim().toUpperCase() === QUOTA)

  // Senza il codice fiscale di chi riceve la ricevuta non si fa; senza l'indirizzo sì, ma lo si dice.
  // Minore o no alla data della ricevuta: una fatta oggi con la data di ieri vale per ieri.
  const { minore, blocca, avvisa } = mancanoDatiSocio(socio, new Date(data || oggi))
  const manca = new Set(blocca.map((x) => x.campo))
  const attenzione = new Set(avvisa.map((x) => x.campo))
  const elenco = (x: Array<{ testo: string }>) => x.map((y) => y.testo).join(', ').replace(/, ([^,]*)$/, ' e $1')
  const bloccaTesto = motivoBlocca(blocca)
  const avvisaTesto = `Sulla ricevuta ${avvisa.length > 1 ? 'mancano' : 'manca'} ${elenco(avvisa)}`
  const campoSocio = (k: keyof IntestatarioRicevuta, etichetta: string, o: { tipo?: string; largo?: boolean; max?: number; num?: boolean } = {}) => (
    <Campo id={`rs-${k}`} etichetta={etichetta} largo={o.largo} manca={manca.has(k)}>
      <input
        id={`rs-${k}`}
        // Il carattere stretto: a metà riga sul telefono i sedici del codice fiscale ci stanno tutti.
        className={o.num ? 'sg-campo num' : 'sg-campo'}
        type={o.tipo ?? 'text'}
        maxLength={o.max ?? 120}
        value={socio[k] ?? ''}
        aria-invalid={manca.has(k) || undefined}
        data-acceso={attenzione.has(k) || undefined}
        onChange={(e) => setSocio({ ...socio, [k]: e.target.value })}
      />
    </Campo>
  )

  const emetti = async () => {
    if (!dati || !c) return
    // La ricevuta ha un numero e non si cambia più: prima di farla, si rilegge.
    const quale = n ? `n. ${n}/${anno}` : prossimo.dato ? `n. ${prossimo.dato}/${anno}` : `col prossimo numero del ${anno}`
    // La mail va all'email della scheda (per un minore, del genitore): la casella è già spuntata.
    const genitore = genitoreDellaMail({ intestatario: socio, data: data || oggi })
    const email = confermaEmail(p.email ?? null, genitore, true)
    const righe = [
      domandaRicevuta(quale, socio, minore, c),
      avvisa.length ? `\n${avvisaTesto}.` : '',
      '\nFatta, non si cambia più: se è sbagliata si annulla e se ne fa un’altra.',
      email.spunta ? '' : `\n${email.nota}`,
    ]
    const { si, spuntata } = await chiediSpunta(
      righe.join('\n'),
      'Fai la ricevuta',
      { no: 'Torna a correggere', pericolo: true },
      email.spunta ? { testo: email.spunta, nota: (x) => confermaEmail(p.email ?? null, genitore, x).nota } : undefined,
    )
    if (!si) return
    void fai(
      async () => {
        const r = daMovimento ? await d.emettiRicevutaDaMovimento(dati, daMovimento.movimentoId) : await d.emettiRicevuta(dati, conSatispay?.id, daPagamento?.pagamentoId)
        // La ricevuta c'è: se l'abbinamento non va, si dice e si rifà da DA ASSEGNARE, senza perdere PDF e mail.
        const nonAbbinato = abbinato
          ? await d.abbinaRicevutaMovimento(abbinato.id, r.id).then(
              () => '',
              () => ' Il bonifico però non si è abbinato: abbinalo da CONTABILITÀ › DA ASSEGNARE, se no conta due volte.',
            )
          : ''
        // Fatta la ricevuta, PDF e mail vanno ognuno per conto suo: se uno non va, l'altro parte lo stesso.
        // Senza carta intestata il PDF non esce: l'avviso dice di riscaricarlo dallo storico, che chiede se stamparlo senza.
        const carta = await cartaSePuoi()
        const scaricato = carta
          ? await scarica(r, carta).then(
              () => true,
              () => false,
            )
          : false
        // La ricevuta c'è comunque: se la mail non parte l'avviso non è rosso, e dalla posta che non risponde si riprova da qui.
        const esito = daMandare(p.email ?? null, spuntata) ? await d.mandaRicevuta(r.id) : null
        dillo(
          avvisoDopoRicevuta(r, esito, scaricato) + nonAbbinato,
          restaDopoRicevuta(esito, scaricato),
          siRiprova(esito) ? { etichetta: 'Manda per email', fa: () => void chiediEManda(d, r, p.email, null, fai, dillo, onFatta) } : undefined,
        )
      },
      undefined,
      onFatta,
    )
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <Riga titolo="NUOVO PAGAMENTO · RICEVUTA" />
      {/* Un'informazione e un avviso che non ferma: riquadri normali, niente rosso (il Segnale Unico, DESIGN.md). */}
      {daPagamento?.pagamentoId && (
        <section className="sg-riquadro" aria-label="Dal pagamento a mano">
          <span className="sg-etichetta">DAL PAGAMENTO A MANO DEL {dataLunga(daPagamento.data).toUpperCase()}</span>
          <span style={{ fontSize: 15, lineHeight: 1.4 }}>
            <span className="num">{euro(daPagamento.importo)} €</span> · {daPagamento.metodo} · {daPagamento.voce}. Fatta la ricevuta, quel pagamento si annulla: i soldi contano una volta sola.
          </span>
        </section>
      )}
      {daMovimento && (
        <section className="sg-riquadro" aria-label="Dal bonifico">
          <span className="sg-etichetta">DAL BONIFICO DEL {dataLunga(daMovimento.data).toUpperCase()}</span>
          <span style={{ fontSize: 15, lineHeight: 1.4 }}>
            <span className="num">{euro(daMovimento.sue.reduce((t, x) => t + x.importo, 0))} €</span> · Bonifico. Il pagamento viene dal bonifico e qui non si cambia: per cambiare gli importi si torna ad «Assegna».
          </span>
        </section>
      )}
      {/* Un avviso che non si legge si dice: senza, un bonifico già arrivato si conterebbe due volte. */}
      {bonifici.guaio && (
        <span className="sg-sotto" role="status">
          Non si riesce a controllare se c’è un bonifico collegato da assegnare ({bonifici.guaio}): guarda lo storico della scheda prima di fare la ricevuta.
        </span>
      )}
      {possibili.length > 0 && (
        <section className="sg-riquadro" data-avviso="true" aria-label="Forse è già in banca">
          <span className="sg-etichetta">FORSE È GIÀ IN BANCA</span>
          {possibili.map((m) => (
            <div key={m.id} className="stack" style={{ gap: 4 }}>
              <span style={{ fontSize: 15, lineHeight: 1.4 }}>
                Bonifico del {dataRicevuta(m.data)} da <b className="num">{euroAssegna(m.importo)}</b>
                {daClassificare(m) ? ', da classificare' : ''}: «{m.descrizione}». Se è questo pagamento, abbinalo: così non si conta due volte.
              </span>
              <label className="row" style={{ gap: 10, alignItems: 'center', minHeight: 44, fontSize: 15, fontWeight: 600 }}>
                <input type="checkbox" style={{ width: 22, height: 22, accentColor: 'var(--text)' }} aria-label={`È questo il bonifico del ${dataRicevuta(m.data)} da ${euroAssegna(m.importo)}: abbinalo alla ricevuta`} checked={abbinato?.id === m.id} onChange={(e) => setAbbinaA(e.target.checked ? m.id : null)} />
                È questo: abbinalo alla ricevuta
              </label>
              {abbinato?.id === m.id && daClassificare(m) && dati && (
                <span className="sg-sotto">Fatta la ricevuta, il bonifico va a {p.cognome} {p.nome} su «{voceDaRicevuta(dati)}».</span>
              )}
            </div>
          ))}
        </section>
      )}
      {(bonifici.dato ?? []).filter((x) => !possibili.some((m) => m.id === x.movimentoId)).map((x) => (
        <section key={x.movimentoId} className="sg-riquadro" data-avviso="true" aria-label="Bonifico da assegnare">
          <span style={{ fontSize: 15, lineHeight: 1.4 }}>
            {chi} ha un bonifico del {dataRicevuta(x.data)} da {euroAssegna(x.importo)} collegato e {x.daAssegnare === x.importo ? 'non assegnato' : `con ${euroAssegna(x.daAssegnare)} ancora da assegnare`}. Se è questo pagamento, fai la ricevuta da lì: così non si conta due volte.
          </span>
          {onMovimento && (
            <div>
              <button type="button" className="num sg-chip" onClick={() => onMovimento(x.movimentoId)}>Apri il bonifico</button>
            </div>
          )}
        </section>
      ))}
      {onDaPagamento && senzaRicevuta.length > 0 && (
        <section className="sg-riquadro" aria-label="Pagamenti senza ricevuta">
          <span className="sg-etichetta">SENZA RICEVUTA: SONO GLI STESSI SOLDI?</span>
          <span className="sg-sotto" data-tono="aspetta" style={{ fontSize: 15, lineHeight: 1.4 }}>
            Ci sono pagamenti registrati a mano. Se questa ricevuta è per quei soldi, falla da lì: se no contano due volte.
          </span>
          {senzaRicevuta.map((x) => (
            <div key={x.id} className="sg-voce-elenco sg-pagamento" data-amano style={{ flexWrap: 'wrap' }}>
              <span className="stack grow" style={{ minWidth: 0, flex: '1 1 200px' }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{dataLunga(x.data)} · {x.metodo}</span>
                <span style={{ fontSize: 12, color: 'var(--dim)', overflowWrap: 'anywhere' }}>{x.voce}</span>
              </span>
              <span className="num" style={{ fontSize: 18, fontWeight: 700, whiteSpace: 'nowrap' }}>{euro(x.importo)} €</span>
              <button type="button" className="num sg-chip" style={{ marginLeft: 'auto' }} onClick={() => onDaPagamento(datiDaPagamento(x, nuovoId()))}>
                Fanne la ricevuta
              </button>
            </div>
          ))}
        </section>
      )}

      <div className="sg-tre">
        <Campo id="rc-data" etichetta="DATA">
          <input id="rc-data" className="sg-campo" type="date" max={oggi} value={data} disabled={!!daMovimento} onChange={(e) => setData(e.target.value)} />
        </Campo>
        <Campo id="rc-numero" etichetta="NUMERO">
          <input
            id="rc-numero"
            className="sg-campo num"
            inputMode="numeric"
            placeholder={prossimo.dato ? `${prossimo.dato} (il prossimo)` : '…'}
            value={numero}
            onChange={(e) => setNumero(e.target.value.replace(/\D/g, ''))}
          />
        </Campo>
        <Campo id="rc-metodo" etichetta="PAGATO CON">
          <select id="rc-metodo" className="sg-campo" value={metodo} disabled={!!daMovimento} onChange={(e) => setMetodo(e.target.value)}>
            {/* Satispay anche dal pagamento a mano (senza un Satispay arrivato): lì è un modo di pagare come un altro. */}
            {scelte.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Campo>
      </div>
      {sp && (
        <span className="sg-sotto" data-tono="fatto" style={{ marginTop: -12 }}>
          Arrivati {soldi(sp.importo)} con Satispay dal modulo di iscrizione. Con PAGATO CON «Satispay» entrano in questa ricevuta, una volta sola.
        </span>
      )}
      <span style={{ fontSize: 12, color: 'var(--dim)', marginTop: -12 }}>
        Il numero si lascia vuoto: prende il primo libero del {anno}. Si scrive solo in un anno ancora senza ricevute, per continuare la numerazione di un altro programma.
      </span>

      <div className="stack" style={{ gap: 10 }}>
        <span className="sg-etichetta">VOCI</span>
        {voci.length === 0 && <span className="sg-sotto">Nessuna voce: aggiungine una qui sotto.</span>}
        {voci.map((b) => (
          <div key={b.chiave} className="sg-riquadro" style={{ padding: '12px 14px', gap: 10 }}>
            <div className="row" style={{ gap: 8 }}>
              <label htmlFor={`rv-d-${b.chiave}`} className="vh">
                Descrizione
              </label>
              <input id={`rv-d-${b.chiave}`} className="sg-campo grow" maxLength={120} value={b.descrizione} onChange={(e) => cambia(b.chiave, { descrizione: e.target.value })} style={{ minWidth: 0 }} />
              <button data-bozza type="button" className="sg-link sg-pericolo" onClick={() => metti(voci.filter((x) => x.chiave !== b.chiave))}>
                Togli
              </button>
            </div>
            <div className="sg-ricevuta-voce">
              <Campo id={`rv-q-${b.chiave}`} etichetta="Q">
                <input id={`rv-q-${b.chiave}`} className="sg-campo num" inputMode="numeric" value={b.quantita} onChange={(e) => cambia(b.chiave, { quantita: e.target.value.replace(/\D/g, '') })} />
              </Campo>
              <Campo id={`rv-p-${b.chiave}`} etichetta="IMPORTO €">
                <input id={`rv-p-${b.chiave}`} className="sg-campo num" inputMode="decimal" value={b.prezzo} onChange={(e) => cambia(b.chiave, { prezzo: e.target.value })} />
              </Campo>
              <Campo id={`rv-dal-${b.chiave}`} etichetta="VALE DAL">
                <input id={`rv-dal-${b.chiave}`} className="sg-campo" type="date" value={b.dal} onChange={(e) => cambia(b.chiave, { dal: e.target.value })} />
              </Campo>
              <Campo id={`rv-al-${b.chiave}`} etichetta="AL">
                <input id={`rv-al-${b.chiave}`} className="sg-campo" type="date" value={b.al} onChange={(e) => cambia(b.chiave, { al: e.target.value })} />
              </Campo>
              <Campo id={`rv-pg-${b.chiave}`} etichetta="PAGATO ORA €">
                <input
                  id={`rv-pg-${b.chiave}`}
                  className="sg-campo num"
                  inputMode="decimal"
                  value={b.pagato}
                  onChange={(e) => cambia(b.chiave, { pagato: e.target.value, pagatoAMano: true })}
                />
              </Campo>
            </div>
          </div>
        ))}
        <div className="row" style={{ gap: 8 }}>
          <label htmlFor="rc-aggiungi" className="vh">
            Voce da aggiungere
          </label>
          <select id="rc-aggiungi" className="sg-campo grow" style={{ borderStyle: 'dashed', minWidth: 0 }} value={aggiungi} onChange={(e) => setAggiungi(e.target.value)}>
            <option value="">Aggiungi una voce…</option>
            {gruppi.primi.map((v) => (
              <option key={v.chiave} value={v.chiave}>
                {v.etichetta}
              </option>
            ))}
            {gruppi.altri.length > 0 && (
              <optgroup label="Il resto del listino…">
                {gruppi.altri.map((v) => (
                  <option key={v.chiave} value={v.chiave}>
                    {v.etichetta}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <button
            type="button"
            className="num sg-chip sg-chip-pieno"
            disabled={!aggiungi || voci.length >= 20}
            onClick={() => {
              const v = pronte.find((x) => x.chiave === aggiungi)?.voce(data || oggi)
              if (v) metti([...voci, bozzaDa(v)])
              setAggiungi('')
            }}
          >
            Aggiungi
          </button>
        </div>
        {scontata ? (
          <span className="row" style={{ gap: 8, fontSize: 12, color: 'var(--sec)', flexWrap: 'wrap' }}>
            Sconto famiglia: {percento}% su {scontoDellaVoce(scontata.descrizione)?.descrizione ?? scontata.descrizione}, cioè −{euro(importoSconto(scontata.pieno!))} €.
            <button data-bozza type="button" className="sg-link sg-pericolo" onClick={() => { setScontoSi(false); metti(voci, false) }}>
              Togli lo sconto
            </button>
          </span>
        ) : dove && 'chiave' in dove && !dove.scontato ? (
          <span className="row" style={{ gap: 8, fontSize: 12, color: 'var(--dim)', flexWrap: 'wrap' }}>
            Lo sconto famiglia ({percento}%) va su Annuale {dove.corso}.
            <button type="button" className="sg-link" onClick={() => { setScontoSi(true); metti(voci, true) }}>
              Metti lo sconto
            </button>
          </span>
        ) : (
          dove && (
            <span style={{ fontSize: 12, color: 'var(--dim)' }}>
              {dove.scontato
                ? `Sconto famiglia: l’ha già avuto ${dove.chi}, su ${dove.corso}.`
                : dove.chi === chi
                  ? `Sconto famiglia: va su questa persona, che ha più corsi (${dove.corso}): ${percento}% sul totale dei corsi, da scrivere a mano negli importi.`
                  : `Sconto famiglia: va sull’annuale che costa meno nel nucleo, ${dove.corso} di ${dove.chi}, già pagato.`}
            </span>
          )
        )}
      </div>

      <details open={socioAperto}>
        {/* Chiusi, i dati del socio dicono a chi va la ricevuta: per un minore, al genitore che paga oggi. */}
        <summary className="sg-etichetta sg-socio">DATI DEL SOCIO · {ricevutaPer(socio, minore)}</summary>
        <div className="sg-due" style={{ marginTop: 12 }}>
          {campoSocio('nome', 'NOME', { max: 80 })}
          {campoSocio('cognome', 'COGNOME', { max: 80 })}
          {campoSocio('indirizzo', 'INDIRIZZO', { largo: true, max: 160 })}
          {campoSocio('cap', 'CAP', { max: 5 })}
          {campoSocio('comune', 'COMUNE', { max: 80 })}
          {campoSocio('provincia', 'PROVINCIA', { max: 2 })}
          {campoSocio('natoIl', 'NATO IL', { tipo: 'date' })}
          {campoSocio('codiceFiscale', 'CODICE FISCALE', { max: 16, num: true })}
          {campoSocio('partitaIva', 'PARTITA IVA · FACOLTATIVA', { max: 11 })}
          {campoSocio('genitore', 'GENITORE · PER UN MINORE', { max: 160 })}
          {campoSocio('genitoreCodiceFiscale', 'C.F. DEL GENITORE', { max: 16, num: true })}
        </div>
        <span style={{ fontSize: 12, color: 'var(--dim)' }}>
          Vengono dall’ultima ricevuta e, dove lì sono vuoti, dai DATI ANAGRAFICI della scheda. Qui si correggono per questa ricevuta; la scheda della persona non cambia.
        </span>
      </details>

      <div className="sg-due">
        <Campo id="rc-anticipo" etichetta="ANTICIPO € · GIÀ DATO PRIMA">
          <input id="rc-anticipo" className="sg-campo num" inputMode="decimal" placeholder="0,00" value={anticipo} onChange={(e) => setAnticipo(e.target.value)} />
        </Campo>
        <Campo id="rc-note" etichetta="NOTE · FACOLTATIVE">
          <input id="rc-note" className="sg-campo" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </Campo>
      </div>

      {c && (
        <div className="sg-riquadro" style={{ gap: 6 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="sg-etichetta">TOTALE DOCUMENTO</span>
            <span className="num" style={{ fontSize: 18, fontWeight: 700 }}>{euro(c.totale)} €</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', color: 'var(--sec)' }}>
            <span className="sg-etichetta">PAGATO ORA</span>
            <span className="num">{euro(c.pagato)} €</span>
          </div>
          {/* Quel che resta da pagare non è un errore: un acconto si fa apposta. */}
          <div className="row" style={{ justifyContent: 'space-between', color: c.netto > 0 ? 'var(--text)' : 'var(--sec)' }}>
            <span className="sg-etichetta">NETTO A PAGARE</span>
            <span className="num">{euro(c.netto)} €</span>
          </div>
        </div>
      )}

      {!conQuota && (
        <span style={{ fontSize: 14, color: 'var(--sec)' }}>Senza la QUOTA ASSOCIATIVA questa ricevuta non cambia se è in regola: conta solo la quota. Un «Trimestre» o un «Annuale» col nome del corso lo segna pagato.</span>
      )}

      {guaio && <span role="alert" style={{ fontSize: 15, color: 'var(--rosso-testo)' }}>{guaio}</span>}
      {/* Non blocca: due versamenti uguali possono esserci davvero. */}
      {dati && avvisoDoppione(dati) && <span style={{ fontSize: 15, color: 'var(--giallo-testo)' }}>{avvisoDoppione(dati)}</span>}
      {avvisa.length > 0 && (
        <span style={{ fontSize: 15, color: 'var(--giallo-testo)' }}>
          {avvisaTesto}: si può fare lo stesso, ma {avvisa.length > 1 ? 'resteranno vuoti' : 'resterà vuoto'}.
        </span>
      )}
      {bloccaTesto && (
        <span id="rc-motivo" style={{ fontSize: 15, color: 'var(--rosso-testo)' }}>
          {bloccaTesto}.
        </span>
      )}
      {!guaio && !bloccaTesto && <span style={{ fontSize: 15, color: 'var(--sec)' }}>Fatta la ricevuta, non si cambia più: se è sbagliata si annulla e se ne fa un’altra.</span>}

      <div className="sg-scheda-piede">
        <button type="button" className="sg-btn sg-btn-linea grow" onClick={onLasciaStare}>
          Lascia stare
        </button>
        <button type="button" className="sg-btn sg-btn-rosso grow" disabled={!!guaio || !dati || !!bloccaTesto} aria-describedby={bloccaTesto ? 'rc-motivo' : undefined} onClick={emetti}>
          Fai la ricevuta
        </button>
      </div>
    </div>
  )
}

/** I dati dell'associazione in testa alle ricevute, e la dicitura: da IMPOSTAZIONI. */
export function EnteRicevute({ d }: { d: DatiSegreteria }) {
  const ente = useCarica(() => d.enteRicevute(), [d])
  const { avviso, fai } = useAvviso()
  const [b, setB] = useState<EnteRicevuta | null>(null)
  const e = b ?? ente.dato
  useBozza(!!b && !!ente.dato && enteCambiato(ente.dato, b), 'Chi fa le ricevute')

  const campo = (k: keyof EnteRicevuta, etichetta: string, max = 120, largo = false) => (
    <Campo id={`en-${k}`} etichetta={etichetta} largo={largo}>
      <input id={`en-${k}`} className="sg-campo" maxLength={max} value={e?.[k] ?? ''} disabled={!e} onChange={(x) => e && setB({ ...e, [k]: x.target.value })} />
    </Campo>
  )

  return (
    <section aria-label="Chi fa le ricevute" className="sg-riquadro">
      <span className="ob sg-riquadro-titolo">CHI FA LE RICEVUTE</span>
      <span className="sg-sotto">Va in testa a ognuna. Quelle già fatte restano come erano.</span>
      {ente.guaio && <Guaio testo={ente.guaio} />}
      <div className="sg-due">
        {campo('nome', 'ASSOCIAZIONE', 120, true)}
        {campo('indirizzo', 'INDIRIZZO', 160, true)}
        {campo('cap', 'CAP', 5)}
        {campo('comune', 'COMUNE', 80)}
        {campo('codiceFiscale', 'CODICE FISCALE', 16)}
        {campo('partitaIva', 'PARTITA IVA · FACOLTATIVA', 11)}
        {campo('rasd', 'NUMERO RASD · FACOLTATIVO', 20)}
      </div>
      <Campo id="en-dicitura" etichetta="DICITURA IN FONDO">
        <textarea id="en-dicitura" className="sg-campo" rows={3} maxLength={600} value={e?.dicitura ?? ''} disabled={!e} onChange={(x) => e && setB({ ...e, dicitura: x.target.value })} style={{ minHeight: 72, paddingTop: 8 }} />
      </Campo>
      {b && (
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="sg-btn sg-btn-linea grow" onClick={() => setB(null)}>
            Lascia stare
          </button>
          <Tasto
            tono="pieno"
            className="grow"
            disabled={!b.nome.trim() || !b.codiceFiscale.trim()}
            onClick={() =>
              void fai(
                () =>
                  d.salvaEnteRicevute(
                    Object.fromEntries(Object.entries(b).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]).filter(([, v]) => v)) as unknown as EnteRicevuta,
                  ),
                'Dati delle ricevute salvati',
                async () => {
                  await ente.ricarica()
                  setB(null)
                },
              )
            }
          >
            Salva
          </Tasto>
        </div>
      )}
      {avviso}
    </section>
  )
}
