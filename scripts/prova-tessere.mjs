// ---------------------------------------------------------------------------
// Le tessere, senza browser (`src/lib/tessere.ts`).
//
//   node scripts/prova-tessere.mjs
//
// Il foglio del RASD diventa righe per `importa_tessere` (tipo tradotto,
// «valido dal» in data, fine al 31 dicembre); le righe che non si possono
// leggere si dicono in italiano; lo stato di una persona per ente (manca,
// scaduta, in scadenza a 60 giorni, valida) e le sue parole nella tabella
// ISCRITTI; l'incrocio fra iscrizioni e tessere (solo qui: il database non ne ha una copia).
// Le prove gratuite non sono iscrizioni. I motivi delle righe non abbinate
// non sono mai il testo grezzo dell'API.
// La quinta casella di COSA MANCA (scelta A, confermata dall'utente) è la sezione 6:
// canvas docs/design-canvas/tessere.
// ---------------------------------------------------------------------------
process.env.TZ = 'Europe/Rome'

import { build } from 'esbuild'

// La segreteria di prova vuole un localStorage e una window: finti e in memoria, come le altre prove.
const memoria = new Map()
globalThis.localStorage = {
  getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
  setItem: (k, v) => memoria.set(k, String(v)),
  removeItem: (k) => memoria.delete(k),
}
globalThis.window = { location: { search: '', hash: '' }, addEventListener() {} }

