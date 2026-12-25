// Mette in un canvas solo la libreria e tutte le sezioni di docs/design-canvas, una pagina per sezione.
// Uso: node docs/design-canvas/unico.mjs <cartella-di-uscita>
// Scrive <uscita>/project/ (i .dc.html più canvas.json nel formato dell'Artifact «Design») e
// <uscita>/files.json (l'elenco dei file da pubblicare). Non pubblica niente.
// Una sezione nuova si aggiunge a SEZIONI. I file propri di una sezione prendono il prefisso `<id>-` per non
// scontrarsi (ogni sezione ha il suo Main); quelli della libreria restano col loro nome.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

const base = import.meta.dirname
const uscita = resolve(process.argv[2] ?? '')
if (!process.argv[2]) {
  console.error('Uso: node docs/design-canvas/unico.mjs <cartella-di-uscita> [storia]')
  process.exit(1)
}

const LIBRERIA = 'ods-design-system'
const FONDAMENTA = new Set(['Main', 'Pagina', 'PaginaTelefono', 'PaginaSito', 'PaginaSitoTelefono', 'TemaSito'])
const PRINCIPALE = [
  { id: 'navigazione-passi', nome: 'Iscrizione · testa dei passi (ipotesi)', cartella: 'navigazione-passi' },
  { id: 'iscrizione-famiglia', nome: 'Iscrizione · famiglia', cartella: 'iscrizione-famiglia' },
  { id: 'famiglia-passo', nome: 'Iscrizione · famiglia, un passo a sé', cartella: 'famiglia-passo' },
  { id: 'famiglia-ultimo', nome: 'Iscrizione · famiglia all\'ultimo passo', cartella: 'famiglia-ultimo-passo' },
  { id: 'anche-tu', nome: 'Iscrizione · anche tu, stessa ora', cartella: 'anche-tu-stessa-ora' },
  { id: 'orari-evidenziati', nome: 'Iscrizione · orari compatibili', cartella: 'orari-evidenziati' },
  { id: 'corsi-vicini', nome: 'Iscrizione · corsi vicini', cartella: 'corsi-vicini' },
  { id: 'quanto-paghi', nome: 'Iscrizione · quanto paghi', cartella: 'quanto-paghi' },
  { id: 'ricevuta-obbligatoria', nome: 'Iscrizione · ricevuta obbligatoria', cartella: 'ricevuta-obbligatoria' },
  { id: 'totale-barra', nome: 'Iscrizione · totale del modulo', cartella: 'totale-barra' },
  { id: 'pagamento-carta', nome: 'Iscrizione · pagamento con la carta', cartella: 'pagamento-carta' },
  { id: 'come-paga', nome: 'Iscrizione · bonifico o contanti', cartella: 'come-paga/project' },
  { id: 'comune-dal-cap', nome: 'Iscrizione · comune dal CAP', cartella: 'comune-dal-cap' },
  { id: 'firma-schermo-intero', nome: 'Iscrizione · firma a schermo intero', cartella: 'firma-schermo-intero' },
  { id: 'riempi-prova', nome: 'Iscrizione · riempi per prova', cartella: 'riempi-prova' },
  { id: 'passi-compatti', nome: 'Iscrizione · passi compatti', cartella: 'passi-compatti' },
  { id: 'carta-atleta', nome: 'Iscrizione · carta d\'identità dell\'atleta', cartella: 'carta-atleta' },
  { id: 'esci-dalla-prova', nome: 'Iscrizione · esci dalla prova', cartella: 'esci-dalla-prova' },
  { id: 'iscrizione-sito', nome: 'Iscrizione · modulo nell\'aspetto del sito', cartella: 'iscrizione-sito' },
  { id: 'iscrizioni-pagina', nome: 'Iscrizioni · la pagina d\'ingresso', cartella: 'iscrizioni-pagina' },
  { id: 'vestiario-modulo', nome: 'Vestiario · come il modulo', cartella: 'vestiario-modulo' },
  { id: 'sito-pannello', nome: 'Sito · pannello', cartella: 'sito-pannello' },
  { id: 'fuoco-foto', nome: 'Sito · dove stanno le persone nelle foto', cartella: 'fuoco-foto' },
  { id: 'sito-pubblico', nome: 'Sito · pagine pubbliche', cartella: 'sito-pubblico' },
  { id: 'orari-sito', nome: 'Sito · pagina orari', cartella: 'orari-sito' },
  { id: 'barra-prova', nome: 'Sito · barra Prova a 5 € / Chiama', cartella: 'barra-prova-chiama' },
  { id: 'invito-iscriviti', nome: 'Sito · invito Iscriviti', cartella: 'invito-iscriviti' },
  { id: 'senza-scrivici', nome: 'Sito · senza i pulsanti Scrivici', cartella: 'senza-scrivici' },
  { id: 'corsi-eta', nome: 'Sito · corsi per età', cartella: 'corsi-per-eta' },
  { id: 'fatti-recensioni', nome: 'Sito · fatti e recensioni', cartella: 'fatti-recensioni' },
  { id: 'segreteria-sito', nome: 'Segreteria · look del sito', cartella: 'segreteria-sito' },
  { id: 'banco', nome: 'Segreteria · il Banco, ridisegnata', cartella: 'banco' },
  { id: 'cerca-universale', nome: 'Segreteria · ricerca universale', cartella: 'cerca-universale' },
  { id: 'menu-icone', nome: 'Segreteria · menu con icone', cartella: 'menu-icone' },
  { id: 'importa-fogli', nome: 'Segreteria · importa da Excel', cartella: 'import-fogli' },
  { id: 'iscritti-del-corso', nome: 'Segreteria · iscritti del corso', cartella: 'iscritti-del-corso' },
  { id: 'iscritti-riepilogo', nome: 'Segreteria · iscritti, riepilogo', cartella: 'iscritti-riepilogo' },
  { id: 'storico-pagamenti', nome: 'Segreteria · storico pagamenti', cartella: 'storico-pagamenti' },
  { id: 'ricevuta-email', nome: 'Segreteria · ricevuta via email', cartella: 'ricevuta-email' },
  { id: 'pagamento-ricevuta', nome: 'Segreteria · pagamento e ricevuta', cartella: 'pagamento-ricevuta' },
  { id: 'pagamento-diventa-ricevuta', nome: 'Segreteria · il pagamento a mano diventa ricevuta', cartella: 'pagamento-diventa-ricevuta' },
  { id: 'sollecito-whatsapp', nome: 'Segreteria · sollecito su WhatsApp', cartella: 'sollecito-whatsapp' },
  { id: 'sollecito-elenco', nome: 'Segreteria · sollecito nell\'elenco', cartella: 'sollecito-elenco' },
  { id: 'tessere', nome: 'Segreteria · tessere e incrocio', cartella: 'tessere' },
  { id: 'scheda-iscritto-schede', nome: 'Segreteria · scheda iscritto a schede', cartella: 'scheda-iscritto-schede' },
  { id: 'scheda-iscritto-persona', nome: 'Segreteria · scheda iscritto rivista (COSA MANCA, timbri uguali)', cartella: 'scheda-iscritto-persona' },
  { id: 'scheda-iscritto-schede-revisione', nome: 'Segreteria · scheda iscritto: DOCUMENTI, QUOTA E PAGAMENTI e CORSI a riquadri', cartella: 'scheda-iscritto-schede-revisione' },
  { id: 'gare', nome: 'Gare · gare, atleti e quote', cartella: 'gare' },
  { id: 'verbali', nome: 'Verbali · riunioni dei soci e del direttivo', cartella: 'verbali' },
  { id: 'verbali-semplici', nome: 'Verbali · solo la riunione e il PDF firmato', cartella: 'verbali-semplici' },
  { id: 'scheda-iscritto-testata', nome: 'Segreteria · scheda iscritto: il sollecito in testata e le azioni rare in «Altro»', cartella: 'scheda-iscritto-testata' },
  { id: 'documenti-semplici', nome: 'Segreteria · documenti più semplici', cartella: 'documenti-semplici' },
  { id: 'prezzi-mancanti', nome: 'Segreteria · prezzi mancanti', cartella: 'prezzi-mancanti' },
  { id: 'certificati-online', nome: 'Segreteria · certificati online', cartella: 'certificati-online' },
  { id: 'certificato-piccoli', nome: 'Segreteria · certificato sotto i 6 anni', cartella: 'certificato-piccoli' },
  { id: 'certificato-link', nome: 'Segreteria · il certificato dal link, senza password', cartella: 'certificato-link' },
  { id: 'certificato-solleciti', nome: 'Segreteria · i solleciti del certificato per email', cartella: 'certificato-solleciti' },
  { id: 'banca-ricevute-a-rate', nome: 'Contabilità · un bonifico per una ricevuta in più rate', cartella: 'banca-ricevute-a-rate' },
  { id: 'bonifico-doppio', nome: 'Contabilità · lo stesso bonifico non conta due volte', cartella: 'bonifico-doppio' },
  { id: 'abbina-all-import', nome: "Contabilità · l'import abbina il bonifico alla ricevuta", cartella: 'abbina-all-import' },
  { id: 'collega-e-assegna', nome: 'Contabilità · collega e assegna i bonifici sicuri', cartella: 'collega-e-assegna' },
  { id: 'persona-e-pagamento', nome: 'Contabilità · chi ha pagato e per cosa, in un passo', cartella: 'persona-e-pagamento' },
  { id: 'vestiario-in-chi-paga', nome: 'Contabilità · chi e per cosa, vestiario e listino', cartella: 'vestiario-in-chi-paga' },
  { id: 'chi-e-per-cosa-rivista', nome: 'Contabilità · chi e per cosa, rivista', cartella: 'chi-e-per-cosa-rivista' },
  { id: 'piu-corsi-bonifico', nome: 'Contabilità · il bonifico di chi fa più corsi', cartella: 'piu-corsi-bonifico' },
  { id: 'bonifico-ricevuta-fatta', nome: 'Contabilità · nel bonifico la ricevuta già fatta', cartella: 'bonifico-ricevuta-fatta' },
  { id: 'bonifico-gia-pagato', nome: 'Contabilità · il bonifico di chi è pagato a mano', cartella: 'bonifico-gia-pagato' },
  { id: 'movimenti-stampato', nome: 'Contabilità · movimenti stampati', cartella: 'movimenti-stampato' },
  { id: 'quota-senza-doppioni', nome: 'Segreteria · quota e pagamenti senza doppioni', cartella: 'quota-senza-doppioni' },
  { id: 'compensi-collegati-prima', nome: 'Compensi · il bonifico già in banca non conta due volte', cartella: 'compensi-collegati-prima' },
  { id: 'cosa-ti-serve', nome: 'Iscrizioni · cosa ti serve, in due gruppi', cartella: 'cosa-ti-serve' },
  { id: 'email-contatto', nome: 'Segreteria · email di contatto', cartella: 'email-contatto' },
  { id: 'email-unica', nome: 'Segreteria · una sola email per persona', cartella: 'email-unica' },
  { id: 'ruolo-amministrazione', nome: 'Segreteria · ruolo amministrazione', cartella: 'ruolo-amministrazione' },
  { id: 'contabilita', nome: 'Segreteria · contabilità', cartella: 'contabilita' },
  { id: 'cambia-voce', nome: 'Segreteria · cambia voce', cartella: 'cambia-voce' },
  { id: 'movimenti-persona', nome: 'Segreteria · movimenti collegati alla persona', cartella: 'movimenti-persona' },
  { id: 'incassi-persona', nome: 'Segreteria · la persona degli incassi', cartella: 'incassi-persona' },
  { id: 'movimenti-filtri', nome: 'Segreteria · movimenti, filtri e nuovo movimento', cartella: 'movimenti-filtri' },
  { id: 'tabelle-ordinate', nome: 'Segreteria · movimenti in un riquadro, filtri a menu', cartella: 'tabelle-ordinate' },
  { id: 'corsi-da-pagare', nome: 'Segreteria · corsi scaduti', cartella: 'corsi-da-pagare' },
  { id: 'da-fare-elenchi', nome: 'Segreteria · DA FARE con chi manca', cartella: 'da-fare-elenchi' },
  { id: 'filtro-storico-pagamenti', nome: 'Segreteria · filtro storico pagamenti', cartella: 'filtro-storico-pagamenti' },
  { id: 'chiusura-cassa', nome: 'Segreteria · chiusura di cassa', cartella: 'chiusura-cassa' },
  { id: 'bilancio-anno', nome: 'Segreteria · bilancio di un anno', cartella: 'bilancio-anno' },
  { id: 'proiezione-incassi-costi', nome: 'Segreteria · proiezione incassi e costi fissi', cartella: 'proiezione-incassi-costi' },
  { id: 'impostazioni-riordino', nome: 'Segreteria · impostazioni a schede', cartella: 'impostazioni-riordino' },
  { id: 'fatture-dalla-chat', nome: 'Segreteria · fatture dalla chat', cartella: 'fatture-dalla-chat' },
  { id: 'segreteria-dalla-chat', nome: 'Segreteria · domande dalla chat · proposta', cartella: 'segreteria-dalla-chat' },
  { id: 'menu-unico', nome: 'Segreteria · menu unico', cartella: 'menu-unico' },
  { id: 'chiusura-palestra', nome: 'Segreteria · chiusura della palestra', cartella: 'chiusura-palestra' },
  { id: 'istruttore-collega', nome: 'Istruttori · insegna con te', cartella: 'istruttore-collega' },
  { id: 'istruttore-sito', nome: 'Istruttori · look del sito · proposta', cartella: 'istruttore-sito' },
  { id: 'appello-istruttore', nome: 'Istruttori · appello più comodo', cartella: 'appello-istruttore' },
  { id: 'appello-telefono-spazio', nome: 'Istruttori · appello sul telefono più fitto', cartella: 'appello-telefono-spazio' },
  { id: 'schermata-errore', nome: 'App · schermata quando la pagina si blocca', cartella: 'schermata-errore' },
  { id: 'timer-istruttori', nome: 'Timer · app istruttori', cartella: 'timer-istruttori' },
  { id: 'timer-sito', nome: 'Timer · pagina TIMER istruttori nel look del sito', cartella: 'timer-sito' },
  { id: 'timer-musica', nome: 'Timer · musica', cartella: 'timer-musica' },
  { id: 'timer-youtube', nome: 'Timer · YouTube', cartella: 'timer-youtube' },
  { id: 'timer-telefono', nome: 'Timer · app per iPhone e Android', cartella: 'timer-telefono' },
  { id: 'moduli-pdf', nome: 'Moduli PDF · carta (proposta)', cartella: 'moduli-pdf' },
  { id: 'carta-intestata', nome: 'Carta intestata · lettera e moduli', cartella: 'carta-intestata' },
  { id: 'carta-intestata-documenti', nome: 'Carta intestata · ricevute, bilancio, cassa e report', cartella: 'carta-intestata-documenti' },
  { id: 'sito-blocchi', nome: 'Sito · pagine a pezzi · proposta', cartella: 'sito-blocchi' },
  { id: 'sito-porta-ai-pezzi', nome: 'Sito · porta ai pezzi · proposta', cartella: 'sito-porta-ai-pezzi' },
  { id: 'sito-dividi-in-parti', nome: 'Sito · dividi in parti · proposta', cartella: 'sito-dividi-in-parti' },
  { id: 'sito-pezzi-spazio', nome: 'Sito · pezzi, più spazio · proposta', cartella: 'sito-pezzi-spazio' },
  { id: 'sito-pezzi-scrivi', nome: 'Sito · scrivi nella pagina · proposta', cartella: 'sito-pezzi-scrivi-in-pagina' },
  { id: 'sito-pulsanti-domande', nome: 'Sito · parti Pulsanti e Domande', cartella: 'sito-pulsanti-domande' },
  { id: 'sito-solo-puck', nome: 'Sito · un editor solo · proposta scartata', cartella: 'sito-solo-puck' },
  { id: 'orario-automatico', nome: 'Sito · orario dalla pagina CORSI · proposta', cartella: 'orario-automatico' },
  { id: 'scheda-popover', nome: 'Segreteria · dettagli in una finestra · proposta', cartella: 'scheda-popover' },
  { id: 'provenienza-richieste', nome: 'Segreteria · da dove arrivano le richieste · proposta', cartella: 'provenienza-richieste' },
  { id: 'sito-in-statistiche', nome: 'Segreteria · il sito in Statistiche · proposta', cartella: 'sito-in-statistiche' },
  { id: 'compensi-tecnici', nome: 'Segreteria · compensi dei tecnici · proposta', cartella: 'compensi-tecnici' },
  { id: 'coistruttore-atteso', nome: 'Segreteria · compensi, manca la firma · proposta', cartella: 'coistruttore-atteso' },
  { id: 'compenso-extra', nome: 'Segreteria · compenso extra · proposta', cartella: 'compenso-extra' },
  { id: 'sito-istruttori-blocchi', nome: 'Sito · istruttori a blocchi · proposta', cartella: 'sito-istruttori-blocchi' },
  { id: 'fila-sito', nome: 'Segreteria · dal sito alle richieste · proposta', cartella: 'fila-sito' },
  { id: 'avvisi-segreteria', nome: 'Segreteria · avvisi per email', cartella: 'avvisi-segreteria' },
  { id: 'satispay-scarico', nome: 'Segreteria · scarico dei pagamenti Satispay', cartella: 'satispay-scarico' },
  { id: 'quadratura-banca', nome: 'Segreteria · il conto con la banca', cartella: 'quadratura-banca' },
  { id: 'importazioni', nome: 'Segreteria · IMPORTAZIONI, Satispay e banca', cartella: 'importazioni' },
  { id: 'importazioni-da-gestire', nome: 'Segreteria · IMPORTAZIONI, da classificare', cartella: 'importazioni-da-gestire' },
  { id: 'satispay-chi-ha-pagato', nome: 'Segreteria · Satispay dice solo chi ha pagato', cartella: 'satispay-chi-ha-pagato' },
  { id: 'satispay-spento', nome: 'Segreteria · Satispay spento: lo scarico si ferma', cartella: 'satispay-spento' },
  { id: 'iscritti-elenco', nome: 'Segreteria · elenco ISCRITTI rivisto', cartella: 'iscritti-elenco' },
  { id: 'minorenni-famiglie', nome: 'Segreteria · minorenni e famiglie negli ISCRITTI', cartella: 'minorenni-famiglie' },
  { id: 'famiglia-cognome', nome: 'Segreteria · la famiglia col cognome del titolare negli ISCRITTI', cartella: 'famiglia-cognome' },
  { id: 'famiglie-senza-genitore', nome: 'Segreteria · famiglie senza un genitore iscritto', cartella: 'famiglie-senza-genitore' },
  { id: 'quote-persona', nome: 'Segreteria · quote e corsi con la persona', cartella: 'quote-persona' },
  { id: 'presenze-riorganizzata', nome: 'Segreteria · PRESENZE riorganizzata', cartella: 'presenze-riorganizzata' },
  { id: 'iscritti-unico', nome: 'Segreteria · iscritti e pagamenti in una voce', cartella: 'iscritti-unico' },
  { id: 'segreteria-ordine', nome: 'Segreteria · tasti, schede e stati in ordine', cartella: 'segreteria-ordine' },
  { id: 'segreteria-parole', nome: 'Segreteria · stati a parole al telefono', cartella: 'segreteria-parole' },
  { id: 'assegna-pagamento', nome: 'Segreteria · assegnare un bonifico a quota e corsi', cartella: 'assegna-pagamento' },
  { id: 'restyle-segreteria', nome: 'Segreteria · più leggera', cartella: 'restyle-segreteria' },
]

