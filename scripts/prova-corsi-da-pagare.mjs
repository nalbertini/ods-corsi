// ---------------------------------------------------------------------------
// I corsi da pagare, senza browser: «in regola» guarda solo la quota; chi ha il
// trimestre (o l'annuale) di un corso scaduto deve comparire a parte.
//
//   node scripts/prova-corsi-da-pagare.mjs
//
// La regola sta in `src/lib/corsiDaPagare.ts`: dalle voci di corso delle
// ricevute (non la QUOTA) dice, per ogni iscrizione in corso a un corso a
// pagamento, se è pagato, in parte, scaduto o da pagare. `pagamentoDi` (la
// quota), il bollino QUOTA e il filtro DA PAGARE non cambiano.
// ---------------------------------------------------------------------------
process.env.TZ = 'Europe/Rome'

import { build } from 'esbuild'

const memoria = new Map()
globalThis.localStorage = {
  getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
  setItem: (k, v) => memoria.set(k, String(v)),
  removeItem: (k) => memoria.delete(k),
}
globalThis.window = { location: { search: '', hash: '' }, addEventListener() {} }

const impacchetta = async (contents) => {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: '.', loader: 'ts' },
    bundle: true, format: 'esm', write: false, logLevel: 'silent', define: { 'import.meta.env': '{}' },
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
}

let guai = 0
const ok = (cosa, avuto, voluto) => {
  const va = JSON.stringify(avuto) === JSON.stringify(voluto)
  console.log(va ? '  ✓' : '  ✗', cosa, va ? '' : `— atteso ${JSON.stringify(voluto)}, avuto ${JSON.stringify(avuto)}`)
  if (!va) guai++
}

// Il modulo che ancora non c'è non ferma la prova: la rende rossa dicendolo.
let m = {}
try {
  m = await impacchetta("export * from './src/lib/corsiDaPagare'")
} catch (e) {
  guai++
  console.log('  ✗ manca src/lib/corsiDaPagare.ts —', (e.errors?.[0]?.text ?? e.message).split('\n')[0])
}
const lib = (nome) => (typeof m[nome] === 'function' ? m[nome] : () => `manca ${nome}`)
const vociCorsiDi = lib('vociCorsiDi')
const statoCorsi = lib('statoCorsi')
const corsiDaPagare = lib('corsiDaPagare')
const corsiScaduti = lib('corsiScaduti')
const testoCorso = lib('testoCorso')
const testoCorsoBreve = lib('testoCorsoBreve')
const ric = await impacchetta("export { quoteDi } from './src/lib/ricevute'")
const seg = await impacchetta("export { pagamentoDi, comePaga, inRegola } from './src/lib/segreteria'; export { creaSegreteriaProva } from './src/lib/segreteriaProva'")

// ---- i dati ----------------------------------------------------------------
const prezzi = (p) => ({ eta: '', orari: [], prezzi: [p] })
const listino = {
  quota: 5000,
  saldoEntro: '2026-08-31',
  offerte: [],
  corsi: [
    { corso: 'Judo 3', ...prezzi({ annuale: 340, trimestre: 130 }) },
    { corso: 'Judo kids', ...prezzi({ annuale: 300, trimestre: 100 }) },
    { corso: 'MGA', ...prezzi({ annuale: 300, trimestre: 100 }) },
    { corso: 'Pilates', ...prezzi({ annuale: 200 }) },
    { corso: 'Fitness', eta: '', orari: [], prezzi: [{ etichetta: '2 GIORNI', annuale: 400 }, { etichetta: '3 GIORNI', annuale: 500 }] },
    { corso: 'Gratis', ...prezzi({ annuale: 0 }) },
    { corso: 'Interno', ...prezzi({ annuale: 100 }) },
  ],
  senzaPrezzoVaBene: ['interno'],
}
const corsi = [
  { id: 'judo3', nome: 'Judo 3' }, { id: 'kids', nome: 'Judo kids' }, { id: 'mga', nome: 'MGA' }, { id: 'pilates', nome: 'Pilates' },
  { id: 'fitness', nome: 'Fitness' }, { id: 'gratis', nome: 'Gratis' }, { id: 'interno', nome: 'Interno' }, { id: 'libero', nome: 'Corso non nel listino' },
]
const OGGI = '2026-12-16'

// Una voce di ricevuta: prezzo in centesimi, pagato di default per intero.
const voce = (descrizione, dal, al, { prezzo = 13000, pagato = prezzo } = {}) => ({
  descrizione, quantita: 1, prezzo, dal, al, pagamenti: pagato ? [{ data: '2026-09-16', importo: pagato, metodo: 'contanti' }] : [],
})
const ricevuta = (voci, extra = {}) => ({
  id: 'r' + Math.random(), anno: 2026, numero: 1, data: '2026-09-16', ente: 'ODS', intestatario: { nome: 'Laura', cognome: 'Rossi' },
  voci, anticipo: 0, totale: 0, pagato: 0, creataIl: '2026-09-16', ...extra,
})
const quotaPagata = voce('QUOTA ASSOCIATIVA', '2026-09-01', '2027-07-31', { prezzo: 5000 })
const quotaScaduta = voce('QUOTA ASSOCIATIVA', '2025-09-01', '2026-08-31', { prezzo: 5000 })
let n = 0
// Laura: attiva, iscritta a Judo 3 dal 16 settembre, quota a posto. `ricevute` diventano quote e vociCorsi come in segreteriaProva.
const persona = ({ ricevute = [], iscrizioni = [{ corsoId: 'judo3', dal: '2026-09-16' }], conVoci = true, ...extra } = {}) => ({
  id: `p${++n}`, nome: 'Laura', cognome: 'Rossi', attiva: true, creataIl: '2026-09-01', iscrizioni,
  certificato: { scade: '2027-09-01', conFile: false }, documento: true, pagamento: { stato: 'da_pagare' },
  quote: [{ anno: 2026, numero: 1, dal: '2026-09-01', al: '2027-07-31', mancano: 0 }],
  ...(conVoci ? { vociCorsi: vociCorsiDi(ricevute) } : {}),
  ...extra,
})
const trimestre = (nome, dal, al, x) => voce(`Trimestre ${nome}`, dal, al, x)
// Per confrontare senza dipendere dall'ordine delle chiavi: [corso, come, al].
const cs = (s) => (Array.isArray(s) ? s.map((x) => [x.corso, x.come, x.al ?? null]) : s)
const stati = (p, oggi = OGGI) => cs(statoCorsi(p, corsi, listino, oggi))

