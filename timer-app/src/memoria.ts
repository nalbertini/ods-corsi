// Quel che resta sul telefono: un file solo, mai mandato da nessuna parte.
import { File, Paths } from 'expo-file-system'
import { leggiMemoria, type Memoria } from './lib/motore'

const file = new File(Paths.document, 'memoria.json')

export function leggi(): Memoria {
  try {
    return leggiMemoria(file.exists ? file.textSync() : null)
  } catch {
    return leggiMemoria(null)
  }
}

export function scrivi(m: Memoria) {
  try {
    file.write(JSON.stringify(m))
  } catch {
    // telefono pieno: il timer va avanti lo stesso, si perde solo il ricordo
  }
}
