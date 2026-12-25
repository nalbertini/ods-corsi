import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import { Platform, Vibration } from 'react-native'
import { tolto, type Suono } from './lib/motore'

const IOS = Platform.OS === 'ios'

// iPhone: suona anche col silenzioso e a schermo bloccato, sopra la musica degli altri.
// Android: la musica si abbassa solo mentre suona un segnale.
export const preparaAudio = () =>
  setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: IOS,
    interruptionMode: IOS ? 'mixWithOthers' : 'duckOthers',
  })

const toni: Partial<Record<Suono, AudioPlayer>> = {
  bip: createAudioPlayer(require('../assets/suoni/bip.wav')),
  bipLungo: createAudioPlayer(require('../assets/suoni/bip_lungo.wav')),
  prepara: createAudioPlayer(require('../assets/suoni/prepara.wav')),
  lavoro: createAudioPlayer(require('../assets/suoni/lavoro.wav')),
  recupero: createAudioPlayer(require('../assets/suoni/recupero.wav')),
  riposo: createAudioPlayer(require('../assets/suoni/riposo.wav')),
  fine: createAudioPlayer(require('../assets/suoni/fine.wav')),
}

// Le clip hanno in testa il silenzio che serve a non coprire il tono.
const voci: Partial<Record<Suono, AudioPlayer>> = {
  prepara: createAudioPlayer(require('../assets/suoni/voce_intro.mp3')),
  lavoro: createAudioPlayer(require('../assets/suoni/voce_lavoro.mp3')),
  recupero: createAudioPlayer(require('../assets/suoni/voce_recupero.mp3')),
  riposo: createAudioPlayer(require('../assets/suoni/voce_riposo.mp3')),
  fine: createAudioPlayer(require('../assets/suoni/voce_completato.mp3')),
}

function daCapo(p: AudioPlayer | undefined) {
  p?.seekTo(0).then(() => p.play()).catch(() => {}) // un suono perso non deve fermare il timer
}

export interface Scelte {
  voce: boolean
  bip: boolean
}

export function suona(suono: Suono, { voce, bip }: Scelte) {
  if (bip) daCapo(toni[suono])
  if (voce) {
    zitti()
    daCapo(voci[suono])
  }
}

/** Ferma la voce a metà: serve quando si mette in pausa o si salta fase. */
export function zitti() {
  for (const v of Object.values(voci)) if (v.playing) v.pause()
}

export const vibra = (suono: Suono) => Vibration.vibrate(suono === 'fine' ? [0, 500, 200, 500] : 400)

// --- iPhone a schermo bloccato ---------------------------------------------------
// iOS lascia viva l'app solo finché suona qualcosa: mentre il timer corre gira un
// silenzio. Se si ferma senza che l'abbiamo fermato noi, l'audio l'ha preso una
// chiamata o una sveglia, oppure si sono staccate le cuffie: il timer va in pausa.

const silenzio = IOS ? createAudioPlayer(require('../assets/suoni/silenzio.wav')) : null
if (silenzio) silenzio.loop = true
let vivo: number | null = null
let spegni: ReturnType<typeof setTimeout> | undefined

export function tieniVivo(si: boolean) {
  vivo = null
  clearTimeout(spegni)
  if (si) silenzio?.play()
  // qualche secondo in più, se no a schermo bloccato la voce di fine si tronca
  else spegni = setTimeout(() => silenzio?.pause(), 6000)
}

/** Da chiamare di continuo mentre il timer corre: dice da quando l'audio ci è stato tolto, o null. */
export function audioTolto(ora: number): number | null {
  if (!silenzio) return null
  if (silenzio.playing) vivo = ora
  return tolto(vivo, ora)
}