console.log('1. vociCorsiDi: le voci di corso delle ricevute')
{
  const r = ricevute()
  function ricevute() {
    return [
      ricevuta([quotaPagata, trimestre('Judo 3', '2026-09-16', '2026-12-15'), voce('Annuale Pilates', '2026-09-01', '2027-06-30', { prezzo: 20000, pagato: 16000 })]),
      ricevuta([trimestre('MGA', '2026-09-16', '2026-12-15')], { annullataIl: '2026-10-01' }),
    ]
  }
  const v = vociCorsiDi(r)
  ok('la QUOTA non c\'è, la ricevuta annullata non conta', Array.isArray(v) ? v.map((x) => x.descrizione) : v, ['Trimestre Judo 3', 'Annuale Pilates'])
  ok('descrizione, dal, al e quanto manca (centesimi, 0 = pagata)', Array.isArray(v) ? v.map((x) => [x.dal, x.al, x.mancano]) : v, [['2026-09-16', '2026-12-15', 0], ['2026-09-01', '2027-06-30', 4000]])
  const anticipo = vociCorsiDi([ricevuta([voce('Annuale Pilates', '2026-09-01', '2027-06-30', { prezzo: 20000, pagato: 0 })], { anticipo: 20000 })])
  ok('totale: quantità per prezzo della voce, prima di togliere il pagato (centesimi)', Array.isArray(v) ? v.map((x) => x.totale) : v, [13000, 20000])
  ok('un anticipo che copre la ricevuta: non manca niente (come quoteDi)', Array.isArray(anticipo) ? anticipo.map((x) => x.mancano) : anticipo, [0])
  ok('nessuna ricevuta: nessuna voce', vociCorsiDi([]), [])
  // L'anticipo è la prima rata dell'annuale (come `rateAnnuale`): va al corso, quel che avanza alla quota.
  // Quota 30 € e annuale 480 €, anticipo 160 €: restano 350 €, 320 sul corso (pagati 160 su 480) e 30 sulla quota.
  const quotaDaPagare = voce('QUOTA ASSOCIATIVA', '2026-09-01', '2027-07-31', { prezzo: 3000, pagato: 0 })
  const diviso = vociCorsiDi([ricevuta([quotaDaPagare, voce('Annuale Judo 3', '2026-09-01', '2027-06-30', { prezzo: 48000, pagato: 0 })], { anticipo: 16000 })])
  ok('anticipo su quota e annuale: al corso mancano 320 € (pagati 160 su 480)', Array.isArray(diviso) ? diviso.map((x) => [x.mancano, x.totale]) : diviso, [[32000, 48000]])
  const piuDelCorso = vociCorsiDi([ricevuta([quotaDaPagare, voce('Annuale Judo 3', '2026-09-01', '2027-06-30', { prezzo: 48000, pagato: 0 })], { anticipo: 49000 })])
  ok('anticipo più dell\'annuale: il corso è pagato, l\'avanzo va alla quota', Array.isArray(piuDelCorso) ? piuDelCorso.map((x) => x.mancano) : piuDelCorso, [0])
  const quote = (anticipo) => ric.quoteDi([ricevuta([quotaDaPagare, voce('Annuale Judo 3', '2026-09-01', '2027-06-30', { prezzo: 48000, pagato: 0 })], { anticipo })]).map((q) => q.mancano)
  ok('…e alla quota mancano ancora 30 €', quote(16000), [3000])
  ok('…con l\'anticipo più dell\'annuale alla quota mancano 20 €', quote(49000), [2000])
  // Trimestre 100 € e annuale 480 €, anticipo 160 €: l'anticipo è dell'annuale, il trimestre resta da pagare.
  const misto = vociCorsiDi([ricevuta([voce('Trimestre Judo 3', '2026-09-16', '2026-12-15', { prezzo: 10000, pagato: 0 }), voce('Annuale Pilates', '2026-09-01', '2027-06-30', { prezzo: 48000, pagato: 0 })], { anticipo: 16000 })])
  ok('trimestre e annuale: l\'anticipo va all\'annuale, non alla prima voce', Array.isArray(misto) ? misto.map((x) => x.mancano) : misto, [10000, 32000])
  const conAnticipo = persona({ ricevute: [ricevuta([quotaDaPagare, voce('Annuale Judo 3', '2026-09-01', '2027-06-30', { prezzo: 48000, pagato: 0 })], { anticipo: 16000 })] })
  const s = statoCorsi(conAnticipo, corsi, listino, OGGI)?.[0]
  ok('…e lo stato del corso dà al timbro mancano 320 € su 480 €', s && [s.come, s.mancano, s.totale], ['in_parte', 32000, 48000])
  const soloCorso = vociCorsiDi([ricevuta([voce('Annuale Judo 3', '2026-09-01', '2027-06-30', { prezzo: 48000, pagato: 0 })], { anticipo: 16000 })])
  ok('anticipo solo sul corso: mancano 320 € come prima', Array.isArray(soloCorso) ? soloCorso.map((x) => x.mancano) : soloCorso, [32000])
}

console.log('\n2. Trimestre scaduto: il giorno dopo `al`')
{
  const p = persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2026-12-15')])] })
  ok('15 dicembre (ultimo giorno): pagato', stati(p, '2026-12-15'), [['Judo 3', 'pagato', '2026-12-15']])
  ok('16 dicembre: scaduto, al 15 dicembre', stati(p, '2026-12-16'), [['Judo 3', 'scaduto', '2026-12-15']])
  ok('il trimestre scaduto ha la formula trimestre', statoCorsi(p, corsi, listino, '2026-12-16')?.[0]?.formula, 'trimestre')
  ok('il 15 dicembre corsiDaPagare è vuoto', corsiDaPagare(p, corsi, listino, '2026-12-15'), [])
  ok('il 16 dicembre corsiDaPagare ha il corso scaduto', cs(corsiDaPagare(p, corsi, listino, '2026-12-16')), [['Judo 3', 'scaduto', '2026-12-15']])
  ok('lo stato porta l\'id del corso', statoCorsi(p, corsi, listino, '2026-12-16')?.[0]?.corsoId, 'judo3')
}