// Il canvas «ODS Corsi · Design · Storia» (modalità `storia`): i design sostituiti, spostati qui dal principale e non cancellati.
// `superata` dice da cosa sono stati sostituiti; la data è quella dell'ultima modifica della cartella.
const STORIA = [
  { id: 'iscrizione', nome: 'Iscrizione · modulo attuale', cartella: 'iscrizione', superata: 'dal flusso a passi e poi dal modulo nell\'aspetto del sito' },
  { id: 'iscrizione-nuovo', nome: 'Iscrizione · nuovo flusso a passi', cartella: 'iscrizione-nuovo', superata: 'dal modulo nell\'aspetto del sito' },
  { id: 'iscrizione-rifinitura', nome: 'Iscrizione · passi, rifinitura', cartella: 'iscrizione-rifinitura', superata: 'dal modulo nell\'aspetto del sito' },
  { id: 'vestiario', nome: 'Vestiario · ordini', cartella: 'vestiario', superata: 'da «Vestiario · come il modulo»' },
  { id: 'istruttore', nome: 'Istruttori · sezione', cartella: 'istruttore', superata: 'da «Istruttori · look del sito»' },
  { id: 'segreteria-tatami', nome: 'Segreteria · tema Tatami', cartella: 'segreteria-tatami', superata: 'da «Segreteria · look del sito»' },
  { id: 'sito-rebrand', nome: 'Sito · tre rebrand (scartati)', cartella: 'sito-rebrand', superata: 'scartati, vale il design approvato del sito' },
]
// Funzioni già costruite: la libreria dice com'è l'app adesso, i loro canvas passano in Storia.
const COSTRUITE = new Set(['gare', 'verbali', 'verbali-semplici', 'email-unica', 'compenso-extra', 'sollecito-elenco', 'sollecito-whatsapp', 'avvisi-segreteria', 'sito-istruttori-blocchi', 'fila-sito', 'sito-in-statistiche', 'ricevuta-obbligatoria', 'fatture-dalla-chat', 'famiglia-passo', 'famiglia-ultimo-passo', 'iscrizione-famiglia', 'anche-tu-stessa-ora', 'corsi-vicini', 'quanto-paghi', 'totale-barra', 'riempi-prova', 'firma-schermo-intero', 'navigazione-passi', 'carta-atleta', 'banco', 'cerca-universale', 'menu-icone', 'menu-unico', 'import-fogli', 'iscritti-del-corso', 'iscritti-riepilogo', 'storico-pagamenti', 'tessere', 'scheda-iscritto-schede', 'scheda-iscritto-persona', 'scheda-iscritto-schede-revisione', 'documenti-semplici', 'prezzi-mancanti', 'ruolo-amministrazione', 'contabilita', 'cambia-voce', 'movimenti-persona', 'incassi-persona', 'movimenti-filtri', 'filtro-storico-pagamenti', 'chiusura-cassa', 'bilancio-anno', 'proiezione-incassi-costi', 'scheda-popover', 'email-contatto', 'sito-pannello', 'sito-pubblico', 'orari-sito', 'orario-automatico', 'barra-prova-chiama', 'invito-iscriviti', 'senza-scrivici', 'corsi-per-eta', 'fatti-recensioni', 'sito-pulsanti-domande', 'sito-solo-puck', 'corsi-da-pagare', 'impostazioni-riordino', 'da-fare-elenchi', 'satispay-scarico', 'importazioni', 'importazioni-da-gestire', 'iscritti-elenco', 'tabelle-ordinate', 'quote-persona', 'iscritti-unico', 'presenze-riorganizzata', 'scheda-iscritto-testata', 'minorenni-famiglie', 'famiglie-senza-genitore', 'pagamento-carta', 'chiusura-palestra', 'quadratura-banca', 'satispay-chi-ha-pagato', 'satispay-spento', 'segreteria-ordine', 'segreteria-parole', 'assegna-pagamento', 'famiglia-cognome', 'fuoco-foto', 'certificato-link', 'cosa-ti-serve', 'certificato-solleciti', 'banca-ricevute-a-rate', 'appello-istruttore', 'appello-telefono-spazio', 'bonifico-doppio', 'compensi-collegati-prima', 'bonifico-ricevuta-fatta', 'abbina-all-import', 'bonifico-gia-pagato', 'collega-e-assegna', 'persona-e-pagamento', 'quota-senza-doppioni', 'piu-corsi-bonifico', 'vestiario-in-chi-paga', 'chi-e-per-cosa-rivista', 'passi-compatti', 'restyle-segreteria', 'come-paga/project', 'schermata-errore', 'movimenti-stampato'])
// Singole tavole «Oggi» superate dentro sezioni che restano nel principale: vanno in Storia, il resto resta.
const OGGI_SUPERATE = { 'iscrizioni-pagina': ['Oggi', 'OggiCosti'], 'segreteria-sito': ['OggiDaFare', 'OggiIscritti', 'OggiMenu', 'OggiSettimana', 'TatamiSettimana'] }
const MODO_STORIA = process.argv[3] === 'storia'
const SEZIONI = MODO_STORIA
  ? [...STORIA, ...PRINCIPALE.filter((s) => COSTRUITE.has(s.cartella)).map((s) => ({ ...s, superata: 'costruita, ora la descrive la libreria' })),
    ...Object.entries(OGGI_SUPERATE).map(([c, solo]) => ({ ...PRINCIPALE.find((s) => s.cartella === c), solo, superata: 'tavole «Oggi» superate dalla versione costruita' }))]
  : PRINCIPALE.filter((s) => !COSTRUITE.has(s.cartella)).map((s) => (OGGI_SUPERATE[s.cartella] ? { ...s, senza: OGGI_SUPERATE[s.cartella].filter((f) => f !== 'TatamiSettimana') } : s))

