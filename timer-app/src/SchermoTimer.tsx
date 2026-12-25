import { useEffect } from 'react'
import { AccessibilityInfo, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { conferma, Fila, Tasto, Titolo, useIndietro } from './comune'
import { aVoce, avanti, conta, dopo, dove, durata, interi, prima, tempo, type Fase, type Valori } from './lib/motore'
import { C, FASI, TITOLO, type Stato } from './stile'
import type { Scelte } from './suoni'
import { useTimer } from './useTimer'

export function SchermoTimer({ nome, nota, fasi, valori, scelte, da, corre, ricorda, esci }: {
  nome: string
  nota: string
  fasi: Fase[]
  valori: Pick<Valori, 'rounds' | 'serie'>
  scelte: Scelte
  da: number
  corre: boolean
  ricorda: (a: number | null) => void
  esci: () => void
}) {
  const timer = useTimer({ fasi, scelte, da, corre, ricorda })
  const { t, finito, inCorso } = timer
  const bordi = useSafeAreaInsets()
  const { width, height, fontScale } = useWindowDimensions()
  const largo = width > height

  const { indice, resta } = dove(fasi, t)
  const fase = fasi[indice]
  const stato: Stato = finito ? 'finito' : inCorso ? fase.tipo : 'pausa'
  const { parola, tinta, su } = FASI[stato]
  const secondi = finito ? durata(fasi) : interi(resta)
  const cifre = tempo(secondi)

  const chiudi = () => {
    if (finito) return esci()
    conferma('Vuoi uscire dal timer?', 'Esci', esci)
  }
  useIndietro(chiudi)

  useEffect(() => {
    if (finito) ricorda(null)
  }, [finito])

  // con la voce spenta il cambio di fase lo dice il lettore dello schermo
  useEffect(() => {
    if (!scelte.voce) AccessibilityInfo.announceForAccessibility(parola)
  }, [parola])

  const ricomincia = () => timer.salta(0, true)
  const colonna = largo ? width * 0.62 : width
  // di traverso le cifre prendono quel che resta sotto la fascia e sopra le due righe di scritte
  const alto = largo ? (height - bordi.top - bordi.bottom - 104 - 90 * Math.min(fontScale, 1.6)) / 1.05 : height * 0.34
  const corpo = Math.min((colonna - 48) / (cifre.length * 0.5), alto)

  const fascia = (
    <View style={[s.fascia, { backgroundColor: tinta }]}>
      <Titolo corpo={44} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={{ color: su, letterSpacing: 6 }}>
        {parola}
      </Titolo>
    </View>
  )

  return (
    <View
      style={[
        s.schermo,
        { borderColor: tinta, paddingTop: bordi.top, paddingBottom: bordi.bottom, paddingLeft: bordi.left, paddingRight: bordi.right },
        largo && { flexDirection: 'row' },
      ]}
    >
      <View style={{ flex: 1 }}>
        <View style={s.testa}>
          <View>
            <Tasto scritta="ESCI" su={chiudi} />
          </View>
          {largo ? (
            fascia
          ) : (
            <Titolo corpo={24} numberOfLines={1} style={{ flexShrink: 1 }}>
              {nome}
            </Titolo>
          )}
        </View>
        {!largo && <View style={{ flexDirection: 'row', paddingHorizontal: 12 }}>{fascia}</View>}
        <View style={s.centro}>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            accessibilityRole="timer"
            accessibilityLabel={aVoce(secondi)}
            style={[s.cifre, { fontSize: corpo, lineHeight: corpo * 1.05 }]}
          >
            {cifre}
          </Text>
          <Titolo corpo={32} maxFontSizeMultiplier={1.3} style={{ textAlign: 'center' }}>
            {finito ? 'BEL LAVORO' : conta(fase, valori)}
          </Titolo>
          <Text maxFontSizeMultiplier={1.6} style={s.dopo}>
            {finito ? nota : inCorso ? dopo(fasi, t) : `${FASI[fase.tipo].parola} · Finisce tra ${tempo(interi(durata(fasi) - t))}`}
          </Text>
        </View>
      </View>
      <View style={[s.sotto, largo && { width: width * 0.34, alignSelf: 'center' }]}>
        {!inCorso && (
          <>
            {!finito && fasi.length > 1 && (
              <Fila>
                <Tasto scritta="FASE PRIMA" su={() => timer.salta(prima(fasi, t), false)} />
                <Tasto scritta="FASE DOPO" su={() => timer.salta(avanti(fasi, t), false)} />
              </Fila>
            )}
            <Tasto scritta="RICOMINCIA" su={() => (finito ? ricomincia() : conferma('Vuoi ricominciare da capo?', 'Ricomincia', ricomincia))} />
          </>
        )}
        <Tasto
          grande
          scritta={finito ? 'FATTO' : inCorso ? 'PAUSA' : 'RIPRENDI'}
          tinta={tinta}
          scrittaTinta={su}
          su={finito ? esci : inCorso ? timer.ferma : timer.vai}
        />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: C.fondo, borderWidth: 10 },
  testa: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  fascia: { flex: 1, minHeight: 72, paddingHorizontal: 12, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 12 },
  cifre: { fontFamily: TITOLO, color: C.testo, fontVariant: ['tabular-nums'], textAlign: 'center' },
  dopo: { fontSize: 18, fontWeight: '500', color: C.tenue, textAlign: 'center' },
  sotto: { padding: 12, gap: 10 },
})
