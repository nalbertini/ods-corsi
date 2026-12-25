# ODS Corsi

Il calendario dei corsi e il registro delle presenze di **Officine Dello Sport**,
Collegno.

Nella cartella [`timer/`](timer/README.md) c'è anche l'interval timer delle
lezioni, portato qui da [nalbertini/Timer-](https://github.com/nalbertini/Timer-)
con tutta la sua storia, per integrare meglio le due app. Per ora resta un'app
a sé — il suo `package.json`, il suo service worker, la sua installazione — ma
si pubblica insieme a ODS Corsi, nella sottocartella `timer/` dello stesso sito.

In [`timer-app/`](timer-app/README.md) c'è l'app del timer per iPhone e Android,
per chi si allena: senza accesso e senza rete. Non è ancora negli store.

## Cosa fa oggi

L'app ha sei indirizzi veri, ognuno con il suo accesso
(`app.officinedellosport.it/segreteria/` e così via):

| | |
|---|---|
| `istruttori/` | Il calendario e l'appello, per istruttori e segreteria, nell'aspetto del sito (blu e giallo). |
| `segreteria/` | L'area della reception, solo per chi ha il ruolo di segreteria (anche insieme a quello di istruttore o di amministrazione). |
| `amministrazione/` | L'area dei conti: CONTABILITÀ e LISTINO, per chi ha il ruolo di amministrazione. Non vede le persone (`supabase/55-amministrazione.sql`). |
| `iscrizioni/` | La pagina pubblica per chi vuole iscriversi, senza accesso. |
| `iscritti/` | La pagina di chi frequenta i corsi: si entra con Google o con l'email e un codice, senza password. |
| `sala/` | Il tablet di sala. |
| `collega/` | Dove chi cura i conti dice CONSENTI quando collega Claude al suo account (vedi «Le fatture dalla chat»). Ci si arriva solo da Claude. |

I vecchi indirizzi col cancelletto (`#segreteria`, `#sala`, `#tablet`…)
portano da soli a quelli nuovi, così i tablet già appesi e i link già mandati
continuano a funzionare. GitHub Pages serve solo file che esistono, quindi la
compilazione mette in ogni cartella una copia della pagina con
`<base href="../">` (vedi `pagineDelleAree` in `vite.config.ts`): l'app resta
una sola, e i file si prendono dalla radice come prima.

Senza niente in fondo all'indirizzo si apre la porta unica dell'accesso, che
porta ognuno nella sua area (in prova, una pagina con tutte), tranne
su un tablet di sala, che va sempre al tablet. Non c'è una pagina per
scegliere l'area: la sceglie l'account. Tranne per chi ha il ruolo doppio,
segreteria e istruttore (`persone.anche_istruttore`, in
`supabase/01-schema.sql`): dopo l'accesso sceglie se andare in segreteria o
nel calendario, e poi passa dall'uno all'altra dal menu senza uscire. Il **timer** è una pagina dell'area istruttori
(barra in basso sul telefono, menu a sinistra su schermo largo: CALENDARIO, TIMER, I MIEI, ORE), con la striscia
dell'allenamento in corso sempre in vista; resta anche l'app a sé in `timer/`
(`app.officinedellosport.it/timer/`). Nel timer del telefono c'è anche la musica del tablet di sala:
le liste della segreteria, accesa da chi insegna, ricordata solo su quel telefono.

- **Pagare l'iscrizione con Satispay**: nel modulo si sceglie Satispay o il bonifico (con la ricevuta). Con Satispay l'importo lo calcola il database dal listino (solo un corso a riga di prezzo unica), e il pagamento si segna da solo: la richiesta dice «Pagata», e la ricevuta lo prende dentro una volta sola.
- **Pagare l'iscrizione con la carta**: negli stessi casi di Satispay c'è anche la carta di credito o di debito, con Apple Pay e Google Pay, tramite PayPal (`supabase/115-carta.sql`, funzione `paypal`): i dati della carta li tiene PayPal, il pagamento si segna da solo come quello di Satispay, e senza i segreti PayPal la scelta non compare.
- **Bonifico o contanti nell'iscrizione online**: chi si iscrive sceglie se pagare col bonifico (la ricevuta è facoltativa, la porta dopo in segreteria se non la carica) o in contanti in segreteria entro la prima lezione; i contanti si spengono da IMPOSTAZIONI. La segreteria vede la scelta in RICHIESTE e non la cambia, e accogliere non segna la quota pagata (`supabase/163-come-paga.sql`).
- **Lo scarico da Satispay**: ogni notte (o con SCARICA ORA) i pagamenti Satispay del negozio entrano da soli in CONTABILITÀ, in «Da classificare» col segno DA SATISPAY e, dal 1/10/2026, nella cassa Satispay; quelli del modulo e quelli già tra gli incassi degli iscritti restano fuori, i dubbi aspettano una decisione dell'amministrazione (`supabase/97-satispay-scarico.sql`, funzione `satispay-scarico`).
- **IMPORTAZIONI**: in I CONTI, un posto solo per Satispay e la banca. I pagamenti «forse già scritti a mano» si decidono a gruppi (stesso giorno e importo, i movimenti a mano una volta sola, una conferma), e «Cosa è entrato» fa rivedere mese per mese cosa è stato scritto, collegato o lasciato fuori (`supabase/114-importazioni.sql`).
- **Il conto con la banca**: in CONTABILITÀ → CASSE, ogni mese il saldo del Conto Corrente contro il saldo finale dell'estratto BancoPosta, con le righe nell'app ma non in banca e viceversa; un mese che torna si segna verificato, e se poi una sua riga o il mese prima cambia l'app lo dice (`supabase/123-quadratura-banca.sql`, `supabase/131-quadratura-nel-database.sql`, `src/lib/quadraturaBanca.ts`).
- **La ricevuta per email**: fatta la ricevuta, parte da sola all'email della scheda (per un minore, del genitore) da info@officinedellosport.it, col PDF allegato; lo storico dice se è partita, e **MANDA PER EMAIL** la manda o la rimanda.
- **I corsi scaduti**: «In regola» guardava solo la quota; ora un trimestre o un annuale finito, pagato in parte o senza ricevuta finisce in DA FARE, nella casella CORSI SCADUTI di COSA MANCA, nel filtro **Corsi scaduti** di ISCRITTI, in rosso nella scheda (QUOTA → CORSI) e nel sollecito, col nome del corso. La regola sta in `src/lib/corsiDaPagare.ts` e legge le voci «Trimestre <corso>» / «Annuale <corso>» delle ricevute; in sala si entra lo stesso.
- **Il sollecito su WhatsApp**: nella scheda di chi ha la quota o il certificato da sistemare, sotto i timbri, il messaggio già scritto (al genitore, per un minorenne) e **APRI WHATSAPP**, che lo apre al telefono della scheda: l'invio lo preme la segreteria, l'app non manda niente. Sotto, «Sollecitato l'ultima volta il … da …» (`supabase/85-solleciti.sql`). Coi filtri di chi ha qualcosa da sistemare, lo stesso tasto c'è su ogni riga dell'elenco ISCRITTI, con «Annulla» per un tasto premuto per sbaglio (`supabase/87-solleciti-elenco.sql`).
- **Le caselle FIPE e FIJLKAM**: in ISCRITTI, sugli schermi larghi, una spunta per ente dice chi ha la tessera da atleta valida oggi; spuntarla scrive una tessera praticante fino al 31/12, toglierla la toglie (con ANNULLA). Quelle dal RASD restano grigie: si cambiano dalla scheda. Da ottobre si sceglie anche l'anno dopo (**TESSERE 2026 | 2027**), per segnare i rinnovi: la spunta vale dal 1° gennaio al 31 dicembre di quell'anno.
- **Il certificato dal link, senza password**: chi deve portare il certificato lo carica da `certificato/?l=…`, una pagina con solo nome, tipo e data limite, che chiede il file e la scadenza; il file resta da confermare in segreteria. Il link firmato entra nel WhatsApp della scheda, che sotto elenca i solleciti fatti e se il link è stato aperto (`supabase/142-certificato-link.sql`, Edge Function `certificato`).
- **I solleciti del certificato per email**: alle 9 parte da sola la mail col link a chi deve ancora portare il certificato, nei giorni scelti in IMPOSTAZIONI rispetto al termine; una per famiglia, al titolare, e si ferma al caricamento, alla conferma o con «Sospendi i solleciti» dalla scheda. Chi non ha un'email finisce in DA FARE, da mandare su WhatsApp (`supabase/143-solleciti-certificato.sql`, Edge Function `avvisi-segreteria`).
- **Il doppio turno**: in un corso con due lezioni lo stesso giorno, chi è presente a una non si segna nell'altra, né presente né assente. Nell'appello (segreteria, istruttori, tablet) sta in fondo, in sola lettura, con «GIÀ PRESENTE ALLE …»; nei conti per persona il giorno vale una lezione sola.
- **Gli avvisi alla segreteria**: quando arriva una richiesta di iscrizione (una famiglia è un'email sola) o un pagamento Satispay, parte un'email all'indirizzo scritto in **IMPOSTAZIONI**, con la copia facoltativa; il link apre la richiesta. Solo nomi, corsi e importi, al più 50 al giorno: quelli in più li conta **RICHIESTE ONLINE**.
- **Le fatture dalla chat**: chi cura i conti fotografa a Claude fatture e scontrini dei fornitori, e Claude
  li registra in CONTABILITÀ dopo il suo «ok», col segno DALLA CHAT (server MCP `supabase/functions/mcp`,
  `supabase/72-movimenti-dalla-chat.sql`; come si accende in `supabase/LEGGIMI.md`, «Claude e la contabilità»).
- **Il calendario**: una striscia di sette giorni e sotto le lezioni di quello
  scelto, in ordine di orario, con sala, istruttore e iscritti.
- **L'attività**: ogni giorno di un corso può avere la sua attività (Tecnica,
  Sparring…), scelta da un elenco che la segreteria tiene in IMPOSTAZIONI; si
  cambia anche per una lezione sola, e l'istruttore cambia quella della sua.
  Si vede accanto all'orario su calendario, appello e tablet di sala
  (`supabase/41-attivita.sql`).
- **La categoria degli esercizi**: una sola divisione, la stessa lista di timer e
  liste di musica (Judo, Lotta, Pilates, Yoga, A corpo libero, Attrezzi, Core,
  Cardio, Mobilità…), che la segreteria cura in ESERCIZI; un filtro e gruppi
  per categoria in segreteria e nel timer (`supabase/42-categorie-esercizi.sql`).
- **La ricerca in segreteria**: il campo in cima al menu trova, a gruppi,
  iscritti (per nome, telefono o email), richieste online, corsi (anche per
  giorno) e istruttori, senza chiamare il database; «ALTRI N» apre la voce già
  filtrata (`src/lib/ricerca.ts`).
- **I dati e le tariffe dei tecnici**: nella scheda di chi insegna, i dati per
  lettera d'incarico e ricevute (province e IBAN compresi) e una tariffa oraria
  per ogni corso, anche fatto da sostituto (`supabase/78-tariffe-tecnici.sql`).
- **La lettera d'incarico**: nella scheda del tecnico, la lettera della stagione col testo della
  palestra e le sue tariffe orarie (anche in lettere), da stampare e firmare a mano; correggerla ne
  fa una nuova e la vecchia resta, con la spunta «Firmata» (`supabase/79-lettere-incarico.sql`).
- **I compensi dei tecnici**: la pagina COMPENSI (ISTRUTTORI) fa ogni mese la ricevuta di ogni
  tecnico (autocertificazione e liquidazione) dalle ore confermate per la sua tariffa, anche col
  compenso cambiato a mano e il perché, tutte in un PDF; «Firmata» e «Non torna più»
  (`supabase/80-ricevute-compensi.sql`). SEGNA PAGATO scrive l'uscita in CONTABILITÀ (anche più
  mesi in un movimento, bonifico o contanti), e il movimento annullato le rimette da pagare
  (`supabase/81-compensi-pagati.sql`). Se il bonifico è già arrivato dalla banca, SEGNA PAGATO lo
  propone (FORSE È GIÀ IN BANCA) e lo usa come pagamento, senza una seconda uscita
  (`supabase/154-compensi-dal-bonifico.sql`).
- **I bonifici che si assegnano da soli**: un bonifico collegato in modo sicuro (la regola unica di
  `src/lib/sicuro.ts`, `supabase/155-sicuro-nome-intero.sql`) che si divide in un modo solo fra quel che il
  nucleo deve va a quota e corsi da sé, senza ricevuta: dopo l'import della banca, COLLEGA I CASI SICURI e
  COLLEGA A UNA PERSONA, e dal riquadro SI ASSEGNANO DA SOLI in CONTABILITÀ › MOVIMENTI (MOSTRA «Da assegnare»), con TOGLI QUESTO LOTTO.
- **Chi ha pagato e per cosa, in un passo**: una sola finestra sceglie la persona e a cosa va il bonifico (quota, corsi,
  i pagamenti già fatti del nucleo, la ricevuta già fatta), con la tipologia che segue quel che paga; la stessa
  dall'import della banca, da MOVIMENTI («Chi e per cosa») e dal movimento (`src/components/segreteria/ChiEPerCosa.tsx`).
  Sotto ogni persona PAGA ANCHE, a un tocco (quota, voci dei suoi corsi, abbigliamento a mano, «Altro corso…» con la
  ricerca), e l'ordine del vestiario da saldare, che il bonifico salda se lo copre (`supabase/157-vestiario-dal-bonifico.sql`).
- **Manca la firma**: in COMPENSI chi era previsto a una lezione tenuta in due e non ha firmato,
  con C'ERA e «Non c'era»; nei corsi alternati «a lezione basta uno» (`supabase/82-manca-la-firma.sql`).
- **Gli iscritti di un corso**: nella scheda di un corso, DATI e ISCRITTI; in ISCRITTI una
  persona per riga con certificato e quota a parole, ricerca, ordinamento per colonna e un clic
  che apre la sua scheda; Indietro ritrova ricerca e ordine (`src/lib/segreteria.ts`).
- **Una sola email per persona**: la stessa serve per entrare nell'app e per
  le ricevute e gli avvisi. Gli iscritti possono condividerla (un genitore e i
  figli); chi ha l'accesso (istruttore, segreteria, amministrazione) ne ha una
  tutta sua. La vecchia colonna `email_contatto` è migrata nel campo unico e
  non è più usata (`supabase/99-email-unica.sql`).
- **La pagina delle iscrizioni** è corta: cosa preparare, quanto costa in breve, la prova e i dubbi, e il tasto
  per cominciare in fondo; i prezzi di ogni corso e come si paga stanno a `iscrizioni/#prezzi`.
- **Le gare**: la segreteria scrive date, luogo, accompagnatori, la quota a voci e chi ci va; l'app controlla il certificato
  all'ultimo giorno della gara (avvisa, non blocca), incassa con la voce «Gare» e stampa l'elenco. L'istruttore le legge in
  I MIEI → GARE, l'iscritto in LE MIE GARE, la SETTIMANA le mostra in una riga sua (`supabase/117-gare.sql`, `src/lib/gare.ts`).
- **Le chiusure della palestra**: da SETTIMANA la segreteria chiude un periodo (Natale, Pasqua, un ponte), per tutte le sale
  o per una, e le lezioni si annullano in un colpo; quelle create dopo nascono annullate, e togliendo la chiusura tornano
  previste solo le sue (`supabase/118-chiusure.sql`, `src/lib/chiusure.ts`).
- **Il vestiario**: judogi, costumini e vestiario si ordinano da `iscrizioni/#vestiario`,
  al posto del modulo Google; la segreteria tiene catalogo e chiusura, segna chi ha
  pagato e scarica l'elenco per il fornitore, solo coi capi saldati (`supabase/47-vestiario.sql`).
  La pagina segue i passi del vecchio modulo (per chi è, il tipo, i capi con foto e tabella delle taglie,
  ti serve altro?), e le foto le carica la segreteria (`supabase/51-vestiario-foto.sql`).
- **I miei timer**: nell'area istruttori, quali timer partono con ogni corso e
  con ogni singola lezione delle prossime due settimane, anche più d'uno;
  quelli di una lezione vengono prima di quelli del corso, dall'appello e sul tablet di sala
  (`supabase/11-timer-lezioni.sql`).
- **Le mie ore**: nell'area istruttori, mese per mese, le lezioni che in
  segreteria risultano dell'istruttore, con lezioni, ore e da confermare
  uguali alla sua scheda in segreteria (`src/lib/ore.ts`), le rifiutate con
  chi e quando, e a parte quelle tenute in cui nessuno si è segnato
  (`supabase/37-mie-ore.sql`).
- **L'appello**: l'elenco degli iscritti, un tocco per riga — presente, assente,
  non segnato — e `TUTTI PRESENTI` in cima, perché in una classe di ventidue con
  venti presenti si segnano due assenze invece di venti presenze.
  `CHIUDI L'APPELLO` in fondo segna assenti i non segnati e dice se è arrivato
  in segreteria; il calendario degli istruttori apre con la lezione di adesso e
  tiene in rosso gli appelli da chiudere degli ultimi sette giorni. I nomi
  sono in ordine di chi viene di più a quella lezione (stesso corso e giorno
  della settimana, ultime 12 volte), poi per cognome (`src/lib/frequenza.ts`).
- **Le prove**: chi viene a provare lo aggiunge all'appello chi lo sta facendo,
  col tasto `PROVE` (l'istruttore dall'app o dal tablet col PIN, la segreteria
  dalla lezione aperta): nome, cognome e telefono, o chi è già venuto a
  provare, ritrovato per nome. Entra già presente, e la segreteria lo ritrova in
  PRESENZE per richiamarlo (`supabase/21-prove.sql`). Dall'app degli istruttori
  `+ AGGIUNGI CHI PROVA` apre una pagina che cerca per nome fra tutte le persone
  della palestra, anche iscritte ad altri corsi, coi loro corsi e senza telefono,
  e se manca fa scrivere il nome a mano, avvisando se esiste già
  (`supabase/43-cerca-persone.sql`).
- **Il tablet di sala**: un tablet appeso al muro di ogni sala con il calendario
  della sala. Chi arriva tocca il suo nome e la presenza è segnata, senza
  domande e con ANNULLA per chi sbaglia; quando non si segna ancora, dice qual
  è la prossima lezione e da che ora ci si segna; chi si è dimenticato recupera le
  lezioni delle ultime due settimane partendo dal corso; l'istruttore, col suo
  PIN, apre l'appello completo e vede chi si è segnato da sé; durante una
  lezione il PIN segna anche la sua presenza, da sola se era previsto su
  quella lezione, se no da confermare in segreteria
  (`supabase/15-presenze-istruttori.sql`); la segna anche fare l'appello,
  dall'app o col PIN (`supabase/23-istruttori-dalle-lezioni.sql`), e chi fa
  l'appello dal telefono segna presente anche il collega previsto che
  insegnava con lui (`supabase/46-istruttore-collega.sql`); una presenza rifiutata si può eliminare dall'elenco (`supabase/65-elimina-presenza-rifiutata.sql`). Si apre con
  `sala/` in fondo all'indirizzo, e da lì il dispositivo resta un tablet.
