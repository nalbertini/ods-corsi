import { useFonts } from 'expo-font'
import { useEffect, useMemo, useRef, useState } from 'react'
import { StatusBar } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { annulla, chiediAvvisi } from './src/avvisi'
import { Cronometro } from './src/Cronometro'
import { Elenco, scheda } from './src/Elenco'
import { durata, fasi, fasiConto, riprendibile, senza, type IdTimer, type Memoria } from './src/lib/motore'
import { leggi, scrivi } from './src/memoria'
import { Regola, RegolaConto } from './src/Regola'
import { SchermoTimer } from './src/SchermoTimer'
import { TITOLO } from './src/stile'
import { preparaAudio } from './src/suoni'

type Pagina =
  | { dove: 'elenco' }
  | { dove: 'regola'; id: IdTimer }
  | { dove: 'timer'; id: IdTimer; da: number; corre: boolean; giri: number[] }

const fasiDi = (id: IdTimer, m: Memoria) => (id === 'cronometro' ? null : id === 'conto' ? fasiConto(m.conto) : fasi(m.schemi[id]))

export default function App() {
  const [pronti, errore] = useFonts({ [TITOLO]: require('./assets/font/BigShoulders-800.ttf') })
  const [memoria, setMemoria] = useState(leggi)
  const adesso = useRef(memoria)
  const [pagina, setPagina] = useState<Pagina>({ dove: 'elenco' })

  useEffect(() => {
    // se il telefono rifiuta, il timer va lo stesso: PROVA IL SUONO dice se si sente
    preparaAudio().catch(() => {})
    // se Android ha chiuso l'app a metà, gli avvisi di quel timer sono ancora in programma
    annulla()
  }, [])

  const cambia = (x: Partial<Memoria>) => {
    adesso.current = { ...adesso.current, ...x }
    setMemoria(adesso.current)
    scrivi(adesso.current)
  }

  const aperto = pagina.dove === 'timer' ? pagina.id : null
  // le stesse fasi per tutto l'allenamento: useTimer riparte se cambiano
  const inCorso = useMemo(() => aperto && fasiDi(aperto, adesso.current), [aperto])

  const elenco = () => setPagina({ dove: 'elenco' })
  const parte = useRef(false) // un secondo tocco mentre si aspetta la risposta non conta
  const avvia = async (id: IdTimer) => {
    if (parte.current) return
    parte.current = true
    // prima di partire: la domanda di Android copre lo schermo e ferma il timer sotto
    if (id !== 'cronometro') await chiediAvvisi()
    parte.current = false
    cambia({ ultimo: id, lasciato: null })
    setPagina({ dove: 'timer', id, da: 0, corre: true, giri: [] })
  }
  const esci = () => {
    cambia({ lasciato: null })
    elenco()
  }

  const lasciato = memoria.lasciato
  const fasiLasciate = lasciato && fasiDi(lasciato.id, memoria)
  const daRiprendere = riprendibile(lasciato, fasiLasciate ? durata(fasiLasciate) : Infinity, Date.now())

  const schermata = () => {
    if (pagina.dove === 'elenco') {
      return (
        <Elenco
          memoria={memoria}
          daRiprendere={daRiprendere}
          apri={(id) => setPagina(id === 'cronometro' ? { dove: 'timer', id, da: 0, corre: false, giri: [] } : { dove: 'regola', id })}
          avvia={avvia}
          riprendi={() => lasciato && setPagina({ dove: 'timer', id: lasciato.id, da: lasciato.a, corre: false, giri: lasciato.giri ?? [] })}
          cambia={cambia}
        />
      )
    }
    const { id } = pagina
    if (pagina.dove === 'regola' && id !== 'cronometro') {
      const comune = { avvia: () => avvia(id), indietro: elenco }
      if (id === 'conto') return <RegolaConto {...comune} secondi={memoria.conto} cambia={(conto) => cambia({ conto, lasciato: senza(adesso.current.lasciato, id) })} />
      return (
        <Regola
          {...comune}
          nome={scheda(id, memoria).nome}
          valori={memoria.schemi[id]}
          cambia={(v) => cambia({ schemi: { ...memoria.schemi, [id]: v }, lasciato: senza(adesso.current.lasciato, id) })}
        />
      )
    }
    if (pagina.dove !== 'timer') return null
    if (!inCorso) {
      return (
        <Cronometro
          da={pagina.da}
          corre={pagina.corre}
          segnati={pagina.giri}
          ricorda={(a, giri) => cambia({ ultimo: 'cronometro', lasciato: { id: 'cronometro', a, quando: Date.now(), giri } })}
          esci={esci}
        />
      )
    }
    const { nome, nota } = scheda(id, memoria)
    return (
      <SchermoTimer
        nome={nome}
        nota={id === 'conto' ? '' : nota}
        fasi={inCorso}
        valori={id === 'conto' || id === 'cronometro' ? { rounds: 1, serie: 1 } : memoria.schemi[id]}
        scelte={memoria}
        da={pagina.da}
        corre={pagina.corre}
        ricorda={(a) => cambia({ lasciato: a === null ? null : { id, a, quando: Date.now() } })}
        esci={esci}
      />
    )
  }

  // se il carattere non si carica si va avanti con quello del telefono
  if (!pronti && !errore) return null
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {schermata()}
    </SafeAreaProvider>
  )
}
