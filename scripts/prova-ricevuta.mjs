// ---------------------------------------------------------------------------
// La ricevuta di un pagamento, senza browser.
//
//   node scripts/prova-ricevuta.mjs [cartella]
//
// Controlla i conti e i rifiuti di `src/lib/ricevute.ts` e fa i PDF di tre
// ricevute: quella del programma di prima (quota e annuale), una con tante
// voci che va a una seconda pagina, e una annullata. Con una cartella ci
// lascia i PDF, da aprire per guardare che tutto stia nei riquadri.
// ---------------------------------------------------------------------------
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

const { outputFiles } = await build({
  stdin: {
    contents:
      "export * from './src/lib/ricevute'; export { stagioneDi } from './src/lib/costi'; export { annoScritto, anniDiNascita, altriAperti, corsiPerEta, cosaNonVaListino, testoAltriCorsi, fuoriEta, listinoDa, LISTINO_PREDEFINITO } from './src/lib/listino'; export { ricevutaPdf, pagineDelleVoci, scaricaRicevuta } from './src/lib/ricevutaPdf'; export { PDFDocument, PDFArray, PDFRawStream, PDFName, PDFDict } from 'pdf-lib'",
    resolveDir: '.',
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  logLevel: 'error',
  define: { 'import.meta.env': '{}' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const cartella = process.argv[2]

// Leggere una pagina come prova-lettere.mjs § 6 bis: solo il contenuto della pagina, non quello della carta
// disegnata sopra. Le righe scritte (dove, che corpo, cosa), i Form disegnati con `Do` e il riquadro che
// coprono sulla pagina (BBox per la Matrix del Form e per quella del momento), i punti delle linee, le curve.
const leggiPagina = ({ PDFArray, PDFRawStream, PDFName, PDFDict }) => (pg) => {
  const c = pg.node.Contents()
  const contenuto = (c instanceof PDFArray ? c.asArray().map((r) => pg.doc.context.lookup(r)) : [c])
    .filter((f) => f instanceof PDFRawStream)
    .map((f) => {
      try {
        return inflateSync(f.contents).toString('latin1')
      } catch {
        return Buffer.from(f.contents).toString('latin1')
      }
    })
    .join('\n')
  const xo = pg.node.Resources()?.lookup(PDFName.of('XObject'), PDFDict)
  const forma = (nome) => {
    const o = xo?.lookup(PDFName.of(nome.slice(1)))
    const d = o instanceof PDFRawStream ? o.dict : o
    return String(d?.get(PDFName.of('Subtype'))) === '/Form' ? d : null
  }
  const numeri = (d, k) => d.lookup(PDFName.of(k), PDFArray)?.asArray().map((n) => n.asNumber())
  const per = ([a, b, c, d, e, f], [A, B, C, D, E, F]) => [a * A + b * C, a * B + b * D, c * A + d * C, c * B + d * D, e * A + f * C + E, e * B + f * D + F]
  const punto = ([a, b, c, d, e, f], x, y) => [a * x + c * y + e, b * x + d * y + f]
  const scritte = []
  const forme = []
  const punti = []
  let curve = 0
  let ctm = [1, 0, 0, 1, 0, 0]
  let tm = [0, 0]
  let corpo = 0
  let num = []
  let prima = ''
  const pila = []
  for (const t of contenuto.split(/\s+/)) {
    if (/^-?[\d.]+$/.test(t)) {
      num.push(Number(t))
      continue
    }
    if (t === 'q') pila.push(ctm)
    else if (t === 'Q') ctm = pila.pop() ?? ctm
    else if (t === 'cm') ctm = per(num.slice(-6), ctm)
    else if (t === 'Tf') corpo = num.at(-1)
    else if (t === 'Tm') tm = punto(ctm, num.at(-2), num.at(-1))
    else if (t === 'Tj' && prima.startsWith('<')) scritte.push({ x: tm[0], y: tm[1], corpo, testo: Buffer.from(prima.slice(1, -1), 'hex').toString('latin1').replace(/\x92/g, '’') })
    else if (t === 'Do' && forma(prima)) {
      const d = forma(prima)
      const m = per(numeri(d, 'Matrix') ?? [1, 0, 0, 1, 0, 0], ctm)
      const [x0, y0, x1, y1] = numeri(d, 'BBox')
      const angoli = [punto(m, x0, y0), punto(m, x1, y1), punto(m, x0, y1), punto(m, x1, y0)]
      forme.push({ nome: prima, dopo: scritte.length, x0: Math.min(...angoli.map((a) => a[0])), x1: Math.max(...angoli.map((a) => a[0])), y0: Math.min(...angoli.map((a) => a[1])), y1: Math.max(...angoli.map((a) => a[1])) })
    } else if (t === 'm' || t === 'l') punti.push(punto(ctm, num.at(-2), num.at(-1)))
    else if (t === 'c') curve++
    num = []
    prima = t
  }
  const tratteggi = [...contenuto.matchAll(/\[([^\]]*)\]\s+-?[\d.]+\s+d\b/g)].filter((x) => x[1].trim()).length
  return { contenuto, scritte, righe: scritte.map((s) => s.testo), forme, punti, curve, tratteggi }
}

let guai = 0
const ok = (cosa, avuto, voluto) => {
  const va = JSON.stringify(avuto) === JSON.stringify(voluto)
  console.log(va ? '  ✓' : '  ✗', cosa, va ? '' : `— atteso ${JSON.stringify(voluto)}, avuto ${JSON.stringify(avuto)}`)
  if (!va) guai++
}

console.log('I conti')
ok('418,5 €', m.centesimi('418,5'), 41850)
ok('1.234,00 €', m.centesimi('1.234,00 €'), 123400)
ok('«dieci» non è un importo', m.centesimi('dieci'), null)
ok('i centesimi scritti', m.euro(41800), '418,00')
ok('la data come sulla ricevuta', m.dataRicevuta('2026-09-01'), '01/09/2026')
ok('Collegno è in provincia di Torino', m.provinciaDalCap('10093'), 'TO')
ok('Milano no', m.provinciaDalCap('20121'), '')
ok('il trimestre da ottobre', m.fineTrimestre('2026-10-01'), '2026-12-31')
ok('il trimestre non va oltre la stagione', m.fineTrimestre('2027-05-10'), '2027-06-30')
ok('il trimestre dal 30/11 finisce il 28/2, non il 1/3', m.fineTrimestre('2026-11-30'), '2027-02-28')
ok('il trimestre dal 30/11 di un anno bisestile finisce il 29/2', m.fineTrimestre('2027-11-30'), '2028-02-29')

// La stagione si ricava dalla data della ricevuta, non da un anno scritto fisso: da settembre 2027 è la 2027/28.
// Agosto è già della stagione che inizia (chi paga ad agosto paga quella); i corsi di luglio e agosto partono dal 1/9.
const st = (g) => { try { return m.stagioneDi(g) } catch (e) { return `ERRORE: ${e.message}` } }
const etichetta = (g) => st(g)?.etichetta
ok('la stagione del 1/9/2026, del 30/6/2027 e del 31/7/2027', ['2026-09-01', '2027-06-30', '2027-07-31'].map(etichetta), ['2026/27', '2026/27', '2026/27'])
ok('il 1/8/2027, il 31/8/2027 e il 1/9/2027 sono già della 2027/28', ['2027-08-01', '2027-08-31', '2027-09-01'].map(etichetta), ['2027/28', '2027/28', '2027/28'])
ok('la stagione del 1/9/2027 per intero', st('2027-09-01'), { etichetta: '2027/28', dal: '2027-08-01', al: '2028-07-31', quota: { dal: '2027-09-01', al: '2028-07-31' }, corsi: { dal: '2027-09-01', al: '2028-06-30' } })
ok('il 31/7/2027 la quota vale fino a quel giorno', st('2027-07-31')?.quota, { dal: '2026-09-01', al: '2027-07-31' })
ok('una quota pagata il 20/8/2027 vale da subito fino al 31/7/2028', st('2027-08-20')?.quota, { dal: '2027-08-20', al: '2028-07-31' })
ok('i corsi del 30/6/2027 sono della 2026/27', st('2027-06-30')?.corsi, { dal: '2026-09-01', al: '2027-06-30' })
ok('i corsi comprati il 1/7/2027 sono già della 2027/28', st('2027-07-01')?.corsi, { dal: '2027-09-01', al: '2028-06-30' })
const dalAl = (v) => { try { const x = v(); return [x.dal, x.al] } catch (e) { return `ERRORE: ${e.message}` } }
ok('la quota in una ricevuta di ottobre 2027', dalAl(() => m.voceQuota().voce('2027-10-01')), ['2027-09-01', '2028-07-31'])
ok('la quota in una ricevuta del 20/8/2027', dalAl(() => m.voceQuota().voce('2027-08-20')), ['2027-08-20', '2028-07-31'])
ok('la quota in una ricevuta di ottobre 2026 non cambia', dalAl(() => m.voceQuota().voce('2026-10-01')), ['2026-09-01', '2027-07-31'])
const vocePronta = (g, fine) => () => m.vociDelCorso('lotta 3', g).find((v) => v.chiave.endsWith(fine)).voce(g)
ok('l\'annuale in una ricevuta di ottobre 2027', dalAl(vocePronta('2027-10-01', '~annuale')), ['2027-09-01', '2028-06-30'])
ok('il trimestre del 15/9/2027 finisce il 14/12/2027', dalAl(vocePronta('2027-09-15', '~trimestre')), ['2027-09-15', '2027-12-14'])
ok('il trimestre del 10/5/2028 non va oltre il 30/6/2028', dalAl(vocePronta('2028-05-10', '~trimestre')), ['2028-05-10', '2028-06-30'])
ok('il trimestre fatto il 1/7/2027 parte dal 1/9/2027 (mai «al» prima di «dal»)', dalAl(vocePronta('2027-07-01', '~trimestre')), ['2027-09-01', '2027-11-30'])
ok('il trimestre fatto il 20/8/2027 parte dal 1/9/2027', dalAl(vocePronta('2027-08-20', '~trimestre')), ['2027-09-01', '2027-11-30'])
ok('fineTrimestre del 10/5/2028 si ferma al 30/6/2028', m.fineTrimestre('2028-05-10'), '2028-06-30')

ok('la palestra parte col suo numero RASD', m.ENTE_PREDEFINITO.rasd, '95562500017')
// Il C.F. dell'associazione è 95562500017 e la P.IVA 10002760014, come sulla carta intestata: prima il C.F. era la P.IVA.
ok('la palestra parte col suo codice fiscale', m.ENTE_PREDEFINITO.codiceFiscale, '95562500017')
ok('e con la sua partita IVA', m.ENTE_PREDEFINITO.partitaIva, '10002760014')
// Un ente salvato (una ricevuta già emessa, IMPOSTAZIONI) tiene i suoi numeri: dal predefinito non prende la P.IVA,
// se no una ricevuta vecchia «C.F. 10002760014» ristampata uscirebbe con «P.IVA 10002760014», mai emessa così.
const ente = (x) => (typeof m.enteDa === 'function' ? m.enteDa(x) : 'ERRORE: enteDa non c’è')
const vecchio = { nome: 'Asd Il Centro Judo', indirizzo: 'Corso Francia 224', cap: '10098', comune: 'Rivoli', codiceFiscale: '10002760014', rasd: '95562500017', dicitura: 'Esente' }
ok('un ente salvato senza P.IVA resta senza', ente(vecchio).partitaIva, undefined)
ok('e tiene il suo C.F.', ente(vecchio).codiceFiscale, '10002760014')
ok('un ente salvato senza la dicitura prende quella di oggi', ente(Object.fromEntries(Object.entries(vecchio).filter(([k]) => k !== 'dicitura'))).dicitura, m.ENTE_PREDEFINITO.dicitura)
ok('niente di salvato: il predefinito', ente(null), m.ENTE_PREDEFINITO)
// IMPOSTAZIONI salva senza i campi vuoti: una P.IVA tolta dalla segreteria non torna dal predefinito.
ok('una P.IVA tolta in IMPOSTAZIONI resta tolta', ente(Object.fromEntries(Object.entries(m.ENTE_PREDEFINITO).filter(([k]) => k !== 'partitaIva'))).partitaIva, undefined)

// Il giorno in cui si fa la ricevuta: le date nel futuro no.
const OGGI = '2026-10-21'
const pagato = (importo) =>[{ data: '2026-09-01', importo, metodo: 'Bonifico' }]
const quella = {
  id: 'r1',
  anno: 2026,
  numero: 116,
  data: '2026-09-01',
  ente: m.ENTE_PREDEFINITO,
  intestatario: {
    nome: 'Manuela', cognome: 'Albertini', indirizzo: "Via San Francesco d'Assisi 16", cap: '10093', comune: 'Collegno', provincia: 'TO',
    natoIl: '2014-06-13', codiceFiscale: 'LBRMNL14H53L219X', genitore: 'Albertini Nicola',
  },
  voci: [
    { ...m.voceQuota().voce('2026-09-01'), pagamenti: pagato(5000) },
    { descrizione: 'Annuale Lotta 3', quantita: 1, prezzo: 36800, dal: '2026-09-01', al: '2027-06-30', pagamenti: pagato(36800) },
  ],
  anticipo: 0,
  totale: 41800,
  pagato: 41800,
  creataIl: '2026-09-01T10:00:00Z',
}
const c = m.conti(quella)
ok('totale, pagato e netto', [c.totale, c.pagato, c.netto], [41800, 41800, 0])
ok('va bene', m.cosaNonVa(quella, OGGI), null)
ok('senza voci no', m.cosaNonVa({ ...quella, voci: [] }, OGGI), 'Serve almeno una voce')
ok('pagato più del totale no', m.cosaNonVa({ ...quella, anticipo: 100 }, OGGI), 'Si è pagato più del totale: controlla gli importi')
ok('senza il nome del socio no', m.cosaNonVa({ ...quella, intestatario: { nome: '', cognome: 'Albertini' } }, OGGI), 'Servono nome e cognome del socio')
// La data e il numero, come `93-ricevuta-data-numero.sql`: il 31/12 un 2027 al posto del 2026 aprirebbe l'anno dopo.
const quota = quella.voci[0].descrizione
const conPagamento = (data) => ({ ...quella, voci: [{ ...quella.voci[0], pagamenti: [{ data, importo: 5000, metodo: 'Bonifico' }] }, quella.voci[1]] })
ok('oggi sì', m.cosaNonVa({ ...quella, data: OGGI }, OGGI), null)
ok('il 31 febbraio non esiste', m.cosaNonVa({ ...quella, data: '2026-02-31' }, OGGI), 'La data della ricevuta non esiste: controlla giorno e mese')
ok('il 29 febbraio di un anno non bisestile non esiste', m.cosaNonVa({ ...quella, data: '2025-02-29' }, OGGI), 'La data della ricevuta non esiste: controlla giorno e mese')
ok('una data vera passa ancora', m.cosaNonVa({ ...quella, data: '2026-02-28' }, OGGI), null)
ok('domani no', m.cosaNonVa({ ...quella, data: '2026-10-22' }, OGGI), 'La data della ricevuta è nel futuro: si fa per quel che è già successo')
ok('prima del 2000 no', m.cosaNonVa({ ...quella, data: '1999-12-31' }, OGGI), 'La data della ricevuta non torna')
ok('dopo il 2100 no, anche con un oggi sbagliato', m.cosaNonVa({ ...quella, data: '2101-01-01' }, '2101-12-31'), 'La data della ricevuta non torna')
ok('un pagamento nel futuro no', m.cosaNonVa(conPagamento('2026-10-22'), OGGI), `Un pagamento di «${quota}» ha la data nel futuro: si scrive quel che è già successo`)
ok('un pagamento prima del 2000 no', m.cosaNonVa(conPagamento('1999-12-31'), OGGI), `La data di un pagamento di «${quota}» non torna`)
ok('un pagamento senza data: quella della ricevuta', m.cosaNonVa(conPagamento(''), OGGI), null)
ok('un pagamento a zero non conta, nemmeno la sua data (come fai_ricevuta)', m.cosaNonVa({ ...quella, voci: [{ ...quella.voci[0], pagamenti: [{ data: '2026-10-22', importo: 0, metodo: 'Bonifico' }] }, quella.voci[1]] }, OGGI), null)
ok('un numero oltre 999999 no', m.cosaNonVa({ ...quella, numero: 1000000 }, OGGI), 'Il numero della ricevuta non va')
ok('una nota oltre 500 caratteri no', m.cosaNonVa({ ...quella, note: 'a'.repeat(501) }, OGGI), 'La nota è troppo lunga: al massimo 500 caratteri')
ok('una nota di 500 sì', m.cosaNonVa({ ...quella, note: 'a'.repeat(500) }, OGGI), null)
// 1160 al posto di 116: il buco non si chiuderebbe più. A mano solo in un anno senza ricevute, per continuare un altro programma.
ok('il numero a mano quando l\'anno ha già ricevute no', m.cosaNonVa({ ...quella, numero: 1160 }, OGGI, 117), 'Il 2026 ha già le sue ricevute: lascia vuoto il numero, prende il primo libero')
ok('il numero a mano in un anno senza ricevute sì', m.cosaNonVa({ ...quella, numero: 116 }, OGGI, 1), null)
ok('senza numero, con l\'anno già avviato, sì', m.cosaNonVa({ ...quella, numero: undefined }, OGGI, 117), null)
ok('la voce di Lotta 3 dal foglio dei costi', m.vociDelCorso('lotta 3', '2026-08-31').map((v) => v.voce('2026-09-01').prezzo), [48000, 46000, 18000])
ok('dopo il 31 agosto niente saldo', m.vociDelCorso('lotta 3', '2026-09-01').map((v) => v.voce('2026-09-01').prezzo), [48000, 18000])
ok('la quota prima di tutto', m.vociPronte(['Judo 3'], '2026-09-01')[0].chiave, 'quota')

console.log('Il listino cambiato dalla segreteria')
const nuovo = {
  quota: 55,
  saldoEntro: '2026-09-15',
  corsi: [{ corso: 'Lotta 3', eta: 'nati 2016 e prima', orari: [], prezzi: [{ saldo: 470.5, annuale: 490, trimestre: 185 }] }],
  offerte: [],
}
ok('va bene', m.cosaNonVaListino(nuovo), null)
ok('la quota del listino', m.voceQuota(nuovo).voce('2026-09-01').prezzo, 5500)
ok('i prezzi del listino, anche coi centesimi', m.vociDelCorso('Lotta 3', '2026-09-10', nuovo).map((v) => v.voce('2026-09-10').prezzo), [49000, 47050, 18500])
ok('il saldo fino alla data del listino', m.vociDelCorso('Lotta 3', '2026-09-16', nuovo).map((v) => v.voce('2026-09-16').prezzo), [49000, 18500])
ok('un corso che non è nel listino non ha voci', m.vociDelCorso('Judo 3', '2026-09-10', nuovo), [])
ok('due corsi con lo stesso nome no', m.cosaNonVaListino({ ...nuovo, corsi: [...nuovo.corsi, { ...nuovo.corsi[0], corso: 'lotta  3' }] }), '«lotta  3» c’è due volte: le ricevute non saprebbero quale prendere')
ok('una riga senza prezzi no', m.cosaNonVaListino({ ...nuovo, corsi: [{ ...nuovo.corsi[0], prezzi: [{}] }] }), 'Una riga di «Lotta 3» non ha nessun contributo')
ok('più righe senza nome no', m.cosaNonVaListino({ ...nuovo, corsi: [{ ...nuovo.corsi[0], prezzi: [{ annuale: 1 }, { annuale: 2 }] }] }).startsWith('«Lotta 3» ha più righe'), true)
ok('vuoto vuol dire il foglio', m.listinoDa(null), null)
ok('senza corsi vale il foglio', m.listinoDa({ quota: 10, corsi: [] }), null)
ok('dal database, preso con le pinze', m.listinoDa({ quota: -3, saldoEntro: 'domani', corsi: [{ corso: ' MGA ', prezzi: [{ annuale: '340' }, { trimestre: 130, x: 1 }], orari: ['venerdì', 7] }, { eta: 'senza nome' }], offerte: [{ titolo: 'SOLO TITOLO' }] }), {
  quota: 50, saldoEntro: '2026-08-31', corsi: [{ corso: 'MGA', eta: '', orari: ['venerdì'], prezzi: [{ trimestre: 130 }] }], offerte: [],
})
ok('il foglio va bene così com’è', m.cosaNonVaListino(m.LISTINO_PREDEFINITO), null)
ok('il foglio riletto è uguale', m.listinoDa(JSON.parse(JSON.stringify(m.LISTINO_PREDEFINITO))), m.LISTINO_PREDEFINITO)
ok('il nome del file', m.nomeFileRicevuta(quella), 'ricevuta-116-2026-albertini-manuela.pdf')

console.log('Le voci in due gruppi')
// Finché la funzione non c'è, ogni caso dice ✗ invece di fermare tutto.
const prova = (f) => {
  try {
    return f()
  } catch (e) {
    return `errore: ${e.message}`
  }
}
const chiavi = (vv) => (Array.isArray(vv) ? vv.map((v) => v.chiave) : vv)
const gruppi = (...a) => {
  const x = prova(() => m.vociInDueGruppi(...a))
  return typeof x === 'string' ? { primi: x, altri: x } : { primi: chiavi(x.primi), altri: chiavi(x.altri) }
}
const senzaFissi = (vv) => (Array.isArray(vv) ? vv.filter((k) => k !== 'quota' && k !== 'mano') : vv)
const delCorso = (k, ...corsi) => corsi.some((c) => k.startsWith(`${c}~`))
const tutteDel = (corsi, giorno, listino) => corsi.flatMap((c) => m.vociDelCorso(c, giorno, listino)).map((v) => v.chiave)
const listinoChiavi = (giorno, listino = m.LISTINO_PREDEFINITO) => ['quota', ...tutteDel(listino.corsi.map((c) => c.corso), giorno, listino)]
const { primi, altri } = gruppi(['Judo 3', 'Lotta 3'], '2026-09-10')
const sonoListe = Array.isArray(primi) && Array.isArray(altri)
ok('Judo 3 e Lotta 3: la quota per prima', sonoListe && primi[0], 'quota')
ok('Judo 3 e Lotta 3: fra i primi anche la voce scritta a mano', sonoListe && primi.includes('mano'), true)
ok('Judo 3 e Lotta 3: fra i primi tutte le loro righe di prezzo, e nient’altro', senzaFissi(primi), tutteDel(['Judo 3', 'Lotta 3'], '2026-09-10'))
ok('Judo 3 e Lotta 3: fra i primi anche il trimestre, non solo l’annuale', sonoListe && primi.includes('Lotta 3~0~trimestre') && primi.includes('Judo 3~0~trimestre'), true)
ok('Judo 3 e Lotta 3: negli altri nessuna loro voce', sonoListe && altri.filter((k) => delCorso(k, 'Judo 3', 'Lotta 3')), [])
ok('negli altri il resto del listino, nel suo ordine', altri, listinoChiavi('2026-09-10').filter((k) => k !== 'quota' && !delCorso(k, 'Judo 3', 'Lotta 3')))
ok('primi e altri insieme: il listino e la quota, più la voce a mano', sonoListe && [...primi, ...altri].filter((k) => k !== 'mano').sort(), listinoChiavi('2026-09-10').sort())
ok('nessuna voce due volte', sonoListe && new Set([...primi, ...altri]).size === primi.length + altri.length, true)
ok('un corso a righe (1 giorno, 2 giorni…): fra i primi tutte le righe', senzaFissi(gruppi(['Pesistica e Mobility'], '2026-09-10').primi), tutteDel(['Pesistica e Mobility'], '2026-09-10'))
const minuscolo = { ...nuovo, corsi: [{ ...nuovo.corsi[0], corso: 'lotta  3' }] }
ok('il corso «Lotta 3» trova la voce «lotta  3» del listino', senzaFissi(gruppi(['Lotta 3'], '2026-09-10', minuscolo).primi), tutteDel(['lotta  3'], '2026-09-10', minuscolo))
ok('un corso che non è nel listino: fra i primi solo quota e voce a mano', gruppi(['Judo 3'], '2026-09-10', nuovo).primi, ['quota', 'mano'])
ok('chi non fa corsi: fra i primi solo quota e voce a mano', gruppi([], '2026-09-10').primi, ['quota', 'mano'])
const fineAgosto = gruppi(['Lotta 3'], '2026-08-31')
const settembre = gruppi(['Lotta 3'], '2026-09-01')
ok('il 31 agosto il saldo di Lotta 3 c’è, fra i primi', Array.isArray(fineAgosto.primi) && fineAgosto.primi.includes('Lotta 3~0~saldo'), true)
ok('il 1° settembre il saldo di Lotta 3 non c’è più, da nessuna parte', Array.isArray(settembre.primi) && Array.isArray(settembre.altri) ? [...settembre.primi, ...settembre.altri].includes('Lotta 3~0~saldo') : settembre.primi, false)

console.log('I corsi per anno di nascita')
const judo2 = { corso: 'Judo 2', eta: 'nati 2019-2018-2017', orari: ['lunedì, mercoledì e venerdì 17.00-18.00'], prezzi: [{ annuale: 400 }], natiDal: 2017, natiAl: 2019 }
const judoAdulti = { corso: 'Judo adulti', eta: 'nati 2012 e prima', orari: ['martedì 20.00-21.30', 'giovedì 20.00-21.30'], prezzi: [{ annuale: 450 }], natiAl: 2012 }
const judoAgonisti = { corso: 'Judo agonisti', eta: '', orari: [], prezzi: [{ annuale: 500 }] }
const voci = [judo2, judoAdulti, judoAgonisti]
const aperti = [
  { id: 'a', nome: 'Judo adulti' },
  { id: 'b', nome: 'JUDO 2' },
  { id: 'c', nome: 'Judo agonisti' },
  { id: 'd', nome: 'Body functional' },
]
const conAnni = { ...nuovo, corsi: [{ ...nuovo.corsi[0], natiDal: 2010, natiAl: 2016 }] }
// Gli stessi campi, in un altro ordine: si confrontano per nome.
const perNome = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))
ok('gli anni di nascita si tengono', prova(() => perNome(m.listinoDa(conAnni).corsi[0])), perNome(conAnni.corsi[0]))
// L'anno scritto in LISTINO: quattro cifre, negli stessi limiti di quello che si legge.
ok('anno scritto: 2017', prova(() => m.annoScritto(' 2017 ')), 2017)
ok('anno scritto: vuoto non c’è', prova(() => m.annoScritto('  ')), undefined)
ok('anno scritto: 17 non si capisce', prova(() => m.annoScritto('17')), null)
ok('anno scritto: 1800 non si capisce', prova(() => m.annoScritto('1800')), null)
ok('anno scritto: 2101 non si capisce', prova(() => m.annoScritto('2101')), null)
ok('un anno solo si tiene', prova(() => m.listinoDa({ ...nuovo, corsi: [{ ...nuovo.corsi[0], natiAl: 2012 }] }).corsi[0].natiAl), 2012)
for (const [cosa, x] of [['una stringa', '2017'], ['il 1800', 1800], ['il 2101', 2101], ['un anno con la virgola', 2.5]])
  ok(`gli anni di nascita: ${cosa} si butta`, prova(() => { const c = m.listinoDa({ ...nuovo, corsi: [{ ...nuovo.corsi[0], natiDal: x, natiAl: x }] }).corsi[0]; return [c.natiDal, c.natiAl] }), [undefined, undefined])
ok('gli anni al contrario no', m.cosaNonVaListino({ ...nuovo, corsi: [{ ...judo2, natiDal: 2019, natiAl: 2017 }] }), 'Gli anni di nascita di «Judo 2» sono al contrario: in NATI DAL va l’anno più vecchio')
ok('lo stesso anno va', m.cosaNonVaListino({ ...nuovo, corsi: [{ ...judo2, natiDal: 2018, natiAl: 2018 }] }), null)
ok('gli anni giusti vanno', m.cosaNonVaListino({ ...nuovo, corsi: voci }), null)

const per = (natoIl) => prova(() => {
  const r = m.corsiPerEta(aperti, voci, natoIl)
  return { adatti: r.adatti.map((c) => c.nome), senzaAnni: r.senzaAnni.map((c) => c.nome), altri: r.altri.map((c) => c.nome) }
})
ok('nato nel 2018: prima Judo 2, Judo adulti negli altri', per('2018-05-10'), { adatti: ['JUDO 2'], senzaAnni: ['Judo agonisti', 'Body functional'], altri: ['Judo adulti'] })
ok('nato nel 1985: Judo 2 negli altri', per('1985-01-01'), { adatti: ['Judo adulti'], senzaAnni: ['Judo agonisti', 'Body functional'], altri: ['JUDO 2'] })
ok('nato nel 2012, l’ultimo anno compreso', per('2012-12-31'), { adatti: ['Judo adulti'], senzaAnni: ['Judo agonisti', 'Body functional'], altri: ['JUDO 2'] })
ok('nato nel 2017, il primo anno compreso', per('2017-01-01'), { adatti: ['JUDO 2'], senzaAnni: ['Judo agonisti', 'Body functional'], altri: ['Judo adulti'] })
for (const [cosa, d] of [['vuota', ''], ['dell’anno 2', '0002-03-01'], ['prima del 1900', '1899-12-31'], ['che non è una data', 'ieri']])
  ok(`data ${cosa}: tutti adatti, nell’ordine del listino`, per(d), { adatti: ['JUDO 2', 'Judo adulti', 'Judo agonisti', 'Body functional'], senzaAnni: [], altri: [] })
ok('i corsi senza voce in ordine alfabetico', prova(() => m.corsiPerEta([{ id: 'z', nome: 'Zumba' }, { id: 'e', nome: 'Ènergy' }, { id: 'b', nome: 'Body functional' }, { id: 'j', nome: 'Judo 2' }], voci, '').adatti.map((c) => c.nome)), ['Judo 2', 'Body functional', 'Ènergy', 'Zumba'])
// Con la data, in cima solo i corsi coi suoi anni, anche se nel listino vengono dopo uno senza anni.
ok('nato nel 2018: in cima quelli coi suoi anni', prova(() => m.corsiPerEta(aperti, [judoAgonisti, judo2, judoAdulti], '2018-05-10').adatti.map((c) => c.nome)), ['JUDO 2'])
ok('senza data: l’ordine del listino', prova(() => m.corsiPerEta(aperti, [judoAgonisti, judo2, judoAdulti], '').adatti.map((c) => c.nome)), ['Judo agonisti', 'JUDO 2', 'Judo adulti', 'Body functional'])
// Con la data, quelli senza anni stanno in un gruppo loro (SENZA FASCIA D’ETÀ): in cima sembrerebbero della sua età.
ok('nato nel 2018: i corsi senza anni a parte', prova(() => m.corsiPerEta(aperti, voci, '2018-05-10').senzaAnni.map((c) => c.nome)), ['Judo agonisti', 'Body functional'])
ok('senza data: nessun gruppo a parte', prova(() => m.corsiPerEta(aperti, voci, '').senzaAnni), [])
ok('nessun corso sparisce', prova(() => { const r = m.corsiPerEta(aperti, voci, '2018-05-10'); return r.adatti.length + r.senzaAnni.length + r.altri.length }), aperti.length)
ok('gli anni del corso: tutti e due', prova(() => m.anniDiNascita({ natiDal: 2017, natiAl: 2019 })), 'nati 2017–2019')
ok('gli anni del corso: solo dal', prova(() => m.anniDiNascita({ natiDal: 2017 })), 'nati dal 2017')
ok('gli anni del corso: solo al', prova(() => m.anniDiNascita({ natiAl: 2012 })), 'nati fino al 2012')
ok('gli anni del corso: nessuno', prova(() => m.anniDiNascita({})), 'senza anni di nascita')
ok('il corso resta quello che era, id compreso', prova(() => m.corsiPerEta(aperti, voci, '1985-01-01').altri.map((c) => c.id)), ['b'])
const righe = (natoIl) => prova(() => {
  const r = m.corsiPerEta(aperti, voci, natoIl)
  return Object.fromEntries([...r.adatti, ...r.senzaAnni, ...r.altri].map((c) => [c.nome, c.riga ?? null]))
})
ok('su ogni tasto età e orari; senza voce o senza niente da dire, niente', righe('2018-05-10'), {
  'JUDO 2': 'nati 2019-2018-2017 · lunedì, mercoledì e venerdì 17.00-18.00',
  'Judo agonisti': null,
  'Body functional': null,
  'Judo adulti': 'nati 2012 e prima · martedì 20.00-21.30 · giovedì 20.00-21.30',
})
ok('la riga senza età ha solo gli orari', prova(() => m.corsiPerEta([{ id: 'c', nome: 'Judo agonisti' }], [{ ...judoAgonisti, orari: ['sabato 10.00'] }], '').adatti[0].riga), 'sabato 10.00')
ok('un corso senza voce non ha la riga', prova(() => m.corsiPerEta([{ id: 'd', nome: 'Body functional' }], voci, '').adatti[0].riga === undefined), true)

const fuori = (nome, natoIl) => prova(() => m.fuoriEta(nome, natoIl, voci))
ok('Judo adulti a chi è nato nel 2018 è fuori età', fuori('Judo adulti', '2018-05-10'), true)
ok('Judo 2 a chi è nato nel 2018 va', fuori('judo  2', '2018-05-10'), false)
ok('un corso senza anni non è mai fuori età', fuori('Judo agonisti', '2018-05-10'), false)
ok('un corso senza voce non è mai fuori età', fuori('Body functional', '2018-05-10'), false)
ok('senza data non si dice fuori età', fuori('Judo adulti', ''), false)
ok('con una data dell’anno 2 non si dice fuori età', fuori('Judo adulti', '0002-03-01'), false)

// Sei mesi interi di tolleranza intorno a NATI DAL e NATI AL: chi è nato
// a dicembre 2016 fa Judo 2 coi nati 2017, chi è nato a giugno 2020 pure.
const dove = (natoIl, vv = voci, cc = aperti) => prova(() => {
  const r = m.corsiPerEta(cc, vv, natoIl)
  const nomi = (x) => x.map((c) => c.nome)
  return { adatti: nomi(r.adatti), senzaAnni: nomi(r.senzaAnni), altri: nomi(r.altri) }
})
const inCima = (natoIl, nome, vv, cc) => { const r = dove(natoIl, vv, cc); return typeof r === 'string' ? r : r.adatti.includes(nome) }
const negliAltri = (natoIl, nome, vv, cc) => { const r = dove(natoIl, vv, cc); return typeof r === 'string' ? r : r.altri.includes(nome) }
const fuoriCon = (vv) => (nome, natoIl) => prova(() => m.fuoriEta(nome, natoIl, vv))
for (const d of ['2020-06-30', '2016-07-01', '2016-12-20', '2020-01-05']) {
  ok(`Judo 2 (nati 2017-2019) a chi è nato il ${d}: in cima`, inCima(d, 'JUDO 2'), true)
  ok(`Judo 2 (nati 2017-2019) a chi è nato il ${d}: non è fuori età`, fuori('Judo 2', d), false)
}
for (const d of ['2020-07-01', '2016-06-30']) {
  ok(`Judo 2 (nati 2017-2019) a chi è nato il ${d}: negli altri corsi`, negliAltri(d, 'JUDO 2'), true)
  ok(`Judo 2 (nati 2017-2019) a chi è nato il ${d}: è fuori età`, fuori('Judo 2', d), true)
}
for (const d of ['2013-06-30', '1950-01-01']) {
  ok(`Judo adulti (nati 2012 e prima) a chi è nato il ${d}: in cima`, inCima(d, 'Judo adulti'), true)
  ok(`Judo adulti (nati 2012 e prima) a chi è nato il ${d}: non è fuori età`, fuori('Judo adulti', d), false)
}
ok('Judo adulti (nati 2012 e prima) a chi è nato il 2013-07-01: negli altri corsi', negliAltri('2013-07-01', 'Judo adulti'), true)
ok('Judo adulti (nati 2012 e prima) a chi è nato il 2013-07-01: è fuori età', fuori('Judo adulti', '2013-07-01'), true)
const judoPiccoli = { corso: 'Judo piccoli', eta: 'nati 2017 e dopo', orari: [], prezzi: [{ annuale: 300 }], natiDal: 2017 }
const conPiccoli = [...voci, judoPiccoli]
const apertiPiccoli = [...aperti, { id: 'p', nome: 'Judo piccoli' }]
ok('Judo piccoli (nati 2017 e dopo) a chi è nato il 2016-07-01: in cima', inCima('2016-07-01', 'Judo piccoli', conPiccoli, apertiPiccoli), true)
ok('Judo piccoli (nati 2017 e dopo) a chi è nato il 2016-07-01: non è fuori età', fuoriCon(conPiccoli)('Judo piccoli', '2016-07-01'), false)
ok('Judo piccoli (nati 2017 e dopo) a chi è nato il 2016-06-30: negli altri corsi', negliAltri('2016-06-30', 'Judo piccoli', conPiccoli, apertiPiccoli), true)
ok('Judo piccoli (nati 2017 e dopo) a chi è nato il 2016-06-30: è fuori età', fuoriCon(conPiccoli)('Judo piccoli', '2016-06-30'), true)
for (const d of ['2016-06-30', '2016-07-01', '2020-07-01', '1950-01-01']) {
  ok(`un corso senza fascia a chi è nato il ${d}: sotto SENZA FASCIA`, prova(() => dove(d).senzaAnni), ['Judo agonisti', 'Body functional'])
  ok(`un corso senza fascia a chi è nato il ${d}: mai fuori età`, fuori('Judo agonisti', d), false)
}
// Il modulo (ALTRI CORSI) e la segreteria (FUORI ETÀ) dicono la stessa cosa.
for (const d of ['2020-06-30', '2020-07-01', '2016-07-01', '2016-06-30', '2013-06-30', '2013-07-01', '2018-05-10', '1985-01-01'])
  ok(`nato il ${d}: ALTRI CORSI sono quelli fuori età`, prova(() => m.corsiPerEta(apertiPiccoli, conPiccoli, d).altri.map((c) => c.id).sort()), prova(() => apertiPiccoli.filter((c) => m.fuoriEta(c, d, conPiccoli)).map((c) => c.id).sort()))
for (const [cosa, d] of [['vuota', ''], ['dell’anno 2', '0002-03-01']]) {
  ok(`data ${cosa}: niente gruppi`, dove(d, conPiccoli, apertiPiccoli), { adatti: ['JUDO 2', 'Judo adulti', 'Judo agonisti', 'Judo piccoli', 'Body functional'], senzaAnni: [], altri: [] })
  ok(`data ${cosa}: nessun corso fuori età`, prova(() => apertiPiccoli.filter((c) => m.fuoriEta(c, d, conPiccoli)).map((c) => c.nome)), [])
}

console.log('ALTRI CORSI chiusi dietro un tasto')
const altriDue = [{ id: 'x' }, { id: 'y' }]
ok('chiusi di default', prova(() => m.altriAperti(false, altriDue, [])), false)
ok('aperti a mano', prova(() => m.altriAperti(true, altriDue, [])), true)
ok('un corso fuori età scelto: restano aperti anche se chiusi', prova(() => m.altriAperti(false, altriDue, ['y'])), true)
ok('un corso scelto che non è tra gli altri: restano chiusi', prova(() => m.altriAperti(false, altriDue, ['a', 'z'])), false)
ok('nessun altro corso: chiusi', prova(() => m.altriAperti(false, [], ['a'])), false)
ok('il tasto per la sua età', prova(() => m.testoAltriCorsi(3, 'sua')), '+ ALTRI 3 CORSI, NON PER LA SUA ETÀ')
ok('il tasto per la tua età', prova(() => m.testoAltriCorsi(3, 'tua')), '+ ALTRI 3 CORSI, NON PER LA TUA ETÀ')
ok('il tasto con un corso solo è al singolare', prova(() => m.testoAltriCorsi(1, 'sua')), '+ 1 ALTRO CORSO, NON PER LA SUA ETÀ')
ok('…anche per la tua età', prova(() => m.testoAltriCorsi(1, 'tua')), '+ 1 ALTRO CORSO, NON PER LA TUA ETÀ')
// Un corso senza voce nel listino non ha fasce: non è mai «non per la sua età».
ok('un corso senza voce con la data: in senzaAnni, mai negli altri', prova(() => { const r = m.corsiPerEta([{ id: 'q', nome: 'Zumba' }], voci, '2018-05-10'); return [r.senzaAnni.map((c) => c.id), r.altri.map((c) => c.id)] }), [['q'], []])

console.log('I dati del socio')
const adulto = { nome: 'Nicola', cognome: 'Albertini', natoIl: '1980-03-02', codiceFiscale: 'LBRNCL80C02L219F', indirizzo: 'Via Roma 1', cap: '10093', comune: 'Collegno' }
const minore = { ...quella.intestatario, genitoreCodiceFiscale: 'LBRNCL80C02L219F' }
// Un giorno fisso: il minore della prova non deve diventare maggiorenne col calendario.
const OGGI_SOCIO = new Date('2026-09-10')
const manca = (campo, testo) => ({ campo, testo })
ok('un adulto senza codice fiscale: la ricevuta non si fa', prova(() => m.mancanoDatiSocio({ ...adulto, codiceFiscale: '' }, OGGI_SOCIO)), { minore: false, blocca: [manca('codiceFiscale', 'il codice fiscale')], avvisa: [] })
ok('un adulto senza indirizzo: si fa, ma lo dice', prova(() => m.mancanoDatiSocio({ ...adulto, indirizzo: '  ' }, OGGI_SOCIO)), { minore: false, blocca: [], avvisa: [manca('indirizzo', 'l’indirizzo')] })
ok('un minore senza il codice fiscale del genitore: si fa, ma lo dice (per ora)', prova(() => m.mancanoDatiSocio({ ...minore, genitoreCodiceFiscale: undefined }, OGGI_SOCIO)), { minore: true, blocca: [], avvisa: [manca('genitoreCodiceFiscale', 'il codice fiscale del genitore')] })
ok('un minore senza il genitore: serve il nome', prova(() => m.mancanoDatiSocio({ ...minore, genitore: undefined, genitoreCodiceFiscale: undefined }, OGGI_SOCIO).blocca), [manca('genitore', 'il genitore')])
ok('un minore senza il suo codice fiscale: la ricevuta non si fa', prova(() => m.mancanoDatiSocio({ ...minore, codiceFiscale: ' ' }, OGGI_SOCIO)), { minore: true, blocca: [manca('codiceFiscale', 'il codice fiscale del socio')], avvisa: [] })
ok('un adulto con tutto: completo', prova(() => m.mancanoDatiSocio(adulto, OGGI_SOCIO)), { minore: false, blocca: [], avvisa: [] })
ok('un minore con tutto: completo', prova(() => m.mancanoDatiSocio(minore, OGGI_SOCIO)), { minore: true, blocca: [], avvisa: [] })
// Minore o no si decide alla data della ricevuta: 18 anni il 20 settembre 2026.
const quasi = { ...adulto, natoIl: '2008-09-20' }
ok('alla data della ricevuta del 10 settembre è minore', prova(() => m.mancanoDatiSocio(quasi, new Date('2026-09-10')).minore), true)
ok('alla data della ricevuta del 1° ottobre non più', prova(() => m.mancanoDatiSocio(quasi, new Date('2026-10-01')).minore), false)

// Un codice fiscale scritto ma sbagliato non vale più di uno vuoto: sulla
// ricevuta finirebbe un codice che l'Agenzia delle entrate rifiuta.
ok('un adulto col codice fiscale «R»: la ricevuta non si fa', prova(() => m.mancanoDatiSocio({ ...adulto, codiceFiscale: 'R' }, OGGI_SOCIO).blocca), [manca('codiceFiscale', 'il codice fiscale non è giusto')])
ok('un minore col suo codice fiscale «R»: la ricevuta non si fa', prova(() => m.mancanoDatiSocio({ ...minore, codiceFiscale: 'R' }, OGGI_SOCIO).blocca), [manca('codiceFiscale', 'il codice fiscale del socio non è giusto')])
ok('un minore col codice fiscale del genitore «F»: si fa, ma lo dice', prova(() => m.mancanoDatiSocio({ ...minore, genitoreCodiceFiscale: 'F' }, OGGI_SOCIO)), { minore: true, blocca: [], avvisa: [manca('genitoreCodiceFiscale', 'il codice fiscale del genitore non è giusto')] })
ok('sedici caratteri con l’ultimo sbagliato: non è giusto', prova(() => m.mancanoDatiSocio({ ...adulto, codiceFiscale: 'LBRNCL80C02L219X' }, OGGI_SOCIO).blocca), [manca('codiceFiscale', 'il codice fiscale non è giusto')])
ok('un codice giusto scritto in minuscolo e con gli spazi: va', prova(() => m.mancanoDatiSocio({ ...minore, codiceFiscale: 'lbrmnl 14h53 l219x', genitoreCodiceFiscale: ' lbrncl80c02l219f ' }, OGGI_SOCIO).blocca), [])
ok('un codice con l’omocodia (lettere al posto delle cifre): va', prova(() => m.mancanoDatiSocio({ ...adulto, codiceFiscale: 'LBRNCL80C02L21VU' }, OGGI_SOCIO).blocca), [])

// Senza NATO IL la data di nascita sta nel codice fiscale: un bambino del 2018
// non diventa adulto perché il campo è vuoto.
const bimbo = { ...adulto, natoIl: '', codiceFiscale: 'GRDLRD18A01L219E' }
ok('senza NATO IL, il codice fiscale di un nato nel 2018: è minore', prova(() => m.mancanoDatiSocio(bimbo, OGGI_SOCIO)), { minore: true, blocca: [manca('genitore', 'il genitore')], avvisa: [manca('genitoreCodiceFiscale', 'il codice fiscale del genitore')] })
ok('senza NATO IL, il codice fiscale di un nato nel 1980: è adulto', prova(() => m.mancanoDatiSocio({ ...adulto, natoIl: '' }, OGGI_SOCIO)), { minore: false, blocca: [], avvisa: [] })
ok('senza NATO IL, il codice in minuscolo con gli spazi: è minore lo stesso', prova(() => m.mancanoDatiSocio({ ...bimbo, codiceFiscale: 'grdlrd 18a01 l219e' }, OGGI_SOCIO).minore), true)
ok('NATO IL scritto vince sul codice fiscale', prova(() => m.mancanoDatiSocio({ ...bimbo, natoIl: '1980-03-02' }, OGGI_SOCIO).minore), false)

console.log('La domanda prima di fare la ricevuta')
const tutto = { totale: 53000, pagato: 53000, netto: 0 }
const leone = { ...adulto, nome: 'Alessandro', cognome: 'Leone' }
const leonardo = { ...adulto, nome: 'Leonardo', cognome: 'Giordano', genitore: 'Mario Rossi' }
ok('pagata tutta: il totale e basta', prova(() => m.domandaRicevuta('n. 5/2026', leone, false, tutto)), 'Fare la ricevuta n. 5/2026 a Leone Alessandro, 530,00 €?')
ok('con un acconto: quanto si paga ora e quanto resta', prova(() => m.domandaRicevuta('n. 5/2026', leone, false, { totale: 53000, pagato: 25000, netto: 28000 })), 'Fare la ricevuta n. 5/2026 a Leone Alessandro, 530,00 € · pagati ora 250,00 € · restano 280,00 €?')
ok('per un minore: il socio e il genitore', prova(() => m.domandaRicevuta('n. 5/2026', leonardo, true, tutto)), 'Fare la ricevuta n. 5/2026 per Giordano Leonardo, al genitore Mario Rossi, 530,00 €?')

console.log('Perché la ricevuta non si fa')
ok('manca uno', prova(() => m.motivoBlocca([manca('codiceFiscale', 'il codice fiscale')])), 'Manca il codice fiscale: scrivilo nei DATI DEL SOCIO')
ok('mancano due', prova(() => m.motivoBlocca([manca('genitore', 'il genitore'), manca('genitoreCodiceFiscale', 'il codice fiscale del genitore')])), 'Mancano il genitore e il codice fiscale del genitore: scrivili nei DATI DEL SOCIO')
ok('uno sbagliato non «manca»', prova(() => m.motivoBlocca([manca('codiceFiscale', 'il codice fiscale non è giusto')])), 'Il codice fiscale non è giusto: correggilo nei DATI DEL SOCIO')
ok('uno che manca e uno sbagliato', prova(() => m.motivoBlocca([manca('codiceFiscale', 'il codice fiscale del socio non è giusto'), manca('genitore', 'il genitore')])), 'Manca il genitore e il codice fiscale del socio non è giusto: correggili nei DATI DEL SOCIO')
ok('niente', prova(() => m.motivoBlocca([])), '')
// L'elenco «a, b e c» è uno solo (lo usa anche l'iscrizione a passi): i pezzi restano interi, anche con una virgola dentro.
ok('elenco: uno, due, tre', [m.elenco(['a']), m.elenco(['a', 'b']), m.elenco(['a', 'b', 'c']), m.elenco([])], ['a', 'a e b', 'a, b e c', ''])
ok('elenco: un pezzo con la virgola non si spezza', m.elenco(['Luca (Judo, Pilates)', 'Paola (Yoga)']), 'Luca (Judo, Pilates) e Paola (Yoga)')

console.log('A chi va la ricevuta')
ok('un adulto: lui col suo codice fiscale', prova(() => m.ricevutaPer(adulto, false)), 'RICEVUTA PER ALBERTINI NICOLA · LBRNCL80C02L219F')
ok('un minore: il genitore col suo', prova(() => m.ricevutaPer(minore, true)), 'RICEVUTA PER ALBERTINI NICOLA (GENITORE) · LBRNCL80C02L219F')
ok('un minore senza genitore: lo dice', prova(() => m.ricevutaPer({ ...minore, genitore: ' ', genitoreCodiceFiscale: undefined }, true)), 'RICEVUTA PER IL GENITORE · MANCA')
ok('un adulto senza codice fiscale: solo il nome', prova(() => m.ricevutaPer({ ...adulto, codiceFiscale: '' }, false)), 'RICEVUTA PER ALBERTINI NICOLA')

console.log('I dati del socio: ultima ricevuta e anagrafica')
const chiE = { nome: 'Manuela', cognome: 'Albertini' }
const vecchia = { nome: 'Manu', cognome: 'Albertini', indirizzo: 'Via Vecchia 3', codiceFiscale: '', genitore: 'Albertini Nicola' }
const an = { codiceFiscale: 'LBRMNL14H53L219X', indirizzo: 'Via Nuova 9', cap: '10093', genitoreNome: 'Laura', genitoreCognome: 'Rossi', genitoreCodiceFiscale: 'RSSLRA80A41L219X' }
const fusi = prova(() => m.intestatarioDa(vecchia, an, chiE))
ok('il codice fiscale vuoto della ricevuta lo dà l’anagrafica', fusi.codiceFiscale, 'LBRMNL14H53L219X')
ok('quel che la ricevuta dice resta', [fusi.indirizzo, fusi.genitore], ['Via Vecchia 3', 'Albertini Nicola'])
ok('quel che la ricevuta non ha lo dà l’anagrafica', [fusi.cap, fusi.provincia], ['10093', 'TO'])
ok('nome e cognome dalla persona', [fusi.nome, fusi.cognome], ['Manuela', 'Albertini'])
ok('senza ricevuta: l’anagrafica', prova(() => m.intestatarioDa(null, an, chiE).indirizzo), 'Via Nuova 9')
ok('senza niente: nome e cognome', prova(() => m.intestatarioDa(null, null, chiE)), chiE)


console.log('I PDF')
const tante = {
  ...quella,
  numero: 117,
  voci: Array.from({ length: 7 }, (_, i) => ({ descrizione: `Trimestre Judo ${i + 1} con un nome anche lungo lungo`, quantita: 1, prezzo: 18000, dal: '2026-10-01', al: '2026-12-31', pagamenti: [...pagato(9000), ...pagato(9000)] })),
  note: 'Pagato in due volte, con due bonifici: il secondo il giorno stesso.',
}
ok('sette voci da tre righe di pagamento: tre per pagina, senza perderne', [m.pagineDelleVoci(tante.voci).length, m.pagineDelleVoci(tante.voci).flat().length], [3, 7])
const scontata = {
  ...quella,
  numero: 118,
  voci: [quella.voci[0], { ...quella.voci[1], descrizione: 'Annuale Lotta 3 · sconto famiglia 20% su 368,00 €', prezzo: 29440, pagamenti: pagato(29440) }],
}
ok('con lo sconto famiglia, il totale scontato', m.conti(scontata).totale, 34440)
ok('va bene', m.cosaNonVa(scontata, OGGI), null)
console.log('Con un anticipo')
// Gli stessi casi di supabase/prova/ricevute.sql (ricevute 301-304): stessi numeri.
const conAnticipo = (quota, annuale, annualePagato, anticipo) => ({
  ...quella,
  anticipo,
  voci: [
    { ...m.voceQuota().voce('2026-09-10'), pagamenti: quota ? pagato(quota) : [] },
    { descrizione: 'Annuale Lotta 3 · sconto famiglia 20% su 368,00 €', quantita: 1, prezzo: annuale, dal: '2026-09-01', al: '2027-06-30', pagamenti: annualePagato ? pagato(annualePagato) : [] },
  ],
})
const mancano = (r) => m.quoteDi([{ ...r, annullataIl: undefined }]).map((q) => q.mancano)
const parziale = conAnticipo(0, 29440, 29440, 2000)
ok('anticipo parziale: il netto scende dell’anticipo', m.conti(parziale), { totale: 34440, pagato: 29440, netto: 3000 })
ok('anticipo parziale: alla quota manca quel che resta', mancano(parziale), [3000])
ok('anticipo parziale: la ricevuta va bene', m.cosaNonVa(parziale, OGGI), null)
ok('senza anticipo alla quota mancano i suoi 50 €', mancano({ ...parziale, anticipo: 0 }), [5000])
const copreQuota = conAnticipo(0, 29440, 29440, 5000)
ok('l’anticipo che copre il resto: netto zero', m.conti(copreQuota).netto, 0)
ok('l’anticipo che copre il resto: la quota non manca', mancano(copreQuota), [0])
const tuttoAnticipo = conAnticipo(0, 29440, 0, 34440)
ok('anticipo pari al totale: netto zero', m.conti(tuttoAnticipo), { totale: 34440, pagato: 0, netto: 0 })
ok('anticipo pari al totale: la quota non manca', mancano(tuttoAnticipo), [0])
ok('anticipo pari al totale: la ricevuta va bene', m.cosaNonVa(tuttoAnticipo, OGGI), null)
const misto = conAnticipo(2000, 29440, 0, 10000)
ok('anticipo e quota pagata in parte: il netto toglie pagato e anticipo', m.conti(misto), { totale: 34440, pagato: 2000, netto: 22440 })
ok('anticipo e quota pagata in parte: manca la quota, non di più', mancano(misto), [3000])
ok('un anticipo oltre il totale no', m.cosaNonVa(conAnticipo(0, 29440, 29440, 5001), OGGI), 'Si è pagato più del totale: controlla gli importi')
ok('una ricevuta annullata non ha quote', m.quoteDi([{ ...parziale, annullataIl: '2026-09-11T10:00:00Z' }]), [])
ok('la domanda con l’anticipo: quanto si paga ora e quanto resta', m.domandaRicevuta('n. 5/2026', leone, false, m.conti(parziale)), 'Fare la ricevuta n. 5/2026 a Leone Alessandro, 344,40 € · pagati ora 294,40 € · restano 30,00 €?')
ok('la domanda con l’anticipo che copre tutto', m.domandaRicevuta('n. 5/2026', leone, false, m.conti(copreQuota)), 'Fare la ricevuta n. 5/2026 a Leone Alessandro, 344,40 € · pagati ora 294,40 € · restano 0,00 €?')

console.log('Il socio da una richiesta, e pulito')
const richiesta = { nome: 'Manuela', cognome: 'Albertini', indirizzo: 'Via Roma 1', cap: '10093', comune: 'Collegno', natoIl: '2014-06-13', codiceFiscale: 'LBRMNL14H53L219X', genitoreCognome: 'Albertini', genitoreNome: 'Nicola', genitoreCodiceFiscale: 'LBRNCL80C02L219F' }
ok('da una richiesta di un minore: socio, provincia e genitore', m.intestatarioDaRichiesta(richiesta), {
  nome: 'Manuela', cognome: 'Albertini', indirizzo: 'Via Roma 1', cap: '10093', comune: 'Collegno', provincia: 'TO', natoIl: '2014-06-13', codiceFiscale: 'LBRMNL14H53L219X',
  genitore: 'Albertini Nicola', genitoreCodiceFiscale: 'LBRNCL80C02L219F',
})
ok('da una richiesta di un adulto: niente genitore, anche col suo codice', m.intestatarioDaRichiesta({ nome: 'Nicola', cognome: 'Albertini', genitoreCodiceFiscale: 'LBRNCL80C02L219F' }).genitoreCodiceFiscale, undefined)
ok('da una richiesta con i campi vuoti: restano non scritti', m.intestatarioDaRichiesta({ nome: 'Nicola', cognome: 'Albertini', cap: '', comune: '' }), {
  nome: 'Nicola', cognome: 'Albertini', indirizzo: undefined, cap: undefined, comune: undefined, provincia: undefined, natoIl: undefined, codiceFiscale: undefined, genitore: undefined, genitoreCodiceFiscale: undefined,
})
ok('pulire: via i vuoti, gli spazi doppi, maiuscole al loro posto', m.pulisciIntestatario({
  nome: '  mario  ', cognome: "d'amico", indirizzo: '  Via   Roma  1 ', cap: '  ', provincia: 'to', codiceFiscale: ' lbrmnl 14h53 l219x ', genitore: 'nicola   albertini', genitoreCodiceFiscale: 'lbrncl80c02l219f',
}), { nome: 'Mario', cognome: "D'Amico", indirizzo: 'Via Roma 1', provincia: 'TO', codiceFiscale: 'LBRMNL14H53L219X', genitore: 'Nicola Albertini', genitoreCodiceFiscale: 'LBRNCL80C02L219F' })
ok('pulire: nome e cognome ci sono sempre, anche vuoti', m.pulisciIntestatario({ nome: ' ', cognome: '' }), { nome: '', cognome: '' })

for (const [nome, r] of [['ricevuta-116', quella], ['ricevuta-sconto-famiglia', scontata], ['ricevuta-tante', tante], ['ricevuta-annullata', { ...quella, annullataIl: '2026-09-02T10:00:00Z' }]]) {
  const byte = await m.ricevutaPdf(r)
  const doc = await m.PDFDocument.load(byte)
  const pagine = doc.getPageCount()
  ok(`${nome}: A4 in orizzontale`, doc.getPage(0).getSize().width > doc.getPage(0).getSize().height, true)
  ok(`${nome}: pagine`, pagine, m.pagineDelleVoci(r.voci).length)
  if (cartella) writeFileSync(`${cartella}/${nome}.pdf`, byte)
}

console.log('La ricevuta sulla carta intestata')
{
  const leggi = leggiPagina(m)
  const carta = new Uint8Array(readFileSync('public/moduli/carta-intestata.pdf'))
  const fai = async (r, su) => {
    try {
      const doc = await m.PDFDocument.load(await m.ricevutaPdf(r, su))
      return { doc, pagine: doc.getPages().map(leggi) }
    } catch (e) {
      return { errore: e.message }
    }
  }
  const impronta = (p) => p.errore ?? createHash('sha256').update(p.pagine.map((q) => q.contenuto).join('\n')).digest('hex').slice(0, 16)
  const annullata = { ...quella, annullataIl: '2026-09-02T10:00:00Z' }
  const molte = { ...tante, numero: 119, voci: Array.from({ length: 12 }, (_, i) => ({ ...tante.voci[0], descrizione: `Trimestre Judo ${i + 1}` })) }
  /** Le righe delle voci (fra «Prezzo» della barra e «Note» dei totali) che scendono fino a «Note», copia per copia. */
  const vociSuiTotali = (q) => {
    const fuori = []
    q.scritte.forEach((s, i) => {
      if (s.testo !== 'Prezzo') return
      const note = q.scritte.findIndex((n, j) => j > i && n.testo === 'Note')
      for (const v of q.scritte.slice(i + 1, note)) if (v.y - 0.2 * v.corpo <= q.scritte[note].y + q.scritte[note].corpo) fuori.push(v.testo)
    })
    return fuori
  }

  // Senza carta la ricevuta è quella di oggi: lo stesso contenuto, pagina per pagina, e niente disegnato sopra.
  const OGGI = { 'la 116': '565fb64c547d07eb', 'quella con sette voci': '3148f8c992a94ab4', 'l’annullata': '17ad35a9fc000617' }
  for (const [nome, r] of [['la 116', quella], ['quella con sette voci', tante], ['l’annullata', annullata]]) {
    const p = await fai(r)
    ok(`${nome}, senza carta: nessun XObject Form`, p.errore ?? p.pagine.map((q) => q.forme.length), p.pagine?.map(() => 0))
    ok(`${nome}, senza carta: lo stesso contenuto di oggi`, impronta(p), OGGI[nome])
  }
  ok('senza carta, sette voci da tre righe di pagamento: ancora tre per pagina', m.pagineDelleVoci(tante.voci, false).length, 3)

  for (const [nome, r] of [['la 116', quella], ['quella con sette voci', tante], ['l’annullata', annullata], ['quella con dodici voci', molte]]) {
    const p = await fai(r, carta)
    ok(`${nome}, con la carta: si fa`, p.errore ?? 'fatto', 'fatto')
    if (p.errore) continue
    const { pagine: ps } = p
    const N = ps.length
    ok(`${nome}: A4 in orizzontale`, Object.values(p.doc.getPage(0).getSize()).map(Math.round), [842, 595])
    ok(`${nome}: le pagine sono quelle di pagineDelleVoci con la carta`, N, m.pagineDelleVoci(r.voci, true).length)
    ok(`${nome}: ogni pagina disegna due testate piccole (XObject Form), una per copia`, ps.map((q) => q.forme.map((f) => (f.x1 <= 841.89 / 2 ? 'sinistra' : f.x0 >= 841.89 / 2 ? 'destra' : 'in mezzo')).sort()), ps.map(() => ['destra', 'sinistra']))
    const dentro = ps.flatMap((q, i) =>
      q.scritte
        .filter((s) => q.forme.some((f) => s.x >= f.x0 - 0.5 && s.x < f.x1 && s.y + 0.75 * s.corpo > f.y0 && s.y - 0.2 * s.corpo < f.y1))
        .map((s) => `pagina ${i + 1}: «${s.testo}» a y=${s.y}`),
    )
    ok(`${nome}: nessuna riga della ricevuta dentro la testata piccola`, dentro, [])
    ok(`${nome}: le voci non scendono nei totali`, ps.flatMap(vociSuiTotali), [])
    const tutto = ps.flatMap((q) => q.righe).join('\n')
    const parole = ['Asd Il Centro Judo', 'Corso Francia 224', '95562500017', 'ALBERTINI MANUELA', 'LBRMNL14H53L219X', 'ALBERTINI NICOLA', ...r.voci.map((v) => v.descrizione), 'Totale Documento', 'Netto a Pagare', 'Esente da imposta e tasse']
    ok(`${nome}: le parole della ricevuta ci sono tutte (ente, socio, voci, totali, dicitura)`, parole.filter((f) => !tutto.includes(f)), [])
    ok(`${nome}: ogni pagina tranne l’ultima dice «Continua a pagina n», in tutte e due le copie`, ps.map((q, i) => q.righe.filter((x) => x === `Continua a pagina ${i + 2}`).length), ps.map((_, i) => (i < N - 1 ? 2 : 0)))
    if (r.annullataIl) {
      // ANNULLATA sopra la carta: la k-esima si scrive dopo il k-esimo Form.
      ok(`${nome}: ANNULLATA si scrive dopo la carta, così sta sopra`, ps.map((q) => {
        const annullate = q.scritte.flatMap((s, i) => (s.testo === 'ANNULLATA' ? [i] : []))
        const forme = q.forme.map((f) => f.dopo).sort((a, b) => a - b)
        return annullate.length === 2 && forme.length === 2 && forme.every((d, k) => d <= annullate[k])
      }), ps.map(() => true))
    }
  }
  ok('con la carta le voci hanno meno posto: dodici voci vanno su più pagine che senza', m.pagineDelleVoci(molte.voci, true).length > m.pagineDelleVoci(molte.voci).length, true)
}

// Lo scaricamento dal browser, finto: la ricevuta scaricata ha la carta che le si passa.
{
  const carta = new Uint8Array(readFileSync('public/moduli/carta-intestata.pdf'))
  const prima = { document: globalThis.document, crea: URL.createObjectURL, revoca: URL.revokeObjectURL }
  let blob
  globalThis.document = { createElement: () => ({ click() {}, remove() {} }), body: { appendChild() {} } }
  URL.createObjectURL = (b) => ((blob = b), 'blob:prova')
  URL.revokeObjectURL = () => {}
  try {
    await m.scaricaRicevuta(quella, 'prova.pdf', carta)
    const doc = await m.PDFDocument.load(new Uint8Array(await blob.arrayBuffer()))
    ok('scaricaRicevuta con la carta: il PDF scaricato ha la testata piccola su ogni copia', doc.getPages().map((q) => leggiPagina(m)(q).forme.length), doc.getPages().map(() => 2))
  } catch (e) {
    ok('scaricaRicevuta con la carta: si fa', e.message, 'fatto')
  } finally {
    globalThis.document = prima.document
    URL.createObjectURL = prima.crea
    URL.revokeObjectURL = prima.revoca
  }
}

console.log('Annuale a rate (caso 315/2026)')
// 500 € di annuale: 150 già dati prima (rata 1), 150 di bonifico (rata 2), 200 ancora da dare (rata 3).
const aRate = {
  ...quella,
  id: 'r315',
  numero: 315,
  data: '2026-10-28',
  anticipo: 15000,
  voci: [{ descrizione: 'Annuale Judo adulti', quantita: 1, prezzo: 50000, dal: '2026-09-01', al: '2027-06-30', pagamenti: [{ data: '2026-10-28', importo: 15000, metodo: 'Bonifico' }] }],
}
const rate = (r, oggi) => (typeof m.rateAnnuale === 'function' ? m.rateAnnuale(r, oggi) : 'ERRORE: rateAnnuale non c’è')
const sul = rate(aRate, '2026-10-31')
ok('i conti non cambiano: 500 − 150 − 150 = 200', m.conti(aRate), { totale: 50000, pagato: 15000, netto: 20000 })
ok('le rate: anticipo, bonifico, quella da dare', sul?.rate?.map((x) => [x.n, x.importo, x.come, x.data ?? null, x.metodo ?? null]), [
  [1, 15000, 'anticipo', null, null],
  [2, 15000, 'pagata', '2026-10-28', 'Bonifico'],
  [3, 20000, 'da_dare', null, null],
])
ok('2 rate pagate su 3', [sul?.pagate, sul?.totali], [2, 3])
ok('mancano 200 €, entro il 31 dicembre dell’anno della ricevuta', [sul?.mancano, sul?.entro], [20000, '2026-12-31'])
ok('il 31 dicembre non è ancora scaduta', rate(aRate, '2026-12-31')?.scaduta, false)
ok('dal 1° gennaio è scaduta', rate(aRate, '2027-01-01')?.scaduta, true)
ok('al massimo 3 rate: con tre già date e una da dare sono troppe', rate({ ...aRate, voci: [{ ...aRate.voci[0], pagamenti: [...aRate.voci[0].pagamenti, { data: '2026-11-10', importo: 5000, metodo: 'Bonifico' }] }] }, '2026-11-11')?.troppe, true)
ok('con le tre rate nei limiti non sono troppe', sul?.troppe, false)
ok('pagata tutta in una volta: niente rate da dire', rate({ ...aRate, anticipo: 0, voci: [{ ...aRate.voci[0], pagamenti: pagato(50000) }] }, '2026-10-31'), null)
ok('una ricevuta che non è un annuale: niente rate', rate({ ...aRate, voci: [{ ...aRate.voci[0], descrizione: 'Trimestre Judo adulti' }] }, '2026-10-31'), null)
ok('annullata: niente rate', rate({ ...aRate, annullataIl: '2026-11-01T10:00:00Z' }, '2026-11-02'), null)
ok('pagata per intero con anticipo e bonifico: rate fatte, non scade', [rate({ ...aRate, voci: [{ ...aRate.voci[0], pagamenti: pagato(35000) }] }, '2027-02-01')?.scaduta, rate({ ...aRate, voci: [{ ...aRate.voci[0], pagamenti: pagato(35000) }] }, '2027-02-01')?.mancano], [false, 0])
console.log('Quota associativa + annuale: la quota non è una rata')
const conQuota = {
  ...aRate,
  anticipo: 0,
  voci: [
    { descrizione: 'Quota associativa', quantita: 1, prezzo: 5000, dal: '2026-09-01', al: '2027-06-30', pagamenti: [{ data: '2026-10-28', importo: 5000, metodo: 'Bonifico' }] },
    { descrizione: 'Annuale Judo adulti', quantita: 1, prezzo: 48000, dal: '2026-09-01', al: '2027-06-30', pagamenti: [{ data: '2026-10-28', importo: 48000, metodo: 'Bonifico' }] },
  ],
}
ok('quota + annuale pagati in un colpo: niente rate', rate(conQuota, '2026-10-31'), null)
const conQuotaERata = { ...conQuota, anticipo: 15000, voci: [conQuota.voci[0], { ...conQuota.voci[1], pagamenti: [{ data: '2026-10-28', importo: 15000, metodo: 'Bonifico' }] }] }
const sQ = rate(conQuotaERata, '2026-10-31')
ok('la quota non entra nelle rate: anticipo, bonifico, da dare', sQ && sQ.rate.map((x) => x.come), ['anticipo', 'pagata', 'da_dare'])

console.log('Avviso del doppione')
const doppione = (r) => (typeof m.avvisoDoppione === 'function' ? m.avvisoDoppione(r) : 'ERRORE: avvisoDoppione non c’è')
ok('avviso del doppione solo per l’annuale: la quota uguale all’anticipo non lo fa scattare', doppione({ anticipo: 5000, voci: [{ descrizione: 'Quota associativa', quantita: 1, prezzo: 5000, pagamenti: [{ data: '2026-10-28', importo: 5000, metodo: 'Bonifico' }] }] }), null)
ok('pagato e già dato prima uguali: l’avviso lo dice', doppione(aRate), 'Hai scritto 150,00 € sia come già dato prima sia come pagato adesso. Se è lo stesso versamento, togline uno.')
ok('importi diversi: nessun avviso', doppione({ ...aRate, anticipo: 10000 }), null)
ok('senza anticipo: nessun avviso', doppione({ ...aRate, anticipo: 0 }), null)
ok('l’avviso non blocca la ricevuta', m.cosaNonVa(aRate, '2026-10-31'), null)

console.log('Annuale: al massimo 3 rate (le ricevute nuove)')
// Un rifiuto: il messaggio, o «nessun errore».
const errore = async (f) => {
  try {
    await f()
    return 'nessun errore'
  } catch (e) {
    return e.message
  }
}
const pag = (...importi) => importi.map((importo) => ({ data: '2026-10-28', importo, metodo: 'Bonifico' }))
// Un annuale da 500 € con questo anticipo e questi pagamenti.
const annuale = (anticipo, pagamenti) => ({ ...aRate, anticipo, voci: [{ ...aRate.voci[0], pagamenti }] })
const no = (r) => m.cosaNonVa(r, '2026-10-31')
const tre = (r) => {
  const x = no(r)
  return x === null ? null : [x.includes('3 rate'), x.includes('sarebbero 4')]
}
ok('anticipo, 2 pagamenti e il da dare (4 rate): rifiuta, dice «3 rate» e «sarebbero 4»', tre(annuale(5000, pag(10000, 10000))), [true, true])
ok('anticipo e 2 pagamenti che saldano (3 rate): passa', no(annuale(5000, pag(20000, 25000))), null)
ok('anticipo e 3 pagamenti che saldano (4 rate): rifiuta', tre(annuale(5000, pag(10000, 15000, 20000))), [true, true])
ok('3 pagamenti e il da dare (4 rate): rifiuta', tre(annuale(0, pag(10000, 10000, 10000))), [true, true])
const quota3 = { descrizione: 'Quota associativa', quantita: 1, prezzo: 5000, pagamenti: pag(1000, 1000, 3000) }
ok('3 pagamenti sulla quota associativa e 1 sull’annuale: la quota non conta, passa', no({ ...aRate, anticipo: 0, voci: [quota3, { ...aRate.voci[0], pagamenti: pag(10000) }] }), null)
ok('l’annuale pagato in un colpo: passa', no(annuale(0, pag(50000))), null)
ok('una ricevuta senza annuale con 5 pagamenti: passa', no({ ...aRate, anticipo: 0, voci: [{ descrizione: 'Trimestre Judo adulti', quantita: 1, prezzo: 15000, pagamenti: pag(3000, 3000, 3000, 3000, 3000) }] }), null)
ok('un pagamento a 0 € come quarto non conta: passa', no(annuale(5000, pag(20000, 25000, 0))), null)
ok('una ricevuta già emessa con 4 rate: rateAnnuale dice ancora «troppe»', rate(annuale(5000, pag(10000, 10000)), '2026-10-31')?.troppe, true)

// La modalità prova, con gli stessi rifiuti del database (`fai_ricevuta`): nuova e da movimento.
{
  const memoria = new Map()
  globalThis.localStorage = { getItem: (k) => (memoria.has(k) ? memoria.get(k) : null), setItem: (k, v) => memoria.set(k, String(v)), removeItem: (k) => memoria.delete(k) }
  globalThis.window = { location: { search: '', hash: '' }, addEventListener() {} }
  try {
    const { outputFiles: fuori } = await build({
      stdin: { contents: "export { creaSegreteriaProva } from './src/lib/segreteriaProva'", resolveDir: '.', loader: 'ts' },
      bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error', define: { 'import.meta.env': '{}' },
    })
    const P = await import('data:text/javascript;base64,' + Buffer.from(fuori[0].text).toString('base64'))
    const s = P.creaSegreteriaProva()
    const persona = (await s.persone()).find((x) => x.attiva && !x.nucleo)
    const dati = (voci, o = {}) => ({ data: '2026-10-15', personaId: persona.id, ente: 'ODS', intestatario: { nome: persona.nome, cognome: persona.cognome }, voci, anticipo: 0, ...o })
    const bon = (...importi) => importi.map((importo) => ({ data: '2026-10-15', importo, metodo: 'Bonifico' }))
    const annualeKids = (pagamenti) => ({ descrizione: 'Annuale Judo Kids', quantita: 1, prezzo: 42000, pagamenti })
    const quante = async () => (await s.ricevute()).length

    const prima = await quante()
    const nuova4 = await errore(() => s.emettiRicevuta(dati([annualeKids(bon(10000, 10000))], { anticipo: 5000 })))
    ok('modalità prova, nuova con 4 rate: rifiuta con «3 rate» e «sarebbero 4»', [nuova4.includes('3 rate'), nuova4.includes('sarebbero 4')], [true, true])
    ok('…e non ne nasce nessuna', await quante(), prima)
    const buona = await s.emettiRicevuta(dati([annualeKids(bon(20000, 22000))], { anticipo: 0 }))
    ok('…con 3 rate nasce, e il numero è il primo libero (quello del rifiuto non è preso)', buona.numero, Math.max(0, ...(await s.ricevute()).filter((x) => x.anno === 2026 && x.id !== buona.id).map((x) => x.numero)) + 1)

    const mov = await s.registraMovimento({ tipo: 'entrata', data: '2026-10-15', importo: 42000, voceId: 'voce-corsi', cassaId: 'cassa-conto', descrizione: 'Bonifico annuale a rate', personaId: persona.id })
    await s.assegnaMovimento(mov, [{ personaId: persona.id, voce: 'Annuale Judo Kids', importo: 20000 }])
    const attive = async () => (await s.pagamentiDiretti()).filter((x) => x.movimentoId === mov && !x.annullatoIl).length
    const prima2 = await quante()
    const daMov4 = await errore(() => s.emettiRicevutaDaMovimento(dati([annualeKids(bon(10000, 10000))], { anticipo: 5000 }), mov))
    ok('modalità prova, da movimento con 4 rate: rifiuta con «3 rate» e «sarebbero 4»', [daMov4.includes('3 rate'), daMov4.includes('sarebbero 4')], [true, true])
    ok('…nessuna ricevuta, l’assegnazione resta attiva', [await quante(), await attive()], [prima2, 1])
    ok('…con 3 rate nasce e prende l’assegnazione', [await errore(() => s.emettiRicevutaDaMovimento(dati([annualeKids(bon(10000, 10000))]), mov)), await attive()], ['nessun errore', 0])
  } catch (e) {
    ok('modalità prova: si carica e si prova', e.message, 'fatto')
  }
}

if (guai) {
  console.log(`\n${guai} cose non tornano`)
  process.exit(1)
}
console.log('\nTutto a posto')