- **La segreteria**: per il computer della reception, a chi ha il ruolo di
  segreteria. Si apre su **DA FARE**: gli appelli che mancano, le richieste nuove, le presenze degli istruttori da confermare, i certificati e i pagamenti da sistemare, contati, ognuno col tasto per andare a sistemarlo. La **settimana** in una griglia, con gli appelli che mancano in
  rosso, e ogni lezione si apre per annullarla, dare un sostituto, spostarla di
  sala o fare l'appello, un nome alla volta o tutti presenti, come dall'app;
  le lezioni straordinarie. I **corsi**, con sala,
  istruttori, posti, colore e i giorni in cui si fanno, ognuno anche in
  una sala diversa (il lunedì in Tatami, il giovedì in Lotta). Gli **iscritti**, da
  cercare, iscrivere e togliere dai corsi, con quanto vengono negli ultimi
  trenta giorni, il **certificato medico** (fino a quando vale, col file che solo la
  segreteria apre dalla scheda e che si cancella da sé 30 giorni dopo la
  scadenza) e lo
  stato del **pagamento**, con chi non è in regola in evidenza. Quando
  qualcuno paga, la **ricevuta**: la «ricevuta semplice» dell'associazione,
  in PDF con le due copie affiancate, col numero che va avanti da sé, la
  quota e i corsi dal listino, i dati del socio dal modulo di
  iscrizione; fatta non si cambia, si annulla (`supabase/16-ricevute.sql`,
  `src/lib/ricevutaPdf.ts`). Lo **storico dei pagamenti** di ogni persona nella sua scheda (ogni ricevuta con i suoi pagamenti sotto, e i pagamenti fatti a mano senza ricevuta, `supabase/54-pagamenti-diretti.sql`); registrando un pagamento a mano l'app chiede se farne la ricevuta (già compilata, il pagamento conta una volta sola) e a chi vede CONTABILITÀ dice dove entra l'incasso e quelli di tutti in CONTABILITÀ → MOVIMENTI (estratto conto con gli incassi, periodo, casse, CSV per il commercialista; chi deve ancora pagare è il filtro «Da pagare» di ISCRITTI) (`src/lib/pagamenti.ts`). Le **presenze** del mese: medie per corso, chi si sta
  perdendo, gli appelli che mancano, e il CSV. Le **statistiche**, su più mesi: presenze e iscritti mese per mese, i giorni e le ore
  in cui si viene, i corsi che si riempiono (sugli iscritti e sui posti), le lezioni di ogni
  istruttore, le prove mese per mese, chi è in regola e gli incassi delle ricevute; i conti li fa il database
  (`supabase/22-statistiche.sql`). In fondo **IL SITO**, solo per la segreteria: visite al sito e tocchi su Iscriviti, Chiama e
  Scrivici mese per mese, le pagine più lette e da dove si arriva, letti da GoatCounter dalla funzione `conti-sito` (`src/lib/sitoNumeri.ts`, `src/lib/sitoStatistiche.ts`). Subito sopra, **DAL SITO ALLE RICHIESTE**: visite →
  tocchi su Iscriviti → richieste arrivate dal sito (per persona) → accolte, con quanti passano da un gradino all'altro (`src/lib/filaSito.ts`). Le **presenze degli istruttori** entrati col PIN,
  in elenco per mese, corso, istruttore e stato: quelle in cui non erano previsti si confermano o si rifiutano, e
  le lezioni tenute in cui nessun istruttore si è segnato si propongono, per scegliere chi c'era
  (`supabase/23-istruttori-dalle-lezioni.sql`). Il CSV e il report PDF del mese o dell'anno, con le statistiche. L'**import dai fogli Excel**, e delle risposte del modulo Google così come
  si scaricano, con le colonne e i corsi da abbinare, e con nascita, residenza e genitore per le ricevute (`supabase/18-anagrafiche.sql`). Si può ricaricare lo stesso foglio senza doppioni: nome e cognome al contrario si segnalano e si sceglie, e a fine import c'è l'elenco, riga per riga, di chi non è entrato.
  **Istruttori e accessi**, coi PIN del tablet e il **kanji** di ciascuno: un
  segno solo, come un timbro, che lo fa riconoscere a colpo d'occhio accanto al
  nome nel calendario, nell'appello e sul tablet di sala (`src/lib/kanji.ts`, `supabase/24-kanji.sql`). Un istruttore che non ha
  mai insegnato si **elimina**, scheda e account (`supabase/28-elimina-istruttore.sql`, `supabase/functions/elimina`). Due schede della stessa
  persona si **uniscono** dalla scheda: tutto quello del doppione passa a quella che resta (`src/lib/doppioni.ts`, `supabase/29-unisci-doppioni.sql`). Il **listino** dei costi, che
  la segreteria cambia da sé e che vale per la pagina di iscrizione e per le
  voci delle ricevute (`supabase/19-listino.sql`); ogni voce è di un corso solo, per id, e il prezzo segue il corso se cambia nome (`src/lib/listino.ts`). Le **segnalazioni**: cosa non va o cosa servirebbe
  nell'app, scritto lì invece che in un documento, con le risposte nello stesso
  filo e il menu che dice quante aspettano una risposta (`supabase/25-segnalazioni.sql`). Si può allegare fino a 3 foto o PDF per messaggio (`supabase/32-segnalazioni-allegati.sql`). Ognuna è un'idea o una correzione, scelta da chi la apre e cambiabile dalla segreteria (`supabase/38-segnalazioni-categoria.sql`). Le **impostazioni**: per quanto si
  tengono le presenze, fin dove si prepara il calendario, le sale con la loro
  musica e la **voce** del timer (la voce di sistema e le clip incise, uguali
  su tutti i tablet) e il **backup**, in sette schede (`src/lib/schedeImpostazioni.ts`). Gli **esercizi** della palestra, che i tablet
  propongono scrivendo un timer, con lo storico dei timer in fondo. L'esportazione
  dei dati di una persona sta nella sua scheda.
- **L'amministrazione** (`amministrazione/`): per chi cura i conti. Ha il ruolo
  **Amministrazione**, da solo o insieme alla segreteria e all'insegnamento
  (tre spunte in ISTRUTTORI E ACCESSI), e vede CONTABILITÀ e LISTINO, non le persone:
  dei pagatori il nome, senza contatti. Registra un pagamento a mano (cercando chi
  ha pagato per nome) e annulla un pagamento o una ricevuta senza aprire la scheda;
  le ricevute nuove, per ora, le fa la segreteria. Account, ruoli, PIN e backup
  restano alla segreteria (`supabase/55-amministrazione.sql`, `src/lib/ruoli.ts`). La voce **CONTABILITÀ**, solo
  per l'amministrazione: i movimenti di entrata e uscita nelle due casse (Contanti e Conto Corrente) con
  il residuo di ciascuna, le voci della palestra, il saldo iniziale, il giroconto per il versamento in banca;
  gli incassi degli iscritti entrano da soli da ricevute e pagamenti, senza ricopiarli
  (`supabase/59-contabilita.sql`, `src/lib/contabilita.ts`). La **chiusura di cassa**: si conta la Cassa
  Contanti, la differenza si scrive da sola nei conti, i giorni chiusi non si toccano più e il foglio si
  stampa in PDF (`supabase/60-chiusura-cassa.sql`, `src/lib/chiusuraCassaPdf.ts`). Il **bilancio** di un anno
  solare, per cassa, con il confronto con l'anno prima, i saldi delle casse e il CSV e il PDF per il
  commercialista (`src/lib/bilancio.ts`, `src/lib/bilancioPdf.ts`; nessun file SQL). I movimenti dello **storico
  del vecchio programma** si **collegano alla persona** che ha pagato: i casi sicuri (nome e cognome di una sola scheda) in
  blocco, con riepilogo da confermare e TOGLI QUESTO LOTTO; gli omonimi a mano; lo storico compare a parte nella scheda
  della persona, mai sommato ai suoi pagamenti. È solo un'etichetta: i conti non cambiano
  (`supabase/70-movimenti-persona.sql`, `src/lib/movimentiPersona.ts`).
  In ISCRITTI il filtro **Pagato nel vecchio programma** (dietro «Altri filtri») mostra chi ha un incasso collegato nella
  stagione e risulta ancora da pagare: chi ha pagato la quota si segna in blocco «pagata senza ricevuta dell'app», gli altri
  (solo corsi, sotto 50 €, incasso del genitore) si guardano dalla scheda
  (`supabase/71-pagato-vecchio-programma.sql`, `src/lib/pagatoPrima.ts`).
- **L'editor delle pagine** (voce SITO, toccando una pagina): Puck completo a tutto schermo, col suo aspetto, per ogni pagina
  (`src/components/segreteria/EditorPuck.tsx`, regole in `src/lib/sitoPezzi.ts`). In alto Salva bozza e Pubblica; nel pannello della
  pagina titolo e descrizione col conteggio, indirizzo, orario dai corsi, Dividi in parti, nascondi e cancella. Le pagine di legge hanno
  solo la parte Testo (`parteAmmessa`). Ha le parti PULSANTI (da 1 a 3, il modulo sempre «Iscriviti» per primo, senza cambiare impaginazione) e DOMANDE
  (tessere chiare e domande frequenti per Google), disegnate da `conPartiPulsanti` e `impagina` di `src/lib/sitoGenera.ts`.
- **L'orario delle pagine corso del sito** (voce SITO, ORARIO DAI CORSI): una pagina si collega a uno o più corsi e il suo
  orario viene dalle ricorrenze di CORSI (solo giorno, ora e durata), senza riscriverlo a mano né premere Pubblica: il sito
  si aggiorna da solo entro 5 minuti. Un corso senza giorni dà «Orario in arrivo», mai un orario vecchio
  (`src/lib/sitoOrario.ts`, `supabase/68-sito-orario.sql`).
- **Le pagine del sito a pezzi** (voce SITO, NUOVA PAGINA): una pagina nuova si compone con foto in cima, testi, foto e
  colonne affiancate (da due a tre; una sotto l'altra sul telefono), con l'editor Puck (`src/components/segreteria/EditorPuck.tsx`):
  i pezzi si trascinano, si spostano, si tolgono e si annullano; COM'È SUL SITO mostra la pagina come il generatore la scrive.
  I pezzi si conservano in `sito_pagine.bozza_pezzi` (`supabase/62-sito-pezzi.sql`) e il testo piatto che ne esce (`src/lib/sitoPezzi.ts`) è la
  bozza di sempre: il sito resta statico e le tessere si formano da sole. Le pagine che c'erano prima, scritte col testo solo, si aprono
  già a parti (`pezziDaAprire`: `htmlInPezzi` spezza il testo senza cambiarlo) e restano com'erano finché non si salvano; da lì non si torna indietro.
  La parte ISCRIVITI è l'invito giallo in fondo alla pagina (`invito()` di `src/lib/sitoGenera.ts`: prove da 3 € e 10 €, poi i riquadri Iscriviti,
  Chiama, Scrivici e Vieni a trovarci), con titolo e frase della segreteria: una sola, sempre in fondo, e prende il posto dell'invito di sempre.
  Nella pagina Istruttori la parte ISTRUTTORE è un tecnico (nome, cognome, corsi, foto, la sua pagina): le tessere del sito seguono l'ordine
  delle parti (`elencoIstruttori` di `src/lib/sitoIstruttori.ts`), e un testo messo prima di un istruttore porta l'avviso col «!».
