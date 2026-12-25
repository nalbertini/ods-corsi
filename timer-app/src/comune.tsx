import { useEffect, type ReactNode } from 'react'
import { Alert, BackHandler, Pressable, ScrollView, StyleSheet, Text, View, type TextProps } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { passo, type Valori } from './lib/motore'
import { C, TITOLO } from './stile'

/** Il carattere dei titoli. Oltre 1,6 volte le parole lunghe non starebbero su uno schermo stretto. */
export function Titolo({ corpo, style, ...resto }: TextProps & { corpo: number }) {
  return <Text maxFontSizeMultiplier={1.6} {...resto} style={[{ fontFamily: TITOLO, fontSize: corpo, color: C.testo }, style]} />
}

export function Tasto({ scritta, su, grande, tinta, scrittaTinta = '#ffffff', attivo }: {
  scritta: string
  su: () => void
  grande?: boolean
  tinta?: string // senza, il tasto è bianco col bordo blu
  scrittaTinta?: string
  attivo?: boolean // per i tasti che restano accesi
}) {
  return (
    <Pressable
      onPress={su}
      accessibilityRole="button"
      accessibilityState={attivo === undefined ? undefined : { selected: attivo }}
      style={({ pressed }) => [
        s.tasto,
        grande && s.grande,
        tinta ? { backgroundColor: tinta, borderColor: tinta } : attivo && { backgroundColor: C.linea },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Titolo corpo={grande ? 34 : 20} style={{ color: tinta ? scrittaTinta : C.blu, letterSpacing: grande ? 4 : 1, textAlign: 'center' }}>
        {scritta}
      </Titolo>
    </Pressable>
  )
}

export const Fila = ({ children }: { children: ReactNode }) => <View style={s.fila}>{children}</View>

export function Pagina({ titolo, indietro, children }: { titolo: string; indietro?: () => void; children: ReactNode }) {
  const bordi = useSafeAreaInsets()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.fondo }}
      contentContainerStyle={{
        gap: 14,
        paddingTop: bordi.top + 20,
        paddingBottom: bordi.bottom + 20,
        paddingLeft: bordi.left + 16,
        paddingRight: bordi.right + 16,
        width: '100%',
        maxWidth: 640,
        alignSelf: 'center',
      }}
    >
      <View style={s.testa}>
        {indietro && (
          <View>
            <Tasto scritta="INDIETRO" su={indietro} />
          </View>
        )}
        <Titolo corpo={indietro ? 30 : 36} accessibilityRole="header" style={{ flexShrink: 1 }}>
          {titolo}
        </Titolo>
      </View>
      {children}
    </ScrollView>
  )
}

/** Un valore con − e +. Per VoiceOver e TalkBack è un solo elemento che si alza e si abbassa. */
export function Cella({ campo, etichetta, tinta, valore, mostra, voce, cambia }: {
  campo: keyof Valori | 'conto'
  etichetta: string
  tinta: string
  valore: number
  mostra: string
  voce: string
  cambia: (n: number) => void
}) {
  const muovi = (verso: 1 | -1) => cambia(passo(campo, valore, verso))
  return (
    <View
      style={[s.cella, { borderTopColor: tinta }]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={etichetta}
      accessibilityValue={{ text: voce }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => muovi(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <Text style={s.etichetta}>{etichetta}</Text>
      <View style={s.valori}>
        <Pressable onPress={() => muovi(-1)} style={({ pressed }) => [s.passo, pressed && { opacity: 0.6 }]}>
          <Titolo corpo={30} maxFontSizeMultiplier={1.2}>−</Titolo>
        </Pressable>
        <Titolo corpo={34}>{mostra}</Titolo>
        <Pressable onPress={() => muovi(1)} style={({ pressed }) => [s.passo, pressed && { opacity: 0.6 }]}>
          <Titolo corpo={30} maxFontSizeMultiplier={1.2}>+</Titolo>
        </Pressable>
      </View>
    </View>
  )
}

/** Il tasto indietro di Android fa quel che fa il tasto sullo schermo. */
export function useIndietro(fai: () => void) {
  useEffect(() => {
    const ascolto = BackHandler.addEventListener('hardwareBackPress', () => {
      fai()
      return true
    })
    return () => ascolto.remove()
  })
}

export const conferma = (domanda: string, tasto: string, fai: () => void) =>
  Alert.alert(domanda, undefined, [
    { text: 'No, resto qui', style: 'cancel' },
    { text: tasto, style: 'destructive', onPress: fai },
  ])

const s = StyleSheet.create({
  tasto: {
    flexGrow: 1,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 8,
    justifyContent: 'center',
    backgroundColor: C.scheda,
    borderWidth: 2,
    borderColor: C.blu,
    borderRadius: 6,
  },
  grande: { minHeight: 88 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  testa: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  cella: {
    backgroundColor: C.scheda,
    borderWidth: 2,
    borderTopWidth: 4,
    borderColor: C.linea,
    borderRadius: 6,
    padding: 10,
    gap: 4,
  },
  etichetta: { fontSize: 15, fontWeight: '700', color: C.tenue, textTransform: 'uppercase' },
  valori: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  passo: { width: 56, height: 56, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: C.linea },
})
