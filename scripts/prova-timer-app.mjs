// ---------------------------------------------------------------------------
// Le regole dell'app del timer per telefono (timer-app/src/lib/motore.ts):
// durate, fasi, segnali, salti, limiti dei valori, ripresa e giri. Senza
// telefono e senza i node_modules di timer-app/.
//
//   node scripts/prova-timer-app.mjs
// ---------------------------------------------------------------------------
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'

let guai = 0
const ok = (cosa, avuto, voluto) => {
  const va = JSON.stringify(avuto) === JSON.stringify(voluto)
  console.log(va ? '  ✓' : '  ✗', cosa, va ? '' : `— atteso ${JSON.stringify(voluto)}, avuto ${JSON.stringify(avuto)}`)
  if (!va) guai++
}

const { outputFiles } = await build({
  entryPoints: ['timer-app/src/lib/motore.ts'],
  bundle: true,
  format: 'esm',
  write: false,
  logLevel: 'error',
  tsconfigRaw: '{}', // il tsconfig dell'app estende quello di Expo, che qui non c'è
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

const schema = (nome) => m.SCHEMI.find((s) => s.id === nome).valori
const dura = (v) => m.tempo(m.durata(m.fasi(v)))

console.log('Durate')
ok('Tabata', dura(schema('tabata')), '4:10')
ok('Tabata col recupero a 15″', dura({ ...schema('tabata'), recupero: 15 }), '4:45')
ok('HIIT 40/20', dura(schema('hiit')), '21:30')
ok('EMOM 12', dura(schema('emom')), '12:20')
ok('EMOM senza recupero: nessuna fase di recupero', m.fasi(schema('emom')).some((f) => f.tipo === 'recupero'), false)
ok('un’ora e più', m.tempo(3725), '1:02:05')

console.log('Fasi')
const due = m.fasi({ prepara: 5, lavoro: 10, recupero: 4, rounds: 2, serie: 2, riposo: 20 })
ok('ordine', due.map((f) => f.tipo[0] + f.durata).join(' '), 'p5 l10 r4 l10 r4 r20 l10 r4 l10')
ok('dopo l’ultimo lavoro non si recupera', due.at(-1).tipo, 'lavoro')
ok('round e serie dell’ultima', [due.at(-1).round, due.at(-1).serie], [2, 2])
ok('senza preparazione si parte dal lavoro', m.fasi({ ...schema('tabata'), prepara: 0 })[0].tipo, 'lavoro')
ok('a inizio fase si è nella fase nuova', m.dove(due, 5), { indice: 1, resta: 10, finito: false })
ok('un attimo prima si è ancora in quella vecchia', m.dove(due, 4.9).indice, 0)
ok('alla fine è finito', m.dove(due, 77), { indice: 8, resta: 0, finito: true })
ok('un conto è una fase sola', m.fasiConto(90).map((f) => [f.tipo, f.durata]), [['conto', 90]])

console.log('Segnali')
const corto = m.fasi({ prepara: 5, lavoro: 10, recupero: 2, rounds: 2, serie: 1, riposo: 0 })
ok(
  'tre bip, l’ultimo lungo, poi il suono della fase',
  m.segnali(corto).map((s) => `${s.a}${s.suono}`).join(' '),
  '2bip 3bip 4bipLungo 5lavoro 12bip 13bip 14bipLungo 15recupero 16bipLungo 17lavoro 24bip 25bip 26bipLungo 27fine',
)
ok('quelli passati da un attimo all’altro', m.segnaliTra(m.segnali(corto), 3.9, 5).map((s) => s.suono), ['bipLungo', 'lavoro'])
ok('lo stesso segnale non torna', m.segnaliTra(m.segnali(corto), 5, 5.2), [])
// Dopo un buco (telefono addormentato) non partono tutti insieme.
ok('dopo un buco resta solo l’ultimo', m.segnaliTra(m.segnali(corto), 1, 16.5).map((s) => s.suono), ['bipLungo'])

console.log('Salti')
ok('FASE DOPO', m.avanti(due, 7), 15)
ok('FASE DOPO dall’ultima finisce', m.avanti(due, 70), 77)
ok('FASE PRIMA torna all’inizio di questa', m.prima(due, 8), 5)
ok('FASE PRIMA entro un secondo e mezzo va alla precedente', m.prima(due, 6), 0)
ok('FASE PRIMA a due secondi dall’inizio torna all’inizio di questa', m.prima(due, 7), 5)
ok('FASE PRIMA all’inizio resta a zero', m.prima(due, 0), 0)

console.log('Limiti')
ok(
  'fuori misura si riporta dentro',
  m.neiLimiti({ prepara: -3, lavoro: 1, recupero: 9999, rounds: 0, serie: 50, riposo: Number.NaN }),
  { prepara: 0, lavoro: 5, recupero: 600, rounds: 1, serie: 20, riposo: 0 },
)
ok('sotto il minuto si va di 5″', [m.passo('lavoro', 20, 1), m.passo('lavoro', 20, -1)], [25, 15])
ok('sopra il minuto si va di 15″', [m.passo('lavoro', 60, 1), m.passo('lavoro', 60, -1)], [75, 55])
ok('i round vanno di uno e si fermano', [m.passo('rounds', 8, 1), m.passo('rounds', 1, -1)], [9, 1])
ok('il conto arriva a un’ora', m.passo('conto', 3600, 1), 3600)

console.log('Tempo che passa')
const via = m.avvia(m.FERMO, 1000)
ok('avviato', m.trascorso(via, 4500), 3.5)
ok('in pausa resta lì', m.trascorso(m.pausa(via, 4500), 99000), 3.5)
ok('riprende da dove era', m.trascorso(m.avvia(m.pausa(via, 4500), 10000), 11000), 4.5)
ok('AVVIA due volte non sposta niente', m.trascorso(m.avvia(via, 3000), 4500), 3.5)

console.log('Ripresa')
const ORA = 1_800_000_000_000
const lasciato = { id: 'tabata', a: 60, quando: ORA - 60_000 }
ok('a metà si riprende', m.riprendibile(lasciato, 250, ORA), true)
ok('nei primi 15″ no', m.riprendibile({ ...lasciato, a: 15 }, 250, ORA), false)
ok('dopo 6 ore no', m.riprendibile({ ...lasciato, quando: ORA - 6 * 3600_000 - 1 }, 250, ORA), false)
ok('finito no', m.riprendibile({ ...lasciato, a: 250 }, 250, ORA), false)
// 10″ di giri da un decimo: tra un punto segnato e l'altro mai più di 2″
let segnato = 0, buco = 0
for (let ora = 0; ora <= 10_000; ora += 100) {
  buco = Math.max(buco, ora - segnato)
  if (m.daSegnare(segnato, ora)) segnato = ora
}
ok('riaprendo si perdono al massimo 2″', buco <= 2000 && segnato > 0, true)
ok('audio tolto da più di un secondo: da quando', m.tolto(5000, 6100), 5000)
ok('fermo da poco non conta', m.tolto(5000, 5900), null)
ok('mai partito non conta', m.tolto(null, 9000), null)
ok('se non c’è niente no', m.riprendibile(null, 250, ORA), false)
ok('cambiati i suoi tempi, il punto lasciato non vale più', m.senza(lasciato, 'tabata'), null)
ok('cambiati i tempi di un altro timer resta', m.senza(lasciato, 'hiit'), lasciato)

console.log('Chi suona')
const TUTTO = { voce: true, bip: true }
ok('fuori dall’app su Android tace: suonano gli avvisi', m.daSuonare('lavoro', 20, TUTTO, true), null)
ok('nella preparazione corta niente voce, coprirebbe il via', m.daSuonare('prepara', 5, TUTTO, false), { voce: false, bip: true })
ok('in quella da 10″ sì', m.daSuonare('prepara', 10, TUTTO, false), TUTTO)
ok('un lavoro corto tiene la voce', m.daSuonare('lavoro', 5, TUTTO, false), TUTTO)
ok('voce spenta resta spenta', m.daSuonare('lavoro', 20, { voce: false, bip: true }, false), { voce: false, bip: true })
const usati = [...m.avvisi(due, 0, 0), ...m.avvisi(m.fasiConto(60), 0, 0)].map((a) => a.suono)
ok('ogni avviso ha il suo canale: senza, Android tace', usati.filter((s) => !m.CANALI.some((c) => c.id === s)), [])
const conSuono = JSON.stringify(JSON.parse(readFileSync('timer-app/app.json', 'utf8')))
ok('ogni canale ha il suo suono nell’app', m.CANALI.filter((c) => !conSuono.includes(`/${c.id}.wav`)), [])

console.log('Giri')
ok('scarti e più veloce', m.giri([38.4, 79.47, 116.29]), [
  { n: 3, scarto: 36.82, totale: 116.29, veloce: true },
  { n: 2, scarto: 41.07, totale: 79.47, veloce: false },
  { n: 1, scarto: 38.4, totale: 38.4, veloce: false },
])
ok('uno solo non è il più veloce', m.giri([10])[0].veloce, false)
ok('coi centesimi', m.tempoGiro(79.47), '01:19.47')

console.log('Memoria')
ok('niente di salvato: si parte dagli schemi', m.leggiMemoria(null).schemi.tabata, schema('tabata'))
ok('un file rovinato non blocca l’app', m.leggiMemoria('{"schemi": 3, "ultimo": "boh"').ultimo, 'tabata')
ok('un valore assurdo si riporta nei limiti', m.leggiMemoria('{"schemi":{"hiit":{"lavoro":-1}}}').schemi.hiit, { ...schema('hiit'), lavoro: 5 })
ok('un valore che non è un numero torna a quello di partenza', m.leggiMemoria('{"schemi":{"hiit":{"lavoro":"abc"}}}').schemi.hiit, schema('hiit'))
ok('senza file voce e bip sono accesi', [m.leggiMemoria(null).voce, m.leggiMemoria(null).bip], [true, true])
ok('un ricordo senza il momento non si riprende', m.leggiMemoria(JSON.stringify({ lasciato: { id: 'tabata', a: 60 } })).lasciato, null)
ok(
  'quel che si scrive si rilegge',
  m.leggiMemoria(JSON.stringify({ ...m.leggiMemoria(null), ultimo: 'conto', conto: 90, voce: false, lasciato })),
  { ...m.leggiMemoria(null), ultimo: 'conto', conto: 90, voce: false, lasciato },
)
ok(
  'del cronometro restano anche i giri, se sono numeri',
  m.leggiMemoria(JSON.stringify({ lasciato: { id: 'cronometro', a: 80, quando: ORA, giri: [38.4, 'x', 79.47] } })).lasciato,
  { id: 'cronometro', a: 80, quando: ORA, giri: [38.4, 79.47] },
)

console.log('Scritte')
const tabata = m.fasi(schema('tabata'))
ok('cosa fa il Tabata', m.nota(schema('tabata')), '20″ lavoro, 10″ recupero, 8 volte')
ok('con le serie', m.nota(schema('hiit')), '40″ lavoro, 20″ recupero, 10 volte, 2 serie')
ok('senza recupero, oltre il minuto', m.nota({ ...schema('emom'), lavoro: 90, rounds: 1 }), '1′30″ lavoro, 1 volta')
ok('a che punto sei', m.conta(tabata[5], schema('tabata')), 'VOLTA 3 DI 8')
ok('a che punto sei, con le serie', m.conta(m.fasi(schema('hiit'))[1], schema('hiit')), 'VOLTA 1 DI 10 · SERIE 1 DI 2')
ok('nel riposo la serie è fatta', m.conta(m.fasi(schema('hiit')).find((f) => f.tipo === 'riposo'), schema('hiit')), 'SERIE 1 DI 2 FATTA')
ok('nella preparazione niente', m.conta(tabata[0], schema('tabata')), '')
ok('cosa viene dopo', m.dopo(tabata, 26), 'Dopo: recupero 0:10 · Finisce tra 3:44')
ok('all’ultima fase resta solo la fine', m.dopo(tabata, 240), 'Poi hai finito')
ok('letto ad alta voce', m.aVoce(125), '2 minuti e 5 secondi')
ok('letto ad alta voce, uno solo', m.aVoce(61), '1 minuto e 1 secondo')
ok('letto ad alta voce, tondo', m.aVoce(3600), '1 ora')
// 0,2″ alla fine: si legge ancora 0:01, lo zero vuol dire finito
ok('il conto non mostra zero prima della fine', m.tempo(m.interi(0.2)), '0:01')

console.log('Avvisi a telefono bloccato')
const avvisi = m.avvisi(tabata, 26, ORA)
ok('il primo è il recupero, al suo momento', avvisi[0], { quando: ORA + 14_000, suono: 'recupero', testo: 'VOLTA 1 DI 8' })
ok('niente bip', avvisi.some((a) => a.suono.startsWith('bip')), false)
ok('l’ultimo è la fine', avvisi.at(-1), { quando: ORA + 224_000, suono: 'fine', testo: 'Bel lavoro' })
const tanti = m.avvisi(m.fasi({ ...schema('tabata'), rounds: 99 }), 0, ORA)
ok('mai più di sessanta', tanti.length, 60)
ok('la fine c’è anche quando sono troppi', tanti.at(-1).suono, 'fine')

console.log(guai ? `\n${guai} da sistemare` : '\ntutto in regola')
process.exit(guai ? 1 : 0)