console.log('\n3. Pagato fuori dall\'app (eccezione), senza voce del corso')
{
  const p = persona({ ricevute: [], pagamento: { stato: 'pagato', fino: '2026-12-20' } })
  ok('20 dicembre: pagato fuori dall\'app, al 20 dicembre', stati(p, '2026-12-20'), [['Judo 3', 'fuori_app', '2026-12-20']])
  ok('21 dicembre: era pagato, ora da pagare', stati(p, '2026-12-21'), [['Judo 3', 'fuori_scaduto', '2026-12-20']])
  const senzaFino = persona({ ricevute: [], pagamento: { stato: 'pagato' } })
  ok('pagato senza data: vale fino a fine stagione, come pagamentoDi', stati(senzaFino, '2027-07-31'), [['Judo 3', 'fuori_app', '2027-07-31']])
  const scaduto = persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2026-12-15')])], pagamento: { stato: 'pagato', fino: '2026-12-31' } })
  ok('voce scaduta ma eccezione ancora valida: vale l\'eccezione', stati(scaduto, '2026-12-16'), [['Judo 3', 'fuori_app', '2026-12-31']])
  ok('un\'eccezione «da pagare» non è un pagamento', stati(persona({ ricevute: [] }), OGGI), [['Judo 3', 'da_pagare', null]])
}

console.log('\n4. Due corsi, una sola voce')
{
  const p = persona({
    ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2027-03-15')])],
    iscrizioni: [{ corsoId: 'mga', dal: '2026-09-16' }, { corsoId: 'judo3', dal: '2026-09-16' }],
  })
  ok('uno per iscrizione, ordinati per nome del corso', stati(p), [['Judo 3', 'pagato', '2027-03-15'], ['MGA', 'da_pagare', null]])
  ok('solo il secondo è da pagare', cs(corsiDaPagare(p, corsi, listino, OGGI)), [['MGA', 'da_pagare', null]])
}

console.log('\n5. Quota e corsi sono due cose')
{
  const ric = [ricevuta([trimestre('Judo 3', '2026-09-16', '2026-12-15')])]
  const corsoScadutoQuotaOk = persona({ ricevute: ric })
  ok('quota a posto e corso scaduto: per pagamentoDi è pagato', seg.pagamentoDi(corsoScadutoQuotaOk, OGGI).come, 'pagato')
  ok('quota a posto e corso scaduto: comePaga resta pagato, inRegola resta vero', [seg.comePaga(corsoScadutoQuotaOk, OGGI), seg.inRegola(corsoScadutoQuotaOk, OGGI)], ['pagato', true])
  ok('…ma il corso scaduto c\'è', corsiScaduti([corsoScadutoQuotaOk], corsi, listino, OGGI), 1)
  const tutteDue = persona({ ricevute: ric, quote: [{ anno: 2025, numero: 9, dal: '2025-09-01', al: '2026-08-31', mancano: 0 }] })
  ok('quota scaduta: pagamentoDi non è pagato (DA PAGARE)', seg.comePaga(tutteDue, OGGI) !== 'pagato', true)
  ok('quota scaduta e corso scaduto: compare anche in corsiScaduti', corsiScaduti([tutteDue], corsi, listino, OGGI), 1)
}

console.log('\n6. Trimestre successivo già pagato')
{
  const avanti = persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2026-12-15'), trimestre('Judo 3', '2026-12-16', '2027-03-15')])] })
  ok('quello di oggi pagato e il prossimo pure: pagato fino al più lontano', stati(avanti, '2026-12-16'), [['Judo 3', 'pagato', '2027-03-15']])
  const anticipo = persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2026-12-15'), trimestre('Judo 3', '2026-12-20', '2027-03-20')])] })
  ok('quello di oggi scaduto e il prossimo (dal 20) già pagato: non è da pagare', stati(anticipo, '2026-12-16'), [['Judo 3', 'pagato', '2027-03-20']])
  ok('…e non è nei corsi da pagare', corsiDaPagare(anticipo, corsi, listino, '2026-12-16'), [])
}