// Tutti i design già fatti stanno in una pagina sola, «Archivio», per area (la parte del nome prima di « · »,
// nell'ordine in cui compare in SEZIONI) e dentro l'area per riferimento, una sezione sotto l'altra col suo titolo.
// Le pagine di lavoro sono solo Design System e Libreria: una sezione nuova si aggiunge a SEZIONI e finisce qui.
const AREA = (s) => s.nome.split(' · ')[0]
const aree = [...new Set(SEZIONI.map(AREA))]
SEZIONI.sort((a, b) => aree.indexOf(AREA(a)) - aree.indexOf(AREA(b)))
const ARCHIVIO = 'archivio'
// Le proposte ancora aperte stanno in una pagina a parte, sopra l'Archivio: lì si discute, il resto è storia.
const DISCUSSIONE = 'in-discussione'
const APERTE = new Set(['ricevuta-email', 'segreteria-dalla-chat', 'orari-evidenziati', 'esci-dalla-prova', 'moduli-pdf', 'istruttore-collega', 'sito-pezzi-spazio', 'sito-pezzi-scrivi', 'provenienza-richieste', 'compensi-tecnici', 'coistruttore-atteso'])

const ultima = (cartella) => execFileSync('git', ['log', '-1', '--format=%ad', '--date=short', '--', join(base, cartella)], { encoding: 'utf8' }).trim()
const stem = (f) => f.replace(/\.dc\.html$/, '')
const leggi = (p) => readFileSync(p, 'utf8')
const dcHtml = (cartella) => readdirSync(cartella).filter((f) => f.endsWith('.dc.html'))
// La misura di un artboard: `$preview` se c'è; se no, larghezza e altezza (anche minima) del primo elemento
// dopo <helmet>, che nelle schermate è fisso (la regola del canvas). Senza niente, 400x200.
const anteprima = (testo) => {
  const m = testo.match(/"\$preview":\{"width":(\d+),"height":(\d+)/)
  if (m) return { w: Number(m[1]), h: Number(m[2]) }
  const da = testo.includes('</helmet>') ? testo.indexOf('</helmet>') : testo.indexOf('<x-dc>')
  const stile = testo.slice(Math.max(da, 0)).match(/style="([^"]*)"/)?.[1] ?? ''
  const w = stile.match(/(?<![-\w])width:\s*(\d+)px/)
  const h = stile.match(/(?<![-\w])(?:min-)?height:\s*(\d+)px/)
  return w && h ? { w: Number(w[1]), h: Number(h[1]) } : { w: 400, h: 200 }
}
// Senza canvas.json di una sezione: una griglia, a righe larghe al massimo 2800.
function griglia(cartella, file) {
  let x = 0, y = 0, riga = 0
  return file.map((f) => {
    const { w, h } = anteprima(leggi(join(cartella, f)))
    if (x > 0 && x + w > 2800) { x = 0; y += riga + 120; riga = 0 }
    const b = { file: f, x, y, w, h }
    x += w + 120
    riga = Math.max(riga, h)
    return b
  })
}

