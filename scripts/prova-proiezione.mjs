// ---------------------------------------------------------------------------
// La proiezione di BILANCIO, senza browser: quanto resta da incassare dai soci
// che pagano a trimestre (mese per mese fino a fine corsi) e i costi fissi
// mensili fino al 31/08 (solo voci di uscita segnate «costo fisso»).
//
//   node scripts/prova-proiezione.mjs
//
// La regola sta in `src/lib/proiezione.ts`. Importi in centesimi. Il segno
// «costo fisso» nel database lo prova supabase/prova/voci-fisse.sql.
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

const { proiezioneIncassi, proiezioneCostiFissi } = await impacchetta("export * from './src/lib/proiezione'")
const { vociCorsiDi } = await impacchetta("export { vociCorsiDi } from './src/lib/corsiDaPagare'")

// ---- i dati ----------------------------------------------------------------
const prezzi = (p) => ({ eta: '', orari: [], prezzi: [p] })
const listino = {
  quota: 5000, saldoEntro: '2026-08-31', offerte: [],
  corsi: [
    { corso: 'Judo 3', ...prezzi({ annuale: 340, trimestre: 130 }) },
    { corso: 'Judo kids', ...prezzi({ annuale: 300, trimestre: 100 }) },
    { corso: 'Pilates', ...prezzi({ annuale: 200 }) },
  ],
  senzaPrezzoVaBene: [],
}
const corsi = [{ id: 'judo3', nome: 'Judo 3' }, { id: 'kids', nome: 'Judo kids' }, { id: 'pilates', nome: 'Pilates' }]
const OGGI = '2026-12-19'

const voce = (descrizione, dal, al, { prezzo = 13000, pagato = prezzo } = {}) => ({
  descrizione, quantita: 1, prezzo, dal, al, pagamenti: pagato ? [{ data: '2026-09-16', importo: pagato, metodo: 'contanti' }] : [],
})
const ricevuta = (voci) => ({
  id: 'r' + Math.random(), anno: 2026, numero: 1, data: '2026-09-16', ente: 'ODS', intestatario: { nome: 'Laura', cognome: 'Rossi' },
  voci, anticipo: 0, totale: 0, pagato: 0, creataIl: '2026-09-16',
})
let n = 0
// Una persona attiva iscritta a Judo 3 da settembre; le `voci` diventano `vociCorsi` come in segreteriaProva.
const persona = ({ voci = [], iscrizioni = [{ corsoId: 'judo3', dal: '2026-09-16' }], conVoci = true, ...extra } = {}) => ({
  id: `p${++n}`, nome: 'Laura', cognome: 'Rossi', attiva: true, creataIl: '2026-09-01', iscrizioni,
  certificato: { scade: '2027-09-01', conFile: false }, documento: true, pagamento: { stato: 'da_pagare' },
  quote: [{ anno: 2026, numero: 1, dal: '2026-09-01', al: '2027-07-31', mancano: 0 }],
  ...(conVoci ? { vociCorsi: vociCorsiDi(voci.length ? [ricevuta(voci)] : []) } : {}),
  ...extra,
})
const tri = (nome, dal, al, x) => voce(`Trimestre ${nome}`, dal, al, x)
// Solo i mesi con qualcosa, per leggere: [mese, importo, persone].
const pieni = (r) => (r && Array.isArray(r.mesi) ? r.mesi.filter((x) => x.importo || x.persone).map((x) => [x.mese, x.importo, x.persone]) : r)
const incassi = (persone, o = OGGI, l = listino, c = corsi) => proiezioneIncassi(persone, c, l, o)

