import { useState } from 'react'
import { View } from 'react-native'
import { Cella, Fila, Pagina, Tasto, Titolo, useIndietro } from './comune'
import { aVoce, CONTI, durata, fasi, tempo, type Valori } from './lib/motore'
import { C } from './stile'

type Campo = { campo: keyof Valori; etichetta: string; tinta: string }
const TEMPI: Campo[] = [
  { campo: 'prepara', etichetta: 'Preparazione', tinta: C.giallo },
  { campo: 'lavoro', etichetta: 'Lavoro', tinta: C.rosso },
  { campo: 'recupero', etichetta: 'Recupero', tinta: C.verde },
  { campo: 'rounds', etichetta: 'Quante volte', tinta: C.testo },
]
const SERIE: Campo[] = [
  { campo: 'serie', etichetta: 'Serie', tinta: C.testo },
  { campo: 'riposo', etichetta: 'Riposo tra le serie', tinta: C.blu },
]

export function Regola({ nome, valori, cambia, avvia, indietro }: {
  nome: string
  valori: Valori
  cambia: (v: Valori) => void
  avvia: () => void
  indietro: () => void
}) {
  const [piu, setPiu] = useState(valori.serie > 1)
  useIndietro(indietro)
  return (
    <Pagina titolo={nome} indietro={indietro}>
      {[...TEMPI, ...(piu ? SERIE : [])].map((c) => {
        const n = valori[c.campo]
        const quanti = c.campo === 'rounds' || c.campo === 'serie'
        return (
          <Cella
            key={c.campo}
            {...c}
            valore={n}
            mostra={quanti ? `${n}` : tempo(n)}
            voce={quanti ? `${n}` : aVoce(n)}
            cambia={(x) => cambia({ ...valori, [c.campo]: x })}
          />
        )
      })}
      {!piu && <Tasto scritta="PIÙ SERIE" su={() => setPiu(true)} />}
      <Titolo corpo={26}>DURA {tempo(durata(fasi(valori)))}</Titolo>
      <Tasto grande scritta="AVVIA" tinta={C.rosso} su={avvia} />
    </Pagina>
  )
}

export function RegolaConto({ secondi, cambia, avvia, indietro }: {
  secondi: number
  cambia: (n: number) => void
  avvia: () => void
  indietro: () => void
}) {
  useIndietro(indietro)
  return (
    <Pagina titolo="CONTO ALLA ROVESCIA" indietro={indietro}>
      <Fila>
        {CONTI.map((n) => (
          <View key={n} style={{ flexGrow: 1, flexBasis: '30%' }}>
            <Tasto scritta={tempo(n)} attivo={n === secondi} su={() => cambia(n)} />
          </View>
        ))}
      </Fila>
      <Cella campo="conto" etichetta="Quanto dura" tinta={C.rosso} valore={secondi} mostra={tempo(secondi)} voce={aVoce(secondi)} cambia={cambia} />
      <Tasto grande scritta="AVVIA" tinta={C.rosso} su={avvia} />
    </Pagina>
  )
}