mkdirSync(join(uscita, 'project'), { recursive: true })
const boards = {}
const order = []
const pages = []
const notes = {}
const fondi = { [ARCHIVIO]: 900, [DISCUSSIONE]: 0 } // fondo dell'ultima sezione di ogni pagina; nell'archivio sopra c'è l'indice
const nomiLibreria = new Set(dcHtml(join(base, LIBRERIA)).map(stem))

function copia(da, nome, riscrivi) {
  let t = leggi(da)
  if (riscrivi) t = t.replace(/(<dc-import name=")([A-Za-z0-9]+)(")/g, (m, a, n, c) => (riscrivi.has(n) ? `${a}${riscrivi.get(n)}${c}` : m))
  writeFileSync(join(uscita, 'project', nome), t)
}

// Libreria e fondamenta: la cartella della libreria, le prime tre in una pagina, il resto in un'altra.
{
  const cartella = join(base, LIBRERIA)
  const c = JSON.parse(leggi(join(cartella, 'canvas.json')))
  const posti = new Map(c.artboards.map((a) => [a.file, a]))
  const mancanti = dcHtml(cartella).filter((f) => !posti.has(f))
  const extra = griglia(cartella, mancanti)
  const yBase = Math.max(0, ...c.artboards.filter((a) => a.page === 'page-2').map((a) => a.y + a.h)) + 160
  for (const e of extra) posti.set(e.file, { ...e, y: e.y + yBase, page: 'page-2' })
  pages.push({ id: 'design-system', name: MODO_STORIA ? 'Fondamenti (copia di oggi)' : 'Oggi · Design System' }, { id: 'libreria', name: MODO_STORIA ? 'Libreria (copia di oggi)' : 'Oggi · Libreria' }, ...(MODO_STORIA ? [] : [{ id: DISCUSSIONE, name: 'In discussione · proposte aperte' }]))
  for (const [file, a] of posti) {
    const fond = FONDAMENTA.has(stem(file))
    boards[file] = { x: a.x, y: a.y, w: a.w, h: a.h, page: fond ? 'design-system' : 'libreria', title: a.title ?? stem(file) }
    order.push(file)
    copia(join(cartella, file), file)
  }
  for (const n of c.annotations ?? []) {
    notes[`libreria-${n.id}`] = { x: n.x, y: n.y, w: n.w, text: n.text, page: n.page === 'page-1' ? 'design-system' : 'libreria' }
  }
}
// Main della libreria in testa: è l'entrata del canvas.
order.sort((a, b) => (a === 'Main.dc.html' ? -1 : b === 'Main.dc.html' ? 1 : 0))

