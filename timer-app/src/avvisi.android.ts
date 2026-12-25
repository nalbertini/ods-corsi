// Android ferma l'app quando il telefono si blocca: i cambi di fase diventano
// notifiche programmate, ognuna col suo suono.
import { requireNativeModule } from 'expo'
import * as Notifications from 'expo-notifications'
import { avvisi, CANALI, type Fase } from './lib/motore'

type Avviso = { quando: number; canale: string; titolo: string; testo: string }

// modules/avvisi: expo-notifications crea un avviso per fase, e Android fa suonare solo il primo
const nativo = requireNativeModule<{ programma(fasi: Avviso[]): void; annulla(): void }>('Avvisi')

export async function chiediAvvisi() {
  try {
    for (const c of CANALI) {
      await Notifications.setNotificationChannelAsync(c.id, {
        name: c.nome,
        importance: Notifications.AndroidImportance.HIGH,
        sound: `${c.id}.wav`,
        vibrationPattern: [0, 400],
        // volume della sveglia: si sente anche con la suoneria spenta
        audioAttributes: { usage: Notifications.AndroidAudioUsage.ALARM },
      })
    }
    await Notifications.requestPermissionsAsync()
  } catch {
    // senza avvisi il timer funziona lo stesso, a schermo acceso
  }
}

// Fatte e disfatte in un colpo solo: tornando subito nell'app non resta niente in giro.
export function programma(f: Fase[], t: number, ora: number) {
  try {
    nativo.programma(
      avvisi(f, t, ora).map((a) => ({
        quando: a.quando,
        canale: a.suono,
        titolo: CANALI.find((c) => c.id === a.suono)?.nome.toUpperCase() ?? '',
        testo: a.testo,
      })),
    )
  } catch {
    // Android può negare le sveglie precise: il timer resta giusto, ma tace a schermo spento
  }
}

export function annulla() {
  try {
    nativo.annulla()
  } catch {
    // l'app si sta chiudendo: alla prossima apertura si riprova
  }
}