const { outputFiles } = await build({
  stdin: { contents: "export * from './src/lib/tessere'; export * as cosaManca from './src/lib/cosaManca'; export { creaSegreteriaProva } from './src/lib/segreteriaProva'", resolveDir: '.', loader: 'ts' },
  bundle: true,
  format: 'esm',
  write: false,
  logLevel: 'error',
  define: { 'import.meta.env': '{}' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

let guai = 0
const ok = (cosa, avuto, voluto) => {
  const va = JSON.stringify(avuto) === JSON.stringify(voluto)
  console.log(va ? '  ✓' : '  ✗', cosa, va ? '' : `— atteso ${JSON.stringify(voluto)}, avuto ${JSON.stringify(avuto)}`)
  if (!va) guai++
}

console.log('Il tipo del RASD')
ok('Atleta Praticante', m.tipoDaRasd('Atleta Praticante'), 'praticante')
ok('Atleta Agonista, in maiuscolo e con spazi', m.tipoDaRasd('  ATLETA AGONISTA '), 'agonista')
ok('Dirigente', m.tipoDaRasd('Dirigente'), 'dirigente')
ok('Tecnico', m.tipoDaRasd('Tecnico'), 'tecnico')
ok('uno che non conosciamo è «altro», non un errore', m.tipoDaRasd('Ufficiale di gara'), 'altro')

console.log('\nIl foglio del RASD')
const FOGLIO = [
  'Organismo;Persona;Codice fiscale;Tipo;Codice tess.;Valido dal',
  'FIJLKAM;ROSSI MARIO;rssmra10a01l219x;Atleta Agonista;2026-0123;01/09/2026',
  'fijlkam ;GULLI\' ANNA;GLLNNA80A41L219X;Atleta Praticante;2026-0777;2026-09-15',
  'FIPE;BIANCHI SILVIA;;Atleta Praticante;2026-0600;01/09/2026',
  'FIPE;VERDI LUIGI;VRDLGU85B01L219Y;Dirigente;2026-0601;ieri',
  'FIPE;NERI SARA;NRESRA;Dirigente;2026-0602;01/09/2026',
  ';;;;;',
].join('\n')
{
  const r = m.righeDalFoglio(FOGLIO)
  ok('due righe buone', r.righe.length, 2)
  ok('la prima: ente, nome, codice fiscale in maiuscolo, tipo, fine al 31 dicembre',
    r.righe[0], { ente: 'FIJLKAM', nome: 'ROSSI MARIO', codice_fiscale: 'RSSMRA10A01L219X', tipo: 'agonista', codice: '2026-0123', dal: '2026-09-01', al: '2026-12-31' })
  ok('la seconda: ente pulito, data già in ISO', [r.righe[1].ente, r.righe[1].dal, r.righe[1].al], ['FIJLKAM', '2026-09-15', '2026-12-31'])
  ok('tre saltate, con il numero di riga del foglio (l\'intestazione è la 1)', r.saltate.map((x) => x.riga), [4, 5, 6])
  ok('senza codice fiscale', r.saltate[0].motivo, 'Manca il codice fiscale.')
  ok('data che non si legge', r.saltate[1].motivo, 'La data «ieri» non si legge.')
  ok('codice fiscale che non è di 16 caratteri', r.saltate[2].motivo, 'Il codice fiscale non è di 16 caratteri.')
  ok('la riga tutta vuota non è un problema, non si segnala', r.saltate.length, 3)
  ok('le colonne in un altro ordine e con altre maiuscole si trovano lo stesso',
    m.righeDalFoglio('Valido dal,CODICE TESS.,Tipo,Codice fiscale,Persona,Organismo\n01/09/2026,A1,Dirigente,RSSMRA10A01L219X,ROSSI MARIO,FIPE').righe[0],
    { ente: 'FIPE', nome: 'ROSSI MARIO', codice_fiscale: 'RSSMRA10A01L219X', tipo: 'dirigente', codice: 'A1', dal: '2026-09-01', al: '2026-12-31' })
  ok('con la virgola e il BOM: lo stesso', m.righeDalFoglio('\uFEFFOrganismo,Persona,Codice fiscale,Tipo,Codice tess.,Valido dal\nFIPE,"ROSSI, MARIO",RSSMRA10A01L219X,Atleta Praticante,A1,01/09/2026').righe[0].nome, 'ROSSI, MARIO')
  ok('un foglio senza la colonna del codice fiscale dice quale manca',
    m.righeDalFoglio('Organismo;Persona;Tipo\nFIPE;X;Dirigente').errore, 'Nel foglio manca la colonna «Codice fiscale».')
  ok('un foglio vuoto non è un foglio del RASD', m.righeDalFoglio('').errore, 'Il foglio è vuoto.')
  const testa = 'Organismo;Persona;Codice fiscale;Tipo;Codice tess.;Valido dal'
  ok('la sola intestazione: nessuna riga, e lo dice', m.righeDalFoglio(testa).errore, 'Il foglio non ha righe.')
  ok('intestazione e righe vuote: lo stesso', m.righeDalFoglio(`${testa}\n;;;;;\n`).errore, 'Il foglio non ha righe.')
  const una = (organismo, codice, dal) => m.righeDalFoglio(`${testa}\n${organismo};ROSSI MARIO;RSSMRA10A01L219X;Atleta Praticante;${codice};${dal}`).saltate[0]?.motivo
  ok('una data prima del 2000 dice cosa non va', una('FIJLKAM', 'A1', '01/09/1999'), 'La data «01/09/1999» è fuori dal 2000-2100.')
  ok('un organismo troppo lungo dice cosa non va, senza ripeterlo', una('X'.repeat(300), 'A1', '01/09/2026'), 'L’organismo è più lungo di 40 caratteri.')
  ok('un codice troppo lungo dice cosa non va', una('FIJLKAM', 'A'.repeat(21), '01/09/2026'), 'Il codice della tessera è più lungo di 20 caratteri.')
}

console.log('\nLo stato di una persona per ente')
const T = (ente, dal, al, tipo = 'praticante') => ({ ente, tipo, dal, al })
const OGGI = '2026-10-17'
ok('nessuna tessera: manca', m.statoTessera([], 'FIJLKAM', OGGI), 'manca')
ok('una di un altro ente non vale: manca', m.statoTessera([T('FIPE', '2026-09-01', '2026-12-31')], 'FIJLKAM', OGGI), 'manca')
ok('valida fino a dicembre, il 17 ottobre: valida', m.statoTessera([T('FIJLKAM', '2026-09-01', '2026-12-31')], 'FIJLKAM', OGGI), 'valida')
ok('esattamente 60 giorni prima della fine: in scadenza', m.statoTessera([T('FIJLKAM', '2026-09-01', '2026-12-31')], 'FIJLKAM', '2026-11-01'), 'in_scadenza')
ok('61 giorni prima: ancora valida', m.statoTessera([T('FIJLKAM', '2026-09-01', '2026-12-31')], 'FIJLKAM', '2026-10-31'), 'valida')
ok('l\'ultimo giorno vale ancora', m.statoTessera([T('FIJLKAM', '2026-09-01', '2026-12-31')], 'FIJLKAM', '2026-12-31'), 'in_scadenza')
ok('il giorno dopo è scaduta', m.statoTessera([T('FIJLKAM', '2026-09-01', '2026-12-31')], 'FIJLKAM', '2027-01-01'), 'scaduta')
ok('una vecchia e una nuova: conta la più lontana', m.statoTessera([T('FIJLKAM', '2025-09-01', '2025-12-31'), T('FIJLKAM', '2026-09-01', '2026-12-31')], 'FIJLKAM', OGGI), 'valida')
ok('il rinnovo già fatto (comincia l\'anno dopo) basta: non è in scadenza', m.statoTessera([T('FIJLKAM', '2026-09-01', '2026-12-31'), T('FIJLKAM', '2027-01-01', '2027-12-31')], 'FIJLKAM', '2026-11-10'), 'valida')
ok('una tessera da dirigente o da tecnico non copre chi pratica: manca', [m.statoTessera([T('FIJLKAM', '2026-09-01', '2026-12-31', 'dirigente')], 'FIJLKAM', OGGI), m.statoTessera([T('FIJLKAM', '2026-09-01', '2026-12-31', 'tecnico')], 'FIJLKAM', OGGI)], ['manca', 'manca'])

console.log('\nLe parole nella tabella ISCRITTI')
ok('manca: rosso', m.parolaTessera('manca', undefined), { tono: 'rosso', parola: 'Manca la tessera' })
ok('scaduta: rosso', m.parolaTessera('scaduta', '2025-12-31'), { tono: 'rosso', parola: 'Tessera scaduta' })
ok('in scadenza: giallo, col mese', m.parolaTessera('in_scadenza', '2026-12-31'), { tono: 'giallo', parola: 'Tessera scade a dicembre' })
ok('valida: niente, In regola lo dice già', m.parolaTessera('valida', '2026-12-31'), null)
// La parola breve della riga di una tessera nella scheda: la riga dice già «tessera».
ok('riga: manca', m.parolaTesseraBreve('manca', undefined), { tono: 'rosso', parola: 'Manca la tessera' })
ok('riga: scaduta', m.parolaTesseraBreve('scaduta', '2025-12-31'), { tono: 'rosso', parola: 'Scaduta' })
ok('riga: in scadenza, col mese', m.parolaTesseraBreve('in_scadenza', '2026-12-31'), { tono: 'giallo', parola: 'Scade a dicembre' })
ok('riga: valida, niente', m.parolaTesseraBreve('valida', '2026-12-31'), null)
ok('la frase nella scheda: valida', m.fraseTessera(T('FIJLKAM', '2026-09-01', '2026-12-31', 'agonista'), OGGI), 'FIJLKAM · agonista · fino al 31 dicembre 2026')
ok('la frase nella scheda: scaduta', m.fraseTessera(T('FIPE', '2025-09-01', '2025-12-31'), OGGI), 'FIPE · praticante · scaduta il 31 dicembre 2025')
ok('la frase nella scheda: scade presto', m.fraseTessera(T('FIJLKAM', '2026-09-01', '2026-12-31'), '2026-11-10'), 'FIJLKAM · praticante · fino al 31 dicembre 2026 · scade fra 51 giorni')
ok('la frase di un dirigente non dice «scade fra»: non è la sua tessera da atleta', m.fraseTessera(T('FIJLKAM', '2026-09-01', '2026-12-31', 'dirigente'), '2026-11-10'), 'FIJLKAM · dirigente · fino al 31 dicembre 2026')

console.log('\nL\'incrocio fra iscrizioni e tessere')
// Gli stessi dati di supabase/prova/tessere.sql.
const corsi = [
  { id: 'judo', nome: 'Judo 3', enteTessera: 'FIJLKAM' },
  { id: 'lotta', nome: 'Lotta 2', enteTessera: 'FIJLKAM' },
  { id: 'pesi', nome: 'Pesi agonisti', enteTessera: 'FIPE' },
  { id: 'psico', nome: 'Psicomotricità', enteTessera: null },
]
const P = (id, cognome, iscrizioni, tessere = [], attiva = true) => ({ id, cognome, attiva, iscrizioni, tessere })
const persone = [
  P('mario', 'Rossi', [{ corsoId: 'judo', dal: '2026-09-14' }], [T('FIJLKAM', '2026-09-01', '2026-12-31', 'agonista')]),
  P('anna', 'Gullì', [{ corsoId: 'judo', dal: '2026-09-14' }, { corsoId: 'lotta', dal: '2026-09-14' }], [T('FIJLKAM', '2025-09-01', '2025-12-31'), T('FIJLKAM', '2026-09-01', '2026-12-31')]),
  P('luigi', 'Verdi', [{ corsoId: 'lotta', dal: '2026-09-14' }]),
  P('sara', 'Neri', [{ corsoId: 'psico', dal: '2026-09-14' }]),
  P('piero', 'Archiviato', [{ corsoId: 'judo', dal: '2025-09-14' }], [], false),
  P('elena', 'Prova', [], []), // è venuta a provare: una prova non è un'iscrizione
  P('marco', 'Tesserato', [], [T('FIJLKAM', '2026-09-01', '2026-12-31', 'agonista')]),
  P('dario', 'Prossimo', [{ corsoId: 'lotta', dal: '2026-10-20' }]),
  P('teo', 'Doppio', [{ corsoId: 'pesi', dal: '2026-09-14' }]),
]
const dice = (oggi) => m.incrocioTessere(persone, corsi, oggi).map((x) => `${persone.find((p) => p.id === x.personaId).cognome}/${x.ente}/${x.esito}`).sort().join(', ')
ok('il 17 ottobre', dice('2026-10-17'), 'Doppio/FIPE/manca, Tesserato/FIJLKAM/non_iscritto, Verdi/FIJLKAM/manca')
ok('dal 20 ottobre Dario manca anche lui', dice('2026-10-20'), 'Doppio/FIPE/manca, Prossimo/FIJLKAM/manca, Tesserato/FIJLKAM/non_iscritto, Verdi/FIJLKAM/manca')
ok('il primo novembre: 60 giorni, in scadenza', dice('2026-11-01'), 'Doppio/FIPE/manca, Gullì/FIJLKAM/in_scadenza, Prossimo/FIJLKAM/manca, Rossi/FIJLKAM/in_scadenza, Tesserato/FIJLKAM/non_iscritto, Verdi/FIJLKAM/manca')
ok('a gennaio: scadute (chi non è più valido non è nemmeno «non iscritto»)', dice('2027-01-15'), 'Doppio/FIPE/manca, Gullì/FIJLKAM/scaduta, Prossimo/FIJLKAM/manca, Rossi/FIJLKAM/scaduta, Verdi/FIJLKAM/manca')
ok('Luigi: il corso che la chiede', m.incrocioTessere(persone, corsi, OGGI).find((x) => x.personaId === 'luigi').corsi, 'Lotta 2')
ok('senza tessera nessuna scheda è tolta dal conto per errore: Sara (corso senza tessera), Piero (archiviato), Elena (prova) non ci sono',
  m.incrocioTessere(persone, corsi, OGGI).filter((x) => ['sara', 'piero', 'elena'].includes(x.personaId)).length, 0)
{
  const extra = [
    P('dina', 'Dirigente', [{ corsoId: 'judo', dal: '2026-09-14' }], [T('FIJLKAM', '2026-09-01', '2026-12-31', 'dirigente')]),
    P('tullio', 'Tecnico', [], [T('FIJLKAM', '2026-09-01', '2026-12-31', 'tecnico')]),
  ]
  const r = m.incrocioTessere(extra, corsi, OGGI)
  ok('un dirigente iscritto a Judo senza una tessera da atleta: manca', r.filter((x) => x.personaId === 'dina').map((x) => x.esito), ['manca'])
  ok('un tecnico senza corso non è un «non iscritto»', r.filter((x) => x.personaId === 'tullio').length, 0)
}
{
  const t = [T('FIJLKAM', '2026-09-01', '2026-12-31')]
  const r = m.incrocioTessere([
    P('fine', 'Finito', [{ corsoId: 'judo', dal: '2025-09-14', al: '2026-06-30' }], t), // il corso è finito, la tessera vale: non è più iscritto
    P('rinnovo', 'Rinnovo', [], [T('FIJLKAM', '2027-01-01', '2027-12-31')]), // la tessera comincia l'anno dopo: oggi non è tesserato
    P('doppia', 'Doppia', [{ corsoId: 'lotta', dal: '2026-09-14' }, { corsoId: 'lotta', dal: '2026-09-20' }]), // due iscrizioni allo stesso corso: il nome una volta sola
  ], corsi, OGGI)
  ok('iscrizione finita + tessera che vale: «non iscritto»', r.filter((x) => x.personaId === 'fine').map((x) => x.esito), ['non_iscritto'])
  ok('una tessera che comincia l\'anno dopo non fa «non iscritto» oggi', r.filter((x) => x.personaId === 'rinnovo').length, 0)
  ok('il corso scritto una volta sola', r.find((x) => x.personaId === 'doppia').corsi, 'Lotta 2')
}
ok('una tessera da sola: l\'ultimo giorno è in scadenza, il giorno dopo scaduta', [m.statoDiUna({ al: '2026-12-31' }, '2026-12-31'), m.statoDiUna({ al: '2026-12-31' }, '2027-01-01')], ['in_scadenza', 'scaduta'])
ok('database senza 61-tessere.sql: lo riconosce', [m.mancaTessere({ code: '42P01', message: 'relation "tessere" does not exist' }), m.mancaTessere({ code: '42P01', message: 'relation "altro" does not exist' }), m.mancaTessere(null)], [true, false, false])
ok('il conto per COSA MANCA: manca + scaduta, non l\'in scadenza né i non iscritti',
  m.contaTessere(m.incrocioTessere(persone, corsi, '2026-11-01')), 3)

console.log('\nLa tessera dentro IN REGOLA')
{
  const V = [{ tono: 'verde', parola: 'In regola' }]
  const R = (esito, tesseraAl) => ({ personaId: 'x', ente: 'FIJLKAM', esito, tesseraAl })
  ok('niente corsi che la chiedono: le parole di prima', m.paroleConTessera(V, []), V)
  ok('manca: IN REGOLA se ne va, resta il rosso', m.paroleConTessera(V, [R('manca')]), [{ tono: 'rosso', parola: 'Manca la tessera' }])
  ok('scaduta: rosso', m.paroleConTessera(V, [R('scaduta', '2025-12-31')]), [{ tono: 'rosso', parola: 'Tessera scaduta' }])
  ok('in scadenza: giallo, col mese', m.paroleConTessera(V, [R('in_scadenza', '2026-12-31')]), [{ tono: 'giallo', parola: 'Tessera scade a dicembre' }])
  ok('con un altro guaio: resta anche quello', m.paroleConTessera([{ tono: 'rosso', parola: 'Da pagare' }], [R('manca')]), [{ tono: 'rosso', parola: 'Da pagare' }, { tono: 'rosso', parola: 'Manca la tessera' }])
  ok('«non iscritto» non è un guaio della tabella ISCRITTI', m.paroleConTessera(V, [R('non_iscritto', '2026-12-31')]), V)
  ok('due enti senza tessera: la parola una volta sola', m.paroleConTessera(V, [R('manca'), { ...R('manca'), ente: 'FIPE' }]).length, 1)
  ok('SENZA TESSERA: manca e scaduta sì, in scadenza e non iscritto no', [R('manca'), R('scaduta'), R('in_scadenza'), R('non_iscritto')].map((r) => m.senzaTessera([r])), [true, true, false, false])
}

console.log('\nL\'import in prova: come `importa_tessere`')
{
  // Lo stesso foglio e le stesse schede di supabase/prova/tessere.sql.
  const R = (nome, cf, tipo, codice, dal, al, ente = 'FIJLKAM') => ({ ente, nome, codice_fiscale: cf, tipo, codice, dal, al })
  const foglio = [
    R('ROSSI MARIO', 'RSSMRA10A01L219X', 'agonista', '2026-0123', '2026-09-01', '2026-12-31'),
    R('GULLI\' ANNA', 'GLLNNA80A41L219X', 'praticante', '2026-0777', '2026-09-01', '2026-12-31'),
    R('Tesserato Marco', 'TSSMRC70C01L219Z', 'agonista', '2026-0900', '2026-09-01', '2026-12-31'),
    R('ROSSI GIANNI', 'RSSMRA10A01L219X', 'praticante', '2026-0500', '2026-09-01', '2026-12-31'),
    R('BIANCHI SILVIA', 'BNCSLV90E41L219V', 'praticante', '2026-0600', '2026-09-01', '2026-12-31', 'FIPE'),
    R('ROSSI MARIO', 'RSSMRA10A01L219X', 'agonista', '2026-0123', '2026-09-01', '2026-12-31'),
    R('ROSSI MARIO', 'RSSMRA10A01L219X', 'arbitro', '2026-0124', '2026-09-01', '2026-12-31'),
    R('ROSSI MARIO', 'RSSMRA10A01L219X', 'praticante', '2026-0125', '2026-09-01', '2026-08-31'),
  ]
  const schede = [
    { personaId: 'mario', nome: 'Mario', cognome: 'Rossi', codiceFiscale: 'RSSMRA10A01L219X' },
    { personaId: 'anna', nome: 'Anna', cognome: 'Gullì', codiceFiscale: 'GLLNNA80A41L219X' },
    { personaId: 'marco', nome: 'Marco', cognome: 'Tesserato', codiceFiscale: 'TSSMRC70C01L219Z' },
  ]
  const vecchie = [{ personaId: 'anna', ente: 'FIJLKAM', tipo: 'praticante', dal: '2025-09-01', al: '2025-12-31' }]
  ok('le parole di un nome: accenti, apostrofi e ordine non contano', [m.paroleNome('GULLI\' ANNA'), m.paroleNome('Anna Gullì'), m.paroleNome('INNELLA  Rocco Maurizio'), m.paroleNome('Rocco Maurizio Innella')], ['ANNA GULLI', 'ANNA GULLI', 'INNELLA MAURIZIO ROCCO', 'INNELLA MAURIZIO ROCCO'])
  const e = m.importaTessereProva(foglio, schede, vecchie)
  ok('anteprima: tre nuove (la riga doppia una volta sola), una già presente', [e.esito.nuove, e.esito.gia_presenti, e.esito.scritto], [3, 1, false])
  ok('i motivi, come nel database', e.esito.non_abbinate.map((x) => x.esito).sort(), ['nessuna_scheda', 'nome_diverso', 'riga_non_valida', 'riga_non_valida'])
  ok('cosa si scrive: tre tessere, di chi giusto, ente in maiuscolo', e.daScrivere.map((x) => `${x.personaId} ${x.ente} ${x.tipo} ${x.codice}`), ['mario FIJLKAM agonista 2026-0123', 'anna FIJLKAM praticante 2026-0777', 'marco FIJLKAM agonista 2026-0900'])
  const gia = m.importaTessereProva(foglio, schede, [...vecchie, ...e.daScrivere.map((x) => ({ ...x }))])
  ok('lo stesso foglio di nuovo: niente di nuovo', [gia.esito.nuove, gia.esito.gia_presenti, gia.daScrivere.length], [0, 4, 0])
  // Il rinnovo spuntato in ISCRITTI (a mano, numero «—», dal 1° gennaio) e poi arrivato dal RASD con la stessa data: vince il RASD.
  const spuntata = { id: 'spunta-27', personaId: 'mario', ente: 'FIJLKAM', tipo: 'praticante', codice: '—', dal: '2027-01-01', al: '2027-12-31', origine: 'manuale' }
  const rinnovo = [R('ROSSI MARIO', 'RSSMRA10A01L219X', 'praticante', '2027-0042', '2027-01-01', '2027-12-31')]
  const sost = m.importaTessereProva(rinnovo, schede, [spuntata])
  ok('una tessera a mano con la stessa chiave: il RASD la sostituisce (conta fra le nuove)', [sost.esito.nuove, sost.esito.gia_presenti], [1, 0])
  ok('…si scrive quella del RASD, col numero vero', sost.daScrivere.map((x) => [x.codice, x.origine, x.dal, x.al]), [['2027-0042', 'rasd', '2027-01-01', '2027-12-31']])
  ok('…e si toglie quella a mano', sost.sostituite, ['spunta-27'])
  const giaRasd = m.importaTessereProva(rinnovo, schede, [{ ...spuntata, origine: 'rasd', codice: '2027-0042' }])
  ok('una del RASD con la stessa chiave resta «già presente»', [giaRasd.esito.nuove, giaRasd.esito.gia_presenti, giaRasd.sostituite], [0, 1, []])
  {
    // In modalità prova, come nel database: dopo l'import resta una tessera sola, quella del RASD.
    const s = m.creaSegreteriaProva()
    const persone = await s.persone()
    // L'ultima: la prima serve libera dalla FIPE del RASD alle prove delle caselle.
    const p = persone[persone.length - 1]
    const cf = 'RSSMRA10A01L219X'
    await s.salvaAnagrafica(p.id, { codiceFiscale: cf })
    await s.aggiungiTessera(m.tesseraDaSpunta(p.id, 'FIPE', '2027-01-01'))
    await s.importaTessere([{ ente: 'FIPE', nome: `${p.cognome} ${p.nome}`, codice_fiscale: cf, tipo: 'praticante', codice: 'R-27', dal: '2027-01-01', al: '2027-12-31' }], false)
    const sue = (await s.tessere()).elenco.filter((t) => t.personaId === p.id && t.ente === 'FIPE' && t.dal === '2027-01-01')
    ok('in prova: la spunta 2027 diventa la tessera del RASD', sue.map((t) => [t.codice, t.origine]), [['R-27', 'rasd']])
  }
  ok('il codice fiscale in minuscolo e l\'ente con lo spazio si trovano lo stesso', m.importaTessereProva([R('ROSSI MARIO', 'rssmra10a01l219x', 'agonista', 'X', '2026-09-01', '2026-12-31', ' fijlkam ')], schede, []).daScrivere.map((x) => [x.personaId, x.ente]), [['mario', 'FIJLKAM']])
}

{
  const R = (nome, cf, dal) => ({ ente: 'FIJLKAM', nome, codice_fiscale: cf, tipo: 'praticante', codice: 'U-1', dal, al: '2026-12-31' })
  const schede = [{ personaId: 'hans', nome: 'Hans', cognome: 'Müller', codiceFiscale: 'MLLHNS85A01L219X' }, { personaId: 'jose', nome: 'José', cognome: 'Núñez', codiceFiscale: 'NNZJSO85A01L219X' }, { personaId: 'ali', nome: 'Ali', cognome: 'Çelik', codiceFiscale: 'CLKLIA85A01L219X' }]
  ok('con le dieresi, le tilde e la cediglia il nome si ritrova (come nel database)', m.importaTessereProva([R('MULLER HANS', 'MLLHNS85A01L219X', '2026-09-01'), R('NUNEZ JOSE', 'NNZJSO85A01L219X', '2026-09-01'), R('CELIK ALI', 'CLKLIA85A01L219X', '2026-09-01')], schede, []).esito.nuove, 3)
  ok('una data che non c\'è (30 febbraio) non entra', m.importaTessereProva([R('MULLER HANS', 'MLLHNS85A01L219X', '2026-02-30')], schede, []).esito.non_abbinate.map((x) => x.esito), ['riga_non_valida'])
  ok('una data scritta all\'italiana non entra: il database la leggerebbe a modo suo', m.importaTessereProva([R('MULLER HANS', 'MLLHNS85A01L219X', '01/09/2026')], schede, []).esito.non_abbinate.map((x) => x.esito), ['riga_non_valida'])
  let guaio = ''
  try {
    m.importaTessereProva(Array.from({ length: 2001 }, () => R('MULLER HANS', 'MLLHNS85A01L219X', '2026-09-01')), schede, [])
  } catch (e) {
    guaio = e.message
  }
  ok('più di 2000 righe: si ferma, come il database', guaio, 'Il foglio ha più di 2000 righe: dividilo in due')
}

console.log('\nL\'esito dell\'import, in parole di chi lo legge')
ok('nome diverso: dice cosa fare', m.motivoNonAbbinata('nome_diverso'), 'Il codice fiscale è di un’altra persona: controlla il nome.')
ok('nessuna scheda: dice cosa fare', m.motivoNonAbbinata('nessuna_scheda'), 'Nessuna scheda ha questo codice fiscale: scrivilo nella scheda della persona.')
ok('riga non valida', m.motivoNonAbbinata('riga_non_valida'), 'La riga ha dei dati che non vanno: controllala nel foglio.')
ok('un motivo che non conosciamo non è il testo grezzo', m.motivoNonAbbinata('boh').includes('boh'), false)
ok('COSA ENTRA: i conti dell\'anteprima', m.contiImport({ nuove: 248, gia_presenti: 6, non_abbinate: [{}, {}, {}] }),
  [['248', 'tessere nuove'], ['6', 'già in app, non cambiano'], ['3', 'righe non abbinate']])
ok('una nuova sola: singolare', m.contiImport({ nuove: 1, gia_presenti: 0, non_abbinate: [] })[0], ['1', 'tessera nuova'])

console.log('\nIl timbro TESSERA in cima alla scheda')
{
  const corsiT = [{ id: 'judo', nome: 'Judo 3', enteTessera: 'FIJLKAM' }, { id: 'lotta', nome: 'Lotta 2', enteTessera: 'FIJLKAM' }, { id: 'pesi', nome: 'Pesi', enteTessera: 'FIPE' }, { id: 'psico', nome: 'Psicomotricità' }]
  const P = (corsi, tessere = []) => ({ id: 'x', attiva: true, iscrizioni: corsi.map((corsoId) => ({ corsoId, dal: '2026-09-14' })), tessere })
  const tim = (p, oggi = OGGI) => m.timbroTessera(p, corsiT, oggi)
  ok('nessun corso che la chiede: niente timbro', [tim(P(['psico'])), tim(P([]))], [null, null])
  ok('manca: rosso, con l\'ente e il corso', tim(P(['judo'])), { tono: 'rosso', parola: 'NO TESSERA', righe: [{ testo: 'FIJLKAM · Judo 3' }] })
  ok('scaduta: rosso, con la data', tim(P(['judo'], [T('FIJLKAM', '2025-09-01', '2025-12-31')])), { tono: 'rosso', parola: 'SCADUTA', righe: [{ testo: 'FIJLKAM · scaduta il 31/12/2025' }] })
  ok('in scadenza: giallo, col mese e i giorni', tim(P(['judo'], [T('FIJLKAM', '2026-09-01', '2026-12-31')]), '2026-11-10'), { tono: 'giallo', parola: 'SCADE A DICEMBRE', righe: [{ testo: 'FIJLKAM · fino al 31/12/2026, fra 51 giorni' }] })
  ok('valida: verde', tim(P(['judo'], [T('FIJLKAM', '2026-09-01', '2026-12-31')])), { tono: 'verde', parola: 'IN REGOLA', righe: [{ testo: 'FIJLKAM · fino al 31/12/2026' }] })
  ok('due enti, uno a posto e uno no: vale il peggiore, e le righe sono due', ((t) => [t.tono, t.parola, t.righe.length])(tim(P(['judo', 'pesi'], [T('FIJLKAM', '2026-09-01', '2026-12-31')]))), ['rosso', 'NO TESSERA', 2])
  ok('una tessera da dirigente non basta: manca', tim(P(['judo'], [T('FIJLKAM', '2026-09-01', '2026-12-31', 'dirigente')])).parola, 'NO TESSERA')
}

console.log('\nTogliere una tessera e rimetterla com\'era (ANNULLA)')
{
  const s = m.creaSegreteriaProva()
  const prima = (await s.tessere()).elenco.find((t) => t.origine === 'rasd')
  await s.togliTessera(prima.id)
  ok('tolta: non c\'è più', (await s.tessere()).elenco.some((t) => t.id === prima.id), false)
  await s.aggiungiTessera({ personaId: prima.personaId, ente: prima.ente, tipo: prima.tipo, codice: prima.codice, dal: prima.dal, origine: prima.origine })
  const dopo = (await s.tessere()).elenco.find((t) => t.personaId === prima.personaId && t.ente === prima.ente && t.dal === prima.dal)
  ok('rimessa: stessi dati, anche «dal RASD»', [dopo.tipo, dopo.codice, dopo.al, dopo.origine], [prima.tipo, prima.codice, prima.al, prima.origine])
}

console.log('\nLe caselle FIPE e FIJLKAM di ISCRITTI (canvas docs/design-canvas/iscritti-fipe-fijlkam)')
{
  const OGGI = '2026-12-10'
  const M = (ente, dal, al, origine = 'manuale', tipo = 'praticante', id = `${ente}-${dal}`) => ({ id, ente, tipo, dal, al, origine })
  const c = (tessere, ente = 'FIPE') => m.casellaTessera(tessere, ente, OGGI)
  ok('gli enti delle caselle, in ordine', m.ENTI_CASELLE, ['FIPE', 'FIJLKAM'])
  ok('nessuna tessera: vuota', c([]), { spuntata: false, daRasd: false, daTogliere: [] })
  ok('una a mano valida oggi: spuntata, si toglie lei', c([M('FIPE', '2026-12-10', '2026-12-31')]), { spuntata: true, daRasd: false, daTogliere: ['FIPE-2026-12-10'] })
  ok('una dell\'altro ente non conta', c([M('FIJLKAM', '2026-01-01', '2026-12-31')]).spuntata, false)
  ok('una scaduta: vuota', c([M('FIPE', '2025-01-01', '2025-12-31')]).spuntata, false)
  ok('una che comincia più avanti: vuota (oggi non vale)', c([M('FIPE', '2027-01-01', '2027-12-31')]).spuntata, false)
  ok('una da dirigente: vuota', c([M('FIPE', '2026-01-01', '2026-12-31', 'manuale', 'dirigente')]).spuntata, false)
  ok('una da agonista: spuntata', c([M('FIPE', '2026-01-01', '2026-12-31', 'manuale', 'agonista')]).spuntata, true)
  ok('una dal RASD: spuntata, ferma, niente da togliere', c([M('FIPE', '2026-01-01', '2026-12-31', 'rasd')]), { spuntata: true, daRasd: true, daTogliere: [] })
  ok('RASD e a mano insieme: ferma (la toglie solo la scheda)', c([M('FIPE', '2026-01-01', '2026-12-31', 'rasd'), M('FIPE', '2026-12-10', '2026-12-31')]).daRasd, true)
  ok('ANNULLA rimette la tessera tolta com\'era, numero vero compreso', m.tesseraDaRimettere('p1', { id: 'x', ente: 'FIJLKAM', tipo: 'agonista', codice: '123', dal: '2026-03-01', al: '2026-12-31', origine: 'manuale' }), { personaId: 'p1', ente: 'FIJLKAM', tipo: 'agonista', codice: '123', dal: '2026-03-01', origine: 'manuale' })
  ok('l\'ultimo giorno dell\'anno la casella è ancora spuntata', m.casellaTessera([{ id: 'a', ente: 'FIPE', tipo: 'praticante', dal: '2026-12-10', al: '2026-12-31', origine: 'manuale' }], 'FIPE', '2026-12-31').spuntata, true)
  ok('la spunta: praticante, codice «—», da oggi, a mano', m.tesseraDaSpunta('p1', 'FIPE', OGGI), { personaId: 'p1', ente: 'FIPE', tipo: 'praticante', codice: '—', dal: OGGI, origine: 'manuale' })

  // In prova come sul database: la spunta crea una tessera fino al 31/12 che accende la casella, e togliendola si spegne.
  const s = m.creaSegreteriaProva()
  const chi = (await s.persone())[0].id
  const mie = async () => (await s.tessere()).elenco.filter((t) => t.personaId === chi)
  const prima = (await mie()).filter((t) => t.ente === 'FIPE' && t.origine === 'rasd').length
  if (!prima) {
    await s.aggiungiTessera(m.tesseraDaSpunta(chi, 'FIPE', OGGI))
    const t = (await mie()).find((x) => x.ente === 'FIPE' && x.dal === OGGI)
    ok('spuntata in prova: fino al 31 dicembre', [t.al, t.codice, t.origine], ['2026-12-31', '—', 'manuale'])
    ok('in prova la casella si accende', m.casellaTessera(await mie(), 'FIPE', OGGI).spuntata, true)
    for (const id of m.casellaTessera(await mie(), 'FIPE', OGGI).daTogliere) await s.togliTessera(id)
    ok('tolta la spunta: si spegne', m.casellaTessera(await mie(), 'FIPE', OGGI).spuntata, false)
  } else ok('la prima persona di prova non ha già la FIPE dal RASD', prima, 0)

  const { readFileSync } = await import('node:fs')
  const iscritti = readFileSync('src/components/segreteria/Iscritti.tsx', 'utf8')
  ok('il click sulla casella non apre la scheda', /CasellaTessera[\s\S]{0,1500}stopPropagation/.test(iscritti), true)
}

console.log('\nL\'anno delle caselle: da ottobre anche l\'anno dopo (canvas docs/design-canvas/iscritti-tessere-anno)')
{
  ok('da gennaio a settembre solo l\'anno in corso', [m.anniTessere('2026-01-01'), m.anniTessere('2026-09-30')], [['2026'], ['2026']])
  ok('da ottobre a dicembre anche l\'anno dopo', [m.anniTessere('2026-10-01'), m.anniTessere('2026-12-31')], [['2026', '2027'], ['2026', '2027']])
  ok('l\'anno in corso: il giorno è oggi', m.giornoTessere('2026', '2026-12-10'), '2026-12-10')
  ok('l\'anno dopo: il giorno è il 1° gennaio', m.giornoTessere('2027', '2026-12-10'), '2027-01-01')
  const M = (ente, dal, al, origine = 'manuale', id = `${ente}-${dal}`) => ({ id, ente, tipo: 'praticante', dal, al, origine })
  const G27 = m.giornoTessere('2027', '2026-12-10')
  const solo26 = [M('FIPE', '2026-03-01', '2026-12-31')]
  ok('2027 scelto: la tessera 2026 non accende la casella', m.casellaTessera(solo26, 'FIPE', G27).spuntata, false)
  const spunta = m.tesseraDaSpunta('p1', 'FIPE', G27)
  ok('2027 scelto: la spunta comincia il 1° gennaio 2027', spunta.dal, '2027-01-01')
  ok('…e finisce il 31 dicembre 2027', m.fineAnno(spunta.dal), '2027-12-31')
  const entrambe = [...solo26, M('FIPE', '2027-01-01', '2027-12-31')]
  ok('2027 scelto: togliere la spunta toglie solo il 2027', m.casellaTessera(entrambe, 'FIPE', G27).daTogliere, ['FIPE-2027-01-01'])
  ok('2026 scelto: il rinnovo 2027 non cambia la casella del 2026', m.casellaTessera(entrambe, 'FIPE', '2026-12-10'), { spuntata: true, daRasd: false, daTogliere: ['FIPE-2026-03-01'] })
  ok('il 1° gennaio il rinnovo è la tessera dell\'anno', m.casellaTessera(entrambe, 'FIPE', '2027-01-01').spuntata, true)
  const { readFileSync } = await import('node:fs')
  const iscritti = readFileSync('src/components/segreteria/Iscritti.tsx', 'utf8')
  ok('ISCRITTI mostra la scelta TESSERE solo con più di un anno', /anni\.length > 1[\s\S]{0,400}<Segmenti[\s\S]{0,80}etichetta="Tessere"/.test(iscritti), true)
  ok('la casella si legge sul giorno dell\'anno scelto', /<CasellaTessera[\s\S]{0,300}oggi=\{giorno\}/.test(iscritti), true)
  ok('la spunta scrive sul giorno dell\'anno scelto', /tesseraDaSpunta\(p\.id, ente, giorno\)/.test(iscritti), true)
  ok('l\'avviso dice fino a quando', iscritti.includes('tessera fino al 31/12/${annoTessere}'), true)
  ok('passato l\'anno, la scelta torna a quello in corso', [m.annoTessereValido('2026', '2027-01-02'), m.annoTessereValido('2027', '2026-12-10'), m.annoTessereValido('2027', '2027-10-01')], ['2027', '2027', '2027'])
  ok('ISCRITTI usa la scelta valida, non quella salvata', iscritti.includes('annoTessereValido(annoScelto, oggi)'), true)
}

console.log('\nLa quinta casella di COSA MANCA (scelta A del canvas, confermata)')
{
  const C = m.cosaManca
  ok('CASELLE: sei, CORSI dopo i pagamenti, TESSERE prima delle richieste', C.CASELLE, ['appelli', 'certificati', 'pagamenti', 'corsi', 'tessere', 'richieste'])
  const conti = (tessere) => ({ appelli: 0, certificati: 0, pagamenti: 0, tessere, richieste: 0, contato: true })
  const c = (n) => C.caselleCosaManca(conti(n)).find((x) => x.id === 'tessere')
  ok('titolo e nota', [c(14).titolo, c(14).nota], ['Senza tessera', 'senza tessera valida'])
  ok('14: rosso, il numero', [c(14).stato, c(14).numero], ['manca', '14'])
  ok('0: verde con la spunta', [c(0).stato, c(0).numero], ['aposto', '✓ 0'])
  ok('non si sa: grigio e «—», mai uno 0 verde', [c(null).stato, c(null).numero], ['nonso', '—'])
  ok('porta agli ISCRITTI col filtro «senza tessera»', [c(14).voce, c(14).filtro], ['iscritti', 'senza-tessera'])
}

console.log('\nPer ora le tessere non si segnalano (l\'interruttore SEGNALA_TESSERE)')
{
  ok('l\'interruttore è spento', m.SEGNALA_TESSERE, false)
  const mostrato = m.incrocioDaMostrare(persone, corsi, '2026-11-01')
  ok('l\'incrocio mostrato: nessuna manca, scaduta o in scadenza', mostrato.filter((r) => r.esito !== 'non_iscritto').length, 0)
  ok('…mentre la logica le vede ancora', m.incrocioTessere(persone, corsi, '2026-11-01').some((r) => r.esito !== 'non_iscritto'), true)
  ok('i tesserati senza corso restano', mostrato.length, m.incrocioTessere(persone, corsi, '2026-11-01').filter((r) => r.esito === 'non_iscritto').length)
  ok('il conto di COSA MANCA è 0 e nessuno è «senza tessera»', [m.contaTessere(mostrato), m.senzaTessera(mostrato)], [0, false])
  ok('IN REGOLA non cambia', m.paroleConTessera([{ tono: 'verde', parola: 'In regola' }], mostrato), [{ tono: 'verde', parola: 'In regola' }])
  const caselle = m.cosaManca.caselleDaMostrare({ appelli: 0, certificati: 0, pagamenti: 0, tessere: 14, richieste: 0, contato: true })
  ok('la casella TESSERE non c\'è, le altre sì', caselle.map((x) => x.id), ['appelli', 'certificati', 'pagamenti', 'richieste'])
  ok('la frase di una tessera scaduta non dice «scaduta»', m.fraseDaMostrare(T('FIJLKAM', '2025-01-01', '2025-12-31'), OGGI), 'FIJLKAM · praticante · fino al 31 dicembre 2025')
  ok('…né «scade fra»', m.fraseDaMostrare(T('FIJLKAM', '2026-01-01', '2026-12-31'), OGGI), 'FIJLKAM · praticante · fino al 31 dicembre 2026')
}

// L'import si apre da ISCRITTI: dopo METTI la lista si rilegge,
// se no dice ancora «manca la tessera» a chi l'ha appena avuta.
{
  console.log('\nTESSERE DAL RASD, aperte da ISCRITTI')
  const { readFileSync } = await import('node:fs')
  const iscritti = readFileSync('src/components/segreteria/Iscritti.tsx', 'utf8')
  const import_ = readFileSync('src/components/segreteria/Tessere.tsx', 'utf8')
  ok('ISCRITTI passa all\'import come rileggere le tessere', iscritti.includes('<ImportaTessere d={d} ricarica={tessere.ricarica} />'), true)
  ok('dopo METTI la lista si rilegge', /importaTessere\(pronto\.righe, false\)[\s\S]{0,120}ricarica\(\)/.test(import_), true)
}

console.log(guai ? `\n${guai} ${guai === 1 ? 'cosa non torna' : 'cose non tornano'}` : '\nTUTTO A POSTO')
process.exit(guai ? 1 : 0)
