import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { conferma, Fila, Pagina, Tasto, Titolo, useIndietro } from './comune'
import { aVoce, giri, tempo, tempoGiro } from './lib/motore'
import { C, TITOLO } from './stile'
import { useTimer } from './useTimer'

const MUTO = { voce: false, bip: false }

export function Cronometro({ da, corre, segnati, ricorda, esci }: {
  da: number
  corre: boolean
  segnati: number[]
  ricorda: (a: number, giri: number[]) => void
  esci: () => void
}) {
  const [totali, setTotali] = useState(segnati)
  const timer = useTimer({ fasi: null, scelte: MUTO, da, corre, ricorda: (a) => ricorda(a, totali) })
  const { t, inCorso } = timer
  const partito = inCorso || t > 0

  const chiudi = () => (partito ? conferma('Vuoi uscire dal cronometro?', 'Esci', esci) : esci())
  useIndietro(chiudi)

  const secondi = Math.floor(t)
  return (
    <Pagina titolo="CRONOMETRO" indietro={chiudi}>
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        adjustsFontSizeToFit
        accessibilityRole="timer"
        accessibilityLabel={aVoce(secondi)}
        style={s.cifre}
      >
        {tempo(secondi)}
      </Text>
      <Tasto
        grande
        scritta={inCorso ? 'PAUSA' : partito ? 'RIPRENDI' : 'AVVIA'}
        tinta={inCorso ? C.blu : C.rosso}
        su={inCorso ? timer.ferma : timer.vai}
      />
      {partito && (
        <Fila>
          {inCorso && <Tasto scritta="GIRO" su={() => setTotali([...totali, t])} />}
          <Tasto
            scritta="AZZERA"
            su={() =>
              conferma('Vuoi azzerare il cronometro e i giri?', 'Azzera', () => {
                setTotali([])
                timer.salta(0, false)
              })
            }
          />
        </Fila>
      )}
      {giri(totali).map((g) => (
        <View key={g.n} style={s.giro} accessible>
          <Titolo corpo={20}>GIRO {g.n}</Titolo>
          <Titolo corpo={24} style={[{ marginRight: 'auto' }, g.veloce && { color: C.verde }]}>
            {tempoGiro(g.scarto)}
          </Titolo>
          <Text style={s.nota}>
            {g.veloce ? 'il più veloce · ' : ''}totale {tempoGiro(g.totale)}
          </Text>
        </View>
      ))}
    </Pagina>
  )
}

const s = StyleSheet.create({
  cifre: { fontFamily: TITOLO, fontSize: 120, lineHeight: 128, color: C.testo, fontVariant: ['tabular-nums'], textAlign: 'center' },
  giro: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: C.linea,
  },
  nota: { fontSize: 15, color: C.tenue },
})
