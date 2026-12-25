import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Fila, Pagina, Tasto, Titolo } from './comune'
import { aVoce, durata, fasi, nota, SCHEMI, tempo, type IdTimer, type Memoria } from './lib/motore'
import { C } from './stile'
import { suona } from './suoni'

export function scheda(id: IdTimer, m: Memoria): { nome: string; nota: string; durata: number | null } {
  if (id === 'conto') return { nome: 'CONTO ALLA ROVESCIA', nota: 'Scegli quanto', durata: m.conto }
  if (id === 'cronometro') return { nome: 'CRONOMETRO', nota: 'Parte da zero, segna i giri', durata: null }
  const nome = SCHEMI.find((s) => s.id === id)?.nome ?? id
  return { nome: nome.toUpperCase(), nota: nota(m.schemi[id]), durata: durata(fasi(m.schemi[id])) }
}

export function Elenco({ memoria: m, daRiprendere, apri, avvia, riprendi, cambia }: {
  memoria: Memoria
  daRiprendere: boolean
  apri: (id: IdTimer) => void
  avvia: (id: IdTimer) => void
  riprendi: () => void
  cambia: (x: Partial<Memoria>) => void
}) {
  const riga = (id: IdTimer, scelto = false) => {
    const x = scheda(id, m)
    return (
      <Pressable
        key={id}
        onPress={() => apri(id)}
        accessibilityRole="button"
        accessibilityLabel={`${x.nome}, ${x.nota}${x.durata === null ? '' : `, dura ${aVoce(x.durata)}`}`}
        accessibilityHint="Apre i tempi da cambiare"
        style={({ pressed }) => [s.riga, scelto && s.scelta, pressed && { opacity: 0.7 }]}
      >
        <View style={{ flex: 1 }}>
          <Titolo corpo={24}>{x.nome}</Titolo>
          <Text style={s.nota}>{x.nota}</Text>
        </View>
        {x.durata !== null && (
          <Titolo corpo={26} maxFontSizeMultiplier={1.3} style={{ color: C.blu }}>
            {tempo(x.durata)}
          </Titolo>
        )}
      </Pressable>
    )
  }
  const titoletto = (t: string) => (
    <Titolo corpo={20} accessibilityRole="header" style={{ color: C.tenue, letterSpacing: 1 }}>
      {t}
    </Titolo>
  )
  const altri = (['conto', 'cronometro'] as const).filter((id) => id !== m.ultimo)

  return (
    <Pagina titolo="TIMER">
      {daRiprendere && m.lasciato ? (
        <>
          {titoletto('L’HAI LASCIATO A METÀ')}
          <Titolo corpo={24}>{scheda(m.lasciato.id, m).nome}</Titolo>
          <Tasto grande scritta="RIPRENDI" tinta={C.rosso} su={riprendi} />
          <Tasto scritta="RICOMINCIA" su={() => m.lasciato && avvia(m.lasciato.id)} />
        </>
      ) : (
        <>
          {titoletto('L’ULTIMO CHE HAI USATO')}
          {riga(m.ultimo, true)}
          <Tasto grande scritta="AVVIA" tinta={C.rosso} su={() => avvia(m.ultimo)} />
        </>
      )}
      {titoletto('INTERVALLI')}
      {SCHEMI.filter((x) => daRiprendere || x.id !== m.ultimo).map((x) => riga(x.id))}
      {(daRiprendere || altri.length > 0) && titoletto('ALTRI')}
      {(daRiprendere ? (['conto', 'cronometro'] as const) : altri).map((id) => riga(id))}
      {titoletto('SUONI')}
      <Fila>
        <Tasto scritta={m.voce ? 'VOCE ACCESA' : 'VOCE SPENTA'} attivo={m.voce} su={() => cambia({ voce: !m.voce })} />
        <Tasto scritta={m.bip ? 'BIP ACCESI' : 'BIP SPENTI'} attivo={m.bip} su={() => cambia({ bip: !m.bip })} />
      </Fila>
      {(m.voce || m.bip) && <Tasto scritta="PROVA IL SUONO" su={() => suona('lavoro', m)} />}
      <Text style={s.nota}>
        {Platform.OS === 'ios'
          ? 'Suona anche col telefono bloccato e col silenzioso.'
          : 'Mentre il timer va lo schermo resta acceso. Se blocchi il telefono, i cambi arrivano come notifiche: possono tardare di qualche secondo.'}
      </Text>
    </Pagina>
  )
}

const s = StyleSheet.create({
  riga: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 72,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: C.scheda,
    borderWidth: 2,
    borderColor: C.linea,
    borderRadius: 6,
  },
  scelta: { backgroundColor: C.linea, borderColor: C.blu },
  nota: { fontSize: 15, fontWeight: '500', lineHeight: 20, color: C.tenue },
})