for (const s of SEZIONI) {
  const cartella = join(base, s.cartella)
  if (!existsSync(cartella)) { console.error(`${s.cartella}: manca, salto`); continue }
  const propri = dcHtml(cartella).filter((f) => (!s.solo || s.solo.includes(stem(f))) && !s.senza?.includes(stem(f)))
  if (!propri.length) { console.error(`${s.cartella}: nessun .dc.html, salto`); continue }
  const nuovo = new Map(propri.map((f) => [stem(f), `${s.id}-${stem(f)}`]))
  let posti
  const cj = join(cartella, 'canvas.json')
  const c = existsSync(cj) ? JSON.parse(leggi(cj)) : null
  if (c) {
    posti = c.artboards.filter((a) => propri.includes(a.file) && !(a.page === 'page-2' && nomiLibreria.has(stem(a.file))))
    for (const a of posti) Object.assign(a, anteprima(leggi(join(cartella, a.file))))
    // Una sezione con più pagine diventa una pagina sola: ogni pagina ripartirebbe da 0,0 sopra le altre,
    // quindi si mettono una sotto l'altra, nell'ordine di canvas.json.
    let yPagina = 0
    for (const p of c.pages ?? []) {
      const suoi = posti.filter((a) => (a.page ?? 'page-1') === p.id)
      if (!suoi.length) continue
      for (const a of suoi) a.y += yPagina
      yPagina = Math.max(...suoi.map((a) => a.y + a.h)) + 300
    }
    const senzaPosto = propri.filter((f) => !posti.some((a) => a.file === f))
    const yMax = Math.max(0, ...posti.map((a) => a.y + a.h)) + 160
    posti.push(...griglia(cartella, senzaPosto).map((e) => ({ ...e, y: e.y + yMax })))
  } else {
    posti = griglia(cartella, propri)
  }
  // Ogni sezione parte sotto la precedente, con un titolo sopra (≥ 223 px sopra la prima riga).
  const sx = Math.min(...posti.map((a) => a.x)), larg = Math.max(...posti.map((a) => a.x + a.w)) - sx
  const pagina = APERTE.has(s.id) ? DISCUSSIONE : ARCHIVIO
  const dy = fondi[pagina] + 300
  notes[`${s.id}-titolo`] = { x: sx, y: dy - 260, text: s.superata ? `${s.nome} · superata: ${s.superata} · ultima modifica ${ultima(s.cartella)}` : s.nome, kind: 'title1', maxW: Math.min(Math.max(larg, 600), 1840), page: pagina }
  fondi[pagina] = dy + Math.max(...posti.map((a) => a.y + a.h))
  for (const a of posti) {
    const nome = `${s.id}-${a.file}`
    boards[nome] = { x: a.x, y: a.y + dy, w: a.w, h: a.h, page: pagina, title: a.title ?? stem(a.file) }
    order.push(nome)
    copia(join(cartella, a.file), nome, nuovo)
  }
  for (const n of c?.annotations ?? []) {
    if (n.page && n.page !== 'page-1') continue
    // Un titolo (`kind`) resta titolo: un post-it largo si allunga a 4/3 e copre le tavole sotto.
    notes[`${s.id}-${n.id}`] = { x: n.x, y: n.y + dy, w: n.w, text: n.text, page: pagina, ...(n.kind && { kind: n.kind, maxW: n.maxW }) }
  }
}

