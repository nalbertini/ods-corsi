// ---------------------------------------------------------------------------
// La scadenza dei corsi pagati, nell'elenco ISCRITTI e nella scheda CORSI.
//
//   node scripts/prova-scadenza-corsi.mjs
//
// Regole: sotto i corsi la scadenza più vicina. Rossa se un corso è scaduto o
// da pagare, gialla se un corso pagato scade entro 15 giorni, grigia (nota)
// altrimenti. Il title dice tutte le scadenze. Ordinando per CORSI vengono
// prima i rossi, poi per data. Il bollino della scheda porta la data:
// «PAGATO FINO AL 28 FEBBRAIO», «SCADUTO IL 30 NOVEMBRE», giallo se vicina.
// Gli stati vengono da `statoCorsi` (provata in prova:conteggi-dovuti).
// ---------------------------------------------------------------------------
process.env.TZ = 'Europe/Rome'

import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export { scadenzaCorsi } from './src/lib/corsiDaPagare'
export { bollinoCorso } from './src/lib/schedeIscritto'`,
    resolveDir: '.',
    loader: 'ts',
  },
  bundle: true, format: 'esm', write: false, logLevel: 'silent', define: { 'import.meta.env': '{}' },
})
const { scadenzaCorsi, bollinoCorso } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

let guai = 0
const ok = (cosa, avuto, voluto) => {
  const va = JSON.stringify(avuto) === JSON.stringify(voluto)
  console.log(va ? '  ✓' : '  ✗', cosa, va ? '' : `— atteso ${JSON.stringify(voluto)}, avuto ${JSON.stringify(avuto)}`)
  if (!va) guai++
}

const OGGI = '2026-12-10'
const s = (corso, come, al) => ({ corsoId: corso, corso, come, ...(al ? { al } : {}) })
const breve = (x) => x && { testo: x.testo, tono: x.tono }

console.log('Elenco: la scadenza più vicina')
ok('niente corsi a pagamento: niente scadenza', scadenzaCorsi([], OGGI), null)
ok('stati non letti: niente scadenza', scadenzaCorsi(undefined, OGGI), null)
ok('pagato lontano: grigia, data corta', breve(scadenzaCorsi([s('Judo 3', 'pagato', '2027-03-31')], OGGI)), { testo: 'fino al 31 mar', tono: 'nota' })
ok('pagato fra 4 giorni: gialla', breve(scadenzaCorsi([s('Judo kids', 'pagato', '2026-12-14')], OGGI)), { testo: 'fino al 14 dic', tono: 'giallo' })
ok('fra 15 giorni esatti: ancora gialla', breve(scadenzaCorsi([s('Judo kids', 'pagato', '2026-12-25')], OGGI)), { testo: 'fino al 25 dic', tono: 'giallo' })
ok('fra 16 giorni: grigia', breve(scadenzaCorsi([s('Judo kids', 'pagato', '2026-12-26')], OGGI)), { testo: 'fino al 26 dic', tono: 'nota' })
ok('pagato fuori app: come pagato', breve(scadenzaCorsi([s('Lotta', 'fuori_app', '2026-12-20')], OGGI)), { testo: 'fino al 20 dic', tono: 'giallo' })
ok('scaduto: rosso con la data', breve(scadenzaCorsi([s('Judo adulti', 'scaduto', '2026-11-30'), s('Pilates', 'pagato', '2027-02-28')], OGGI)), { testo: 'scaduto il 30 nov', tono: 'rosso' })
ok('da pagare: rosso', breve(scadenzaCorsi([s('Lotta 2', 'da_pagare')], OGGI)), { testo: 'da pagare', tono: 'rosso' })
ok('pagato fuori app e scaduto: rosso', breve(scadenzaCorsi([s('Lotta', 'fuori_scaduto', '2026-11-30')], OGGI)), { testo: 'scaduto il 30 nov', tono: 'rosso' })
ok('il rosso vince sul giallo', breve(scadenzaCorsi([s('A', 'pagato', '2026-12-12'), s('B', 'da_pagare')], OGGI)), { testo: 'da pagare', tono: 'rosso' })
ok('due pagati: la più vicina', breve(scadenzaCorsi([s('A', 'pagato', '2027-03-31'), s('B', 'pagato', '2027-02-28')], OGGI)), { testo: 'fino al 28 feb', tono: 'nota' })
ok('pagato in parte: giallo con quanto manca', breve(scadenzaCorsi([{ ...s('Judo', 'in_parte', '2027-06-30'), mancano: 3000 }, s('Pilates', 'pagato', '2027-02-28')], OGGI)), { testo: 'mancano 30 €', tono: 'giallo' })
ok('annuale in parte oltre il 31 dicembre: rosso', breve(scadenzaCorsi([{ ...s('Judo', 'in_parte', '2027-06-30'), mancano: 3000, entro: '2026-12-01', oltre: true }], OGGI))?.tono, 'rosso')
ok('Satispay senza data e da controllare: niente scadenza', scadenzaCorsi([s('A', 'satispay'), s('B', 'da_controllare')], OGGI), null)
ok('il title dice tutte, una per corso', scadenzaCorsi([s('Judo adulti', 'scaduto', '2026-11-30'), s('Pilates', 'pagato', '2027-02-28')], OGGI)?.titolo, 'Judo adulti scaduto il 30 novembre 2026 · Pilates fino al 28 febbraio 2027')

console.log('Elenco: l\'ordine per CORSI')
const ordine = (stati) => scadenzaCorsi(stati, OGGI)?.ordine
const persone = {
  lontano: ordine([s('A', 'pagato', '2027-03-31')]),
  vicino: ordine([s('A', 'pagato', '2026-12-14')]),
  scaduto: ordine([s('A', 'scaduto', '2026-11-30')]),
  daPagare: ordine([s('A', 'da_pagare')]),
}
const ordinati = Object.entries(persone).sort(([, a], [, b]) => a.localeCompare(b)).map(([k]) => k)
ok('prima i rossi, poi i gialli, poi le date lontane', ordinati, ['daPagare', 'scaduto', 'vicino', 'lontano'])

console.log('Scheda: il bollino con la data')
ok('pagato lontano: verde con la data', bollinoCorso(s('Pilates', 'pagato', '2027-02-28'), OGGI), { parola: 'PAGATO FINO AL 28 FEBBRAIO', tono: 'verde' })
ok('pagato vicino: giallo', bollinoCorso(s('Judo kids', 'pagato', '2026-12-14'), OGGI), { parola: 'PAGATO FINO AL 14 DICEMBRE', tono: 'giallo' })
ok('fuori app: con la data', bollinoCorso(s('Lotta', 'fuori_app', '2027-06-30'), OGGI), { parola: 'PAGATO FUORI APP FINO AL 30 GIUGNO', tono: 'verde' })
ok('scaduto: rosso con la data', bollinoCorso(s('Judo adulti', 'scaduto', '2026-11-30'), OGGI), { parola: 'SCADUTO IL 30 NOVEMBRE', tono: 'rosso' })
ok('fuori app scaduto: rosso con la data', bollinoCorso(s('Lotta', 'fuori_scaduto', '2026-11-30'), OGGI), { parola: 'SCADUTO IL 30 NOVEMBRE', tono: 'rosso' })
ok('pagato senza data: come prima', bollinoCorso(s('A', 'pagato'), OGGI), { parola: 'PAGATO', tono: 'verde' })
ok('da pagare: come prima', bollinoCorso(s('A', 'da_pagare'), OGGI), { parola: 'DA PAGARE', tono: 'rosso' })

if (guai) {
  console.log(`\n${guai} prove non passano`)
  process.exit(1)
}
console.log('\nTutto a posto')