console.log('\n7. Pagato in parte')
{
  const p = persona({ ricevute: [ricevuta([voce('Annuale Pilates', '2026-09-01', '2027-06-30', { prezzo: 20000, pagato: 16000 })])], iscrizioni: [{ corsoId: 'pilates', dal: '2026-09-01' }] })
  ok('annuale a rate, valido oggi: in parte', stati(p), [['Pilates', 'in_parte', '2027-06-30']])
  ok('mancano in centesimi', statoCorsi(p, corsi, listino, OGGI)?.[0]?.mancano, 4000)
  ok('in parte: il totale della voce, in centesimi', statoCorsi(p, corsi, listino, OGGI)?.[0]?.totale, 20000)
  ok('formula annuale', statoCorsi(p, corsi, listino, OGGI)?.[0]?.formula, 'annuale')
  // Caso 315/2026: l'annuale si chiude entro il 31 dicembre dell'anno della ricevuta (data 2026-09-16 qui).
  ok('l’annuale a rate porta la scadenza del 31 dicembre', statoCorsi(p, corsi, listino, OGGI)?.[0]?.entro, '2026-12-31')
  ok('il 31 dicembre non è ancora oltre', statoCorsi(p, corsi, listino, '2026-12-31')?.[0]?.oltre ?? false, false)
  ok('dal 1° gennaio è oltre', statoCorsi(p, corsi, listino, '2027-01-01')?.[0]?.oltre, true)
  ok('dal 1° gennaio è ancora fra i corsi da pagare, con i suoi 40 €', cs(corsiDaPagare(p, corsi, listino, '2027-01-01')), [['Pilates', 'in_parte', '2027-06-30']])
  ok('un trimestre pagato in parte non ha la scadenza di dicembre', statoCorsi(persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2027-03-15', { pagato: 5000 })])] }), corsi, listino, OGGI)?.[0]?.entro, undefined)
  ok('è fra i corsi da pagare', corsiScaduti([p], corsi, listino, OGGI), 1)
  const pagataEIn = persona({ ricevute: [ricevuta([voce('Annuale Pilates', '2026-09-01', '2027-06-30', { prezzo: 20000, pagato: 16000 }), voce('Annuale Pilates', '2026-09-01', '2027-06-30')])], iscrizioni: [{ corsoId: 'pilates', dal: '2026-09-01' }] })
  ok('una voce pagata valida batte quella in parte', stati(pagataEIn), [['Pilates', 'pagato', '2027-06-30']])
}

console.log('\n7b. Il totale di un corso da pagare è l\'annuale del listino')
{
  const daPagare = (p, l = listino) => statoCorsi(p, corsi, l, OGGI)?.[0]
  ok('da pagare: annuale del listino per 100', daPagare(persona())?.totale, 34000)
  ok('da pagare con due righe di listino: la prima con un annuale', daPagare(persona({ iscrizioni: [{ corsoId: 'fitness', dal: '2026-09-16' }] }))?.totale, 40000)
  const soloTrimestre = { ...listino, corsi: listino.corsi.map((c) => (c.corso === 'Judo 3' ? { corso: 'Judo 3', ...prezzi({ trimestre: 130 }) } : c)) }
  ok('listino senza annuale: nessun totale', [daPagare(persona(), soloTrimestre)?.come, daPagare(persona(), soloTrimestre)?.totale], ['da_pagare', undefined])
  ok('scaduto: nessun totale (non c\'è un importo da chiedere)', statoCorsi(persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2026-12-15')])] }), corsi, listino, OGGI)?.[0]?.totale, undefined)
}

console.log('\n8. Chi non c\'è: corsi gratuiti, iscrizioni finite, disattivati')
{
  const solo = (iscrizioni, extra = {}) => stati(persona({ iscrizioni, ...extra }))
  ok('corso a 0 €: nessuna riga', solo([{ corsoId: 'gratis', dal: '2026-09-16' }]), [])
  ok('corso in senzaPrezzoVaBene: nessuna riga', solo([{ corsoId: 'interno', dal: '2026-09-16' }]), [])
  ok('corso senza voce nel listino: nessuna riga', solo([{ corsoId: 'libero', dal: '2026-09-16' }]), [])
  ok('iscrizione finita: nessuna riga', solo([{ corsoId: 'judo3', dal: '2026-09-16', al: '2026-12-15' }]), [])
  ok('iscrizione che finisce oggi: c\'è ancora', solo([{ corsoId: 'judo3', dal: '2026-09-16', al: '2026-12-16' }]), [['Judo 3', 'da_pagare', null]])
  ok('iscrizione che comincia domani: ancora no', solo([{ corsoId: 'judo3', dal: '2026-12-17' }]), [])
  ok('persona disattivata: nessuna riga', solo([{ corsoId: 'judo3', dal: '2026-09-16' }], { attiva: false }), [])
  ok('persona disattivata: non conta in corsiScaduti', corsiScaduti([persona({ attiva: false })], corsi, listino, OGGI), 0)
}

console.log('\n9. Una voce scritta a mano: da controllare')
{
  const mano = (voci, extra) => persona({ ricevute: [ricevuta(voci)], ...extra })
  ok('«Lezioni private» valida oggi, corso senza voce: da controllare', stati(mano([voce('Lezioni private', '2026-09-01', '2027-06-30')])), [['Judo 3', 'da_controllare', null]])
  ok('anche senza date', stati(mano([voce('Lezioni private', undefined, undefined)])), [['Judo 3', 'da_controllare', null]])
  ok('«Trimestre» di un nome che non è di nessun corso: da controllare', stati(mano([voce('Trimestre Boh', '2026-09-01', '2027-06-30')])), [['Judo 3', 'da_controllare', null]])
  ok('una voce scritta a mano già finita: da pagare', stati(mano([voce('Lezioni private', '2026-09-01', '2026-10-30')])), [['Judo 3', 'da_pagare', null]])
  ok('la voce di un altro corso del listino non fa dubitare: da pagare', stati(mano([trimestre('MGA', '2026-09-16', '2027-03-15')])), [['Judo 3', 'da_pagare', null]])
  // Una voce che l'app non sa leggere si guarda, non si chiede: resta nella scheda, esce dai conti.
  ok('da controllare non è fra quelli da pagare', corsiScaduti([mano([voce('Lezioni private', '2026-09-01', '2027-06-30')])], corsi, listino, OGGI), 0)
}

console.log('\n10. Come si riconosce la voce del corso')
{
  const tri = (descrizione, iscr = [{ corsoId: 'judo3', dal: '2026-09-16' }]) => persona({ ricevute: [ricevuta([voce(descrizione, '2026-09-16', '2026-12-15')])], iscrizioni: iscr })
  ok('maiuscole indifferenti', stati(tri('TRIMESTRE JUDO 3')), [['Judo 3', 'scaduto', '2026-12-15']])
  ok('Annuale: formula annuale', statoCorsi(tri('Annuale Judo 3'), corsi, listino, OGGI)?.[0]?.formula, 'annuale')
  ok('Saldo: formula annuale', statoCorsi(tri('Saldo Judo 3'), corsi, listino, OGGI)?.[0]?.formula, 'annuale')
  ok('con l\'etichetta della riga di listino', stati(tri('Annuale Fitness 2 giorni', [{ corsoId: 'fitness', dal: '2026-09-16' }])), [['Fitness', 'scaduto', '2026-12-15']])
  ok('Judo 3 non è Judo kids', stati(tri('Trimestre Judo kids')), [['Judo 3', 'da_pagare', null]])
  ok('due voci scadute: vale la più recente', stati(persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-06-16', '2026-09-15'), trimestre('Judo 3', '2026-09-16', '2026-12-15')])] })), [['Judo 3', 'scaduto', '2026-12-15']])
}

console.log('\n11. Satispay: pagato, ricevuta da fare')
{
  const p = persona({ ricevute: [], satispay: 8000 })
  ok('come la quota: satispay', stati(p), [['Judo 3', 'satispay', null]])
  ok('non è da pagare', corsiDaPagare(p, corsi, listino, OGGI), [])
}

console.log('\n12. Ricevuta annullata, lettura fallita')
{
  const annullata = persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2027-03-15')], { annullataIl: '2026-10-01' })] })
  ok('la voce di una ricevuta annullata non conta: da pagare', stati(annullata), [['Judo 3', 'da_pagare', null]])
  const nonLetto = persona({ conVoci: false })
  ok('vociCorsi non c\'è: statoCorsi è undefined', statoCorsi(nonLetto, corsi, listino, OGGI), undefined)
  ok('vociCorsi non c\'è: corsiDaPagare è []', corsiDaPagare(nonLetto, corsi, listino, OGGI), [])
  ok('nessuno ha vociCorsi: corsiScaduti è undefined (il riquadro non appare)', corsiScaduti([nonLetto, persona({ conVoci: false })], corsi, listino, OGGI), undefined)
  ok('nessuna persona: corsiScaduti è undefined', corsiScaduti([], corsi, listino, OGGI), undefined)
}

console.log('\n13. corsiScaduti: quanti attivi')
{
  const scaduto = () => persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2026-12-15')])] })
  const aPosto = () => persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2027-03-15')])] })
  const due = persona({ iscrizioni: [{ corsoId: 'judo3', dal: '2026-09-16' }, { corsoId: 'mga', dal: '2026-09-16' }], ricevute: [] })
  ok('conta le persone, non i corsi: chi ne ha due vale uno', corsiScaduti([due], corsi, listino, OGGI), 1)
  ok('uno scaduto, uno a posto, uno disattivato, uno non letto', corsiScaduti([scaduto(), aPosto(), { ...scaduto(), attiva: false }, persona({ conVoci: false })], corsi, listino, OGGI), 1)
  ok('tutti a posto: 0 (non undefined)', corsiScaduti([aPosto()], corsi, listino, OGGI), 0)
}

console.log('\n14. Le parole della scheda (testoCorso)')
{
  const t = (s) => testoCorso(s)
  ok('pagato', t({ corsoId: 'kids', corso: 'Judo kids', come: 'pagato', formula: 'trimestre', al: '2027-03-31' }), { testo: 'Judo kids: pagato fino al 31 marzo 2027', tono: 'sec' })
  ok('fuori dall\'app', t({ corsoId: 'mga', corso: 'MGA', come: 'fuori_app', al: '2026-11-30' }), { testo: 'MGA: pagato fuori dall’app fino al 30 novembre 2026', tono: 'sec' })
  ok('satispay', t({ corsoId: 'x', corso: 'X', come: 'satispay' }), { testo: 'X: pagato con Satispay, ricevuta da fare', tono: 'sec' })
  ok('scaduto', t({ corsoId: 'judo3', corso: 'Judo 3', come: 'scaduto', formula: 'trimestre', al: '2026-12-15' }), { testo: 'Judo 3: scaduto il 15 dicembre 2026, da pagare', tono: 'rosso' })
  ok('fuori dall\'app scaduto', t({ corsoId: 'mga', corso: 'MGA', come: 'fuori_scaduto', al: '2026-11-30' }), { testo: 'MGA: pagata fuori dall’app fino al 30 novembre 2026, ora da pagare', tono: 'rosso' })
  ok('da pagare', t({ corsoId: 'x', corso: 'X', come: 'da_pagare' }), { testo: 'X: da pagare', tono: 'rosso' })
  ok('in parte', t({ corsoId: 'pilates', corso: 'Pilates', come: 'in_parte', formula: 'annuale', al: '2027-06-30', mancano: 4000 }), { testo: 'Pilates: pagato in parte, mancano 40 €', tono: 'giallo' })
  ok('in parte, con la scadenza di dicembre davanti', t({ corsoId: 'pilates', corso: 'Pilates', come: 'in_parte', formula: 'annuale', al: '2027-06-30', mancano: 4000, entro: '2026-12-31' }), { testo: 'Pilates: pagato in parte, mancano 40 €, da chiudere entro il 31 dicembre 2026', tono: 'giallo' })
  ok('in parte, scadenza passata', t({ corsoId: 'pilates', corso: 'Pilates', come: 'in_parte', formula: 'annuale', al: '2027-06-30', mancano: 4000, entro: '2026-12-31', oltre: true }), { testo: 'Pilates: l’annuale andava chiuso entro il 31 dicembre 2026, mancano ancora 40 €', tono: 'rosso' })
  ok('da controllare', t({ corsoId: 'x', corso: 'X', come: 'da_controllare' }), { testo: 'X: da controllare, c’è una voce scritta a mano', tono: 'giallo' })
}

console.log('\n15. Le parole dell\'elenco filtrato (testoCorsoBreve, senza anno)')
{
  const b = (s) => testoCorsoBreve(s)
  ok('scaduto', b({ corsoId: 'judo3', corso: 'Judo 3', come: 'scaduto', formula: 'trimestre', al: '2026-12-15' }), 'Judo 3: scaduto il 15 dicembre')
  ok('in parte', b({ corsoId: 'pilates', corso: 'Pilates', come: 'in_parte', al: '2027-06-30', mancano: 4000 }), 'Pilates: mancano 40 €')
  ok('fuori dall\'app', b({ corsoId: 'mga', corso: 'MGA', come: 'fuori_app', al: '2026-11-30' }), 'MGA: pagato fuori dall’app fino al 30 novembre')
  ok('da pagare', b({ corsoId: 'x', corso: 'X', come: 'da_pagare' }), 'X: da pagare')
  ok('da controllare', b({ corsoId: 'x', corso: 'X', come: 'da_controllare' }), 'X: da controllare')
}

console.log('\n16. In modalità prova ogni persona ha le voci dei corsi')
{
  const s = seg.creaSegreteriaProva()
  const persone = await s.persone()
  ok('ci sono persone', persone.length > 0, true)
  ok('vociCorsi è un elenco per tutte (letto, anche se vuoto)', persone.filter((p) => !Array.isArray(p.vociCorsi)).length, 0)
}

console.log('\n17. Col database: persone() legge le voci dei corsi dalle ricevute')
{
  const sup = await impacchetta("export { creaSegreteriaSupabase } from './src/lib/segreteriaSupabase'")
  // Un database finto: ogni catena di query risponde con la riga della sua tabella, solo alla prima pagina (tutteLeRighe si ferma alla vuota).
  const finto = (tabelle) => {
    const catena = (t, pagina = 0) => new Proxy({}, {
      get: (_, k) => k === 'then'
        ? (bene, male) => Promise.resolve(tabelle[t]?.error ? tabelle[t] : { data: pagina === 0 ? (tabelle[t]?.data ?? []) : [], error: null }).then(bene, male)
        : (...a) => catena(t, k === 'range' ? a[0] : pagina),
    })
    return { from: (t) => catena(t), rpc: async () => ({ data: null, error: null }) }
  }
  const riga = { id: 'laura', nome: 'Laura', cognome: 'Rossi', email: null, telefono: null, attiva: true, creata_il: '2026-09-01T10:00:00Z', iscrizioni: [{ corso_id: 'judo3', dal: '2026-09-16', al: null }], schede_iscritti: null }
  const ric = (voci) => ({ persona_id: 'laura', anno: 2026, numero: 1, voci, anticipo: 0 })
  const leggi = async (tabelle) => {
    try { return await sup.creaSegreteriaSupabase(finto({ persone: { data: [riga] }, ...tabelle })).persone() } catch (e) { return `errore: ${e.message}` }
  }
  const pagata = await leggi({ ricevute: { data: [ric([trimestre('Judo 3', '2026-12-16', '2027-03-15')])] } })
  ok('ricevuta col trimestre in corso: Judo 3 pagato', cs(statoCorsi(pagata[0], corsi, listino, OGGI)), [['Judo 3', 'pagato', '2027-03-15']])
  const scaduta = await leggi({ ricevute: { data: [ric([trimestre('Judo 3', '2026-09-16', '2026-12-15')])] } })
  ok('ricevuta col trimestre finito: Judo 3 scaduto', cs(statoCorsi(scaduta[0], corsi, listino, OGGI)), [['Judo 3', 'scaduto', '2026-12-15']])
  ok('…e conta nei corsi scaduti', corsiScaduti(scaduta, corsi, listino, OGGI), 1)
  const senza = await leggi({ ricevute: { data: [] } })
  ok('nessuna ricevuta: vociCorsi è un elenco vuoto, il corso è da pagare', [senza[0]?.vociCorsi, cs(statoCorsi(senza[0], corsi, listino, OGGI))], [[], [['Judo 3', 'da_pagare', null]]])
  const rotta = await leggi({ ricevute: { data: null, error: { code: '42501', message: 'permission denied' } } })
  ok('le ricevute non si leggono: vociCorsi assente', rotta[0] && 'vociCorsi' in rotta[0] ? rotta[0].vociCorsi : undefined, undefined)
  ok('…e nessuno è da pagare: il riquadro non appare', corsiScaduti(rotta, corsi, listino, OGGI), undefined)
}

console.log('\n18. In modalità prova una ricevuta emessa o annullata cambia il corso')
{
  const s = seg.creaSegreteriaProva()
  const tutte = await s.persone()
  const chi = tutte.find((p) => p.attiva && p.iscrizioni.length > 0)
  const voce = { descrizione: 'Trimestre Prova corso', quantita: 1, prezzo: 10000, dal: '2026-01-01', al: '2099-12-31', pagamenti: [{ data: '2026-01-01', importo: 10000, metodo: 'contanti' }] }
  const prima = chi.vociCorsi.length
  const r = await s.emettiRicevuta({ data: '2026-01-01', personaId: chi.id, ente: 'ODS', intestatario: { nome: chi.nome, cognome: chi.cognome }, voci: [voce], anticipo: 0 })
  const dopo = (await s.persone()).find((p) => p.id === chi.id)
  ok('dopo la ricevuta la voce del corso c\'è', dopo.vociCorsi.length === prima + 1 && dopo.vociCorsi.some((v) => v.descrizione === 'Trimestre Prova corso'), true)
  await s.annullaRicevuta(r.id)
  const annullata = (await s.persone()).find((p) => p.id === chi.id)
  ok('annullata, la voce non c\'è più', annullata.vociCorsi.some((v) => v.descrizione === 'Trimestre Prova corso'), false)
}

console.log('\n19. Casi al limite delle date')
{
  ok('una voce senza date: vale sempre, pagata', cs(statoCorsi(persona({ ricevute: [ricevuta([trimestre('Judo 3', undefined, undefined)])] }), corsi, listino, OGGI)), [['Judo 3', 'pagato', null]])
  ok('una voce senza date pagata a metà: in parte', cs(statoCorsi(persona({ ricevute: [ricevuta([trimestre('Judo 3', undefined, undefined, { pagato: 5000 })])] }), corsi, listino, OGGI)), [['Judo 3', 'in_parte', null]])
  const futura = persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-12-20', '2027-03-20', { pagato: 5000 })])] })
  ok('un trimestre pagato in parte che comincia fra quattro giorni non è «in parte» oggi', cs(statoCorsi(futura, corsi, listino, OGGI)), [['Judo 3', 'da_pagare', null]])
}

console.log('\n21. Il corso archiviato: conta solo fino al giorno in cui si è archiviato')
{
  // Judo 3 archiviato il 30 ottobre: quel che era dovuto allora resta da riscuotere, dopo non matura più niente.
  const archiviati = corsi.map((c) => (c.id === 'judo3' ? { ...c, attivo: false, archiviatoIl: '2026-10-30' } : c))
  const st = (p, oggi = OGGI) => cs(statoCorsi(p, archiviati, listino, oggi))
  const coperto = persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2026-12-15')])] })
  ok('trimestre che copriva il giorno dell\'archiviazione: non diventa «scaduto» dopo', st(coperto), [['Judo 3', 'pagato', '2026-12-15']])
  ok('… e non è da pagare né da sollecitare', corsiDaPagare(coperto, archiviati, listino, OGGI), [])
  const coperto2 = persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-09-16', '2026-12-15')])], iscrizioni: [{ corsoId: 'judo3', dal: '2026-09-16' }, { corsoId: 'mga', dal: '2026-09-16' }] })
  ok('DA FARE non lo conta fra chi ha corsi da pagare', corsiScaduti([coperto], archiviati, listino, OGGI), 0)
  ok('un altro corso attivo non pagato resta da pagare', cs(corsiDaPagare(coperto2, archiviati, listino, OGGI)), [['MGA', 'da_pagare', null]])
  const mai = persona({ ricevute: [] })
  ok('mai pagato, con lezioni già fatte: resta da pagare', cs(corsiDaPagare(mai, archiviati, listino, OGGI)), [['Judo 3', 'da_pagare', null]])
  const scaduto = persona({ ricevute: [ricevuta([trimestre('Judo 3', '2026-07-01', '2026-09-30')])] })
  ok('scaduto prima dell\'archiviazione: resta scaduto', st(scaduto), [['Judo 3', 'scaduto', '2026-09-30']])
  const parte = persona({ ricevute: [ricevuta([voce('Annuale Judo 3', '2026-09-16', '2027-06-30', { prezzo: 34000, pagato: 20000 })])] })
  ok('pagato in parte: resta in parte', st(parte).map((x) => x.slice(0, 2)), [['Judo 3', 'in_parte']])
  const dopo = persona({ ricevute: [], iscrizioni: [{ corsoId: 'judo3', dal: '2026-11-02' }] })
  ok('iscritto dopo l\'archiviazione: non ha fatto lezioni, niente da pagare', st(dopo), [])
  const eccezione = persona({ ricevute: [], pagamento: { stato: 'pagato', fino: '2026-11-15' } })
  ok('pagato fuori dall\'app oltre il giorno dell\'archiviazione: non diventa «ora da pagare»', st(eccezione), [['Judo 3', 'fuori_app', '2026-11-15']])
  const senzaData = corsi.map((c) => (c.id === 'judo3' ? { ...c, attivo: false } : c))
  ok('archiviato senza data (database non aggiornato): come oggi', cs(statoCorsi(coperto, senzaData, listino, OGGI)), [['Judo 3', 'scaduto', '2026-12-15']])
  ok('rimesso in calendario: conta di nuovo fino a oggi', cs(statoCorsi(coperto, corsi.map((c) => (c.id === 'judo3' ? { ...c, attivo: true } : c)), listino, OGGI)), [['Judo 3', 'scaduto', '2026-12-15']])
}

console.log('\n22. Modalità prova: archiviare segna il giorno, rimetterlo in calendario lo toglie')
{
  const s = seg.creaSegreteriaProva()
  const c = (await s.corsi()).find((x) => x.attivo)
  const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' })
  await s.archiviaCorso(c.id, false)
  ok('archiviato: il giorno è oggi', (await s.corsi()).find((x) => x.id === c.id)?.archiviatoIl, oggi)
  await s.archiviaCorso(c.id, true)
  ok('di nuovo in calendario: niente giorno', (await s.corsi()).find((x) => x.id === c.id)?.archiviatoIl, undefined)
}

console.log('\n23. Più corsi: la voce «Annuale più corsi» copre tutti i corsi con l’annuale (tetto 660 €)')
{
  // Judo 3 (340) + Judo kids (300) + MGA (300) = 940 €: oltre il tetto, una voce sola da 660 €. La voce non elenca i
  // corsi: con 6 o 7 corsi passava i 120 caratteri.
  const PIU = 'Annuale più corsi'
  const tre = [{ corsoId: 'judo3', dal: '2026-09-16' }, { corsoId: 'kids', dal: '2026-09-16' }, { corsoId: 'mga', dal: '2026-09-16' }]
  const v = (descrizione, prezzo, pagato) => voce(descrizione, '2026-09-01', '2027-06-30', { prezzo, pagato })
  const dei = (voci, iscrizioni = tre) => persona({ ricevute: [ricevuta(voci)], iscrizioni })
  const sc = (p) => statoCorsi(p, corsi, listino, OGGI)
  const tutti = (come, mancano) => ['Judo 3', 'Judo kids', 'MGA'].map((c) => [c, come, mancano])
  const riassunto = (p) => (Array.isArray(sc(p)) ? sc(p).map((x) => [x.corso, x.come, x.mancano ?? 0]) : sc(p))
  ok('voce pagata (660,00 €): tutti i corsi «pagato»', riassunto(dei([v(PIU, 66000, 66000)])), tutti('pagato', 0))
  ok('voce pagata in parte (610,00 €): tutti «in_parte», mancano 50,00 €', riassunto(dei([v(PIU, 66000, 61000)])), tutti('in_parte', 5000))
  ok('…la formula resta annuale, e l’annuale va chiuso entro il 31 dicembre', sc(dei([v(PIU, 66000, 61000)]))?.map((x) => [x.formula, x.entro]), [['annuale', '2026-12-31'], ['annuale', '2026-12-31'], ['annuale', '2026-12-31']])
  ok('nessuno «da_controllare»: la voce non è «scritta a mano»', sc(dei([v(PIU, 66000, 61000)]))?.some((x) => x.come === 'da_controllare'), false)
  ok('tetto raggiunto (voce pagata): un annuale aggiunto dopo è coperto', riassunto(dei([v(PIU, 66000, 66000)], [...tre, { corsoId: 'pilates', dal: '2026-11-01' }])).filter((x) => x[0] === 'Pilates'), [['Pilates', 'pagato', 0]])
  ok('…e corsiDaPagare è vuoto', corsiDaPagare(dei([v(PIU, 66000, 66000)]), corsi, listino, OGGI), [])
  ok('con lo sconto famiglia (528,00 € su 660,00 €): pagata, tutti i corsi «pagato»', riassunto(dei([v(`${PIU} · sconto famiglia 20% su 660,00 €`, 52800, 52800)])), tutti('pagato', 0))
  ok('…in parte: mancano 128,00 €', riassunto(dei([v(`${PIU} · sconto famiglia 20% su 660,00 €`, 52800, 40000)])), tutti('in_parte', 12800))
  ok('le maiuscole e senza accento («ANNUALE PIU CORSI») valgono lo stesso', riassunto(dei([v('ANNUALE PIU CORSI', 66000, 66000)])), tutti('pagato', 0))
  ok('le voci vecchie con l’elenco («Annuale più corsi: Judo 3; …») non sono la voce più corsi', sc(dei([v('Annuale più corsi: Judo 3; MGA', 66000, 66000)]))?.some((x) => x.come === 'da_controllare'), true)
  ok('con un trimestre di un altro corso: il trimestre resta suo', riassunto(dei([v(PIU, 66000, 66000), trimestre('Pilates', '2026-10-01', '2027-01-15')], [...tre, { corsoId: 'pilates', dal: '2026-09-16' }])).filter((x) => x[0] === 'Pilates'), [['Pilates', 'pagato', 0]])
}

console.log('\n24. Judo agonisti: chi lo paga, annuale o trimestre, è coperto per tutti i suoi corsi')
{
  const conAgonisti = { ...listino, corsi: [...listino.corsi, { corso: 'Judo agonisti', eta: '', orari: [], prezzi: [{ annuale: 660, trimestre: 230 }] }] }
  // Pilates ha solo l'annuale: il trimestre di Judo agonisti copre anche lui.
  const due = [{ corsoId: 'judo3', dal: '2026-09-16' }, { corsoId: 'pilates', dal: '2026-09-16' }]
  const sc = (voci) => statoCorsi(persona({ ricevute: [ricevuta(voci)], iscrizioni: due }), corsi, conAgonisti, OGGI)
  const riassunto = (voci) => sc(voci)?.map((x) => [x.corso, x.come, x.mancano ?? 0, x.al])
  const tri = (dal, al, x) => trimestre('Judo agonisti', dal, al, { prezzo: 23000, pagato: 23000, ...x })
  const ann = (pagato) => voce('Annuale Judo agonisti', '2026-09-01', '2027-06-30', { prezzo: 66000, pagato })
  const tutti = (come, mancano, al) => ['Judo 3', 'Pilates'].map((c) => [c, come, mancano, al])
  ok('trimestre pagato (230,00 €): gli altri corsi sono pagati fino alla sua scadenza', riassunto([tri('2026-12-15', '2027-03-14')]), tutti('pagato', 0, '2027-03-14'))
  ok('annuale pagato (660,00 €): lo stesso, fino a fine corsi', riassunto([ann(66000)]), tutti('pagato', 0, '2027-06-30'))
  ok('…e corsiDaPagare è vuoto', corsiDaPagare(persona({ ricevute: [ricevuta([ann(66000)])], iscrizioni: due }), corsi, conAgonisti, OGGI), [])
  ok('annuale pagato in parte (330,00 €): in parte, mancano 330,00 €', riassunto([ann(33000)]), tutti('in_parte', 33000, '2027-06-30'))
  ok('trimestre finito: gli altri corsi sono scaduti con lui', riassunto([tri('2026-09-01', '2026-11-30')]), tutti('scaduto', 0, '2026-11-30'))
  ok('un corso qualunque (Judo kids) non copre gli altri', riassunto([trimestre('Judo kids', '2026-12-01', '2027-02-28')])?.map((x) => x[1]), ['da_pagare', 'da_pagare'])
  ok('Pesi agonisti non è Judo agonisti: non copre gli altri', riassunto([trimestre('Pesi agonisti', '2026-12-01', '2027-02-28')])?.some((x) => x[1] === 'pagato'), false)

  const satispay = (nome) => statoCorsi(persona({ ricevute: [], iscrizioni: due, satispayCorsi: ['pagato'] }), [...corsi, { id: 'pagato', nome }], conAgonisti, OGGI)?.map((x) => x.come)
  ok('pagato con Satispay, ricevuta da fare: anche gli altri corsi sono pagati con Satispay', satispay('Judo agonisti'), ['satispay', 'satispay'])
  ok('…un corso qualunque con Satispay non copre gli altri', satispay('Judo kids'), ['da_pagare', 'da_pagare'])

  const unaVolta = (stati) => m.restiUnaVolta(stati).map((x) => [x.corso, x.mancano ?? 0])
  ok('il resto della stessa voce si dice una volta, coi nomi dei corsi insieme', unaVolta(sc([ann(33000)])), [['Judo 3 + Pilates', 33000]])
  ok('due corsi con un resto ciascuno restano due', unaVolta(sc([voce('Annuale Judo 3', '2026-09-01', '2027-06-30', { prezzo: 34000, pagato: 10000 }), voce('Annuale Pilates', '2026-09-01', '2027-06-30', { prezzo: 20000, pagato: 10000 })])), [['Judo 3', 24000], ['Pilates', 10000]])
}

console.log('\n25. Le rate dello stesso annuale su più ricevute si sommano')
{
  const FINE = '2027-06-30'
  // [data della ricevuta, prezzo, pagato, altro]: una ricevuta con una voce sola.
  const rate = (nome, ...righe) =>
    righe.map(([data, prezzo, pagato, { dal = '2026-09-01', al = FINE, nome: suo = nome, ...extra } = {}]) => ricevuta([voce(suo, dal, al, { prezzo, pagato })], { data, ...extra }))
  const conto = (r) => vociCorsiDi(r).map((v) => [v.mancano, v.totale])
  const A = 'Annuale Judo 3'
  ok('660,00 €: 330,00 € e poi 165,00 €, mancano 165,00 €', conto(rate(A, ['2026-09-16', 66000, 33000], ['2026-11-16', 66000, 16500])), [[16500, 66000]])
  ok('tre rate uguali: pagato', conto(rate(A, ['2026-09-16', 66000, 22000], ['2026-10-16', 66000, 22000], ['2026-11-16', 66000, 22000])), [[0, 66000]])
  ok('la seconda ricevuta col prezzo del solo resto, tutta pagata: pagato', conto(rate(A, ['2026-09-16', 39000, 19500], ['2026-11-16', 19500, 19500])), [[0, 39000]])
  ok('la seconda col prezzo della sola rata: mancano 50,00 €, non è pagato', conto(rate(A, ['2026-09-16', 50000, 30000], ['2026-11-16', 15000, 15000])), [[5000, 50000]])
  ok('le ricevute dalla più nuova: stesso conto', conto(rate(A, ['2026-11-16', 15000, 15000], ['2026-09-16', 50000, 30000])), [[5000, 50000]])
  ok('maiuscole, sconto famiglia in coda e data d’inizio diversa: è lo stesso annuale', conto(rate(A, ['2026-09-16', 39000, 19500], ['2026-11-16', 19500, 19500, { nome: 'ANNUALE JUDO 3 · sconto famiglia 20% su 243,75 €', dal: '2026-11-16' }])), [[0, 39000]])
  ok('pagato più del prezzo: non manca niente, mai sotto zero', conto(rate(A, ['2026-09-16', 50000, 40000], ['2026-11-16', 50000, 20000])), [[0, 50000]])
  ok('l’anticipo della prima ricevuta conta', conto(rate(A, ['2026-09-16', 50000, 0, { anticipo: 15000 }], ['2026-11-16', 50000, 15000])), [[20000, 50000]])
  const giaDato = ['2026-11-16', 66000, 16500, { anticipo: 33000 }]
  ok('«già dato prima» sulla seconda è la rata della prima: non si conta due volte', conto(rate(A, ['2026-09-16', 66000, 33000], giaDato)), [[16500, 66000]])
  ok('…nemmeno con le ricevute dalla più nuova', conto(rate(A, giaDato, ['2026-09-16', 66000, 33000])), [[16500, 66000]])
  ok('…o fatte lo stesso giorno', conto(rate(A, giaDato, ['2026-11-16', 66000, 33000])), [[16500, 66000]])
  ok('«già dato prima» più alto delle ricevute di prima: vale quello', conto(rate(A, ['2026-10-28', 50000, 15000, { anticipo: 15000 }], ['2026-12-10', 50000, 15000, { anticipo: 35000 }])), [[0, 50000]])
  ok('una ricevuta annullata non si somma', conto(rate(A, ['2026-09-16', 66000, 33000], ['2026-11-16', 66000, 16500, { annullataIl: '2026-11-17' }])), [[33000, 66000]])
  ok('due stagioni sono due annuali', conto(rate(A, ['2025-09-16', 50000, 50000, { al: '2026-06-30' }], ['2026-09-16', 50000, 10000])), [[0, 50000], [40000, 50000]])
  ok('due corsi restano due', conto([...rate(A, ['2026-09-16', 50000, 10000]), ...rate('Annuale MGA', ['2026-09-16', 30000, 10000])]), [[40000, 50000], [20000, 30000]])
  ok('due trimestri uguali non si sommano', conto(rate('Trimestre Judo 3', ['2026-09-16', 19000, 15000], ['2026-12-16', 19000, 4000])), [[4000, 19000], [15000, 19000]])
  ok('senza la data di fine non si sa di quale stagione: non si sommano', conto(rate(A, ['2026-09-16', 50000, 10000, { al: null }], ['2026-11-16', 50000, 10000, { al: null }])), [[40000, 50000], [40000, 50000]])

  const stato = (r, oggi = OGGI) => statoCorsi(persona({ ricevute: r }), corsi, listino, oggi)?.map((x) => [x.come, x.mancano ?? 0, x.entro ?? null])
  const aCavallo = rate(A, ['2027-01-10', 50000, 15000], ['2026-09-16', 50000, 15000])
  ok('lo stato del corso dice il resto vero, da chiudere entro l’anno della prima ricevuta', stato(aCavallo, '2027-01-12'), [['in_parte', 20000, '2026-12-31']])
}

console.log(guai ? `\n${guai} ${guai === 1 ? 'cosa non torna' : 'cose non tornano'}` : '\nTUTTO A POSTO')
process.exit(guai ? 1 : 0)