pages.push({ id: ARCHIVIO, name: 'Storia · Archivio' })
// L'indice dell'archivio: le aree e, sotto, le sezioni nell'ordine in cui compaiono.
notes['archivio-indice-titolo'] = { x: 0, y: 0, text: MODO_STORIA ? 'Storia dei design sostituiti' : 'Archivio dei design', kind: 'title1', maxW: 1280, page: ARCHIVIO }
notes['archivio-indice'] = {
  x: 0, y: 300, w: 1400, page: ARCHIVIO,
  text: aree.map((a) => `${a.toUpperCase()}: ${SEZIONI.filter((s) => AREA(s) === a && !APERTE.has(s.id) && order.some((f) => f.startsWith(`${s.id}-`))).map((s) => s.nome.split(' · ').slice(1).join(' · ') || s.nome).join(' · ')}`).join('\n\n'),
}

// Ogni <dc-import> deve avere il suo file nel canvas.
const presenti = new Set(order.map(stem))
let errori = 0
for (const f of order) {
  for (const m of leggi(join(uscita, 'project', f)).matchAll(/<dc-import name="([A-Za-z0-9-]+)"/g)) {
    if (!presenti.has(m[1])) { console.error(`${f}: importa ${m[1]}, che non c'è`); errori++ }
  }
}

const indice = {
  v: 3,
  createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z') },
  title: MODO_STORIA ? 'ODS Corsi · Design · Storia' : 'ODS Corsi · Design',
  launch: { view: 'canvas', page: 'design-system' },
  pages,
  boards,
  order,
  notes,
  designSystems: [],
}
writeFileSync(join(uscita, 'project', 'canvas.json'), JSON.stringify(indice, null, 1))
writeFileSync(join(uscita, 'files.json'), JSON.stringify(['project/canvas.json', ...order.map((f) => `project/${f}`)]))
console.log(`${order.length} artboard in ${pages.length} pagine → ${uscita}`)
process.exit(errori ? 1 : 0)
