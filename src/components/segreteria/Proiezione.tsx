import { importoConMeno } from '../../lib/bilancio'
import type { RigaMovimento, VoceContabile } from '../../lib/contabilita'
import { VOCE_COMPENSI } from '../../lib/compensi'
import { proiezioneCostiFissi, proiezioneIncassi } from '../../lib/proiezione'
import type { DatiSegreteria } from '../../lib/segreteria'
import { SchedaPiena, useCarica } from './comune'

const soldi = (c: number | null) => (c === null ? '—' : importoConMeno(c))
const giorno = (g: string) => new Date(`${g}T12:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })
/** «2027-01» → «Gennaio 2027». */
const nomeMese = (m: string) => {
  const t = new Date(`${m}-15T12:00:00Z`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  return t[0].toUpperCase() + t.slice(1)
}
const persone = (n: number) => `${n} ${n === 1 ? 'persona' : 'persone'}`

/**
 * Il cassetto «Proiezione» di BILANCIO: da incassare da chi paga a trimestre e costi fissi
 * dei prossimi mesi (`lib/proiezione.ts`). Sola lettura. Persone, corsi e listino si leggono
 * solo qui, all'apertura: chi apre BILANCIO senza la proiezione non li scarica.
 */
export function Proiezione({ d, righe, voci, oggi, onVoci, onChiudi }: { d: DatiSegreteria; righe: RigaMovimento[]; voci: VoceContabile[]; oggi: string; onVoci: () => void; onChiudi: () => void }) {
  const tutte = useCarica(() => d.persone(), [d])
  const corsi = useCarica(() => d.corsi(), [d])
  const listino = useCarica(() => d.listino(), [d])
  const guaio = tutte.guaio ?? corsi.guaio ?? listino.guaio
  const inc = tutte.dato && corsi.dato && listino.dato ? proiezioneIncassi(tutte.dato, corsi.dato, listino.dato.listino, oggi) : undefined
  const costi = proiezioneCostiFissi(righe, voci, oggi)
  const annoPrima = costi.mesi[0]?.come.slice(0, 4)
  const periodo = `${nomeMese(costi.dal).split(' ')[0].slice(0, 3).toUpperCase()}–${nomeMese(costi.al).toUpperCase()}`

  return (
    <SchedaPiena etichetta="Proiezione" torna="Il bilancio" onTorna={onChiudi}>
      <div className="stack" style={{ gap: 16 }}>
        {/* Il tasto ✕ per chiudere è già di SchedaPiena. */}
        <div className="stack" style={{ gap: 4 }}>
          <h2 className="ob" style={{ margin: 0, fontSize: 30 }}>Proiezione</h2>
          <span className="sg-sotto">Una stima per sapere cosa entra e cosa esce nei prossimi mesi, non il bilancio. Calcolata il {giorno(oggi)}.</span>
        </div>

        <span className="sg-etichetta">DA INCASSARE DAI TRIMESTRALI</span>
        <span className="sg-sotto">Chi paga a trimestre: quel che manca del trimestre in corso e i rinnovi fino al 30 giugno, nel mese in cui comincia il trimestre. L’importo è quello dell’ultimo trimestre pagato, sconti compresi. Nessun nome: chi manca si vede in PAGAMENTI.</span>
        {guaio ? (
          <p role="alert" className="sg-sotto">{guaio}</p>
        ) : !tutte.dato || !corsi.dato || !listino.dato ? (
          <p role="status" className="sg-sotto">Calcolo in corso…</p>
        ) : !inc ? (
          <p role="status" className="sg-sotto">Le ricevute degli iscritti non si sono lette: riapri la proiezione tra poco.</p>
        ) : (
          <>
            <Tabella nome="Da incassare dai trimestrali" colonne={['MESE', 'DA INCASSARE', 'PERSONE']}>
              <Riga nome="Già scaduti" nota="Trimestre finito e non pagato, del tutto o in parte" valore={soldi(inc.scaduti.importo)} terzo={String(inc.scaduti.persone)} sospesa />
              {inc.mesi.map((m, i) => (
                <Riga key={m.mese} nome={nomeMese(m.mese)} nota={i === 0 ? 'Trimestri pagati in parte e rinnovi da oggi · stima' : 'Rinnovi · stima'} valore={soldi(m.importo)} terzo={String(m.persone)} />
              ))}
              <Riga nome="Totale" valore={soldi(inc.totale)} totale />
            </Tabella>
            {(inc.maiPagato.persone > 0 || inc.senzaPrezzo > 0) && (
              <div role="status" className="sg-riquadro" style={{ borderColor: 'var(--giallo-testo)' }}>
                <span className="sg-etichetta">FUORI DAL TOTALE</span>
                <span style={{ fontSize: 14 }}>
                  {inc.maiPagato.persone > 0 && `${persone(inc.maiPagato.persone)} col trimestre e nessun pagamento: dal listino sarebbero circa ${soldi(inc.maiPagato.importo)}. `}
                  {inc.senzaPrezzo > 0 && `${persone(inc.senzaPrezzo)} in un corso senza il prezzo del trimestre.`}
                </span>
                <span className="sg-sotto">Il prezzo si mette in LISTINO; chi non ha mai pagato si vede in PAGAMENTI.</span>
              </div>
            )}
          </>
        )}

        <span className="sg-etichetta">COSTI FISSI · {periodo}</span>
        <span className="sg-sotto">Solo le voci segnate come costo fisso in VOCI. Ogni mese vale quanto lo stesso mese del {annoPrima}, voce per voce. Gare, attrezzatura e spese di una volta non ci sono.</span>
        {costi.voci.length === 0 ? (
          <div role="status" className="sg-riquadro" style={{ borderColor: 'var(--giallo-testo)' }}>
            <span className="sg-etichetta">NESSUNA VOCE FISSA</span>
            <span style={{ fontSize: 14 }}>Non c’è ancora nessuna voce di uscita segnata come costo fisso, quindi qui non c’è niente da contare.</span>
            <span className="sg-sotto">Si sceglie in CONTABILITÀ → VOCI: spunta «Costo fisso» su affitto, utenze e compensi.</span>
            <div><button type="button" className="sg-btn sg-btn-linea" onClick={onVoci}>Vai a VOCI</button></div>
          </div>
        ) : (
          <>
            <Tabella nome="Costi fissi per mese" colonne={['MESE', 'COSTI FISSI', 'COME IN']}>
              {costi.mesi.map((m) => <Riga key={m.mese} nome={nomeMese(m.mese)} valore={soldi(m.importo)} terzo={nomeMese(m.come).toLowerCase()} />)}
              <Riga nome="Totale" valore={soldi(costi.totale)} totale />
            </Tabella>
            <Tabella nome="Voci contate" colonne={['VOCI CONTATE', periodo, 'IN MEDIA AL MESE']}>
              {costi.voci.map((v) => (
                <Riga
                  key={v.voce}
                  nome={v.voce}
                  nota={v.totale === null ? `Nessun dato del ${annoPrima}: non conta finché non ha un anno di movimenti` : v.voce === VOCE_COMPENSI ? 'Per cassa: conta il giorno del bonifico' : undefined}
                  valore={soldi(v.totale)}
                  terzo={soldi(v.alMese)}
                />
              ))}
            </Tabella>
            <span className="sg-sotto">Le voci si scelgono in CONTABILITÀ → VOCI.</span>
          </>
        )}
        {/* Lo spazio dell'avviso in basso, come la pagina: se no copre il Totale. */}
        <div className="sg-avviso-posto" aria-hidden="true" />
      </div>
    </SchedaPiena>
  )
}

function Tabella({ nome, colonne, children }: { nome: string; colonne: string[]; children: React.ReactNode }) {
  return (
    <div role="table" aria-label={nome} className="sg-tabella">
      <div role="row" className="sg-lista-testa sg-riga-proiezione">
        {colonne.map((c, i) => <span key={c} role="columnheader" className="sg-etichetta" style={i ? { textAlign: 'right' } : undefined}>{c}</span>)}
      </div>
      <div className="sg-tabella-corpo">{children}</div>
    </div>
  )
}

function Riga({ nome, nota, valore, terzo, totale, sospesa }: { nome: string; nota?: string; valore: string; terzo?: string; totale?: boolean; sospesa?: boolean }) {
  return (
    <div role="row" className="sg-riga-bilancio sg-riga-proiezione" data-totale={!!totale} data-sospesa={!!sospesa}>
      <span role="cell" style={{ fontSize: 15, fontWeight: totale || sospesa ? 700 : 600 }}>
        {nome}
        {nota && <span className="sg-sotto-movimento">{nota}</span>}
      </span>
      <span role="cell" className="num" style={{ fontSize: 15, fontWeight: 700, textAlign: 'right' }}>{valore}</span>
      <span role="cell" className="num" style={{ fontSize: 15, textAlign: 'right', color: 'var(--sec)' }}>{terzo ?? ''}</span>
    </div>
  )
}