- **Il sito della palestra** (voce SITO della segreteria): le pagine del sito, il menu in alto e il footer si
  scrivono nell'app, senza WordPress. Ogni pagina ha una **bozza**, che non cambia il sito, e un testo
  **pubblicato**, che cambia solo con PUBBLICA; il testo ricco passa da un editor che ammette solo titoli,
  grassetto, corsivo, elenchi, citazione, link e pulsante, e viene ripulito prima di salvarlo
  (`src/lib/sitoTesto.ts`, `src/lib/sitoPagine.ts`). Le pagine di legge (privacy, cookie, contributi pubblici, dichiarazione di accessibilità: questa parte come bozza a segnaposto, con un avviso prima di PUBBLICA)
  restano sempre sul sito. Le scrive solo la segreteria; chi non ha l'accesso legge solo il pubblicato
  (`supabase/56-sito.sql`). Le pagine pubblicate diventano il sito vero con `npm run sito:genera`
  (`src/lib/sitoGenera.ts`, `scripts/genera-sito.mjs`): file statici senza codice né servizi esterni, a parte il contatore delle visite qui sotto (c'è solo un blocco di dati strutturati JSON-LD per Google e gli assistenti AI:
  sede, corsi, domande frequenti, briciole, in `src/lib/sitoDati.ts`; per le condivisioni, le meta Open Graph e Twitter con l'immagine `sito/risorse/social.png`, 1200×630; e `llms.txt` alla radice, che racconta il sito agli assistenti AI), con
  carattere (Big Shoulders Display e Inter, licenza OFL accanto) e logo propri in `sito/risorse/`, nell'aspetto «tatami blu e giallo»
  (i colori e le regole sono in `docs/design-canvas/sito-approvato/token-proposta.md`, A2); il testo si ripulisce un'altra volta quando si genera, perché
  è la pulizia di cui ci si fida. Il sito sta su www.officinedellosport.it con GitHub Pages, nel
  repository `nalbertini/officinedellosport-sito` (file generati, non si toccano a mano): il workflow
  `.github/workflows/sito.yml` lo rigenera ogni cinque minuti e a ogni cambio del generatore, e manda
  nel repository del sito solo quello che è cambiato (`scripts/pubblica-sito.sh`), con una chiave di
  scrittura che vale solo per quel repository (`SITO_DEPLOY_KEY`); `SUPABASE_URL` e `SUPABASE_ANON_KEY`
  sono variabili del repository. Senza una Home pubblicata non c'è niente da pubblicare e il sito di
  prima resta com'è (anche se la Home sparisse per sbaglio: il giro resta verde, il sito non cambia).
  Il repository del sito contiene solo il sito generato: quello che vi si scrive a mano, un README
  compreso, al giro dopo sparisce. Se la chiave di scrittura si perde si toglie fra le *Deploy keys* di
  quel repository e se ne fa una nuova (`SITO_DEPLOY_KEY`). I giri programmati si fermano dopo 60 giorni
  senza attività nel repository: un lancio a mano (Actions → Sito → Run workflow) li riaccende. Il dominio e l'app su app.officinedellosport.it, le immagini e i rinvii dai vecchi
  indirizzi arrivano dopo.
  **Le visite al sito** si contano con [GoatCounter](https://www.goatcounter.com/), senza cookie: la variabile del
  repository `SITO_STATISTICHE` è il codice del sito su GoatCounter (quello di `https://<codice>.goatcounter.com`,
  solo minuscole, cifre e trattini). Con la variabile, ogni pagina e la 404 hanno nella `<head>` lo script ufficiale
  (`https://gc.zgo.at/count.js`, `async`), e i link a iscrizione, telefono e WhatsApp contano un clic come «iscriviti»,
  «chiama» e «scrivici» (solo un totale, mai il testo del link); la 404 si conta col titolo «404» e l'indirizzo chiesto.
  I rinvii, la sitemap, `robots.txt`, `llms.txt` e l'anteprima del pannello non cambiano. Senza la variabile (o vuota)
  il sito è identico a prima; con un codice fuori forma pure, e il giro mette un avviso senza fermarsi. **La variabile si
  accende solo dopo aver pubblicato le pagine cookie e privacy nuove**, che dicono del contatore: prima i testi, poi il codice.
  Lo stesso codice, passato all'app come `VITE_SITO_STATISTICHE` (`pubblica.yml`), fa contare al modulo d'iscrizione due
  eventi, `iscrizione-modulo` (aperto) e `iscrizione-fatta` (richiesta arrivata), senza il conto delle pagine dell'app
  (`src/lib/contaIscrizione.ts`): non in prova, non dall'area degli iscritti. Si leggono su GoatCounter, fra gli eventi.
  **Gli indirizzi delle gare** si suggeriscono con Google Places (API New) se c'è il secret `VITE_GOOGLE_PLACES_KEY`
  (`pubblica.yml`, in locale nel `.env`): la chiave finisce nel bundle, quindi in Google Cloud va limitata al dominio
  dell'app e alla sola Places API. Senza, l'indirizzo è testo libero e il link alla mappa funziona lo stesso.
- **La pagina Orari del sito**: l'orario settimanale dei corsi (corso, giorno, ora) preso da CORSI, non scritto a mano.
  La segreteria crea la pagina `orari` con un paragrafo `[orari]` e il sito la riempie da solo a ogni giro
  (`src/lib/sitoOrari.ts`, `orari_sito()` in `supabase/69-orari-sito.sql`): niente sala, istruttore o iscritti.
- **Il modulo di iscrizione**, al posto di quello su Google Form: chi si
  iscrive risponde alle domande dal telefono, **firma col dito** il modulo
  delle autorizzazioni (il PDF della palestra, compilato coi suoi dati da
  `src/lib/firma.ts`; o ne carica la foto firmata a mano), e carica il
  documento d'identità, il certificato medico se c'è già (se no sceglie «Non
  ce l'ho ancora» e ha i giorni di IMPOSTAZIONI per portarlo, dall'accoglimento:
  giallo nel termine, rosso dopo, la presenza si segna sempre;
  `supabase/141-certificato-dopo.sql`), e la ricevuta del
  bonifico o di Satispay, obbligatoria dalla pagina pubblica: il modulo mostra
  quanto pagare, l'IBAN e la causale (`fileObbligatori` in `src/lib/richieste.ts`)
  (il documento la segreteria lo stampa, lo tiene su carta e lo cancella
  dall'app; il certificato resta nella scheda); per un minore la data di nascita fa chiedere i dati
  del genitore. Il codice fiscale si controlla davvero (il carattere di
  controllo, la data di nascita, e per un minore che quello del genitore sia
  di un adulto) e cosa non va si scrive sotto il campo. Le richieste arrivano in segreteria, in **RICHIESTE ONLINE**,
  con i file da guardare: accolta, la persona entra in elenco iscritta ai
  corsi che ha scelto, senza doppioni se c'era già. Col database vero è
  acceso da quando la palestra ha approvato l'informativa privacy
  (`informativa.html`, 2 ottobre 2026), che si legge in fondo alla
  pagina delle iscrizioni.
- **Da dove arrivano le richieste**: ogni link al modulo porta un'etichetta (`?da=home`, `?da=corso-judo` dal sito,
  da sé; `?da=segreteria` da COPIA LINK ISCRIZIONI; una scritta a mano per un post o un volantino) e il modulo chiede,
  facoltativo, «Come ci hai conosciuto?» con otto scelte; un'etichetta sbagliata non ferma mai la richiesta. La
  segreteria le vede nella richiesta (ARRIVATA DA, CI HA CONOSCIUTO) e le conta in STATISTICHE, per persona e per corso,
  e le eliminate da nuove, come lo spam, non contano più (`src/lib/provenienza.ts`, `supabase/74-provenienza-richieste.sql`).
- **L'aspetto del modulo di iscrizione** è quello del sito (tatami blu e giallo, Big Shoulders Display e
  Inter); lo accende `src/lib/aspettoModulo.ts` finché il modulo è aperto
  (`data-modulo` su `<html>`, colori in `styles.css`; `npm run prova:iscrizione-sito`).
- **L'area degli iscritti**: dal telefono, chi frequenta vede
  le prossime lezioni dei suoi corsi (con le annullate, i sostituti e i
  cambi di sala), le sue presenze degli ultimi trenta giorni, il certificato
  medico, la quota e le ricevute in PDF. Solo da leggere. Si entra con
  l'email data in segreteria e un codice di sei cifre, senza password
  (`src/lib/accessoIscritto.ts`, `iscrittoSupabase.ts`, `AreaIscritti.tsx`);
  con `?prova` si sceglie quale iscritto inventato essere. Il **nucleo familiare**:
  il titolare passa alla pagina di ogni persona del suo nucleo, vede i
  pagamenti di tutti con lo sconto famiglia, e aggiunge una persona col
  modulo di iscrizione già compilato coi suoi dati, che dice quanto costa e
  come pagarlo; la richiesta arriva in RICHIESTE ONLINE col segno NUCLEO
  (`src/lib/nucleo.ts`). La segreteria vede e cambia il nucleo dalla
  scheda di un iscritto (NUCLEO FAMILIARE), con lo sconto famiglia dalle
  ricevute, e la ricevuta nuova mette da sé lo sconto famiglia sull'annuale
  giusto; col database la sezione non c'è ancora. Le **presenze
  segnalate**: dalla sua pagina un iscritto dice di esserci stato a una
  lezione dove non risulta, e la conferma l'istruttore (in cima al
  calendario e nell'appello) o la segreteria (PRESENZE SEGNALATE); vedi
  `src/lib/segnalate.ts`. Cosa manca è in
  [`guida/iscritti.md`](guida/iscritti.md#cosa-manca-per-aprirla-davvero).
- **L'accesso** col database è uno solo: la radice è la porta unica, e la
  stessa porta sta in `istruttori/`, `segreteria/` e `sala/`. Si entra con
  l'email, o col nome utente per il tablet di una sala, e l'account dice dove
  andare: la segreteria in segreteria, l'istruttore nel calendario e
  nell'appello, il tablet nella sua sala (`accedi` in `src/lib/accesso.ts`),
  qualunque porta si sia aperta; nessuno vede schede che non gli servono. Chi
  apre la radice ed è già collegato su quel dispositivo va dritto nella sua
  area. La sessione è una sola per dispositivo, la stessa per istruttori,
  segreteria e sala (`src/lib/sessioni.ts`): chi è entrato in un'area non
  entra nelle altre, e aprendone l'indirizzo torna nella sua (`useChi` in
  `src/components/Porta.tsx`); per cambiare area si esce, e **Esci** riporta
  sempre alla porta. Dagli istruttori non ci sono rimandi alle
  altre aree (segreteria, sala, iscrizioni), nemmeno in prova; al primo accesso l'account si lega da sé alla persona con la
  stessa email. Chi vuole iscriversi ha la pagina pubblica (`iscrizioni/`),
  che la segreteria copia con **COPIA LINK ISCRIZIONI**.
- **Un solo aspetto**: quello del sito (blu e giallo, sfondo chiaro) in app e
  timer, fissato su `<html>` (`data-look`, nel timer `data-tema`). Non c'è più
  il tasto del tema né la scelta salvata; un `ods-tema` rimasto nel browser
  si ignora.
- **Senza rete non si perde niente**: ogni presenza è scritta sul dispositivo
  prima di partire e resta in coda finché il server non l'ha presa. Anche sul
  tablet di sala, dove il nome toccato resta segnato con IN ATTESA DI RETE.

## Il timer

Il codice sta in `timer/`, con le sue dipendenze, e si prova da solo:

```
npm install --prefix timer
npm run dev:timer
```

Il tasto TIMER del menu degli istruttori e dell'appello apre `timer/`, e il
tasto SALA del timer (solo su un tablet di sala) torna a `../`, la radice. Sono relativi, quindi valgono
dovunque sia pubblicato il sito; in `npm run dev` il tasto TIMER non trova
niente, perché il server di sviluppo serve una sola app. Per provarle insieme:

```
npm run build:tutto   # ODS Corsi in dist/, il timer in dist/timer/
npm run preview
```

Le due app stanno sulla stessa origine e quindi condividono il
`localStorage`: i dati di ognuna hanno il
suo prefisso. Per chi aveva il timer al vecchio indirizzo
(`nalbertini.github.io/Timer-/`) i timer salvati ci sono ancora, perché
l'origine non cambia; l'app installata sul telefono o sul tablet, però, va
aggiunta di nuovo alla schermata Home dal nuovo indirizzo. Il service worker di
ODS Corsi lascia stare `timer/` (`navigateFallbackDenylist` e `globIgnores` in
`vite.config.ts`): ognuna delle due app si aggiorna per conto suo.

### Il timer dentro il tablet di sala

Sul tablet di sala il timer non è un'altra pagina: è la scheda **TIMER**
accanto a **PRESENZE**, nella barra in basso, e il codice è lo stesso di
`timer/src`, compilato dentro ODS Corsi (`src/components/tablet/TimerSala.tsx`,
caricato solo sul tablet). Resta montato anche quando si guardano le
presenze, quindi un allenamento avviato continua mentre chi arriva tardi si
segna; la testata ne mostra l'intervallo, i secondi e il colore. Nella barra
c'è anche la musica, sempre nello stesso punto: il lettore di YouTube non si
sposta e non si ricarica cambiando scheda. Le liste della musica le prepara la
segreteria (`supabase/09-musica.sql`; le radio, indirizzi https, con
`supabase/39-musica-radio.sql`). Oltre a YouTube e Spotify la musica può venire
da **file del tablet** (nella memoria del browser, in ordine casuale) e da
**radio**, con un `<audio>` senza account né pubblicità (`timer/src/lib/musicaAudio.ts`,
regole in `musicaLocale.ts`), e così la voce di sistema dei tablet,
le clip della voce incisa e il catalogo degli esercizi, da **Impostazioni** ed
**Esercizi** (`supabase/13-voce-esercizi.sql`,
`timer/src/lib/impostazioniSala.ts`); in Impostazioni c'è anche lo storico dei
timer. Maurizio, i segnali, il volume, lo schermo e la musica che segue il
timer si scelgono nelle impostazioni del timer dentro il tablet, e valgono per
tutti i tablet (`supabase/10-timer-sale.sql`, `supabase/14-timer-dal-tablet.sql`):
cambiati su uno, gli altri li prendono al giro dopo. Lì non ci sono l'accesso, il salvataggio
su file e la versione, che sono di ODS Corsi: resta la fonte della musica con
Spotify.

Tre cose tengono insieme le due app nella stessa pagina:

- **Gli stili del timer stanno in un'ombra** (Shadow DOM): hanno classi con
  lo stesso nome di quelle di ODS Corsi (`.btn`, `.card`, `.row`), e le misure
  sulla finestra (`vh`, `@media`) diventano misure del riquadro (`cqh`,
  `@container`). Vuole un browser del 2022 in su (Safari 16, Chrome 105).
- **Una React sola**: `resolve.dedupe` in `vite.config.ts` e `paths` in
  `tsconfig.json` fanno usare ai file del timer le dipendenze di qui, non
  quelle di `timer/node_modules`. Il timer, compilato da solo, resta com'è.
- **I file del timer** (voce, illustrazioni, guida) si cercano in `timer/`
  (`__TIMER_RADICE__`, vedi `timer/src/lib/radice.ts`), e un aggiornamento
  dell'app aspetta la fine dell'allenamento prima di ricaricare la pagina.

### Il timer sul database

Col database, il timer usa l'accesso fatto qui — da istruttore o da tablet di
sala — e tiene sul database i timer, lo storico e le preferenze
(`supabase/08-timer.sql`; chi può fare cosa è in
[`supabase/LEGGIMI.md`](supabase/LEGGIMI.md#8-il-timer)):

- **La libreria della palestra** e **i timer di ogni istruttore**, che li
  ritrova su ogni dispositivo in cui entra. Un timer nuovo nasce fra i propri;
  l'editor lascia metterlo nella palestra o solo sul dispositivo.
- **I timer di un corso.** Nell'editor, alla voce CORSI, un timer si collega
  ai corsi. Il tasto TIMER dell'appello apre il timer con la lezione —
  `timer/?corso=…&lezione=…&nome=…` — e i timer del suo corso stanno in cima;
  sul tablet di sala la scheda TIMER fa lo stesso con la lezione in cui ci si
  segna.
- **Lo storico**: ogni allenamento, con la lezione in cui è partito e chi
  l'ha fatto partire (l'istruttore o il tablet).
- **Le preferenze** che seguono l'istruttore: Maurizio, bip e voce, volume.
  Quelle del dispositivo (la voce di sistema, lo schermo acceso) restano lì.
  Sul tablet di sala non ci sono preferenze di qualcuno: vale il timer delle
  sale scelto dalla segreteria.

Il timer riusa due file di qui: `src/lib/sessioni.ts`, per trovare la
sessione con la stessa chiave, e `src/lib/coda.ts`, la coda delle scritture
offline. Senza database, in prova o senza un accesso, il timer fa quello che
ha sempre fatto: tutto sul dispositivo.

Restano sul dispositivo, per ora, il catalogo degli esercizi e la voce incisa.

## La versione

L'app mostra la sua versione — il numero di `package.json` e il commit da cui
è compilata, per esempio `v0.1.0 · 99db9d7` — in fondo alla pagina di scelta,
nel piede del tablet di sala e nel menu della segreteria; passandoci sopra col
mouse si vede anche quando è stata compilata.

La versione sale da sola a ogni pubblicazione da `main` (`scripts/versione.mjs`,
lanciato da `pubblica.yml`): per le PR unite dall'ultimo tag `v*` alza
`version` in `package.json`, scrive cosa è cambiato in cima a
[`guida/novita.md`](guida/novita.md) (la pagina **Novità** della guida), e
crea il tag e la Release su GitHub. Lo decide il prefisso del titolo della PR:

| Titolo della PR | Sezione | Versione |
|---|---|---|
| `Nuovo: …` (o `Novità: …`) | Novità | minor, `0.1.3` → `0.2.0` |
| `Risolto: …` (o `Corretto:`, `Fix:`) | Risolto | patch, `0.1.3` → `0.1.4` |
| tutto il resto | Modificato | patch |

Il titolo, senza prefisso, è la riga che si legge nelle novità: va scritto per
chi usa l'app. Una PR che fa due cose prende il prefisso di quella più grossa.

## Le guide

Per chi usa l'app, non per chi la sviluppa: [`guida/`](guida/README.md). La
guida generale spiega come funziona a istruttori e segreteria; poi c'è una
guida per ogni area (istruttori, tablet di sala, iscrizioni, segreteria) e una
per ogni voce del menu della segreteria.

Gli stessi file si leggono anche dentro l'app, all'indirizzo `#guida` (una
pagina per file: `#guida/sala`, `#guida/segreteria/settimana`), dal tasto **?**
in testata o da **GUIDA** nel menu della segreteria, che apre la pagina della
voce aperta. Si scrivono una volta sola, in `guida/`: l'app li legge così come
sono (`src/lib/guida.ts`, `src/components/Guida.tsx`), quindi una guida nuova
compare da sé, purché usi il Markdown che il lettore conosce: titoli,
paragrafi, elenchi, tabelle, grassetto, corsivo, codice e collegamenti.

## Provarla

```
npm install
npm run dev
```

Senza configurazione parte in **modalità prova**, con l'orario vero della stagione
2026/27, degli iscritti inventati e un nastro giallo che lo dichiara. Le presenze segnate in prova restano
sul dispositivo e basta.

Perché ogni area abbia qualcosa da far vedere, al primo avvio la prova mette
anche degli esempi, contando da quel giorno (`src/lib/esempiProva.ts`): gli
appelli delle ultime cinque settimane, con qualcuno che manca, qualcuno fatto
solo dai tablet e qualche iscritto che si sta perdendo; le presenze col PIN
degli istruttori, due da confermare; una lezione annullata, un sostituto e uno
stage il sabato; quattro richieste online, una di un minore; un telefono a
ogni iscritto; una ricevuta a chi ha pagato; tre presenze segnalate nelle
lezioni di Maurizio; e qualche nucleo familiare fra
chi ha lo stesso cognome. Si aggiungono a quello che c'è senza cambiarlo, una volta per
dispositivo. Restano senza esempi la musica delle sale (servirebbero playlist
vere), lo storico dei timer e i timer degli istruttori, che sono quelli del
timer sullo stesso dispositivo.

In prova le porte sono aperte a tutti, e fra le aree si passa con le schede in
cima, per far vedere l'app intera; col database vero si entra dalla porta unica e si finisce nel proprio
indirizzo. La **segreteria** (`http://localhost:5173/segreteria/`) in prova è
aperta a tutti: i corsi, i giorni e gli
iscritti che si cambiano lì restano su questo dispositivo, e li vedono anche il
calendario, l'appello e il tablet. «Riparti dall'orario vero», in fondo al menu
della segreteria, rimette tutto com'era.

Il tablet di sala si prova dal link nel nastro giallo, o aprendo
`http://localhost:5173/sala/`. In prova la sala si sceglie da un elenco, e
l'orologio si può spostare per vedere una lezione che si apre:
`http://localhost:5173/sala/?adesso=2026-09-24T17:55` è giovedì alle sei meno
cinque, con il Judo agonisti in cui ci si segna. I PIN di prova sono 1234
(Maurizio), 2468 (Maura) e 5678 (Fabio).

Anche quando l'app è collegata al database, la prova si apre aggiungendo
`?prova` all'indirizzo: chi non ha ancora un account vede l'app com'è, e niente di quel
che tocca arriva al database, che in prova non si carica nemmeno. Resta accesa
sul dispositivo finché non si preme **ESCI DALLA PROVA** nel nastro giallo (o
«Esci» nel menu della segreteria), o si apre l'indirizzo con `?prova=no`.

## Il database

Supabase, con la sicurezza tutta nelle policy RLS. Come metterlo in piedi, come
importare corsi e iscritti da un foglio Excel e cosa decidere prima di usarlo sul
serio: [`supabase/LEGGIMI.md`](supabase/LEGGIMI.md).

Una copia cifrata del database si fa da sé ogni lunedì
(`.github/workflows/backup.yml`), e dalla segreteria quando serve: in
IMPOSTAZIONI → DATI E PRIVACY → IL BACKUP si fa partire e si scarica per metterla su Drive
(`supabase/functions/backup`). I segreti che vuole e come rimetterla a posto
sono in [`supabase/LEGGIMI.md`](supabase/LEGGIMI.md#10-il-backup).

## Le prove

| | |
|---|---|
| `npm run prova:coda` | La coda delle scritture offline, senza browser: i sei casi che contano. |
| `npm run prova:sito` | Il pannello SITO, senza browser: la pulizia del testo con una lista di attacchi noti, gli indirizzi delle pagine, lo stato fra bozza e pubblicato, il controllo di menu e footer, e le stesse regole della modalità prova. |
| `npm run prova:sito-aspetto` | L'aspetto del sito generato (A2, tatami blu e giallo): solo i colori del design e il bianco, Big Shoulders Display e Inter come file del sito con la licenza OFL, contrasto di almeno 4,5:1, focus e movimento, testata col logo intero, invito giallo e piede scuro, niente ingranaggio, angoli a 6px. |
| `npm run prova:sito-tessere` | Le pagine del sito a tessere (A2), senza browser: da `<h2>` e `<h3>` del testo a sezioni e tessere a filo senza celle vuote (da 1 a 7 tessere, una colonna sul telefono), colori a rotazione e sezioni di domande chiare, contrasto e focus, elenchi corti come tessere, citazioni a scorrimento con la tastiera e senza codice, foto con l'`alt` di chi scrive, nessuna classe della segreteria che sopravvive, titoli lunghissimi che non escono dalla pagina, pagine di legge e pagine senza `<h2>` come prima. |
| `npm run prova:sito-pezzi` | Le pagine del sito a pezzi, senza browser: pezzi validi o no (tipi, id unici, 2 o 3 colonne, foto in cima solo al primo posto, al massimo 100), il loro HTML piatto sempre ripulito, le colonne ammesse da `pulisciTesto` e lasciate intatte dal generatore, affiancate sul computer e in colonna sola sul telefono (720px). |
| `npm run prova:sito-orario` | L'orario delle pagine del sito dalle ricorrenze di CORSI, senza browser: righe raggruppate per ora e durata e ordinate lunedì-domenica, più corsi che si sommano, «Orario in arrivo» e mai orari vecchi, avviso dei corsi collegati senza orari, pagina non collegata identica a oggi, database senza `68-sito-orario.sql`, modalità prova. |
| `npm run prova:sito-collage` | La testata della home con foto e numeri, senza browser: il collage c'è solo nella home che non è di legge e solo dal testo prima del primo `<h2>`; le foto dell'introduzione (al massimo tre, la prima grande, quelle di un sito non dichiarato fuori) e un elenco di 2–6 voci con il grassetto iniziale (cifra grande, scritta piccola, voce lunga a testo piccolo) diventano tessere; colori a rotazione senza colori nuovi, `35+ anni di sport` testo normale e non titolo, `loading`, `fetchpriority` e `decoding` messi dal generatore dopo la pulizia, «Contattaci» solo con la pagina contatti e mai un prezzo che la segreteria non ha scritto; griglia a 6 colonne sul desktop (foto grande 4×3, numeri da 2 colonne, due foto in fondo) e a 2 colonne sotto i 900px, senza buchi. |
| `npm run prova:sito-home` | Le fasce della Home come nel design, senza browser: quattro foto di fila fanno una fascia alta a quattro colonne (a 2 colonne sul telefono), la firma di una citazione ha l'avatar con le iniziali, la tessera col solo titolo lo tiene in basso e grande, e una foto seguita da due o più citazioni sta a sinistra del carosello (una sotto l'altra sul telefono). Le voci dei corsi con un `<em>` finale di etichette note (Bambini, Adulti, Anziani, Agonisti) hanno le pillole d'età con l'icona. |
| `npm run prova:sito-fasce` | La coerenza fra `docs/sito/home.html` e `docs/sito/corsi.html`: per ogni corso presente in tutte e due, stesse fasce (Bambini, Adulti, Agonisti, Anziani) e stessa età. Non dice cosa significhi «Bambini». |
| `npm run prova:sito-istruttori-pagine` | Le pagine dei singoli istruttori in `docs/sito/istruttori`, senza browser: quella di Maurizio, passata da `generaSito`, ha la forma del design (in breve a 4 tessere, la sua storia a 3, il percorso a 3); nessuna pagina ha email, telefono o indirizzo di casa; c'è un file per ognuno dei 13 con nome e corsi giusti; chi non ha il testo ha «[da scrivere]» e «Stato: da scrivere». |
| `npm run prova:sito-home-nuova` | La Home rivista, senza browser: si riconosce dal pulsante verso l'iscrizione nell'introduzione (senza, il `<main>` è identico a prima, con uno snapshot), pulsanti primario e secondario, foto, numeri e motto dell'introduzione, schede dei corsi con foto o iniziale e pastiglie, quattro tessere numerate, citazioni con estratto e «Leggi tutto», due recensioni larghe e «In breve», domande sempre aperte, chiamata finale, e la testata (pulsante intero, MENU senza script) e il piede (indirizzo e metro Fermi) di ogni pagina. |
| `npm run prova:sito-corsi-nuova` | La pagina I corsi rivista, senza browser: si riconosce dal pulsante verso l'iscrizione e dai corsi tutti con link prima del primo titolo grande (senza, il `<main>` di prima); titolo da 120 px, frase, nove schede come nella Home, foto in coda scartate, chiamata finale, e il testo `docs/sito/corsi.html`. |
| `npm run prova:sito-home-aspetto` | Le misure della Home rivista a 1440, 768 e 375px lette dal CSS: titoli con `clamp()`, passo di 96px (64 sul telefono), stacchi, numeri, foto delle schede, colonne, bersagli di almeno 48px e il tasto MENU che apre `#menu` con `:target`. |
| `npm run prova:sito-scala` | Il sito sul computer ha la scala del design a 1440px, senza browser: titolo da 228px, collage largo 640px con righe da 128px, 96px sotto ogni sezione, tessere alte almeno 190px solo dal computer in su; sul telefono la testata non si allunga. |
| `npm run prova:sito-social` | Le anteprime di condivisione e `llms.txt`: meta Open Graph e Twitter su ogni pagina indicizzabile con indirizzi assoluti e testo escapato, nessuna sul 404 né sui rinvii, l'immagine 1200×630, e `llms.txt` fatto solo dalle pagine pubblicate (corsi, pagine, legge, contatti), su una riga per voce, senza date e uguale a ogni generazione. |
| `npm run prova:fila-sito` | La fila DAL SITO ALLE RICHIESTE di STATISTICHE, senza browser: visite e tocchi su Iscriviti presi da IL SITO, le richieste «dal sito» per persona (Home, corsi e pagine del sito anche col vecchio indirizzo; non il link della segreteria, l'area iscritti, un corso o una parola che sul sito non c'è), le accolte nello stato di oggi, il corso che non conta, le percentuali («meno dell'1%», «—», oltre il 100% con la frase), un guaio che toglie solo la sua metà, senza i titoli del sito le richieste a «non si sa», nessuna lettura sua. |
| `npm run prova:statistiche-sito` | IL SITO in STATISTICHE, senza rete: i giorni di Roma in UTC (anche il 25 ottobre e il 28 marzo), il periodo da chiedere a GoatCounter che comincia dal 20 ottobre 2026, i mesi senza quelli prima, le visite mese per mese senza i clic, Iscriviti/Chiama/Scrivici, le 5 pagine più lette senza la 404 e senza i clic, le 5 provenienze, «Altre» e «Diretto o non si sa»; la funzione `conti-sito` con la copia identica delle regole, il segreto, il sito `ods`, la segreteria attiva e le tre chiamate; la memoria di 10 minuti per periodo, AGGIORNA una volta al minuto, «si conta dal», le sette frasi d’errore (401 e 403 della funzione dicono di rientrare) e la modalità prova coi numeri fissi; i testi di GoatCounter tagliati a 120 caratteri, i tocchi senza giorni spartiti sui mesi come stima, fino a 3 pagine di voci; il riquadro in fondo, fuori dal CSV, senza regole di lettura sue. |
| `npm run prova:sito-statistiche` | Il contatore delle visite (GoatCounter, senza cookie), senza browser: senza `SITO_STATISTICHE` (o vuota) il sito è identico byte per byte; con un codice buono un solo script esterno, quello ufficiale, nella `<head>` di ogni pagina e della 404 (titolo «404», senza canonical), niente codice in linea, e i clic contati solo su iscrizione («iscriviti»), telefono («chiama») e WhatsApp («scrivici») col nome come titolo, mai il testo del link; rinvii, sitemap, robots e llms uguali; un codice fuori forma (virgolette, spazi, indirizzi, `../`, troppo lungo, a capo) non entra mai, `generaSito` non si ferma e lo script finisce bene con un `::warning::` che non ripete il valore; la variabile la legge solo `scripts/genera-sito.mjs` e il giro del sito la passa. |
| `npm run prova:sito-genera` | Il sito generato e lo script che lo scrive: un file per pagina, mai codice né servizi esterni (a parte il contatore delle visite, vedi `prova:sito-statistiche`), titolo e voci sempre escapati anche se arrivano dall'API, indirizzi strani scartati, sitemap, robots, rinvii e 404, le stesse pagine due volte danno gli stessi file, e lo script non cancella mai una cartella che non è sua né tocca il sito di prima se qualcosa non va. Ogni link al modulo con l'etichetta della sua pagina (`?da=home`, `?da=corso-…`, l'indirizzo), un `?da=` scritto a mano che resta con la stessa impaginazione, `eIscrizione` che ignora la query. |
| `npm run prova:sito-orari` | La pagina Orari del sito: la voce «Martedì 19:00–20:00 · corso» (fine anche oltre la mezzanotte), l'ordine da lunedì a domenica e per ora, solo corso, giorno, ora e durata (mai sala, istruttore, iscritti), nome del corso escapato, «Orari in arrivo» senza orari, «Aggiornato al» dai dati e mai da oggi, il giro del sito che si ferma se `orari_sito()` manca e lascia il sito di prima, la gemella della modalità prova e la voce di menu solo verso una pagina pubblicata. Il filtro sul database sta in `supabase/prova/orari-sito.sql`. |
| `npm run prova:sito-pubblica` | La pubblicazione del sito, senza GitHub: un repository finto e il suo remoto. Il primo giro copia i file e fa un commit, lo stesso sito due volte non ne fa un altro, quello che sparisce dalle pagine sparisce dal sito, il dominio (`CNAME`) resta, e un sito vuoto, senza la home o in una cartella sbagliata non si pubblica mai. |
| `npm run prova:segreteria` | La segreteria di prova: i cambi di un corso che arrivano al calendario, all'appello e al tablet. Unire due schede della stessa persona, e i possibili doppioni da proporre. L'«Attività» di ogni giorno scelta da un elenco: nomi, rinomina, eliminazione, NON PIÙ IN USO, giorno e lezioni, l'istruttore che cambia la sua, il database senza `41-attivita.sql`. SALVA LE DATE che toglie le lezioni fuori dalle date dei corsi, tranne quelle con l'appello o una prova: la conferma prima, col conto, e l'avviso dopo, con corso e ora di quelle rimaste. I pagamenti a mano della prova rifiutano il futuro e, in contanti, un giorno chiuso. |
| `npm run prova:segreteria-comune` | Le stesse prove su `segreteriaProva.ts` e `segreteriaSupabase.ts`: corsi e sale, persone, iscrizioni, certificato scritto a mano. Senza `PGRST_URL` solo il motore di prova; col PostgREST di `scripts/segreteria-comune/avvia.sh` (Docker) anche quello Supabase, sullo schema delle prove SQL. |
| `npm run prova:ruoli` | I ruoli del personale: le tre spunte (segreteria, amministrazione, istruttore) in tutte le combinazioni e il ruolo che ne esce, le aree, chi insegna, il nome del ruolo, un ruolo sconosciuto che non va in nessuna area, e chi può cosa (l'amministrazione solo ricevute, pagamenti, listino e contabilità). |
| `npm run prova:bilancio` | Il bilancio di un anno, senza browser: i confini dell'anno (31 dicembre e 1 gennaio), totali senza giroconti e annullati, le voci che sommano ai totali e a MOVIMENTI, la somma degli anni uguale a «Tutto», l'annullo che cambia l'anno vecchio, «Da classificare» e il risultato provvisorio oltre metà delle uscite, la differenza di cassa a parte, l'anno in corso parziale col confronto allo stesso giorno, «nessun dato», i saldi delle casse con giroconti e giorno di partenza, il possibile doppio conteggio fra storico e app, il CSV senza nomi con i negativi veri, e il PDF senza nomi. |
| `npm run prova:proiezione` | La proiezione di BILANCIO, senza browser: quanto resta da incassare dai soci a trimestre mese per mese fino a fine corsi (scaduti, rinnovi, mai pagato, senza prezzo, persone distinte, iscrizioni e corsi chiusi) e i costi fissi mensili fino ad agosto, dalle uscite dello stesso mese dell'anno prima. |
| `npm run prova:movimenti-persona` | I movimenti dello storico collegati alla persona, senza browser: il nome nella causale («Cliente … per …») in qualunque ordine, con maiuscole, accenti, spazi doppi, a capo, apostrofi, l'accento scritto come apostrofo («NICOLO'») e nome doppio; una scheda sola (sicuro), più d'una (omonimi, da decidere a mano) o nessuna; cosa si può collegare e cosa no, con le parole del database; la forma del riepilogo prima di scrivere. Nomi tutti inventati. |
| `npm run prova:pagato-prima` | Il filtro «Pagato nel vecchio programma» degli ISCRITTI, senza browser: chi ha una quota di almeno 50 € collegata a sé, in stagione, e nell'app è ancora da pagare (da segnare); sotto 50 €, solo corsi o incasso del genitore (da guardare a mano, senza casella); chi è già a posto, non attivo o con storico fuori stagione no; i non collegati si contano a parte; la frase «28/09/2026 · 50 € quota associativa»; segnare in blocco a pacchetti, con i falliti per nome; il filtro dietro «Altri filtri»; senza `71-pagato-vecchio-programma.sql` il filtro non si offre; i dati della modalità prova. |
| `npm run prova:contabilita` | La contabilità, prima parte, senza browser: gli incassi degli iscritti ricavati da ricevute e pagamenti a mano (cassa per metodo, voce di sistema, annullati che si vedono e non contano, anticipo e «pagato fino al» che non sono incassi), i movimenti a mano e il giroconto, il residuo di ogni cassa (saldo iniziale dal giorno scelto), i totali e quelli per voce senza giroconti, i filtri, il CSV con i campi neutralizzati, e gli stessi rifiuti del database per movimento, giroconto, voce e saldo. La chiusura di cassa: il previsto dei contanti (lo stesso numero del database), l'ultima chiusura e i giorni chiusi, i suoi rifiuti nell'ordine del database, la differenza in parole, l'annullo della sola ultima chiusura, l'avviso di una ricevuta annullata dopo la chiusura, e i movimenti, i giroconti, gli annulli e il saldo che un giorno chiuso rifiuta. Il riepilogo prima di registrare un movimento o un giroconto (Contabilita.tsx scrive solo dopo il sì) e la chiusura alla cieca: il previsto, il dentro e la differenza compaiono solo dopo aver contato. Cambiare la voce: quali movimenti si scelgono (non incassi, annullati, giroconti, la differenza di una chiusura), gli stessi rifiuti del database con le stesse parole, il riepilogo, i pacchetti da 500 e l'esito; e Contabilita.tsx che scrive solo dopo il sì del riepilogo. |
| `npm run prova:mcp` | Le fatture dalla chat, senza Deno e senza browser: il server MCP (`src/lib/mcp.ts`) che chiede l'accesso a chi non ha il token (401 coi metadati per l'OAuth di Claude), risponde a `initialize`, tace sulle notifiche, dice -32601 a un metodo che non c'è e offre quattro strumenti (solo `registra_movimento` scrive); solo l'amministrazione li usa. Le regole (`src/lib/movimentiDallaChat.ts`): le voci da offrire (mai disattivate, incassi degli iscritti, «Differenza di cassa»; «Da classificare» solo se la chiedi), l'importo all'italiana, i campi che mancano, gli stessi rifiuti del database su date, casse e giorni chiusi, codice fiscale e IBAN fuori dalla descrizione, il doppione che ferma finché non lo si conferma, la voce proposta dai simili e l'errore detto per chi usa l'app. Poi la segreteria dalla chat, in sola lettura (`src/lib/chatSegreteria.ts`): `tools/list` e istruzioni secondo il ruolo (contabilità, segreteria, tutte e due; spenta di base), `corsi`, `certificati`, `quote`, `iscritti`, `presenze`, `chi_manca` solo per la segreteria, adulti per nome e minori, chi è senza data di nascita e chi è venuto a provare solo contati, mai contatti, codice fiscale, data di nascita, nota del pagamento o numero di ricevuta; `presenze` al massimo per un anno, con le date che non vanno dette per chi usa l'app e l'errore del database (22023) com'è; il certificato dei minori dal giorno dei 6 anni (`seiAnni`, `serveCertificatoDal`); il database non ancora aggiornato detto per chi usa l'app, quello che non risponde a chi sei con gli strumenti di sempre; `puoCollegare`, `cosaPotra` e `frasiConsenso` del consenso. |
| `npm run prova:certificati` | I certificati medici che restano nell'app: gli stati della scheda (nessuno, valido, in scadenza, scaduto con o senza file, valido senza file, file di prima), sotto i 6 anni che non manca, un file per persona che prende il posto del vecchio con la data, i rifiuti (tipo, 10 MB, data) che non cambiano niente, il file che se ne va 30 giorni dopo la scadenza o con la persona disattivata, il file che passa a chi resta unendo due schede e dalla richiesta accolta alla scheda, il link di dieci minuti e il database non aggiornato col Supabase finto; cosa dice la scheda in ogni stato e quando SALVA è pronto, una sola regola per «in regola» (sotto i 6 anni, anche il 29 febbraio) in DA FARE, ISCRITTI, statistiche e area iscritti, la data che viaggia con l'accoglimento e il rollback che dice di avvisare chi gestisce il database. |
| `npm run prova:richieste` | Il modulo di iscrizione di prova: gli stessi rifiuti del database (sei richieste al giorno per email, la settima no), e una richiesta accolta che diventa un iscritto. L'etichetta del link e «come ci hai conosciuto» puliti o scartati come nel database, che non passano alla scheda, e i conteggi in una chiave loro, che seguono lo stato; eliminata da nuova non conta più, accolta o rifiutata sì. |
| `npm run prova:conta-iscrizione` | I due eventi del modulo d'iscrizione su GoatCounter, senza browser: senza codice (o fuori forma) niente script e niente conti; con un codice buono lo script ufficiale una volta sola, senza il conto della pagina, e un evento per nome; un contatore bloccato non rompe il modulo. |
| `npm run prova:provenienza` | Da dove arrivano le richieste, senza browser: l'etichetta `?da=` pulita come nel database (91 caratteri, codice, barre, formule, numeri, elenchi: scartati), la prima della visita e mai salvata sul telefono, `area-iscritti` dall'area iscritti senza domanda, la stessa etichetta e risposta per tutta la famiglia, COPIA LINK ISCRIZIONI con `?da=segreteria`, i nomi leggibili (anche di un corso che ha cambiato indirizzo), i conti del riquadro di STATISTICHE per persona e per corso con NON SI SA in fondo, le frasi, e il client Supabase senza `74-provenienza-richieste.sql`. |
| `npm run prova:iscrizione-passi` | L'iscrizione a passi (`#nuova`, solo in prova), senza browser: i passi, il conto e lo sconto famiglia una volta sola in qualunque ordine e fino a sei persone, chi si aggiunge alla famiglia (adulto o bambino, e chi firma), la nota che lega le richieste nominando le altre dentro i 1000 caratteri del database, e l'invio che si ferma a metà: chi è arrivato, chi no, e RIPROVA che manda solo le mancanti. |
| `npm run prova:iscrizione-pagina` | La pagina pubblica `iscrizioni/`, senza browser: le sezioni (apertura, cosa ti serve, quanto costa in breve, prova e dubbi, COMPILA LA RICHIESTA una volta in fondo), le frasi di `lib/paginaIscrizioni.ts`, le cifre del riquadro breve dal listino, da `SCONTO_FAMIGLIA` e da `PIU_CORSI`, la pagina dei prezzi a `#prezzi`, la vista scelta dall'hash e la colonna da 720px. |
| `npm run prova:comune-cap` | Il comune dal CAP nel modulo a passi, per la provincia di Torino: un comune solo si scrive da sé se il campo è vuoto (con la nota), un comune già scritto non si tocca, pochi comuni coi tasti, più di sei con la tendina, fuori provincia e CAP a metà niente. |
| `npm run prova:ricevuta` | La ricevuta di un pagamento: i conti, i rifiuti, e i PDF (con una cartella li lascia lì da guardare). |
| `npm run prova:ricevute-email` | La ricevuta per email: lo stato nello storico (mandata, non mandata, fatta prima, senza email, annullata), la domanda di FAI LA RICEVUTA e di MANDA PER EMAIL, gli avvisi (soglia di 400, posta che non risponde, file SQL mancante) mai grezzi, il testo della mail senza codici fiscali, e la modalità prova che simula senza rete. |
| `npm run prova:tariffe` | I dati e le tariffe dei tecnici: province (due lettere) e IBAN controllati e puliti, gli euro scritti a mano in centesimi («15,50», «15.5»; zero, negativi e testo no), le righe della scheda (i corsi di cui è titolare e quelli fatti da sostituto, senza doppioni e in ordine, una tariffa vecchia che non si perde), la segreteria di prova che scrive e toglie una tariffa, il MODIFICA dell'anagrafica che non cancella province e IBAN, e le colonne giuste col database. |
| `npm run prova:lettere` | La lettera d'incarico dei tecnici: gli importi a parole («quindici/50», «ventuno/00»), la stagione che parte il 1° settembre e la proposta di periodo, il saluto dal codice fiscale, cosa manca prima di farla (tariffe, periodo, qualifica, codice fiscale e residenza), il testo della bozza coi punti da 2 a 11, il PDF (con una cartella lo lascia lì da guardare), la segreteria di prova che fa, sostituisce e spunta firmata, e la funzione e la sola colonna `firmata` col database. |
| `npm run prova:carta` | La carta intestata dei documenti: `cartaIntestata` la scarica o dice di controllare la connessione (404, rete giù, HTML al posto del PDF), `stampaSuCarta` stampa sulla carta o chiede se stampare senza, `cartaSePuoi` va avanti senza dove non c'è nessuno a cui chiedere. Come escono sulla carta ricevute, compensi, bilancio, chiusura di cassa e report lo provano i loro script. |
| `npm run prova:compensi` | Il compenso del mese dei tecnici: corso per corso le ore confermate per la tariffa (90 minuti a 15 € fanno 22,50 €), i corsi senza tariffa a parte e fuori dal calcolato, lo stato di ogni tecnico (da confermare, senza tariffa, da fare, fatta, non torna) e chi ha una riga nella pagina COMPENSI, il perché obbligatorio se il compenso è cambiato a mano, il testo della ricevuta (autocertificazione e liquidazione, senza la riga del progetto, mansione della lettera già barrata, netto uguale al lordo), il PDF di una e di più ricevute (con una cartella lo lascia lì da guardare), la segreteria di prova che fa, annulla, rifà e spunta firmata, e le funzioni e la sola colonna `firmata` col database. Le lezioni senza firma: chi era previsto a una lezione tenuta in due e non ha firmato (mai se rifiutato o da confermare, se nessuno ha firmato, col sostituto, annullata, non ancora finita, di un altro mese o nei corsi dove «a lezione basta uno»), e la riga di chi ha solo quelle («solo attese»). |
| `npm run prova:compensi-pagati` | Il compenso pagato in CONTABILITÀ: la ricevuta pagata (`pagata`, anche se il conto adesso non torna), la descrizione del movimento coi mesi brevi in ordine («Compenso · Anna Gialli · set, ott 2026», «dic 2026, gen 2027»), il preso nell'anno per data di pagamento, le ricevute da pagare di un tecnico, la segreteria di prova che paga più mesi con un movimento «Compensi istruttori» dal Conto Corrente o dalla Cassa Contanti, i rifiuti (due tecnici, annullate, già pagate, domani, prima della cassa, giorno chiuso), la pagata che non si annulla, il movimento annullato che le rimette da pagare, e `paga_compensi` col database. |
| `npm run prova:compensi-extra` | La ricevuta di compenso extra (uno stage): le parole dei rifiuti (descrizione 3–200 caratteri, importo fino a 100.000 €), la riga del mese che non la scambia per la ricevuta del mese («solo-extra» per chi ha solo quella), il testo della ricevuta senza righe corso, la descrizione del movimento col testo della extra, la segreteria di prova che la fa, la cambia, la annulla e la paga con la ricevuta del mese, e `fai_ricevuta_compenso_extra` e `modifica_ricevuta_compenso_extra` col database. |
| `npm run prova:avvisi-segreteria` | Gli avvisi alla segreteria: il testo delle email (una richiesta da pagare o pagata, la famiglia in una mail sola col «fuori età, da richiamare», il pagamento Satispay dopo la richiesta e quello senza richiesta con l'email lasciata), mai note, codice fiscale, nascita o nomi di file, l'HTML e l'oggetto al riparo da quel che scrive chi si iscrive, gli indirizzi (senza il primo nessun avviso, la chiocciola senza dominio rifiutata), il tetto di 50, la stessa chiave d'invio per le richieste mandate insieme, il link a una richiesta, il certificato medico mandato (oggetto, giorno e ora, tasto alla scheda, mai file né scadenza), la copia della Edge Function, e la modalità prova senza rete. |
| `npm run prova:sollecito` | Il sollecito su WhatsApp della scheda, senza browser: il numero per `wa.me` (39 davanti se manca, +39/0039 senza raddoppiare, i prefissi esteri, il fisso), i motivi (quota da pagare, scaduta, in parte; certificato mancante, scaduto, in scadenza, compie 6 anni) e il loro ordine, il messaggio esatto per un adulto e per un minorenne al genitore, il link, mai codice fiscale, ricevute o note, nessun sollecito per chi è disattivato o in regola, e la modalità prova. |
| `npm run prova:pagamenti` | Lo storico dei pagamenti: le righe dalle ricevute (l'anticipo non è una riga) e dai pagamenti a mano, le annullate fuori dai totali, i filtri per nome (anche in ordine inverso) e per numero di ricevuta, i periodi, chi deve ancora pagare, i numeri della pagina, il CSV. Il pagamento a mano non è nel futuro e, in contanti, non va in un giorno già chiuso (carta e bonifico sì); il riepilogo che si legge prima di registrare (con dove entra in CONTABILITÀ, la stessa cassa e voce di `incassiDerivati`), e che Ricevute.tsx scrive solo dopo il sì e non se si fa la ricevuta. La ricevuta fatta da un pagamento a mano: una voce sola già pagata, la quota con le date della stagione (non pagata per sempre), una riga sola in PAGAMENTI; ricevuta non fatta, il pagamento torna nel modulo. FANNE LA RICEVUTA da un pagamento a mano: dentro la ricevuta il pagamento così com'è (stesso metodo, data e importo), lo stato nello storico («Diventato ricevuta n. …»), la domanda prima di annullare quella ricevuta, e in prova gli stessi casi del database. |
| `npm run prova:metodi-pagamento` | REGOLE → COME SI PAGA: si salvano gli spenti (vuoto = tutti accesi), un id sbagliato o doppio non entra, e un metodo spento sparisce dalle scelte ma resta quello già scritto su un pagamento. |
| `npm run prova:verbali` | VERBALI: il numero unico nell'anno, la bozza che si cambia e il firmato che no, la firma solo col PDF firmato, il PDF sostituito con data e motivo, le rettifiche, i segretari. |
| `npm run prova:listino` | Il legame fra corsi e voci del listino per id: rinomina, voci doppie, corsi senza prezzo o voci senza corso, aggancio dei listini vecchi per nome. |
| `npm run prova:satispay` | Satispay nel modulo di iscrizione, senza rete: lo stato di Satispay, quando il modulo lo offre (non attivo, corsi senza prezzo), i testi dopo l'invio (in attesa, pagato, non andato), un pagato in PAGAMENTI e CONTABILITÀ una volta sola anche dopo la ricevuta, la firma delle chiamate, `paga` in prova con l'importo della stima, e prima paghi poi mandi: il riquadro PAGA (`statoRiquadroPaga`), il pagato senza richiesta in PAGAMENTI, il ritorno da Satispay, `prepara` e `invia` col pagamento in prova, e il tasto PAGA che è un link già pronto. |
| `npm run prova:come-paga` | «Come paga» nell'iscrizione online, senza rete: i quattro modi (Satispay, carta, bonifico, contanti) nell'ordine e coi loro testi, i contanti spegnibili da IMPOSTAZIONI, la ricevuta del bonifico facoltativa (`chiedeRicevuta`, `cosaNonVaModo`, `fileObbligatori`), le frasi della pagina finale, il segno e il campo COME PAGA della segreteria, `comePaga` in `invia` e nella richiesta letta (prova e Supabase, null per le vecchie), la pagina Iscrizioni e la scelta obbligatoria nel modulo a passi. L'altra metà è `supabase/prova/come-paga.sql`. |
| `npm run prova:pagamento-carta` | La carta (PayPal con i campi carta ospitati, Apple Pay e Google Pay) nel modulo di iscrizione, senza rete e senza chiamare PayPal: quando il modulo la offre (solo dove c'è Satispay), `modoPagamento` e i rifiuti di `cosaNonVaModo`, `statoCarta` (30 minuti), `pagamentoDaMandare`, il riquadro PAGA, il pagato in PAGAMENTI, RICHIESTE, ricevuta e restituzioni con il metodo «Carta», `prepara`/`invia`/`pagaCarta` in prova, e che nessun dato della carta entra nei tipi. |
| `npm run prova:saldo-satispay` | Il saldo della quota associativa con Satispay dall'area iscritti: un saldo non è mai l'iscrizione (`satispayPerPersona`, `satispayDaUsare`), `saldoPerPersona`, la riga «QUOTA ASSOCIATIVA (saldo)» in PAGAMENTI una volta sola, `pagamentoDi` col saldo in arrivo, `puoiPagareIlSaldo` (rete, Satispay spento, minorenne, titolare, quota non in parte), i testi `esitoSaldo` e `pagaSaldoProva` in modalità prova. |
| `npm run prova:quota-satispay` | La quota associativa intera con Satispay dall'area iscritti (rinnovo o prima quota): il pagamento con `voce` «quota» conta come l'iscrizione e non come il saldo (`satispayPerPersona`, `saldoPerPersona`, `satispayDaUsare`), la riga «QUOTA ASSOCIATIVA» in PAGAMENTI, `pagamentoDi` che la dà pagata con Satispay, `puoiPagareLaQuota` (solo da pagare o scaduta; rete, Satispay spento, minorenne, titolare, già pagata, in parte, fuori app), i testi `esitoQuota` e `pagaQuotaProva` in modalità prova con gli stessi rifiuti del database. |
| `npm run prova:iscritto-supabase` | L'area degli iscritti col database vero, senza rete: dalle colonne ai tipi, i messaggi senza testo grezzo, l'email e il codice puliti, chi può entrare (l'email di nessuna scheda e quella del personale no) e la scelta fra prova e database. |
| `npm run prova:certificato-iscritto` | Il certificato mandato dall'iscritto, senza rete: resta in attesa e la scadenza non si scrive; un altro file prende il posto del primo; la segreteria in prova conferma con la data o rifiuta, e disattivando o unendo il file in attesa segue le regole del database; il tasto c'è se manca, è scaduto o scade entro un mese, non sotto i 6 anni; 5 MB, PDF o foto; messaggi senza testo grezzo; database senza il file nuovo: si va in segreteria; la guida. |
| `npm run prova:iscritti` | L'area degli iscritti: le lezioni annullate, i sostituti e le sale cambiate, le presenze, le ricevute, gli avvisi; e che di un altro non si vede niente. Il nucleo familiare: chi lo vede, la persona in più coi dati del titolare, lo sconto famiglia, e i cambi dalla scheda della segreteria. Le presenze segnalate: chi le manda, chi le vede e chi le accoglie. |
| `npm run prova:nucleo` | Il nucleo familiare dal lato della segreteria: mettere, togliere e cambiare titolare con gli stessi rifiuti e messaggi del database (titolare maggiorenne, disattivare un titolare, unire due schede, eliminare un titolare, richiesta «per il nucleo di»), il titolare che non frequenta fuori dalle quote da incassare, l'importazione che non tocca i nuclei, la scheda che non si rompe prima del file SQL. |
| `npm run prova:compleanni` | Chi compie gli anni oggi, senza browser: `compleannoOggi` col giorno e il mese di Roma (anche a cavallo della mezzanotte UTC, d'estate e d'inverno), il 29 febbraio che negli anni non bisestili si festeggia il 1° marzo, e le date mancanti o sbagliate che danno «no» senza errori. |
| `npm run prova:gare` | Le gare, senza browser: nome e date (AL non prima di DAL), l'elenco con le future prima, chi si può aggiungere (solo attivi, una volta sola, l'archiviato dopo la gara resta), il certificato all'ultimo giorno della gara (anche quello non confermato vale come non valido), nessun dato del genitore nella riga, la quota a voci con incassato e da pagare, l'incasso in CONTABILITÀ e le righe della ricevuta, chi vede cosa, la settimana del calendario, i suggerimenti di luogo e organizzatore, il link alla mappa e le gare della modalità prova. Il database è in `supabase/prova/gare.sql`. |
| `npm run prova:chiusure` | Le chiusure della palestra, senza browser: il periodo (un anno al massimo), il conto, le lezioni annullate e quelle create dopo, «togli» che rimette solo le sue, il testo della conferma e l'avviso. |
| `npm run prova:indirizzi` | Gli indirizzi della segreteria: voce, scheda iscritto, lezione, settimana e sala che si rileggono uguali; gli indirizzi sbagliati che portano a DA FARE; quelli di Supabase, della guida e delle aree che non sono della segreteria. |
| `npm run prova:banco` | Il Banco: l'aspetto scelto (solo sul computer), dove sta ogni voce della segreteria, cosa tiene fuori di sala una persona, il tabellone sale per ore di oggi, la coda "da fare al banco", gli elenchi DA PAGARE e RICEVUTE. |
| `npm run prova:cerca-persone` | «Aggiungi chi prova» cerca fra tutte le persone: anche chi è iscritto altrove o non ha mai provato, coi corsi di oggi e senza telefono; mai personale né disattivati; dalla terza lettera, massimo ventuno, tetto di cento lettere; cosa dice la pagina (poco scritto, nessuno, ce ne sono altri, già nell'appello, senza rete, ricerca non disponibile) e l'avviso di chi ha già quel nome. |
| `npm run prova:ricerca` | La ricerca universale di «Cerca iscritto» (`cercaTutto`): i gruppi nell'ordine e solo quelli con risultati; gli iscritti per nome come `trovaIscritti`, per telefono (comunque scritto) ed email, con il perché; il minore trovato dal genitore senza mai mostrarne i dati; corsi per nome, sala e giorno; richieste online con lo stato e le da accogliere prima; istruttori coi corsi; tre righe per gruppo col totale vero; testo vuoto; lettura fallita distinta da «nessun risultato»; i dati della modalità prova, senza rete. |
| `npm run prova:prove` | Le prove dell'app di prova: aggiunte dall'appello e dal tablet, ritrovate per nome (sul tablet al massimo venti, cercate scrivendo), tolte per sbaglio, e l'elenco della segreteria. |
| `npm run prova:a11y-axe` | axe-core in un Chromium vero sulle schermate principali in modalità prova (segreteria, sala, area iscritti, iscrizione, timer). Serve la build (`npm run build:tutto`) e `npx playwright install chromium`. Una violazione grave non in `scripts/a11y-note.json` (con il motivo) fa fallire; in CI è un lavoro a parte. |
| `npm run prova:timer-istruttori` | Il timer nell'app istruttori: le voci di navigazione per ruolo (CALENDARIO, TIMER, I MIEI, ORE), il timer aperto dall'appello con la lezione, lo stato dell'allenamento per la striscia (calcolato dall'orologio), la domanda prima di sostituire un allenamento in corso, l'avviso senza rete. |
| `npm run prova:istruttori-look` | L'area istruttore col look del sito: niente tasto del tema, le parole di stato dell'appello e del calendario col segno davanti (`src/lib/etichetteAppello.ts`), le regole del CSS (giallo solo su tasto principale e voce corrente, sola lettura in giallo scuro su bianco, striscia chiara) e la guida. |
| `npm run prova:informativa` | Per quanto si tengono le presenze nell'informativa: solo un numero di mesi valido dal database cambia il testo; un errore, il tempo scaduto o l'app senza database lasciano quello della pagina, che non dice un numero. |
| `npm run prova:tema` | Un solo aspetto: il meccanismo dei temi (file, tasto, scelta salvata) non c'è più, `<html>` nasce già col look del sito in app e timer, la barra del browser ha il suo fondo, nessun tema scuro o Tatami nel CSS e nel codice. |
| `npm run prova:appello-liste` | L'appello della segreteria a tre tasti: chi sta in DA SEGNARE, PRESENTI o ASSENTI (il giustificato fra gli assenti, le prove fuori), i conti che tornano sempre, il tasto con cui si apre, la riga che prende il posto dopo un tocco, TUTTI PRESENTI solo sui non segnati e l'annuncio per chi non vede lo schermo. |
| `npm run prova:appello-ordine` | L'ordine dell'appello per presenze: gli iscritti dal più presente al meno presente a quella lezione (ultime 12 svolte, non annullate, stesso corso e stesso giorno della settimana in fuso italiano, l'ora non conta), solo `presente` conta, la lezione aperta no, a parità il cognome, le prove in fondo, nessuna riga che si sposta dopo un tocco, la lezione passata riaperta con i non segnati in cima, la modalità prova e il database (finto) con la stessa uscita e, se lo storico non si legge, l'appello per cognome senza errori. |
| `npm run prova:frequenza` | Chi viene e chi si sta perdendo (`src/lib/frequenza.ts`): presenti su dovute senza i giustificati, annullate e lezioni senza appello fuori, chi ha 3 o più assenze di fila con l'ultima presenza e i corsi, lo stesso risultato di PRESENZE di prima; `GIORNI_RECENTI` (60), quanto indietro guarda `chi_manca`. |
| `npm run prova:turni` | Il doppio turno (`src/lib/turni.ts`): chi è presente a una lezione non è nell'appello delle altre dello stesso corso e giorno di Roma (un ASSENTE messo prima si ignora, un turno annullato non conta), e nei conti per persona il giorno vale una lezione sola. |
| `npm run prova:tessere` | Le tessere: il foglio del RASD in righe per `importa_tessere` (tipo tradotto, fine al 31 dicembre, `;` o `,` e BOM, le righe che non si leggono saltate col motivo e il numero di riga), lo stato per ente (manca, scaduta, in scadenza a 60 giorni esatti, il rinnovo già fatto vale, un dirigente o un tecnico non copre), le parole in IN REGOLA, l'incrocio fra iscrizioni e tessere (manca, scaduta, in scadenza a 60 giorni, non iscritto; le prove gratuite, le schede archiviate e un corso senza tessera non contano), l'import in prova (nome con accenti, righe doppie, motivi), la quinta casella di COSA MANCA e le caselle FIPE e FIJLKAM di ISCRITTI (spuntata solo da una tessera da atleta valida oggi, ferma se dal RASD, la spunta che fa la praticante «—» fino al 31 dicembre, ANNULLA che rimette la tessera tolta col suo numero) |
| `npm run prova:fogli-moduli` | I tre fogli di `public/moduli/` costruiti da codice: le autorizzazioni con i campi giusti (caselle vere, vuoti, A4, titolo e lingua, niente JavaScript) e le stesse parole di prima (`scripts/fixture-moduli`), il foglio dei costi con ogni voce di `costi.ts` (il saldo solo se è ancora aperto), i file committati uguali a quelli che si generano, font e loghi incorporati; il testo si estrae con `pdfcraft-cli` |
| `npm run prova:cosa-manca` | La striscia COSA MANCA della segreteria: cinque caselle (con TESSERE) nell'ordine giusto, lo stato di ognuna (richieste in giallo, le altre in rosso, ✓ 0 in verde), mai uno 0 o un verde quando il numero non si sa, l'ultimo numero buono con l'orario se una lettura fallisce, note e nomi per chi non vede lo schermo con singolare e plurale, dove porta ogni casella, cosa si annuncia quando un numero cambia, quando i conti si rileggono e quando la striscia si vede, anche nascosta da IMPOSTAZIONI (`leggiPreferenzaStriscia`: solo «nascosta» la toglie). |
| `npm run prova:corsi-da-pagare` | I corsi da pagare (`corsiDaPagare.ts`): le voci di corso delle ricevute (senza la QUOTA né le annullate), lo stato di ogni iscrizione in corso a un corso a pagamento (pagato, fuori dall’app, Satispay, in parte, scaduto il giorno dopo `al`, da pagare, da controllare), i corsi gratuiti e le iscrizioni finite che non contano, quanti iscritti ne hanno uno da pagare, le parole della scheda e dell’elenco; la quota (`pagamentoDi`) resta com’è. |
| `npm run prova:righe-dovute` | Le righe dovute (`righeDovute.ts`): per quota e corsi a pagamento in corso, stato, scadenza e fonte uguali a quelli di `pagamentoDi` e `statoCorsi`; ricevute non lette, genitore non iscritto e persona archiviata. |
| `npm run prova:conteggi-dovuti` | «Chi deve pagare» contato allo stesso modo in ISCRITTI, DA FARE, COSA MANCA, coda del banco e sollecito, da `righeDovute`: titolare senza corsi, genitore non iscritto e persona non attiva fuori, «da controllare» non da pagare, corsi assenti senza le ricevute. |
| `npm run prova:calendario` | Il calendario che si apre dalle date della SETTIMANA: il mese del giovedì della settimana in griglia, le sei righe da sette (compresi febbraio di 28 e 29 giorni e il mese che comincia di domenica), la settimana evidenziata a cavallo di mese e d'anno, i giorni con lezioni letti con i fusi giusti (la lezione di sabato sera resta di sabato), la settimana del cambio d'ora che ha sempre sette giorni, dove porta un giorno scelto (e la lezione aperta che si toglie), i titoli, e `giorniConLezioni` dei dati di prova uguale alle lezioni di `settimana`. |
| `npm run prova:ore` | LE MIE ORE dell'area istruttori: ognuno vede solo le sue, nel mese della lezione (non di quando è stata confermata), lezioni e ore delle confermate, le da confermare contate come in PRESENZE, le rifiutate con chi e quando, le lezioni tenute dove era previsto e nessuno si è segnato; e le decisioni della segreteria di prova che arrivano a `mieOre`. |
| `npm run prova:tablet` | Le regole del tablet di prova: finestre di tempo, recupero, annullo, PIN (col PIN, fuori dalla finestra della lezione non si segna né si aggiunge una prova), il tablet che non scavalca l'istruttore, la presenza dell'istruttore col PIN e dall'appello, le lezioni tenute da confermare. L'«Attività» della lezione sul tablet della sua sala e di nessun'altra, e la lettura del database che non perde né kanji né attività se manca una delle due. |
| `npm run prova:email-unica` | Una sola email per persona: quella di chi ha l'accesso doppia si rifiuta dicendo di chi è e di mettere l'altra come contatto, il contatto no; la forma e le 160 lettere; l'import dei fogli e il modulo online che mettono nel contatto l'indirizzo che non si può tenere; unire due schede e gli indirizzi che non si possono tenere, da dire prima; «stesso contatto di…», la ricerca, il database senza `44-email-contatto.sql`, gli esempi con un contatto in comune. |
| `npm run prova:importa-prima-nota` | L'import dello storico dei movimenti dal vecchio programma, su un testo inventato: le righe con la causale che va a capo, i salti pagina, le righe senza cassa o a zero, l'importo lordo, le voci scelte dalla causale, i totali del piede e il filtro sugli incassi dopo una data (`src/lib/importaPrimaNota.ts`). |
| `npm run prova:abbina-movimenti` | Chi ha pagato un movimento non identificato, senza browser: un punteggio che somma nome e cognome interi nel testo, nome e cognome del genitore, codice fiscale letto dalla causale (solo bancari nuovi), corso dell'importo col cognome, lo storico dei movimenti uguali già collegati e il cognome; in ordine di punteggio, a pari chi non è iscritto il giorno del movimento prima; preselezionato solo il primo «sicuro» (alto e staccato dal secondo, non «già iscritto», se non col nome e cognome interi: la regola unica di `src/lib/sicuro.ts`); al massimo otto; l'esito senza codici né genitori; la funzione assente che ricade sul nome. |
| `npm run prova:assegna-da-soli` | I bonifici che si assegnano da soli, senza browser: la regola unica di «sicuro» (`src/lib/sicuro.ts`: chi ha pagato, anche già iscritto col nome intero; un solo modo di dividere l'importo fra quel che il nucleo deve), quali bonifici collegati si assegnano e perché gli altri no (più modi, in parte, di più, pagato a mano, ricevuta già fatta, già assegnati, stagioni passate, due bonifici uguali della stessa persona), l'assegnazione dopo un collegamento, il giro che si ferma al primo guaio e «Togli questo lotto»; la finestra «Chi ha pagato e per cosa?» (la situazione del nucleo, gli importi scritti, la tipologia da quel che paga, «Solo la persona», la ricevuta già fatta, la chiave per apertura) e le schede che non contano due volte le assegnazioni. |
| `npm run prova:assegna-movimento` | Un movimento di entrata collegato a una persona che si assegna a quota e corsi, senza browser: quanto resta da assegnare (importo meno assegnazioni e ricevute attive, mai negativo), la ripartizione proposta (quote prima, poi i corsi dal più vecchio, il resto da assegnare), i rifiuti (oltre il dovuto, oltre il bonifico, importo a zero, contanti, uscita, annullato, senza persona, fuori dal nucleo), «Collegati prima» (stessa persona, stesso importo, Bonifico, entro 30 giorni, una ricevuta a un solo bonifico; un Da classificare solo se la causale nomina la persona, il genitore o la famiglia della ricevuta), parziale e saldo su quota e corsi, una sola entrata in CONTABILITÀ (nessun «Incasso iscritto» in più, BILANCIO e previsto della cassa invariati) e la modalità prova con le stesse regole (assegna, ricevuta per persona, annulla, giorno chiuso, abbina). |
| `npm run prova:quadratura` | Il Conto Corrente col saldo dell'estratto della banca, mese per mese, senza browser: il saldo dell'app, la differenza app − banca, i quattro numeri che devono tornare, le righe solo nell'app e solo in banca con la causa probabile, la stessa riga a cavallo di mese (2 giorni), i mesi senza CSV, le righe «Da classificare», «verificato» con l'impronta, mai un codice fiscale, e la modalità prova coi rifiuti del database. |
| `npm run prova:importa-banca` | «Importa dalla banca» (CONTABILITÀ → MOVIMENTI), su un CSV BancoPosta inventato: la lettura (data contabile, IBAN e codici fiscali tolti, righe scartate con il numero), la chiave che non cambia, l'anteprima senza scrivere (già importati, coperti da un movimento a mano, da decidere, avvisi Satispay e contanti, totali) e i dati per `importa_prima_nota` (`src/lib/importaBanca.ts`). |
| `npm run prova:importazioni` | La sezione IMPORTAZIONI (Satispay e banca), senza browser: i pagamenti «forse già scritti a mano» decisi a gruppi (stesso tipo, motivo, giorno e importo, candidati una volta sola, tutto o niente), i candidati senza i movimenti già presi o annullati, «Non è questo» (non in un giorno chiuso), NOME SIMILE che non sceglie mai da solo, cosa è entrato in un mese (righe e riepilogo), e i movimenti della banca coperti da uno a mano, salvati per rivederli. La metà database è `supabase/prova/importazioni.sql`. |
| `npm run prova:importa` | L'importazione delle persone da CSV: virgolette, a-capo e separatore (`;` o `,`) con BOM, le righe vuote, le colonne in ordine diverso, i corsi sconosciuti, i doppioni nello stesso foglio e quelli già in palestra (nome scambiato, archiviati), le righe buone contro quelle da sistemare col perché e il loro resoconto, i ruoli delle colonne del modulo Google, le date, i codici fiscali, nome e cognome da una casella sola. |
| `npm run prova:colleghi` | Il collega segnato dall'appello: chi fa l'appello vede gli istruttori della lezione e segna presente l'altro previsto (confermata, «segnata da …»), mai se stesso, chi non è previsto, su una lezione annullata o dove non insegna, né dalla segreteria; col PIN o rifiutata non cambia niente; si toglie solo quella segnata da sé e non ancora guardata dalla segreteria. La segreteria che segna un previsto su una lezione già coperta. La riga di PRESENZE ISTRUTTORI, LE MIE ORE, e la coda senza rete (un «già segnato» non è una presenza rifiutata). Lo stesso nel database: `supabase/prova/istruttore-collega.sql`. «Non c'era»: la segreteria segna un previsto senza firma come rifiutato (una volta sola, mai fuori dai previsti né su una annullata), e «a lezione basta uno» salvato col corso e letto nelle presenze: `supabase/prova/manca-la-firma.sql`. |
| `npm run prova:vestiario` | Gli ordini di vestiario: il catalogo (capi, taglie, prezzo, nota) e i capi doppi o senza prezzo, aperti fino alla data compresa e chiusi senza data o senza capi, i rifiuti di un ordine (capo o taglia fuori catalogo, zero righe, quantità 0 o oltre 10, senza telefono), il totale fatto dal catalogo e che non cambia col prezzo, proroga e raccolta nuova, un ordine per famiglia, saldato, annullato e spostato, le righe corrette dalla segreteria e l'ordine dal banco, l'elenco per il fornitore e per persona in CSV, i numeri della raccolta, il riepilogo per il genitore. |
| `npm run prova:testi` | I testi di tasti, tag e conferme delle schermate della segreteria elencate nello script: nessuna parola tutta maiuscola (salvo sigle come CSV e PDF); etichette di colonna e titoli restano maiuscoli. |
| `npm run prova:etichette-lezione` | I tag di una lezione nella settimana, senza browser: Annullata, Senza appello, Appello fatto, Manca l'istruttore, Sostituto, Cambiata a mano, Straordinaria, e il loro ordine. |
| `supabase/prova/nucleo.sql` | Il nucleo familiare nel database: al massimo un titolare, che non ha titolare (anche con scrittura diretta), maggiorenne se ha la data di nascita; mettere, togliere e cambiare titolare con gli stessi messaggi della modalità prova; disattivare un titolare con gente nel nucleo; unire due schede; eliminare un titolare; la richiesta online «per il nucleo di»; scrive solo la segreteria e istruttore, tablet e chi non ha accesso non leggono il nucleo. |
| `supabase/prova/genitore-non-iscritto.sql` | Il genitore non iscritto nel database: lo aggiunge solo la segreteria dal figlio, col codice fiscale (senza, o se è già di un'altra persona, non crea niente), titolare del nucleo e fuori dagli iscritti; le regole del nucleo prima di creare la scheda; iscritto a un corso perde il segno e resta titolare; istruttore, iscritto e `anon` non la chiamano. |
| `supabase/prova/gare.sql` | Le gare nel database: nome, date e voci che tornano, un atleta una volta sola, la gara passata che non si cancella ma si annulla, l'incasso una volta sola con le voci di quel momento e in CONTABILITÀ con la voce «Gare», l'istruttore che legge solo le gare che accompagna o dei suoi atleti, l'iscritto solo la riga sua e dei figli, `anon` fuori, l'unione di due schede che tiene il pagamento. |
| `supabase/prova/certificato-dopo.sql` | Il certificato portato dopo nel database: i giorni (1–120, 30) che `anon` legge solo da `iscrizioni_regole()`, la scelta del modulo scritta da `invia_iscrizione`, il termine scritto all'accoglimento (solo da 6 anni, solo senza un certificato valido, 45 giorni solo per le accolte dopo), il termine che conferma, `salva_certificato` o una data valida azzerano e il rifiuto no, il termine calcolato dal rinnovo e dal 6° compleanno da iscritto (il 29 febbraio il 1 marzo), la proroga solo della segreteria da oggi a 120 giorni con la traccia (istruttore, iscritto, tablet e `anon` fuori), `iscritto_scheda` col termine, e al tablet solo chi l'ha passato (PIN giusto). Dopo `tablet.sql`. L'altra metà è `npm run prova:certificato-dopo`. |
| `supabase/prova/come-paga.sql` | «Come paga» nel database: `richieste_iscrizione.come_paga` accetta solo bonifico, contanti o null, `invia_iscrizione` salva la scelta mandata da `anon` e rifiuta le altre, `anon` non legge né cambia le richieste, la segreteria legge `come_paga` ma non la cambia, solo lei sa con `richieste_con_ricevuta` chi ha caricato la ricevuta, e accogliere una richiesta coi contanti non crea nessun pagamento pagato. Dopo `tablet.sql`. L'altra metà è `npm run prova:come-paga`. |
| `supabase/prova/certificato-link.sql` | Il certificato dal link, senza password, nel database: `link_certificato` che nessun ruolo tocca, il link che si riusa fino a 120 giorni o alla chiusura, `link_certificato_apri` e `link_manda_certificato` solo per `service_role` (tipo normale o agonistico, file in attesa con la data dichiarata, rifiuti), la chiusura a data valida e non al rifiuto, i solleciti col link e il loro storico. |
| `npm run prova:certificato-link` | Il certificato dal link, senza browser: il codice del link, cosa non va in una scadenza (coi bordi), i testi e gli esiti della pagina, la riga dello storico dei solleciti e il link nel messaggio WhatsApp. |
| `supabase/prova/solleciti-certificato.sql` | I solleciti del certificato per email nel database: i check di `impostazioni` (momenti, oggetto, testo) e i default, `solleciti_certificato_dovuti()` solo per `service_role` (spenti, giorno esatto, nucleo, chi non riceve, senza email = `a_mano` e `solleciti_a_mano()`), `avvisi_da_mandare()` con `cc` sull'ultimo momento e il tetto di 100, `avviso_mandato` che scrive in `solleciti`, il sollecito che si chiude `vuoto`, `sospendi_solleciti` e i permessi. |
| `npm run prova:solleciti-certificato` | I solleciti del certificato per email, senza browser: i momenti, l'oggetto e il testo (coi bordi 6/7 e 60/61, 200, 4000), `rigaMomento`, `prossimoSollecito` (oggi stesso sì, ieri no), la riga della scheda, `nomiInsieme` e il testo della mail (segnaposto, un tasto per persona, il testo escapato, mai il cognome). Date scritte per esteso: stesso esito con `TZ=UTC` e `TZ=Europe/Rome`. |
| `npm run prova:edge-certificato` | La Edge Function `certificato` con Deno e client finti: la firma del link, il database mai chiamato per un link storto, i limiti del file, 10 richieste al minuto, il file tolto se il database dice di no, il codice per la segreteria, niente di personale nei log. |
| `supabase/prova/limite-frequenza.sql` | Il limite di frequenza dei pagamenti pubblici nel database: tre passano e la quarta no, si riconta dopo la finestra, chiavi e ambiti indipendenti, solo `service_role` lo chiama, RLS senza policy, le righe scadute spariscono, i parametri storti passano, il file si rilancia. |
| `npm run prova:edge-limite` | Le Edge Function `satispay` e `paypal` e il limite di frequenza: 429 senza toccare database né provider su prepara, paga e cattura; lo stato del database senza chiedere al provider su stato e stato_pagamento; la callback sempre 200; il limite che non risponde non blocca; l'IP mai in chiaro, né nelle chiavi né nei log. |
| `supabase/prova/chiusure.sql` | Le chiusure nel database: il periodo, il conto che non cambia niente, le lezioni annullate e quelle create dopo, «togli» che rimette solo le sue, e chi non è segreteria fuori. |
| `supabase/prova/iscritto.sql` | L'area degli iscritti nel database: le funzioni `iscritto_*` danno solo le righe di chi chiama e, al titolare, quelle del suo nucleo (un membro vede solo sé, nessuno vede un estraneo, `anon` non chiama niente); mai il file del certificato né le note della segreteria; un iscritto con l'account non legge né scrive le tabelle del personale; il primo accesso lega l'iscritto con l'email confermata, e una famiglia sul titolare, ma non due estranei con lo stesso indirizzo; le presenze segnalate con le regole e i messaggi di `segnalate.ts`; il rilancio del file. |
| `supabase/prova/certificato-iscritto.sql` | Il certificato mandato dall'iscritto: va in una cartella «in attesa» e non scrive mai la scadenza; ne resta uno solo; non lo riapre né ne vede il nome nemmeno chi l'ha mandato; lo manda chi ha l'accesso o il titolare per un minore senza accesso, non un estraneo né il titolare per un adulto con l'accesso suo; la segreteria conferma con la data (il vecchio file sparisce) o rifiuta; il giorno dopo la pulizia lo lascia, disattivando o cancellando la persona sparisce, unendo due schede passa a quella che resta. |
| `supabase/prova/email-unica.sql` | Una sola email per persona: resta di una persona sola per chi ha l'accesso, non per gli iscritti, stessa forma dell'email e al massimo 160 lettere, e il primo accesso lega per email e mai per contatto (anche se è quello di un istruttore o di un iscritto). Chi lo legge sta in `rls.sql`, il modulo in `iscrizioni.sql`, l'unione in `unisci-doppioni.sql`. |
| `supabase/prova/ricevute-email.sql` | La ricevuta per email: l'indirizzo è l'email della persona della ricevuta e lo legge solo la funzione del server; una riga per tentativo, mandata o non partita; la segreteria legge tutto, l'amministrazione solo data ed esito, istruttore, tablet, iscritto e chi non ha accesso niente; le 400 mandate al giorno di Roma; le annullate non si mandano. |
| `supabase/prova/accessi-piu-stretti.sql` | Gli accessi più stretti: calendario e impostazioni le legge solo il personale, l'amministrazione e il tablet (iscritto, account senza persona e `anon` no); `allunga_calendario` non è per l'iscritto; le funzioni da segreteria o da job non si aprono a chi ha l'uid nullo se non è il sistema. |
| `supabase/prova/update-con-where.sql` | Nessuna funzione di `public` fa un UPDATE o un DELETE senza WHERE: su Supabase `safeupdate` lo rifiuta (21000) anche dentro una funzione security definer, e il Postgres delle prove non lo sa. L'`insert … on conflict … do update` non conta. |
| `supabase/prova/calendario.sql` | La generazione delle lezioni, il cambio dell'ora legale, la rigenerazione che non duplica. |
| `supabase/prova/calendario-da-se.sql` | Il calendario che si allunga da sé: anche per un istruttore, solo quando serve, fin dove dicono le regole. |
| `supabase/prova/calendario-pronto-fino.sql` | Fin dove è pronto il calendario: contano le lezioni dell'orario, e una straordinaria lontana non ferma le altre. |
| `supabase/prova/date-corsi.sql` | SALVA LE DATE: solo la segreteria; toglie le lezioni da ricorrenza di domani in poi fuori dalle date, tranne quelle con l'appello o una prova (annullate, sostituti e presenze degli istruttori se ne vanno con loro), e dice quante ne ha tolte e quante restano, con corso e ora delle prime tre; contare prima, per la conferma, non cambia niente; straordinarie, oggi e passato intatti; date sbagliate o infinite non tolgono niente. |
| `supabase/prova/corso-archiviato-il.sql` | Archiviare un corso gli dà il giorno di oggi (a Roma), che poi non si sposta né si scrive a mano; rimesso in calendario non ne ha; i corsi già archiviati prendono il giorno della loro ultima lezione. |
| `supabase/prova/disattiva-chiude-iscrizioni.sql` | Disattivare una scheda chiude oggi le sue iscrizioni aperte (una futura al suo primo giorno, una già chiusa resta com'è), senza toccare quelle degli altri; riattivarla non le riapre, e accogliere poi una sua richiesta riapre solo i corsi chiesti. |
| `supabase/prova/attivita.sql` | L'«Attività» dei giorni e delle lezioni: il nome valido e unico, l'elenco che parte vuoto, chi lo scrive e chi lo legge, l'istruttore che sceglie solo per le sue lezioni, le lezioni future che seguono il giorno tranne quelle con l'appello, una prova o cambiate a mano, le nuove che nascono con quella del giorno, l'attività che non si elimina finché è usata, il tablet che legge solo la sua sala. |
| `supabase/prova/categorie-esercizi.sql` | Una sola categorizzazione degli esercizi: l'elenco delle discipline si completa con A corpo libero, Attrezzi, Core, Cardio, Mobilità (senza duplicare né rimettere quelle tolte), e il catalogo perde la `categoria` (vince la disciplina, se no la categoria diventa la voce; «tutte» e gli esercizi senza voce restano). Si può rilanciare; la segreteria lo scrive, gli altri lo leggono. |
| `supabase/prova/rls.sql` | Gli accessi dal punto di vista di un iscritto, di un istruttore, della segreteria e di chi non ha fatto l'accesso. |
| `supabase/prova/cambia-voce.sql` | Cambiare la voce dei movimenti: solo l'amministrazione, un lotto tutto o niente (al massimo 500), i rifiuti (annullati, giroconti, differenza di una chiusura, voce spenta o dell'altro tipo), la voce che cambia anche in un giorno chiuso senza muovere la chiusura, la traccia di chi e quando, l'import rilanciato che non la disfa. |
| `supabase/prova/movimenti-stampati.sql` | «Stampato» in MOVIMENTI nel database (`169-movimenti-stampati.sql`): `segna_stampati` segna e toglie la spunta con chi (la sua scheda) e quando (mai scelti da chi chiama), un'impronta nuova sovrascrive, dice quante righe ha cambiato, rifiuta un movimento annullato (tutto o niente), righe o impronte vuote e più di 500 righe; la tabella la legge solo l'amministrazione (anche con la segreteria), nessuno scrive dritto, anon non esegue nemmeno la funzione; il rilancio non cambia niente. |
| `supabase/prova/tessere-rasd-sostituisce.sql` | L'import del RASD nel database (`170-tessere-rasd-sostituisce.sql`): la riga del RASD prende il posto della tessera scritta a mano con la stessa persona, ente, tipo e «valido dal» (numero vero, origine `rasd`, chi ha importato), una del RASD con la stessa chiave resta «già presente», il foglio rifatto non duplica; importa solo la segreteria (istruttore, iscritto, tablet, anon no) |
| `supabase/prova/movimenti-persona.sql` | Collegare lo storico alla persona: solo l'amministrazione collega, scollega e legge la traccia (lo storico di una scheda lo vede la segreteria, non istruttori, tablet, iscritti), il blocco dei sicuri e il rilancio, l'apostrofo che vale accento («NICOLO'» = «Nicolò»), gli omonimi a mano, un lotto tutto o niente, TOGLI QUESTO LOTTO, i rifiuti, il giorno chiuso, scheda unita o eliminata, e saldi, bilancio, previsto e chiusure identici prima e dopo. |
| `supabase/prova/quote-persona.sql` | Quote e corsi scritti a mano con la persona: `registra_movimento` la vuole su «Quota associativa» e «Corsi e altri pagamenti» e la ignora sulle altre voci, la traccia del collegamento, il blocco dei sicuri che guarda solo lo storico, `cambia_voce_movimenti` (una riga alla volta con la persona, rifiuti, storico in blocco), `storico_persona` con `a_mano`, e chi può farlo. |
| `supabase/prova/pagato-vecchio-programma.sql` | La lettura `incassi_vecchio_programma()`: solo la segreteria (amministrazione senza segreteria, istruttori, tablet, iscritti e anon no); gli incassi dello storico in stagione (1 settembre – 31 luglio, confini compresi), collegati o no; fuori la stagione scorsa, gli annullati, le uscite, i movimenti a mano e le altre voci; sola lettura. |
| `supabase/prova/solleciti.sql` | I solleciti su WhatsApp: `segna_sollecito` e `ultimo_sollecito` solo per la segreteria (amministrazione senza segreteria, istruttori, tablet, iscritti e anon no); la tabella `solleciti` chiusa a tutti; chi ha premuto lo scrive il server; l'ultimo col nome; scheda disattivata o inesistente rifiutata; il sollecito resta se la scheda di chi l'ha segnato se ne va; `ultimi_solleciti()` (una riga per persona, l'ultima) e `togli_sollecito` (solo il proprio, entro 15 minuti), sempre solo per la segreteria. |
| `supabase/prova/importa-prima-nota.sql` | L'import dello storico dei movimenti: solo l'amministrazione, idempotenza per chiave, voci, rifiuti con il numero della riga, un pacchetto o entra tutto o niente, giorni chiusi, rilancio del file. |
| `supabase/prova/abbina-movimenti.sql` | Chi ha pagato un movimento non identificato: `abbina_pagatori_movimento` (il punteggio di nome, genitore, codice fiscale letto, corso dell'importo, storico e cognome; a pari i non iscritti prima; solo id, nome, cognome, `come`, `gia_iscritto` e `sicuro`, mai il punteggio) e `abbina_testo_banca` (solo `movimento_id` e `come`), il codice fiscale che si cancella a movimento classificato e collegato, mai letto dall'amministrazione, solo staff e amministrazione, stesso tetto di `cerca_pagatori`. |
| `supabase/prova/assegna-movimento.sql` | Un movimento collegato assegnato a quota e corsi: `assegna_movimento` (solo amministrazione, tutto o niente, nucleo, somma entro quel che resta, anche in giorno chiuso), `emetti_ricevuta_da_movimento` (una ricevuta per persona, pagamenti così come sono, stessa chiave stessa ricevuta), `annulla_ricevuta` che non rimette attive le righe del movimento, `annulla_movimento` («Annulla prima la ricevuta n. N/AAAA»), `abbina_ricevuta_movimento` (30 giorni, stessa persona e importo, Bonifico; un Da classificare solo se la causale nomina la famiglia della ricevuta), i previsti delle casse invariati; segreteria e istruttore 42501, anon niente. |
| `supabase/prova/quadratura-banca.sql` | Il saldo dell'estratto della banca: i quattro numeri che tornano fra loro, un mese una volta sola, la verifica con la sua impronta, e solo l'amministrazione che legge e scrive; la verifica solo di un mese che torna, e il mese dopo che torna da verificare (`131`); il Conto Corrente contato come CONTABILITÀ, con i pagamenti di ricevute e pagamenti a mano e il bonifico assegnato una volta sola (`165`). |
| `supabase/prova/124-dominio-sale.sql` | Gli account dei tablet su `@sale.officinedellosport.it`: solo chi è un tablet cambia email, il resto resta, e rilanciato non cambia più niente |
| `supabase/prova/importa-banca.sql` | «Importa dalla banca»: i movimenti con la chiave `banca:…` e il rilancio senza doppioni, `annulla_importazione_banca` solo per l'amministrazione, annulla solo i movimenti della banca di quel lotto (non quelli a mano, dello storico, di un altro lotto o già annullati), un movimento annullato non rientra. |
| `supabase/prova/movimenti-dalla-chat.sql` | Le fatture dalla chat: `registra_movimento_dalla_chat` e `movimenti_simili` solo per l'amministrazione (segreteria semplice, istruttore, tablet, iscritto e `anon` no, nessuna scrittura); la stessa chiave due volte scrive un movimento solo, segnato dalla chat e di chi ha il token; le regole di `registra_movimento` (importo, data, inizio della cassa, giorno chiuso) e niente incassi degli iscritti; i simili al più cinque, a mano e non annullati, mai persone, voci di sistema o chi li ha scritti. |
| `supabase/prova/75-chat-segreteria.sql` | La segreteria dalla chat: `chat_iscritti`, `chat_registro`, `chat_prove` solo per la segreteria (istruttore, sola amministrazione, iscritto, accesso senza scheda, tablet di sala: «Questa parte è per la segreteria»; `anon` niente), security definer e stable con `search_path = public, extensions`, `chat_eta` stable, colonne fisse; nome e cognome solo degli adulti, mai la data di nascita: solo il giorno dei 6 anni dei minori che non li hanno compiuti (il 29 febbraio dal 1° marzo), la chiave di un minore che cambia col «sale» di ogni domanda e resta la stessa fra le pagine, e niente senza sale; la data dalla fonte più recente (scheda o richiesta accolta, a parità la scheda); 18 anni oggi e il 29 febbraio; disattivati fuori; le quote senza ricevuta né nota, in ordine; il registro per giorni di Roma, mai dopo adesso, al massimo un anno, con la lezione senza iscritti e lo staff iscritto a un corso; le prove solo contate. |
| `supabase/prova/108-compleanni.sql` | Chi compie gli anni oggi (`compleanni_sala`, `compleanni_lezione`): solo `persona_id`, mai data né età; compie oggi sì, ieri e domani no, il 29 febbraio il giorno giusto, la fonte più recente fra scheda e richiesta accolta, fuori chi non è attivo, non è iscritto al corso o ha l'iscrizione scaduta; il tablet solo con la postazione accesa (di default spenta) e nella finestra di `elenco_sala`; l'istruttore solo per le sue lezioni (anche da sostituto), la segreteria per tutte; iscritto e anon negati. |
| `supabase/prova/109-privilegi-e-certificati.sql` | Niente TRUNCATE, TRIGGER né REFERENCES ad `anon` e `authenticated`, su nessuna tabella e nemmeno su quelle nuove (select, insert, update e delete restano); un iscritto non svuota una tabella; al più 3 file `attesa-N` per persona in `certificati`, anche da superutente come scrive Storage, la cartella di un altro resta chiusa e il certificato vero non è contato. |
| `supabase/prova/110-tetto-certificato-messaggio.sql` | Il quarto file `attesa-N` è negato con il codice 54000 e il testo «aspetta che la segreteria li guardi»; chi non è titolare della cartella riceve l'errore della policy, uguale per una cartella piena e una vuota. |
| `supabase/prova/111-iscrizione-troppo-grande.sql` | Una richiesta d'iscrizione da 5 MB (in una chiave sconosciuta o in una nota) si rifiuta subito, da `anon`, con un testo per chi usa il modulo, prima dei controlli sul resto |
| `supabase/prova/chiusura-cassa.sql` | La chiusura di cassa: il previsto dei contanti (saldo, movimenti, ricevute e pagamenti a mano in contanti; non POS, anticipo, annullati) lo stesso numero dell'app; i rifiuti nell'ordine, la differenza che si scrive da sola come movimento («Differenza di cassa») e nasce insieme alla chiusura o per niente; i giorni chiusi che non accettano né annulli né saldo; si annulla solo l'ultima e si può richiudere; solo l'amministrazione; si rilancia. |
| `supabase/prova/amministrazione.sql` | Il ruolo amministrazione: `e_staff()` ed `e_amministrazione()` mai nulle, ricevute e pagamenti per amministrazione e segreteria (e a nessun altro), listino come la segreteria, niente su persone, schede, corsi, iscrizioni, lezioni e tablet, niente statistiche, PIN e cambio ruoli solo alla segreteria, presenze solo se insegna anche, i vincoli dei ruoli doppi. |
| `supabase/prova/segreteria.sql` | Le lezioni che seguono i cambi dei corsi, i giorni tolti, gli archiviati, il primo accesso. |
| `supabase/prova/provenienza-richieste.sql` | Da dove arrivano le richieste (`74-provenienza-richieste.sql`): l'etichetta del link e «come ci hai conosciuto» puliti o scartati senza fermare la richiesta, il vincolo per chi scrive a mano, solo la segreteria le legge, i conteggi senza dati personali scritti solo dal trigger, per persona e per stato; eliminata da nuova (lo spam) non conta più, accolta o rifiutata sì; e il file che si rilancia. |
| `supabase/prova/accogli-senza-presa-account.sql` | Accogliere una richiesta non dà la scheda di un iscritto a chi ne scrive il nome: senza la stessa email o lo stesso telefono nasce una scheda nuova, l'email di chi scrive non finisce su quella vecchia e il suo account non la vede. Con un contatto uguale o la scheda scelta dalla segreteria, la scheda è quella e prende i contatti che mancano. |
| `supabase/prova/iscrizioni.sql` | Il modulo di iscrizione: cosa può fare chi non ha un accesso, i file, chi accoglie le richieste e come ritrova chi c'era già, e sei richieste al giorno dalla stessa email (la settima no). Il certificato non si stampa: accolta la richiesta passa alla scheda, e uno sbagliato si toglie prima. |
| `supabase/prova/vestiario.sql` | Gli ordini di vestiario: il catalogo lo salva solo la segreteria e lo legge chi non ha un accesso da `vestiario()`; chi non ha un accesso manda un ordine solo da `invia_ordine_vestiario()`, rifiutato a raccolta chiusa, fuori catalogo, senza righe, con quantità sbagliate o senza telefono; il totale dal catalogo; proroga e raccolta nuova; gli ordini li vede e li cambia solo la segreteria (e il ruolo doppio), che corregge le righe e scrive dal banco anche a raccolta chiusa; tipi, foto e tabelle delle taglie solo come nomi di file, e il contenitore «vestiario» lo riempie e lo svuota solo la segreteria, senza che chi non ha un accesso ne elenchi i file. |
| `supabase/prova/vestiario-dal-bonifico.sql` | L'ordine del vestiario saldato dal bonifico (157): `ordini_vestiario_da_saldare()` la leggono segreteria e amministrazione, non istruttore, iscritto e `anon`, senza email; `assegna_movimento` con `ordine` salda l'ordine con bonifico solo se la riga lo copre tutto, in parte lo lascia com'è ma conta quel che gli è già assegnato (due bonifici in parte non lo superano, il secondo lo salda), lo stesso ordine scritto in due modi conta una volta, rifiuta oltre quel che manca e un ordine saldato, annullato o che non c'è; la stessa chiave ripetuta non scrive di nuovo; annullato il bonifico, l'ordine torna da saldare. |
| `supabase/prova/timer.sql` | Il timer: la libreria della palestra, i timer personali e dei corsi, il tablet che li apre e non li scrive, lo storico, le preferenze. |
| `supabase/prova/certificati.sql` | Certificati medici, documento e pagamenti: li vede e li cambia solo la segreteria. Il file del certificato sta in un contenitore privato (foto e PDF, 10 MB) che apre solo lei: istruttori, iscritti, tablet e chi non ha un accesso non lo leggono né ne vedono la presenza; un file nuovo prende il posto del vecchio con la data in un passaggio solo, si cancella da sé 30 giorni dopo la scadenza e con la persona disattivata. |
| `supabase/prova/ricevute.sql` | Le ricevute: le fa e le annulla solo la segreteria, il numero va avanti da sé e riparte ogni anno (a mano solo in un anno senza ricevute, da 1 a 999999), la data non va nel futuro né prima del 2000 (neanche quella di un pagamento), i conti li fa il server, e una ricevuta fatta non si cambia. |
| `supabase/prova/pagamenti-diretti.sql` | I pagamenti a mano: li registra e li annulla solo la segreteria (persona che esiste, data, importo intero positivo, metodo, voce e nota nei limiti), uno annullato resta e non si annulla due volte, non si cambiano né si cancellano nemmeno a mano; istruttore, iscritto e chi non ha accesso non li vedono né li toccano; disattivare la persona non li tocca e unendo due schede passano a chi resta. Non nel futuro (oggi a Roma sì, il passato senza soglie nuove, anche scritto a mano) e, in contanti, non in un giorno già chiuso dalla cassa (carta e bonifico sì). |
| `supabase/prova/pagamento-una-volta.sql` | Un pagamento a mano registrato una volta sola (`88-pagamento-una-volta.sql`): con la chiave di una ricevuta non annullata della stessa persona si rifiuta, con una annullata, sconosciuta o di un altro si registra, una chiave rotta si rifiuta; Satispay a mano si rifiuta finché dal modulo c'è un Satispay arrivato e non in una ricevuta valida (la somma nel testo), contanti e carta no; l'istruttore resta fuori, l'amministrazione ha le stesse regole, i rifiuti non scrivono niente |
| `supabase/prova/pagamento-diventa-ricevuta.sql` | Il pagamento a mano diventa ricevuta (`89-pagamento-diventa-ricevuta.sql`): `emetti_ricevuta_da_pagamento` fa la ricevuta e annulla il pagamento legandolo a lei, o niente; nella ricevuta il pagamento così com'è (stesso metodo, data e importo, altri pagamenti si aggiungono), già annullato, di un altro o sparito si rifiuta; la chiave del modulo ripetuta dà la stessa ricevuta; istruttore, iscritto e anon fuori prima di tutto, l'amministrazione come la segreteria; annullando la ricevuta il pagamento torna SENZA RICEVUTA e se ne rifà un'altra; il previsto della Cassa Contanti non cambia |
| `supabase/prova/ricevuta-cassa-chiusa.sql` | I contanti di un giorno di cassa chiusa non entrano dalla ricevuta (`92-ricevuta-cassa-chiusa.sql`): `emetti_ricevuta` rifiuta i contanti (anche «CONTANTI », anche senza data nella ricevuta di quel giorno) fino all'ultima chiusura non annullata, senza prendere un numero; carta, POS, bonifico, importo 0 e anticipo passano; la chiave del modulo già usata dà la ricevuta già fatta; `emetti_ricevuta_satispay` rifiuta allo stesso modo e il Satispay resta senza ricevuta; FANNE LA RICEVUTA lascia passare solo i contanti del pagamento a mano, e il previsto non cambia; una chiusura annullata non chiude più; `cassa_contanti_chiusa_fino()` dà la data a segreteria e amministrazione (che le chiusure non le legge), istruttore, iscritto, tablet e anon fuori |
| `supabase/prova/satispay-scarico.sql` | Lo scarico dei pagamenti Satispay del negozio (`97-satispay-scarico.sql`): un pagamento entra una volta sola; quelli del modulo restano fuori; uno uguale scritto a mano prende il segno, due uguali o un giorno chiuso diventano «da decidere»; i rimborsi sono uscite; prima del 2026-10-01 si scrive nel Conto Corrente; l'anteprima non cambia niente; le decisioni dell'amministrazione; segreteria, istruttore, iscritto, tablet e anon fuori, le funzioni del servizio solo a `service_role` |
| `supabase/prova/importazioni.sql` | La sezione IMPORTAZIONI (`114-importazioni.sql`): un gruppo di pagamenti Satispay deciso in un colpo, tutto o niente; un movimento a mano preso una volta sola; «Non è questo» rifiutato in un giorno chiuso; il collegamento tolto; i movimenti della banca coperti da uno a mano salvati e riletti; chi non è dell'amministrazione non fa niente. |
| `supabase/prova/116-satispay-separato.sql` | Satispay separato dal Conto Corrente (`116-satispay-separato.sql`): la cassa Satispay parte dal 1° gennaio 2025, lo scarico non propone più i movimenti a mano del Conto Corrente, e i pagamenti collegati al Conto Corrente tornano da valutare mentre gli scritti restano dove sono. |
| `supabase/prova/tessere.sql` | Le tessere: le legge e le scrive solo la segreteria (istruttore, iscritto, tablet e `anon` no, anche i permessi sulle funzioni); `importa_tessere` aggancia per codice fiscale E stesso nome (l'accento, l'ente in minuscolo), non crea persone, non fa doppioni (neanche dentro lo stesso foglio), dice i motivi (`nessuna_scheda`, `nome_diverso`, `riga_non_valida`) e con `solo_prova` non scrive; l'unione di due schede con la stessa tessera (senza il trigger `tessere_unione` cade con 23505); la mappa dei corsi si scrive una volta sola |
| `supabase/prova/tablet-conto-prove.sql` | Sul tablet quanti dei presenti sono venuti a provare, cioè non iscritti quel giorno (chi ha provato e poi si è iscritto è un iscritto), solo per il tablet: «10 su 10 · +1 PROVA», non «11 su 10». |
| `supabase/prova/pagato-in-segreteria.sql` | Quel che la segreteria ha già (bonifico assegnato, pagamento a mano) visto dall'iscritto: niente quota né corso da ripagare online, il saldo che lo toglie, la quota numero 0 nella scheda; righe annullate e stagioni passate fuori. |
| `supabase/prova/corso-gia-pagato.sql` | «Questo corso è già pagato» nel database come in segreteria: voci con l'etichetta del listino o senza accenti, che partono domani o senza date, «fuori dall'app» senza data fino a fine stagione, «in parte» che non ferma il corso, «va bene senza prezzo». |
| `supabase/prova/piu-corsi.sql` | «Annuale più corsi» paga ogni annuale anche per l'area iscritti e Satispay, con lo sconto famiglia in coda o senza, ma non un corso col solo trimestre; Judo agonisti paga ogni corso. |
| `supabase/prova/doppio-turno.sql` | Il doppio turno nel database: tablet di sala, area istruttore col PIN e statistiche senza chi è presente all'altro turno, il tocco che risponde `altro_turno`, le frequenze a un giorno per lezione, e tutto com'era con la presenza tolta o il turno annullato. |
| `supabase/prova/tablet.sql` | Le stesse regole del tablet, dal lato del database, e che il tablet non veda niente più di quel che deve. |
| `supabase/prova/presenze-istruttori.sql` | La presenza degli istruttori dal PIN del tablet: da sola a chi era previsto, anche da sostituto, da confermare agli altri; la conferma, e l'eliminazione di una rifiutata, solo la segreteria. |
| `supabase/prova/istruttori-dalle-lezioni.sql` | La presenza di chi fa l'appello (confermata se era previsto, da confermare se no, la segreteria al banco no) e le lezioni tenute senza l'istruttore segnato: le decide solo la segreteria, scegliendo fra i previsti; le vede lei tutte, un istruttore solo quelle dove era previsto, un iscritto no. Dopo `tablet.sql` e `presenze-istruttori.sql`. |
| `supabase/prova/istruttore-collega.sql` | Il collega segnato dall'appello: solo da chi insegna la lezione, solo fra i previsti, mai se stesso né su una lezione annullata; col PIN o rifiutata resta com'è; lo toglie solo chi l'ha segnato, finché la segreteria non l'ha guardato. La segreteria segna un previsto su una lezione già coperta. Dopo `tablet.sql`. |
| `supabase/prova/presenze-finestra.sql` | La finestra delle presenze: un istruttore segna, cambia e toglie solo da 14 giorni indietro a mezz'ora avanti (anche chi sostituisce, anche spostando un segno da una lezione all'altra), fuori finestra riceve un errore che manda alla segreteria, mai «0 righe»; la segreteria, col ruolo doppio compreso, non ha limiti; iscritta e tablet restano fuori; chi fa l'appello di una lezione non ancora cominciata non risulta presente come istruttore; la prova aggiunta dall'app segue la stessa finestra; la pulizia delle presenze vecchie non cambia. Dopo `tablet.sql`. |
| `supabase/prova/pin-nella-finestra.sql` | Il PIN del tablet e la finestra di `elenco_sala` (30 minuti prima, 14 giorni dopo): `segna_con_pin`, `aggiungi_prova_con_pin` e `segna_prova_con_pin` fuori finestra rifiutano (42501, «scrivete alla segreteria») e non scrivono né presenze, né prove, né la presenza dell'istruttore; ai bordi, un minuto dentro funziona e uno fuori no; col PIN sbagliato restano `false`; `elenco_sala` rifiuta come sempre. Dopo `tablet.sql`. |
| `supabase/prova/prove.sql` | Le prove: le aggiunge chi fa l'appello (dall'app o col PIN), già presenti; si ritrovano per nome, col telefono solo per la segreteria; si tolgono con la persona se è nata lì; un iscritto e chi non ha accesso non le vedono. Dopo `tablet.sql`. |
| `supabase/prova/cerca-persone.sql` | «Aggiungi chi prova» cerca per nome fra tutte le persone: anche chi è iscritto a un altro corso o non ha mai provato, con i corsi di oggi; mai personale né disattivati; dalla terza lettera di una parola, al massimo ventuno; senza telefono per nessuno; solo al personale (non al tablet, né a un iscritto, né ad `anon`). Dopo `tablet.sql`. |
| `supabase/prova/prove-per-nome.sql` | Il tablet ritrova chi è venuto a provare solo per nome: dalla terza lettera di una parola, al massimo venti e i più recenti, cento ricerche in dieci minuti e trecento al giorno per tablet, con apostrofi, trattini e accenti come nell'app, e % _ \ che non fanno da jolly; col PIN giusto e solo da un tablet. Dopo `tablet.sql` e `prove.sql`. |
| `supabase/prova/statistiche.sql` | Le statistiche: i numeri di ogni lezione contati come in PRESENZE, le prove, chi l'ha fatta, gli incassi del mese; le vede solo la segreteria. |
| `supabase/prova/elimina-istruttore.sql` | Eliminare un istruttore: solo la segreteria, solo un istruttore, e solo se non ha corsi non archiviati, lezioni in calendario o presenze da istruttore, anche cancellando la riga a mano. Un iscritto si cancella come prima. |
| `supabase/prova/unisci-doppioni.sql` | Unire due schede della stessa persona: solo la segreteria, solo due iscritti senza accesso, mai con due codici fiscali diversi; il file del certificato di chi se ne va passa a chi resta, e se ce n'è uno per parte resta quello con la scadenza più lontana; vince chi resta, il doppione riempie i vuoti (anche provincia, provincia di nascita e IBAN), presenze, prove e iscrizioni una per lezione e per corso, le ricevute passano intatte, e tutto o niente. |
| `supabase/prova/non-doppioni.sql` | Le coppie «non sono doppioni»: le vede, le segna e le toglie solo la segreteria, una riga per coppia a nome di chi scrive; se ne vanno con la scheda, e unendo due schede passano senza fermare l'unione. |
| `supabase/prova/segnalazioni.sql` | Le segnalazioni: le legge e le scrive solo la segreteria, a nome suo; si risponde a un filo e non a una risposta; un messaggio scritto non si cambia, di un filo si cambia solo se è chiuso e la categoria (idea o correzione, obbligatoria per un filo nuovo, mai su una risposta), e niente si cancella. Istruttore, iscritto, tablet e chi non ha accesso non vedono niente. Gli allegati: bucket privato, max 3 per messaggio, tipi e 10 MB, li toglie solo chi li ha mandati (resta la traccia), si tolgono da soli 30 giorni dopo la chiusura. |
| `supabase/prova/informativa-mesi.sql` | Per quanto si tengono le presenze, per l'informativa: chi non ha un accesso legge i mesi scelti dalla segreteria e nient'altro delle impostazioni, anche dopo aver rilanciato `06-iscrizioni.sql`. |
| `supabase/prova/musica.sql` | La musica delle sale: la prepara la segreteria, il tablet vede solo quella della sua sala e non la cambia; anche le radio (indirizzi https). In fondo, il timer delle sale: uguale per tutti, lo cambia un tablet (o la segreteria) dalla sua funzione, e nient'altro della riga. |
| `supabase/prova/sito.sql` | Il sito della palestra (SITO): pagine, menu, footer e rinvii li legge e li scrive solo la segreteria; chi non ha accesso, istruttore, iscritto e tablet vedono solo il pubblicato delle pagine non nascoste, mai una bozza, e il menu senza voci verso pagine nascoste o non pubblicate. Il testo con script, iframe, `on…=`, `style=` o link `javascript:`/`data:` si rifiuta; salvare con una versione vecchia dice che la pagina è cambiata; le pagine di legge non si nascondono né si cancellano, una pagina nel menu non si cancella; indirizzi (maiuscole, accenti, riservati), voci del menu e footer con le pagine di legge, e il rinvio lasciato da un cambio di indirizzo. |
| `supabase/prova/sito-immagini.sql` | Le immagini del sito: il contenitore «sito» è pubblico, pesa al massimo 1 MB e accetta solo JPEG, PNG e WebP; le carica e le cancella solo la segreteria, con un nome fatto da un uuid minuscolo e dall'estensione (niente cartelle, niente `.html`, niente il nome del file di chi carica); istruttore, iscritto, tablet e chi non ha un accesso non caricano né cancellano. |
| `supabase/prova/sito-pezzi.sql` | Le pagine del sito a pezzi: `bozza_pezzi` la scrive solo la segreteria (creando la pagina o con `salva_bozza_pezzi_sito`, stessa versione e stessi errori di `salva_bozza_sito`, che non la tocca); un JSON che non è un oggetto o pesa più di 400000 caratteri si rifiuta, il testo con codice si rifiuta come sempre; istruttore, iscritto, tablet e chi non ha un accesso non salvano né leggono i pezzi; `sito_pagine_pubbliche()` non li mostra. |
| `supabase/prova/sito-orario.sql` | L'orario del sito dai corsi: una pagina si collega ai corsi solo dalla segreteria (`salva_corsi_sito`, senza doppioni e nell'ordine scelto, un corso o una pagina che non ci sono si rifiutano, versione e bozza non cambiano); chi non ha un accesso legge i corsi collegati solo delle pagine pubblicate e non nascoste; `orari_aperti()` dice solo corso, giorno, ora e durata, senza le ricorrenze finite; istruttori e iscritti non collegano niente. |
| `supabase/prova/satispay.sql` | Satispay nel modulo di iscrizione: l'importo dal listino (`importo_iscrizione`: saldo, annuale, trimestre, corso senza prezzo), solo un corso con una riga di prezzo, un solo pagamento in attesa per richiesta, l'esito di Satispay che non torna indietro, le funzioni solo per la Edge Function, la tabella letta solo dalla segreteria e scritta da nessuno, il pagamento che resta se la richiesta se ne va, ed `emetti_ricevuta_satispay` una volta sola e con l'importo esatto; dalla sezione 8, prima paghi poi mandi (`83-satispay-prima.sql`): `importo_corso`, il pagamento senza richiesta, `invia_iscrizione` che lo prende solo se è arrivato, libero e per il suo corso e la sua formula, e chi lo legge; sezione 15, la chiave del browser (`125-satispay-chiave.sql`): chi conosce nome ed email di un altro non ritrova né prende il suo pagamento, un pagamento di prima del rilascio (senza chiave) si manda ancora. |
| `supabase/prova/metodi-pagamento.sql` | I metodi spenti (`126-metodi-pagamento.sql`): vuoti di partenza, li cambia solo la segreteria (non l'amministrazione né un istruttore), un id sbagliato è rifiutato, e chi non ha un accesso li legge solo con `metodi_spenti()`, non dalla tabella. |
| `supabase/prova/metodo-spento-nel-database.sql` | Un metodo online spento lo ferma il database (`129-metodo-spento-nel-database.sql`): con Satispay o la carta spenti l'iscritto che chiama da solo `satispay_prepara_quota`, e `carta_prepara_prima`, non aprono un pagamento; accesi, sì; i pagamenti già scritti restano. |
| `supabase/prova/verbali.sql` | I verbali nel database (`127-verbali.sql`): numero unico nell'anno, bozza modificabile e firmato no, firma solo col PDF firmato, PDF sostituito con motivo, rettifiche, e chi non è segreteria fuori. |
| `supabase/prova/ricevuta-pagamento-perso.sql` | Gli stessi soldi una volta sola (`128-ricevuta-pagamento-perso.sql`): il pagamento a mano tiene la chiave del modulo, una ricevuta con quella chiave della stessa persona si rifiuta finché il pagamento è attivo o è diventato ricevuta; un'altra persona, FANNE LA RICEVUTA con una chiave nuova e il pagamento annullato vanno |
| `supabase/prova/carta.sql` | La carta nel modulo di iscrizione (`115-carta.sql`): `carta_prepara_prima` con l'importo dal listino e un solo pagamento vivo per scelta, persona e circuito (in attesa da più di 30 minuti, uno nuovo), `carta_creato` una volta sola, `carta_esito` che non torna indietro (anche se la conferma arriva tardi), le funzioni solo per la Edge Function e la tabella letta solo dalla segreteria; `invia_iscrizione` coi testi della carta, `emetti_ricevuta_satispay` col metodo «Carta», `registra_pagamento_diretto` che rifiuta «Carta» a mano finché dal modulo ci sono soldi con la carta liberi; Satispay e carta non si scambiano i pagamenti. |
| `supabase/prova/saldo-satispay.sql` | Il saldo della quota con Satispay (`103-saldo-satispay.sql`): `satispay_prepara_saldo` calcola l'importo (quello che manca, mai dal telefono), un solo pagamento in attesa per persona e ricevuta, riprovabile dopo un «non andato»; rifiuta la persona di un altro, il minorenne se non lo chiama il titolare, il familiare con accesso proprio, la ricevuta annullata, altrui, senza quota, scaduta o già pagata; l'iscritto non legge `pagamenti_satispay`, `satispay_saldo_stato` dà lo stato senza cognome al minorenne; anon fuori |
| `supabase/prova/quota-satispay.sql` | La quota intera con Satispay (`105-paga-quota-satispay.sql`): `satispay_prepara_quota` calcola l'importo dal listino (mai dal telefono), un solo pagamento in attesa per persona, riprovabile dopo un «non andato», rifiuta l'importo cambiato; non si paga online se c'è già una ricevuta con la quota, se è pagata fuori app, se un Satispay è già arrivato o se il listino non ha la quota; rifiuta la persona di un altro, il minorenne da sé, il familiare con accesso proprio; l'iscritto non legge `pagamenti_satispay`, `satispay_quota_stato` e `satispay_quota_chi` (con l'importo) non mescolano saldo e iscrizione; anon fuori; una quota pagata dal telefono non fa partire l'avviso «pagamento senza richiesta» (`122`); si rilancia. |
| `supabase/prova/tariffe-tecnici.sql` | Province e IBAN nell'anagrafica (due lettere maiuscole, IBAN senza spazi, gli altri rifiutati) e le tariffe orarie dei tecnici per corso: una per corso, fra 1 centesimo e 1000 euro, con chi l'ha cambiata; le legge e le scrive solo la segreteria (né un istruttore, né l'amministrazione senza segreteria, né chi non ha un accesso, che non legge nemmeno l'IBAN); se ne vanno col corso o con la persona. |
| `supabase/prova/lettere-incarico.sql` | Le lettere d'incarico dei tecnici: fatte solo dalla funzione e solo dalla segreteria, coi dati e le tariffe copiati dentro, una sola valida per persona e stagione (la seconda sostituisce la prima), i rifiuti, dopo si cambia solo `firmata`, nessun altro ruolo legge o scrive, e un tecnico con lettere non si elimina. |
| `supabase/prova/ricevute-compensi.sql` | Le ricevute mensili dei compensi dei tecnici: fatte solo dalla funzione e solo dalla segreteria, per chi insegna, mai per un mese che deve ancora venire, coi dati del tecnico e le righe del conto copiati dentro, una sola non annullata per persona e mese (annullata, si rifà), il perché obbligatorio se il compenso non è il calcolato, i rifiuti, dopo si cambia solo `firmata`, nessun altro ruolo legge o scrive (nemmeno il tecnico), e un tecnico con ricevute non si elimina. |
| `supabase/prova/compensi-pagati.sql` | Il compenso pagato in CONTABILITÀ: la voce di sistema «Compensi istruttori», `paga_compensi` solo per chi è segreteria e amministrazione insieme, un movimento d'uscita per più ricevute dello stesso tecnico (importo, persona, descrizione coi mesi, mai codice fiscale né IBAN), tutto o niente sui rifiuti (due tecnici, annullate, già pagate, domani, prima della cassa, giorno chiuso), la pagata che non si annulla, il movimento annullato che le rimette da pagare, le colonne nuove che non si cambiano a mano, e il file che si rilancia. |
| `supabase/prova/compensi-dal-bonifico.sql` | Il compenso pagato con un bonifico già in banca (`154-compensi-dal-bonifico.sql`): `abbina_compensi_movimento` solo per chi è segreteria e amministrazione insieme; le ricevute col movimento e il suo giorno, il movimento col tecnico e «Compensi istruttori», nessun movimento in più; i rifiuti (stesso bonifico due volte, importo diverso, due tecnici, altra voce, Cassa Contanti, altra persona, entrata, annullato, oltre 45 giorni, giorno chiuso); annullato il bonifico le ricevute tornano da pagare |
| `supabase/prova/compensi-extra.sql` | La ricevuta di compenso extra (`96-compensi-extra.sql`): la colonna `extra`, più extra per lo stesso tecnico e mese accanto alla ricevuta del mese (che resta una sola), dati del tecnico e qualifica presi dal server, solo la segreteria, i rifiuti (importo, descrizione, mese, chi non insegna, scheda senza codice fiscale, residenza o IBAN), si cambia e si annulla finché non è pagata, `paga_compensi` con la ricevuta del mese in un movimento solo col testo della extra, il pagamento annullato che le rimette da pagare senza toccare gli altri. |
| `supabase/prova/avvisi-segreteria.sql` | Gli avvisi alla segreteria: un avviso per richiesta, uno per la famiglia mandata insieme (col fuori età), la richiesta che aspetta qualche minuto, la ricevuta del bonifico vista, un pagamento Satispay dopo la richiesta avvisato una volta anche con più callback, quello fatto prima detto nella richiesta, quello senza richiesta solo dopo un'ora, mai due volte, niente dopo un rifiuto o una cancellazione, niente arretrati, senza indirizzo nessun avviso, al più 50 al giorno con quelli in più contati, mai note, codice fiscale o nascita, e chi può cosa: indirizzi solo alla segreteria, avvisi solo alla Edge Function. |
| `supabase/prova/avviso-certificato.sql` | L'avviso del certificato medico mandato dall'area iscritti: dopo cinque minuti e una volta sola (non prima), con nome, cognome e persona; la chiave è l'istante dell'invio, mai il file né la persona; confermato, rifiutato, sostituito da un file nuovo o persona disattivata si chiude `vuoto`; un invio dopo un avviso già mandato ne fa uno nuovo; un avviso per persona del nucleo; i certificati già in attesa quando si lancia il `139` non avvisano mai (e rilanciarlo non cambia niente); senza indirizzo niente; al più 50 al giorno. |
| `supabase/prova/manca-la-firma.sql` | Manca la firma: `segna_istruttore_assente` («Non c'era») solo dalla segreteria, una presenza rifiutata, prevista, scelta da chi la segna, una volta sola («gia»), mai fuori dai previsti (nemmeno chi il sostituto ha sostituito), su una annullata o una lezione che non c'è; istruttore, iscritto, tablet e senza accesso no. `corsi.basta_uno` parte falso, non vuoto, e lo cambia solo la segreteria. |

I file SQL girano su un Postgres qualunque con `supabase/prova/finto-supabase.sql`
applicato prima: rifà il minimo che Supabase mette a disposizione.
`npm run prova:sql` li lancia tutti, ognuno su un database suo, con le
variabili `PG*` del Postgres da usare (`scripts/prova-sql.sh`).

Su ogni PR le prove girano da sole (`.github/workflows/controlla.yml`): la
compilazione dell'app e del timer, tutti gli `npm run prova:*`, tutti i file
di `supabase/prova` e `prova:segreteria-comune` anche sul motore Supabase,
con PostgREST davanti allo schema. Una prova nuova entra da sé.

Sempre su ogni PR, `.github/workflows/sicurezza.yml`: Semgrep (regole della
comunità; esclusioni in `.semgrepignore`), gitleaks sui commit della PR e
`npm audit` sulle dipendenze di produzione. Bloccano solo le gravità alte.

## Da dove viene

Il lavoro è partito dentro il timer, come «fase 1 della sala corsi»
([PR #9](https://github.com/nalbertini/Timer-/pull/9), chiusa senza unirla), ed è
stato spostato qui togliendo tutto quello che lo legava al timer: la tabella degli
allenamenti, il collegamento fra un corso e il suo timer, il tasto per avviarlo
dall'appello.
