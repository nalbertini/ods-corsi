import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AppState, Platform } from 'react-native'
import { annulla, programma } from './avvisi'
import { avvia, daSegnare, daSuonare, dove, durata, pausa, segnali, segnaliTra, trascorso, type Fase, type Orologio, type Suono } from './lib/motore'
import { audioTolto, suona, tieniVivo, vibra, zitti, type Scelte } from './suoni'

/**
 * Il tempo che passa, coi suoi segnali. `fasi` null è il cronometro: sale e non finisce mai.
 * L'ora si legge dall'orologio del telefono, non si contano i giri: un giro in ritardo non sposta niente.
 */
export function useTimer({ fasi, scelte, da, corre, ricorda }: {
  fasi: Fase[] | null
  scelte: Scelte
  da: number // secondi già fatti
  corre: boolean // se parte subito
  ricorda: (a: number) => void // per riprendere se l'app si chiude a metà
}) {
  const [orologio, setOrologio] = useState<Orologio>(() => ({ da: corre ? Date.now() : null, prima: da }))
  const [ora, setOra] = useState(() => Date.now())
  const totale = useMemo(() => (fasi ? durata(fasi) : Infinity), [fasi])
  const elenco = useMemo(() => (fasi ? segnali(fasi) : []), [fasi])
  const visto = useRef(da) // fin dove i segnali sono già suonati
  const salvato = useRef(0)
  // le funzioni e le scelte cambiano a ogni disegno, il giro no
  const ultime = useRef({ scelte, ricorda })
  ultime.current = { scelte, ricorda }

  const t = Math.min(totale, trascorso(orologio, ora))
  const finito = t >= totale
  const inCorso = orologio.da !== null

  const segnala = (suono: Suono, fase?: Fase) => {
    const con = daSuonare(suono, fase?.durata ?? 0, ultime.current.scelte, Platform.OS === 'android' && AppState.currentState !== 'active')
    if (!con) return
    suona(suono, con)
    if (suono !== 'bip' && suono !== 'bipLungo') vibra(suono)
  }

  const ferma = (quando: number) => {
    const fermo = pausa(orologio, quando)
    setOrologio(fermo)
    setOra(quando)
    ultime.current.ricorda(fermo.prima)
    zitti()
  }

  useEffect(() => {
    if (!inCorso) return
    if (fasi) {
      tieniVivo(true)
      const fase = fasi[dove(fasi, visto.current).indice]
      if (fase.inizio === visto.current) segnala(fase.tipo, fase)
    }
    activateKeepAwakeAsync().catch(() => {}) // se il telefono rifiuta, lo schermo si spegne ma il timer va
    const giro = setInterval(() => {
      const adesso = Date.now()
      const tolto = fasi && audioTolto(adesso)
      if (tolto) return ferma(tolto)
      const a = Math.min(totale, trascorso(orologio, adesso))
      for (const s of segnaliTra(elenco, visto.current, a)) segnala(s.suono)
      visto.current = a
      setOra(adesso)
      if (a >= totale) return setOrologio({ da: null, prima: totale })
      if (daSegnare(salvato.current, adesso)) {
        salvato.current = adesso
        ultime.current.ricorda(a)
      }
    }, 100)
    return () => {
      clearInterval(giro)
      tieniVivo(false)
      deactivateKeepAwake().catch(() => {})
    }
  }, [orologio]) // riparte a ogni avvio, pausa o salto; il resto non cambia mentre la schermata è aperta

  // A telefono bloccato Android ferma i giri qui sopra: ci pensano gli avvisi programmati.
  useEffect(() => {
    if (!inCorso || !fasi) return
    const ascolto = AppState.addEventListener('change', (stato) => {
      const a = trascorso(orologio, Date.now())
      if (stato === 'background') programma(fasi, a, Date.now())
      if (stato === 'active') {
        annulla()
        // i segnali passati nel frattempo li hanno suonati gli avvisi, su iPhone l'app stessa
        visto.current = Math.min(totale, a)
      }
    })
    return () => {
      ascolto.remove()
      annulla()
    }
  }, [orologio])

  useEffect(() => zitti, [])

  return {
    t,
    finito,
    inCorso,
    vai: () => {
      setOra(Date.now())
      setOrologio((o) => avvia(o, Date.now()))
    },
    ferma: () => ferma(Date.now()),
    /** Si sposta a un altro punto, fermo o in corso. */
    salta: (a: number, parti: boolean) => {
      visto.current = a
      zitti()
      setOra(Date.now())
      setOrologio({ da: parti ? Date.now() : null, prima: a })
      ultime.current.ricorda(a)
    },
  }
}