console.log('1. Incassi: i mesi, da oggi a fine corsi')
{
  const r = incassi([persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15')] })])
  ok('dal mese di oggi a giugno 2027: sette mesi, tutti presenti anche a zero', r?.mesi?.map((x) => x.mese) ?? r, ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'])
  ok('a fine ottobre 2026 sono nove mesi (da ottobre a giugno)', incassi([persona({ voci: [tri('Judo 3', '2026-10-01', '2026-12-31')] })], '2026-10-31')?.mesi?.length, 9)
}

console.log('\n2. Incassi: un trimestre pagato rinnova ogni trimestre fino al 30/06')
{
  const r = incassi([persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15')] })])
  ok('rinnovo dal 16/03 (marzo) e dal 16/06 (giugno), ognuno il totale dell\'ultima voce: 130,00', pieni(r), [['2027-03', 13000, 1], ['2027-06', 13000, 1]])
  ok('niente scaduti', r?.scaduti, { importo: 0, persone: 0 })
  ok('il totale è scaduti più i mesi', r?.totale, 26000)
  const prezzoVoce = incassi([persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15', { prezzo: 11000 })] })])
  ok('costa quel che costava l\'ultima voce (110,00), non il listino (130,00)', pieni(prezzoVoce), [['2027-03', 11000, 1], ['2027-06', 11000, 1]])
  const vecchia = incassi([persona({ voci: [tri('Judo 3', '2026-09-16', '2026-12-15', { prezzo: 12000 }), tri('Judo 3', '2026-12-16', '2027-03-15', { prezzo: 11000 })] })])
  ok('con due trimestri conta l\'ultimo, quello che finisce dopo', pieni(vecchia), [['2027-03', 11000, 1], ['2027-06', 11000, 1]])
  ok('un trimestre che finisce il 30/06 non rinnova: il rinnovo partirebbe dopo la fine dei corsi', pieni(incassi([persona({ voci: [tri('Judo 3', '2026-04-01', '2027-06-30')] })])), [])
  ok('uno che finisce il 10/04: rinnova dall\'11/04, il successivo (luglio) no', pieni(incassi([persona({ voci: [tri('Judo 3', '2027-01-11', '2027-04-10')] })])), [['2027-04', 13000, 1]])
}

console.log('\n3. Incassi: scaduto, in corso pagato in parte, partenza oggi')
{
  const s = incassi([persona({ voci: [tri('Judo 3', '2026-09-16', '2026-12-15')] })])
  ok('il rinnovo del 16/12 (prima di oggi) va negli scaduti', s?.scaduti, { importo: 13000, persone: 1 })
  ok('i successivi (16/03, 16/06) nei loro mesi', pieni(s), [['2027-03', 13000, 1], ['2027-06', 13000, 1]])
  ok('totale: scaduti più mesi', s?.totale, 39000)
  const o = incassi([persona({ voci: [tri('Judo 3', '2026-09-19', '2026-12-18')] })])
  ok('un rinnovo che parte oggi è del mese di oggi, non degli scaduti', [o?.scaduti, pieni(o)?.[0]], [{ importo: 0, persone: 0 }, ['2026-12', 13000, 1]])
  const p = incassi([persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15', { pagato: 5000 })] })])
  ok('in parte: quel che manca (80,00) è del mese di oggi, poi i rinnovi dal giorno dopo `al`', pieni(p), [['2026-12', 8000, 1], ['2027-03', 13000, 1], ['2027-06', 13000, 1]])
}

console.log('\n4. Incassi: cosa non conta')
{
  ok('un annuale: niente', pieni(incassi([persona({ voci: [voce('Annuale Judo 3', '2026-09-01', '2027-06-30', { prezzo: 34000 })] })])), [])
  ok('un trimestre di un altro corso e un annuale: conta solo il trimestre', pieni(incassi([persona({
    iscrizioni: [{ corsoId: 'judo3', dal: '2026-09-16' }, { corsoId: 'pilates', dal: '2026-09-16' }],
    voci: [tri('Judo 3', '2026-12-16', '2027-03-15'), voce('Annuale Pilates', '2026-09-01', '2027-06-30', { prezzo: 20000 })],
  })])), [['2027-03', 13000, 1], ['2027-06', 13000, 1]])
  ok('pagato fuori dall\'app: niente', pieni(incassi([persona({ pagamento: { stato: 'pagato', fino: '2027-06-30' } })])), [])
  ok('Satispay: niente', pieni(incassi([persona({ satispay: 13000 })])), [])
  ok('voce scritta a mano da controllare: niente', pieni(incassi([persona({ voci: [voce('Pagato a mano', '2026-09-01', '2027-06-30')] })])), [])
  ok('persona non attiva: niente', pieni(incassi([persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15')], attiva: false }), persona()])), [])
  ok('genitore non iscritto: niente', pieni(incassi([persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15')], genitoreNonIscritto: true }), persona()])), [])
  ok('iscrizione chiusa prima di oggi: niente', pieni(incassi([persona({ voci: [tri('Judo 3', '2026-09-16', '2026-12-15')], iscrizioni: [{ corsoId: 'judo3', dal: '2026-09-16', al: '2026-12-10' }] }), persona()])), [])
  const fine = incassi([persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15')], iscrizioni: [{ corsoId: 'judo3', dal: '2026-09-16', al: '2027-02-28' }] })])
  ok('un\'iscrizione che finisce il 28/02 non matura i rinnovi che partono dopo', pieni(fine), [])
  const scad = incassi([persona({ voci: [tri('Judo 3', '2026-09-16', '2026-12-15')], iscrizioni: [{ corsoId: 'judo3', dal: '2026-09-16', al: '2027-02-28' }] })])
  ok('…ma quello già partito prima di quel giorno sì (scaduti)', [scad?.scaduti, pieni(scad)], [{ importo: 13000, persone: 1 }, []])
  const arch = [{ id: 'judo3', nome: 'Judo 3', attivo: false, archiviatoIl: '2027-01-10' }, corsi[1], corsi[2]]
  ok('un corso archiviato il 10/01 non matura rinnovi dopo: resta quello del 01/01', pieni(incassi([persona({ voci: [tri('Judo 3', '2026-10-01', '2026-12-31')] })], OGGI, listino, arch)), [['2027-01', 13000, 1]])
}

console.log('\n5. Incassi: senza prezzo, mai pagato, persone distinte')
{
  const senza = incassi([persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15', { prezzo: 0, pagato: 0 })] })])
  ok('voce a 0: si usa il trimestre del listino (130,00)', pieni(senza), [['2027-03', 13000, 1], ['2027-06', 13000, 1]])
  const nessuno = incassi([persona({ iscrizioni: [{ corsoId: 'pilates', dal: '2026-09-16' }], voci: [tri('Pilates', '2026-12-16', '2027-03-15', { prezzo: 0, pagato: 0 })] })])
  ok('né voce né listino: conta in senzaPrezzo e la cifra non entra', [nessuno?.senzaPrezzo, pieni(nessuno), nessuno?.totale], [1, [], 0])
  const mai = incassi([persona({ voci: [] }), persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15')] })])
  ok('mai pagato: conta a parte col trimestre del listino, fuori dal totale', [mai?.maiPagato, mai?.totale], [{ persone: 1, importo: 13000 }, 26000])
  const due = incassi([persona({
    iscrizioni: [{ corsoId: 'judo3', dal: '2026-09-16' }, { corsoId: 'kids', dal: '2026-09-16' }],
    voci: [tri('Judo 3', '2026-12-16', '2027-03-15'), tri('Judo kids', '2026-12-16', '2027-03-15', { prezzo: 10000 })],
  })])
  ok('una persona con due corsi nello stesso mese: 1 persona, importi sommati', pieni(due), [['2027-03', 23000, 1], ['2027-06', 23000, 1]])
  const dueSc = incassi([persona({
    iscrizioni: [{ corsoId: 'judo3', dal: '2026-09-16' }, { corsoId: 'kids', dal: '2026-09-16' }],
    voci: [tri('Judo 3', '2026-09-16', '2026-12-15'), tri('Judo kids', '2026-09-16', '2026-12-15', { prezzo: 10000 })],
  })])
  ok('…anche negli scaduti', dueSc?.scaduti, { importo: 23000, persone: 1 })
  ok('due persone nello stesso mese: 2', pieni(incassi([persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15')] }), persona({ voci: [tri('Judo 3', '2026-12-16', '2027-03-15')] })]))[0], ['2027-03', 26000, 2])
  ok('nessuna persona ha le voci lette: undefined, non zero', incassi([persona({ conVoci: false })]), undefined)
  ok('nessuna persona: zero, non «ricevute non lette»', incassi([])?.totale, 0)
}

// ---- costi fissi -------------------------------------------------------------
let r_ = 0
const riga = (data, tipo, importo, voce, extra = {}) => ({
  id: `r${++r_}`, origine: 'movimento', tipo, data, importo, descrizione: 'x', voce: tipo === 'giroconto' ? null : voce, cassaId: 'c2', annullato: false, ...extra,
})
const uscita = (data, importo, voce, extra) => riga(data, 'uscita', importo, voce, extra)
const v = (nome, extra = {}) => ({ id: nome, nome, tipo: 'uscita', diSistema: false, attiva: true, fissa: true, ...extra })
const vociFisse = [
  v('Utenze'), v('Affitto sala'), v('Cancelleria'), v('Compensi istruttori', { diSistema: true }),
  v('Gare', { fissa: false }), v('Vecchia', { attiva: false }), v('Donazioni', { tipo: 'entrata', fissa: false }),
]
const righe = [
  uscita('2026-01-05', 50000, 'Affitto sala'), uscita('2026-01-20', 10000, 'Affitto sala'),
  uscita('2026-02-05', 50000, 'Affitto sala'), uscita('2026-03-05', 50000, '  AFFITTO   sala ', {}),
  uscita('2026-04-05', 70000, 'Affitto sala', { annullato: true }),
  riga('2026-04-06', 'entrata', 5000, 'Affitto sala'), riga('2026-04-07', 'giroconto', 9000, null, { cassaAId: 'c1' }),
  uscita('2026-04-08', 4000, 'Gare'), uscita('2026-04-09', 4000, 'Vecchia'),
  uscita('2026-01-10', 20000, 'Utenze'), uscita('2026-08-31', 30005, 'Utenze'),
  uscita('2026-05-15', 100000, 'Compensi istruttori'),
  uscita('2025-12-31', 99999, 'Affitto sala'), uscita('2026-09-01', 99999, 'Affitto sala'),
]
const costi = (rr = righe, vv = vociFisse, o = OGGI) => proiezioneCostiFissi(rr, vv, o)

console.log('\n6. Costi fissi: il periodo')
{
  const r = costi()
  ok('dal mese dopo oggi ad agosto: gennaio – agosto 2027', [r.dal, r.al, r.mesi?.length], ['2027-01', '2027-08', 8])
  ok('ogni mese dice da quale mese dell\'anno prima viene', r.mesi?.map((x) => [x.mese, x.come]), [['2027-01', '2026-01'], ['2027-02', '2026-02'], ['2027-03', '2026-03'], ['2027-04', '2026-04'], ['2027-05', '2026-05'], ['2027-06', '2026-06'], ['2027-07', '2026-07'], ['2027-08', '2026-08']])
  const a = costi(righe, vociFisse, '2027-08-10')
  ok('a fine stagione si passa all\'anno dopo: da settembre 2027 ad agosto 2028', [a.dal, a.al, a.mesi?.length, a.mesi?.[0]?.come], ['2027-09', '2028-08', 12, '2026-09'])
}

console.log('\n7. Costi fissi: le cifre')
{
  const r = costi()
  ok('ogni mese è la somma delle uscite fisse dello stesso mese dell\'anno prima (maiuscole e spazi non contano, «Compensi istruttori» per data)', r.mesi?.map((x) => x.importo), [80000, 50000, 50000, 0, 100000, 0, 0, 30005])
  ok('totale = somma dei mesi', r.totale, 310005)
  ok('fuori: annullati, giroconti, entrate, voci non fisse o non attive, mesi fuori periodo', r.mesi?.[3]?.importo, 0)
  ok('le voci: una per voce fissa attiva, in ordine alfabetico, totale e al mese (arrotondato al centesimo)',
    r.voci, [
      { voce: 'Affitto sala', totale: 160000, alMese: 20000 },
      { voce: 'Cancelleria', totale: null, alMese: null },
      { voce: 'Compensi istruttori', totale: 100000, alMese: 12500 },
      { voce: 'Utenze', totale: 50005, alMese: 6251 },
    ])
  ok('la somma delle voci con dati è il totale', Array.isArray(r.voci) ? r.voci.reduce((s, x) => s + (x.totale ?? 0), 0) : r.voci, 310005)
  const nessuna = costi(righe, vociFisse.map((x) => ({ ...x, fissa: false })))
  ok('nessuna voce fissa: voci vuote, mesi a zero, totale 0', [nessuna.voci, nessuna.mesi?.map((x) => x.importo), nessuna.totale], [[], [0, 0, 0, 0, 0, 0, 0, 0], 0])
  const senzaFlag = costi(righe, vociFisse.map(({ fissa, ...x }) => x))
  ok('voci senza il campo `fissa`: come non fisse', senzaFlag.totale, 0)
}

console.log('\nJudo agonisti copre più corsi: il suo trimestre si conta una volta')
{
  const c = [...corsi, { id: 'ago', nome: 'Judo agonisti' }]
  const l = { ...listino, corsi: [...listino.corsi, { corso: 'Judo agonisti', ...prezzi({ annuale: 660, trimestre: 230 }) }] }
  const solo = [{ corsoId: 'ago', dal: '2026-09-16' }]
  const tre = [{ corsoId: 'judo3', dal: '2026-09-16', al: '2027-01-31' }, { corsoId: 'kids', dal: '2026-09-16' }, ...solo]
  const conta = (iscrizioni, x) => { const r = incassi([persona({ iscrizioni, voci: [tri('Judo agonisti', ...x)] })], OGGI, l, c); return [r?.scaduti, pieni(r)] }
  const pagato = ['2026-12-16', '2027-03-15', { prezzo: 23000 }]
  ok('rinnovo: 230,00 € a marzo e a giugno, non per tre corsi', conta(tre, pagato), [{ importo: 0, persone: 0 }, [['2027-03', 23000, 1], ['2027-06', 23000, 1]]])
  ok('…uguale a chi fa solo Judo agonisti', conta(tre, pagato), conta(solo, pagato))
  const parte = ['2026-12-16', '2027-03-15', { prezzo: 23000, pagato: 13000 }]
  ok('pagato in parte: i 100,00 € che mancano, una volta', conta(tre, parte), conta(solo, parte))
}

if (guai) {
  console.log(`\n${guai} COSE NON TORNANO`)
  process.exit(1)
}
console.log('\nTUTTO A POSTO')
