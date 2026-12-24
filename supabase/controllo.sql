-- ---------------------------------------------------------------------------
-- Quali file sono stati lanciati su questo database.
--
-- Supabase non tiene il conto di quali file sono stati lanciati: ci sono solo
-- le tabelle e le funzioni che hanno creato. Qui, per ogni file, si cerca
-- qualcosa che fa solo quel file, e anche le cose aggiunte dopo, perché un
-- file lanciato mesi fa può essere una versione vecchia. Si incolla nel SQL
-- Editor: legge soltanto, non cambia niente.
--
-- Una riga DA LANCIARE vuol dire: si rilancia quel file, e poi quelli che
-- vengono dopo di lui fino a `06-iscrizioni.sql` compreso, che rimette i
-- permessi giusti alle funzioni. Rilanciare non distrugge niente.
--
-- Va tenuto al passo: chi cambia uno dei file numerati aggiunge qui una riga
-- per quello che ha aggiunto.
-- ---------------------------------------------------------------------------

-- `dentro` sono le funzioni con il loro corpo: una versione vecchia di un
-- file lascia la funzione, ma con dentro quello che faceva prima.
-- `invia_iscrizione_0`, `_1`… sono le `invia_iscrizione` di prima, avvolte da 141 e 163: i controlli dei file di prima
-- le cercano lì, ma solo se la catena parte dalla `invia_iscrizione` vera (dopo un rilancio di 06 o 125 non è più così).
-- La catena segue le chiamate (`invia_iscrizione_N(dati)`), non i nomi scritti nei commenti.
with recursive catena(nome) as (
  select 'invia_iscrizione'::name
  union
  select p.proname from catena c
  join pg_proc w on w.pronamespace = 'public'::regnamespace and w.proname = c.nome
  join pg_proc p on p.pronamespace = 'public'::regnamespace and p.proname ~ '^invia_iscrizione_[0-9]+$' and w.prosrc ~ ('\m' || p.proname || '\(dati\)')
), dentro(nome, corpo) as (
  select case when p.proname ~ '^invia_iscrizione_[0-9]+$' then 'invia_iscrizione' else p.proname::text end, p.prosrc from pg_proc p
  where p.pronamespace = 'public'::regnamespace
    and (p.proname !~ '^invia_iscrizione_[0-9]+$' or p.proname in (select nome from catena))
)
select file, cosa, case when c then 'ok' else 'DA LANCIARE' end as stato from (values
  ('01-schema.sql', 'le tabelle',
    to_regclass('public.ricorrenze') is not null),
  ('01-schema.sql', 'la sala dei singoli giorni',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ricorrenze' and column_name = 'sala_id')),
  ('01-schema.sql', 'il ruolo doppio, segreteria e istruttore',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'persone' and column_name = 'anche_istruttore')),
  ('02-policy.sql', 'le policy',
    exists (select 1 from pg_policies where schemaname = 'public' and policyname = 'sessioni_legge')),
  ('02-policy.sql', 'gli istruttori tolgono un segno dall''appello',
    exists (select 1 from pg_policies where schemaname = 'public' and policyname = 'presenze_cancella' and qual like '%e_personale%')),
  -- Una funzione senza search_path cerca le tabelle dove dice chi la chiama.
  -- Erano in più file: se dice DA LANCIARE, li rilancia tutti, poi il 06.
  ('02-policy.sql', 'ogni funzione dice dove cerca le tabelle (con 04, 06, 07, 08)',
    not exists (
      select 1 from pg_proc p
      where p.pronamespace = 'public'::regnamespace
        and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
        and not exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%'))),
  ('03-funzioni.sql', 'il calendario',
    exists (select 1 from dentro where nome = 'materializza_sessioni')),
  ('03-funzioni.sql', 'di una lezione l''istruttore cambia solo stato e nota',
    exists (select 1 from pg_trigger where tgname = 'sessioni_solo_stato' and not tgisinternal)),
  ('03-funzioni.sql', 'il calendario con la sala del giorno',
    exists (select 1 from dentro where nome = 'materializza_sessioni' and corpo like '%coalesce(r.sala_id, c.sala_id)%')),
  ('03-funzioni.sql', 'il calendario che si allunga da sé',
    exists (select 1 from dentro where nome = 'materializza_sessioni' and corpo like '%ods.allunga%')),
  ('04-tablet.sql', 'il tablet di sala',
    exists (select 1 from dentro where nome = 'lezioni_sala')),
  ('04-tablet.sql', 'il tablet con la sala del giorno',
    exists (select 1 from dentro where nome = 'lezioni_sala' and corpo like '%r.sala_id%')),
  ('04-tablet.sql', 'il PIN lo imposta solo la segreteria',
    exists (select 1 from dentro where nome = 'imposta_pin' and corpo not like '%per sé%')),
  ('04-tablet.sql', 'il blocco del PIN a prova di richieste insieme',
    exists (select 1 from dentro where nome = 'persona_da_pin' and corpo like '%pg_advisory_xact_lock%')),
  ('05-segreteria.sql', 'la segreteria',
    exists (select 1 from dentro where nome = 'corso_cambiato')),
  ('05-segreteria.sql', 'la sala dei giorni che si sposta',
    exists (select 1 from pg_trigger where tgname = 'ricorrenze_cambiate' and not tgisinternal)),
  ('05-segreteria.sql', 'il primo accesso solo con l''email confermata',
    exists (select 1 from dentro where nome = 'collega_utente' and corpo like '%email_confirmed_at%')),
  ('06-iscrizioni.sql', 'il modulo di iscrizione',
    exists (select 1 from dentro where nome = 'corsi_aperti')),
  ('06-iscrizioni.sql', 'le richieste rifiutate fuori dal limite',
    exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%<> ''rifiutata''%')),
  ('06-iscrizioni.sql', 'le richieste contate una alla volta',
    exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%pg_advisory_xact_lock%')),
  ('06-iscrizioni.sql', 'il codice fiscale controllato',
    exists (select 1 from dentro where nome = 'cf_controllo')),
  -- Chi non ha un accesso chiama solo le funzioni del modulo. Se ce n'è
  -- un'altra, è stato rilanciato uno dei primi cinque file senza il 06 dopo,
  -- o un file dopo il 06 ha lasciato aperta una funzione sua: rilanciare il
  -- 06 la chiude. Contano anche quelle dei trigger, come in `prova/rls.sql`.
  -- Non contano quelle delle estensioni: su Supabase `citext` sta in `public`,
  -- è di `supabase_admin` e il SQL Editor non può toglierle i permessi, ma
  -- sono le funzioni del tipo delle email e non toccano nessuna tabella.
  -- `orari_sito` è della pagina Orari (69); `da_claude`, `porta_di_claude` e
  -- `controlla_richiesta` le chiama PostgREST prima di ogni richiesta (77),
  -- anche per chi non ha un accesso.
  ('06-iscrizioni.sql', 'i permessi, dopo gli altri file',
    not exists (
      select 1 from pg_proc p
      where p.pronamespace = 'public'::regnamespace
        and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
        and has_function_privilege('anon', p.oid, 'execute')
        and p.proname not in ('corsi_aperti', 'invia_iscrizione', 'puo_caricare', 'iscrizioni_regole', 'listino', 'mesi_presenze_pubblici',
                                'vestiario', 'invia_ordine_vestiario', 'orari_aperti', 'orari_sito',
                                'sito_pagine_pubbliche', 'sito_menu_pubblico', 'sito_redirect_pubblici',
                                'da_claude', 'porta_di_claude', 'controlla_richiesta'))),
  ('06-iscrizioni.sql', 'documento e certificato col modulo, da stampare',
    exists (select 1 from dentro where nome = 'puo_caricare' and corpo like '%certificato%')
    and exists (select 1 from dentro where nome = 'richieste_con_documento')),
  ('06-iscrizioni.sql', 'i file di una richiesta contati uno alla volta',
    exists (select 1 from pg_trigger where tgname = 'limita_file_iscrizione' and not tgisinternal)),
  ('07-certificati-pagamenti.sql', 'certificati e pagamenti',
    to_regclass('public.schede_iscritti') is not null),
  ('07-certificati-pagamenti.sql', 'certificato e documento su carta',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'schede_iscritti' and column_name = 'documento_in_segreteria')),
  ('08-timer.sql', 'il timer: libreria, corsi, storico, preferenze',
    to_regclass('public.preferenze_timer') is not null),
  ('09-musica.sql', 'la musica delle sale',
    exists (select 1 from dentro where nome = 'musica_sala')),
  ('10-timer-sale.sql', 'il timer dei tablet, uguale per tutti',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'impostazioni' and column_name = 'timer')),
  ('11-timer-lezioni.sql', 'il timer di una singola lezione',
    to_regclass('public.sessioni_timer') is not null),
  ('12-calendario-da-se.sql', 'il calendario che si allunga da sé',
    exists (select 1 from dentro where nome = 'allunga_calendario')),
  ('12-calendario-da-se.sql', 'le date di inizio e fine dei corsi',
    exists (select 1 from dentro where nome = 'allunga_calendario' and corpo like '%fine_corsi%')
    and exists (select 1 from pg_trigger where tgname = 'sessioni_in_stagione')),
  ('14-timer-dal-tablet.sql', 'il timer delle sale cambiato da un tablet',
    exists (select 1 from dentro where nome = 'salva_timer_sala')),
  ('17-luoghi.sql', 'i luoghi di nascita del codice fiscale',
    exists (select 1 from luoghi_nascita)),
  ('15-presenze-istruttori.sql', 'la presenza degli istruttori dal PIN del tablet',
    to_regclass('public.presenze_istruttori') is not null
    and exists (select 1 from dentro where nome = 'presenza_con_pin')
    and exists (select 1 from dentro where nome = 'gestisci_presenza_istruttore')),
  ('15-presenze-istruttori.sql', 'la presenza di chi è di segreteria e insegna',
    exists (select 1 from dentro where nome = 'presenza_con_pin' and corpo like '%anche_istruttore%')),
  ('16-ricevute.sql', 'le ricevute dei pagamenti',
    to_regclass('public.ricevute') is not null
    and exists (select 1 from dentro where nome = 'emetti_ricevuta')
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'impostazioni' and column_name = 'ricevute')),
  ('18-anagrafiche.sql', 'nascita, residenza e genitore degli iscritti importati',
    to_regclass('public.anagrafiche') is not null
    and exists (select 1 from pg_policies where schemaname = 'public' and policyname = 'anagrafiche_legge')),
  ('19-listino.sql', 'il listino cambiato dalla segreteria',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'impostazioni' and column_name = 'listino')
    and exists (select 1 from dentro where nome = 'listino')),
  ('19-listino.sql', 'il listino letto dalla pagina di iscrizione',
    exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'listino'
            and has_function_privilege('anon', p.oid, 'execute'))),
  ('20-nomi.sql', 'nomi e cognomi scritti tutti allo stesso modo',
    exists (select 1 from dentro where nome = 'nome_proprio')
    and exists (select 1 from pg_trigger where tgname = 'persone_nomi')
    and exists (select 1 from pg_trigger where tgname = 'ricevute_nomi')),
  ('21-prove.sql', 'le prove: chi viene a provare entra nell''appello',
    to_regclass('public.prove') is not null
    and exists (select 1 from dentro where nome = 'aggiungi_prova')
    and exists (select 1 from dentro where nome = 'aggiungi_prova_con_pin')),
  ('21-prove.sql', 'il telefono di chi ha provato solo alla segreteria',
    exists (select 1 from dentro where nome = 'prove_recenti' and corpo like '%gia_provati(e_staff())%')),
  ('22-statistiche.sql', 'le statistiche della segreteria',
    exists (select 1 from dentro where nome = 'statistiche')),
  ('23-istruttori-dalle-lezioni.sql', 'la presenza degli istruttori dall''appello e le lezioni tenute da confermare',
    exists (select 1 from dentro where nome = 'lezioni_senza_istruttore')
    and exists (select 1 from dentro where nome = 'segna_istruttori_lezione')
    and exists (select 1 from pg_trigger where tgname = 'presenze_istruttore_dall_appello')),
  ('24-kanji.sql', 'il kanji degli istruttori',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'persone' and column_name = 'kanji')
    and to_regclass('public.persone_kanji_unico') is not null),
  ('24-kanji.sql', 'il kanji degli istruttori sul tablet di sala',
    exists (select 1 from dentro where nome = 'kanji_sala')),
  ('27-pagamento-dalle-ricevute.sql', 'se ha pagato lo dicono le ricevute',
    to_regclass('public.quote_ricevute') is not null),
  ('26-colori-corsi.sql', 'nessun corso rosso',
    not exists (select 1 from corsi where lower(colore) = '#e4292a')),
  ('28-elimina-istruttore.sql', 'eliminare un istruttore che non ha mai insegnato',
    exists (select 1 from dentro where nome = 'elimina_istruttore')
    and exists (select 1 from pg_trigger where tgname = 'persone_non_si_elimina')),
  ('28-elimina-istruttore.sql', 'eliminare anche la segreteria che insegna, ma non se stessi',
    exists (select 1 from dentro where nome = 'elimina_istruttore' and corpo like '%anche_istruttore%')),
  ('29-unisci-doppioni.sql', 'unire due schede della stessa persona',
    exists (select 1 from dentro where nome = 'unisci_persone')),
  ('30-pronto-fino-dalle-ricorrenze.sql', 'le straordinarie non fermano il calendario',
    exists (select 1 from dentro where nome = 'calendario_pronto_fino' and corpo like '%ricorrenza_id is not null%')),
  ('31-informativa-mesi.sql', 'i mesi delle presenze letti dall''informativa',
    exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'mesi_presenze_pubblici'
            and has_function_privilege('anon', p.oid, 'execute'))),
  ('33-non-doppioni.sql', 'due schede che non sono doppioni',
    to_regclass('public.non_doppioni') is not null),
  ('34-prove-per-nome.sql', 'sul tablet chi è venuto a provare si cerca per nome, mai tutto l''elenco',
    to_regprocedure('public.provati_con_pin(text, text)') is not null
    and to_regprocedure('public.provati_con_pin(text)') is null
    and to_regclass('public.ricerche_prove') is not null),
  ('35-date-corsi.sql', 'SALVA LE DATE toglie le lezioni fuori dai corsi',
    exists (select 1 from dentro where nome = 'salva_date_corsi')),
  ('36-tablet-conto-prove.sql', 'sul tablet chi prova si conta a parte',
    exists (select 1 from dentro where nome = 'prove_sala')),
  ('37-mie-ore.sql', 'l''istruttore vede le sue lezioni tenute senza segno',
    exists (select 1 from dentro where nome = 'lezioni_senza_istruttore' and corpo like '%e_personale()%')),
  ('38-segnalazioni-categoria.sql', 'le segnalazioni dicono se sono un''idea o una correzione',
    exists (select 1 from pg_constraint where conname = 'segnalazioni_categoria_solo_filo')
    and exists (select 1 from pg_policy where polname = 'segnalazioni_scrivi'
                and pg_get_expr(polwithcheck, polrelid) like '%categoria IS NOT NULL%')),
  ('39-musica-radio.sql', 'le liste della musica possono essere radio (https)',
    exists (select 1 from pg_constraint where conname = 'musica_sale_link_check'
            and pg_get_constraintdef(oid) like '%https://%a-z0-9%')),
  ('40-discipline.sql', 'esercizi, timer e liste di musica si dividono per disciplina',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'impostazioni' and column_name = 'discipline')
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'musica_sale' and column_name = 'disciplina')
    and exists (select 1 from dentro where nome = 'musica_sala' and corpo like '%disciplina%')),
  ('41-attivita.sql', 'l''attività dei giorni e delle lezioni, scelta da un elenco',
    to_regclass('public.attivita') is not null
    and exists (select 1 from dentro where nome = 'attivita_sala')
    and exists (select 1 from dentro where nome = 'ricorrenza_cambiata' and corpo like '%attivita_id%')),
  ('42-categorie-esercizi.sql', 'gli esercizi hanno una sola categoria: le ex categorie sono voci dell''elenco',
    -- Solo l'assenza di `categoria`: la segreteria può togliere le voci, o non aver mai toccato l'elenco.
    not exists (select 1 from impostazioni, jsonb_array_elements(esercizi) e where jsonb_typeof(e) = 'object' and e ? 'categoria')),
  ('43-cerca-persone.sql', 'Aggiungi chi prova cerca fra tutte le persone, senza telefono',
    exists (select 1 from pg_proc where proname = 'cerca_persone'
            and pg_get_function_result(oid) = 'TABLE(persona_id uuid, nome text, cognome text, corsi text[])')),
  ('44-email-contatto.sql', 'l''email di contatto delle persone (poi passata nel campo unico, vedi 99)',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'persone' and column_name = 'email_contatto')),
  ('45-certificati-online.sql', 'il certificato resta nell''app: contenitore privato, file e data insieme, via 30 giorni dopo la scadenza',
    exists (select 1 from storage.buckets where id = 'certificati' and not public and file_size_limit = 10485760)
    and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'schede_iscritti' and column_name = 'certificato_caricato_il')
    and exists (select 1 from dentro where nome = 'salva_certificato')
    and exists (select 1 from dentro where nome = 'pulisci_certificati')),
  ('45-certificati-online.sql', 'accogliere porta il certificato alla scheda, e unire non si ferma sul file',
    exists (select 1 from dentro where nome = 'accogli_iscrizione' and corpo like '%certificati%')
    and exists (select 1 from dentro where nome = 'unisci_persone' and corpo like '%togli_file_certificato%')
    and not exists (select 1 from dentro where nome = 'richieste_con_documento' and corpo like '%certificato%')),
  ('46-istruttore-collega.sql', 'il collega segnato dall''appello, e il previsto aggiunto dalla segreteria',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'presenze_istruttori' and column_name = 'segnata_da')
    and exists (select 1 from dentro where nome = 'segna_collega')
    and exists (select 1 from dentro where nome = 'segna_istruttore_previsto')),
  ('47-vestiario.sql', 'gli ordini di vestiario, letti e mandati dalla pagina pubblica',
    to_regclass('public.ordini_vestiario') is not null
    and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'impostazioni' and column_name = 'vestiario')
    and exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'invia_ordine_vestiario'
                and has_function_privilege('anon', p.oid, 'execute'))
    and exists (select 1 from dentro where nome = 'correggi_ordine_vestiario')),
  ('47-vestiario.sql', 'gli ordini dal link contati uno alla volta',
    exists (select 1 from dentro where nome = 'invia_ordine_vestiario' and corpo like '%pg_advisory_xact_lock%')),
  ('47-vestiario.sql', 'un ordine troppo grande rifiutato prima della fila',
    exists (select 1 from dentro where nome = 'invia_ordine_vestiario' and corpo like '%pg_column_size(dati)%')),
  ('47-vestiario.sql', 'il pagato e il banco: saldato solo da segna_vestiario',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ordini_vestiario' and column_name = 'dal_banco')
    and exists (select 1 from dentro where nome = 'segna_vestiario')
    and exists (select 1 from dentro where nome = 'vestiario_gia_mandato' and corpo like '%vestiario_cifre%')
    and not has_column_privilege('authenticated', 'public.ordini_vestiario', 'saldato', 'update')),
  ('48-orari-aperti.sql', 'gli orari dei corsi aperti, per «stessa ora» nelle iscrizioni',
    exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'orari_aperti'
            and has_function_privilege('anon', p.oid, 'execute'))),
  ('49-richieste-per-email.sql', 'sei richieste al giorno dalla stessa email',
    iscrizioni_regole()->>'per_email_al_giorno' = '6'),
  ('50-file-rimandato.sql', 'un file rimandato non è un file di troppo',
    exists (select 1 from dentro where nome = 'puo_caricare' and corpo like '%o.name = nome_file%')
    and exists (select 1 from dentro where nome = 'limita_file_iscrizione' and corpo like '%o.name = new.name%')),
  ('51-vestiario-foto.sql', 'il vestiario come il modulo: tipi, foto e tabelle delle taglie',
    exists (select 1 from storage.buckets where id = 'vestiario' and public)
    and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'impostazioni' and column_name = 'vestiario_tabelle')
    and exists (select 1 from dentro where nome = 'vestiario' and corpo like '%tabelle%')
    and exists (select 1 from pg_constraint where conname = 'impostazioni_vestiario_capi_check')),
  ('52-presenze-finestra.sql', 'le presenze si toccano solo nelle lezioni di questi giorni',
    exists (select 1 from pg_trigger where tgname = 'presenze_a_finestra' and not tgisinternal)
    and exists (select 1 from dentro where nome = 'istruttore_dall_appello' and corpo like '%tablet_regole%')),
  ('57-accessi-piu-stretti.sql', 'sessioni e impostazioni solo a chi lavora, e le funzioni del calendario non passano senza accesso',
    exists (select 1 from dentro where nome = 'materializza_sessioni' and corpo like '%e_di_sistema%')
    and exists (select 1 from dentro where nome = 'imposta_pin' and corpo like '%e_di_sistema%')
    and exists (select 1 from dentro where nome = 'pulisci_presenze' and corpo like '%e_di_sistema%')
    and exists (select 1 from dentro where nome = 'chiudi_ricorrenza' and corpo like '%e_di_sistema%')
    and exists (select 1 from dentro where nome = 'salva_date_corsi' and corpo like '%e_di_sistema%')
    and exists (select 1 from dentro where nome = 'allunga_calendario' and corpo like '%e_personale%')
    and exists (select 1 from pg_policies where schemaname = 'public' and policyname = 'impostazioni_legge' and qual like '%e_personale%')
    and exists (select 1 from pg_policies where schemaname = 'public' and policyname = 'sessioni_legge' and qual like '%e_personale%')),
  ('56-sito.sql', 'le pagine del sito, col menu e i rinvii, scritte dalla segreteria',
    to_regclass('public.sito_pagine') is not null
    and exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'salva_bozza_sito')
    and exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'sito_pagine_pubbliche')),
  ('53-codice-fiscale-stesso-nome.sql', 'accogliere aggancia dal codice fiscale solo chi ha lo stesso nome',
    exists (select 1 from dentro where nome = 'accogli_iscrizione' and (corpo like '%lower(p.cognome) = lower(r.cognome)%' or corpo like '%nome_compatto(p.cognome) = nome_compatto(r.cognome)%'))),
  ('90-omonimi-codice-fiscale.sql', 'accogliere non aggancia l''omonimo che ha già un altro codice fiscale',
    exists (select 1 from dentro where nome = 'accogli_iscrizione' and corpo like '%a.codice_fiscale <> r.codice_fiscale%')),
  ('54-pagamenti-diretti.sql', 'i pagamenti fatti a mano, senza ricevuta',
    to_regclass('public.pagamenti_diretti') is not null
    and exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'registra_pagamento_diretto')
    and exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'annulla_pagamento_diretto')),
  ('59-contabilita.sql', 'la contabilità: voci, casse e movimenti, solo per chi cura i conti',
    to_regclass('public.movimenti') is not null
    and to_regclass('public.casse') is not null
    and to_regclass('public.voci_contabili') is not null
    and exists (select 1 from dentro where nome = 'registra_movimento' and corpo like '%contabilita_porta()%')
    and exists (select 1 from dentro where nome = 'registra_giroconto')),
  ('60-chiusura-cassa.sql', 'la chiusura di cassa: il contato dei contanti, la differenza e i giorni chiusi',
    to_regclass('public.chiusure_cassa') is not null
    and exists (select 1 from dentro where nome = 'chiudi_cassa' and corpo like '%contabilita_porta()%')
    and exists (select 1 from dentro where nome = 'annulla_chiusura_cassa')
    and exists (select 1 from dentro where nome = 'registra_movimento' and corpo like '%cassa_giorno_chiuso%')),
  ('55-amministrazione.sql', 'il ruolo amministrazione, per chi cura i conti',
    exists (select 1 from pg_enum e where e.enumtypid = 'ruolo'::regtype and e.enumlabel = 'amministrazione')
    and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'persone' and column_name = 'anche_amministrazione')
    and exists (select 1 from dentro where nome = 'e_amministrazione')
    and exists (select 1 from dentro where nome in ('emetti_ricevuta', 'fai_ricevuta') and corpo like '%e_amministrazione()%')
    and exists (select 1 from dentro where nome = 'nomi_persone')
    and exists (select 1 from dentro where nome = 'cerca_pagatori')
    and to_regclass('public.ricerche_pagatori') is not null),
  ('61-tessere.sql', 'le tessere, e quale tessera chiede un corso',
    to_regclass('public.tessere') is not null
    and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'corsi' and column_name = 'ente_tessera')),
  ('61-tessere.sql', 'l''import dal RASD e l''unione delle schede',
    exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'importa_tessere')
    and exists (select 1 from pg_trigger where tgname = 'tessere_unione' and not tgisinternal)),
  ('25-segnalazioni.sql', 'le segnalazioni della segreteria, con le risposte',
    to_regclass('public.segnalazioni') is not null),
  ('25-segnalazioni.sql', 'un filo senza titolo non entra',
    exists (select 1 from pg_constraint where conname = 'segnalazioni_check'
            and pg_get_constraintdef(oid) like '%titolo IS NOT NULL%')),
  ('32-segnalazioni-allegati.sql', 'i file nelle segnalazioni, in un contenitore privato',
    exists (select 1 from storage.buckets where id = 'segnalazioni' and not public)
    and to_regclass('public.segnalazioni_allegati') is not null),
  ('32-segnalazioni-allegati.sql', 'un allegato lo toglie solo chi l''ha mandato',
    exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'togli_allegato')
    and exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'pulisci_allegati')),
  ('32-segnalazioni-allegati.sql', 'gli allegati di un messaggio contati uno alla volta',
    exists (select 1 from pg_trigger where tgname = 'limita_file_allegati' and not tgisinternal)
    and exists (select 1 from pg_trigger where tgname = 'limita_allegati' and not tgisinternal)),
  ('13-voce-esercizi.sql', 'la voce e gli esercizi dei tablet, decisi dalla segreteria',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'impostazioni' and column_name = 'esercizi')
    and exists (select 1 from storage.buckets where id = 'voce')),
  ('58-sito-immagini.sql', 'le immagini del sito, in un contenitore pubblico, caricate solo dalla segreteria',
    exists (select 1 from storage.buckets where id = 'sito' and public)
    and (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects'
           and (qual like '%''sito''%' or with_check like '%''sito''%')
           and cmd in ('INSERT', 'SELECT', 'DELETE') and roles = '{authenticated}') = 3),
  ('62-sito-pezzi.sql', 'le pagine del sito a pezzi: la struttura salvata accanto alla bozza, scritta solo dalla segreteria',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'sito_pagine' and column_name = 'bozza_pezzi')
    and to_regprocedure('public.salva_bozza_pezzi_sito(uuid,integer,text,text,text,jsonb)') is not null),
  ('63-importa-prima-nota.sql', 'l''import dello storico dei movimenti dal vecchio programma, solo per chi cura i conti',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'movimenti' and column_name = 'origine_import')
    and to_regprocedure('public.importa_prima_nota(jsonb)') is not null),
  ('64-pagamenti-non-nel-futuro.sql', 'il pagamento a mano non nel futuro e i contanti non in un giorno di cassa chiuso',
    exists (select 1 from pg_trigger where tgname = 'pagamenti_diretti_non_nel_futuro' and not tgisinternal)
    and exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'registra_pagamento_diretto'
                and pg_get_functiondef(p.oid) like '%cassa_giorno_chiuso%' and pg_get_functiondef(p.oid) like '%contabilita_oggi()%')),
  ('65-elimina-presenza-rifiutata.sql', 'la presenza di un istruttore rifiutata si può eliminare',
    exists (select 1 from dentro where nome = 'elimina_presenza_istruttore')),
  ('66-elimina-segreteria.sql', 'eliminare anche la segreteria, se non ha storia nei registri',
    exists (select 1 from dentro where nome = 'elimina_istruttore' and corpo like '%ha già lavorato nei registri%')),
  ('67-cambia-voce.sql', 'cambiare la voce dei movimenti, con la traccia di chi l''ha fatto',
    exists (select 1 from dentro where nome = 'cambia_voce_movimenti') and to_regclass('public.cambi_voce') is not null),
  ('68-sito-orario.sql', 'l''orario del sito dalle ricorrenze di CORSI: le pagine si collegano ai corsi, solo dalla segreteria',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'sito_pagine' and column_name = 'corsi_collegati')
    and to_regprocedure('public.salva_corsi_sito(uuid,uuid[])') is not null
    -- Rilanciare 56 dopo 68 rimette la funzione pubblica senza la colonna: la riga torna «da lanciare».
    and exists (select 1 from pg_proc p where p.oid = to_regprocedure('public.sito_pagine_pubbliche()') and 'corsi_collegati' = any(p.proargnames))),
  ('69-orari-sito.sql', 'gli orari dei corsi per la pagina Orari del sito, con la data di modifica scritta dal database',
    exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'orari_sito'
            and has_function_privilege('anon', p.oid, 'execute'))
    and exists (select 1 from pg_trigger where tgname = 'ricorrenza_modificata' and not tgisinternal)),
  ('70-movimenti-persona.sql', 'lo storico dei movimenti collegato alla persona, con la traccia di chi l''ha fatto',
    exists (select 1 from dentro where nome = 'collega_movimenti_persona') and to_regclass('public.collegamenti_persona') is not null
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'movimenti' and column_name = 'persona_id')),
  ('70-movimenti-persona.sql', 'l''accento scritto come apostrofo dal vecchio programma («NICOLO''» = «Nicolò»)',
    exists (select 1 from dentro where nome = 'collegamento_token' and corpo like '%([aeiou])%')),
  ('71-pagato-vecchio-programma.sql', 'la lettura degli incassi del vecchio programma nella stagione, per il filtro «Pagato nel vecchio programma»',
    to_regprocedure('public.incassi_vecchio_programma()') is not null
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'movimenti' and column_name = 'persona_id')),
  ('71-pagato-vecchio-programma.sql', 'agosto nella stagione che inizia, come nell''app (src/lib/costi.ts)',
    exists (select 1 from dentro where nome = 'incassi_vecchio_programma' and corpo like '%12 months%')),
  ('72-movimenti-dalla-chat.sql', 'i movimenti registrati dalla chat con Claude: la chiave, il segno e i simili',
    to_regprocedure('public.registra_movimento_dalla_chat(jsonb)') is not null
    and to_regprocedure('public.movimenti_simili(text)') is not null
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'movimenti' and column_name = 'chiave_chat')),
  ('73-satispay.sql', 'il pagamento con Satispay dal modulo di iscrizione: importo dal listino, esito e ricevuta',
    to_regclass('public.pagamenti_satispay') is not null
    and to_regprocedure('public.emetti_ricevuta_satispay(jsonb,uuid)') is not null
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'pagamenti_satispay' and column_name = 'persona_id')),
  ('74-provenienza-richieste.sql', 'da dove arrivano le richieste: l''etichetta del link, «come ci hai conosciuto» e i conteggi',
    to_regclass('public.richieste_contate') is not null
    and to_regprocedure('public.richieste_da_dove(date,date)') is not null
    and exists (select 1 from pg_trigger where tgname = 'richieste_contate_nuova' and not tgisinternal)
    and exists (select 1 from pg_trigger where tgname = 'richieste_contate_scorda' and not tgisinternal)
    -- Rilanciare 06 dopo 74 rimette la invia_iscrizione che ignora le due chiavi: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%pulisci_provenienza%')),
  ('76-ricevute-email.sql', 'la ricevuta per email: gli invii, l''indirizzo dalla scheda e la soglia del giorno',
    to_regclass('public.invii_ricevute') is not null
    and to_regprocedure('public.indirizzo_ricevuta(uuid)') is not null
    and to_regprocedure('public.controlla_invio_ricevuta(uuid)') is not null
    and to_regprocedure('public.registra_invio_ricevuta(uuid,text,text,uuid,citext,text)') is not null
    -- La firma di prima la chiamava il browser: se c'è ancora, il file è quello vecchio.
    and to_regprocedure('public.registra_invio_ricevuta(uuid,text,text)') is null
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'invii_ricevute' and column_name = 'pdf_sha256')
    and to_regprocedure('public.esiti_invio_ricevuta(uuid)') is not null
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'impostazioni' and column_name = 'ricevute_email_dal')),
  ('78-tariffe-tecnici.sql', 'i dati e le tariffe dei tecnici: province, IBAN e tariffa oraria per corso',
    to_regclass('public.tariffe_istruttori') is not null
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'anagrafiche' and column_name = 'iban')),
  ('79-lettere-incarico.sql', 'le lettere d''incarico dei tecnici: una valida per stagione, fatte dalla funzione',
    to_regclass('public.lettere_incarico') is not null
    and to_regprocedure('public.fai_lettera_incarico(uuid,text,date,date,text,text,date,jsonb,jsonb)') is not null),
  ('80-ricevute-compensi.sql', 'le ricevute mensili dei compensi dei tecnici: una per mese, fatte e annullate dalle funzioni',
    to_regclass('public.ricevute_compensi') is not null
    and to_regprocedure('public.fai_ricevuta_compenso(uuid,date,jsonb,integer,integer,text,jsonb,text,date)') is not null
    and to_regprocedure('public.annulla_ricevuta_compenso(uuid)') is not null),
  ('81-compensi-pagati.sql', 'il compenso pagato in contabilità: la voce, il pagamento e le ricevute che tornano da pagare',
    to_regprocedure('public.paga_compensi(uuid[],date,uuid)') is not null
    and exists (select 1 from voci_contabili where nome = 'Compensi istruttori' and tipo = 'uscita' and di_sistema)
    and exists (select 1 from pg_trigger where tgname = 'compensi_tornano' and not tgisinternal)
    -- Rilanciare 80 dopo 81 rimette l'annullamento che non guarda il pagamento: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'annulla_ricevuta_compenso' and corpo like '%È pagata%')),
  ('82-manca-la-firma.sql', 'manca la firma: «a lezione basta uno» e chi non c''era',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'corsi' and column_name = 'basta_uno')
    and to_regprocedure('public.segna_istruttore_assente(uuid,uuid)') is not null),
  ('83-satispay-prima.sql', 'Satispay prima di mandare: il pagamento senza richiesta e la richiesta che lo prende',
    -- Dal 124 la funzione ha la chiave del browser come sesto argomento.
    (to_regprocedure('public.satispay_prepara_prima(uuid,text,text,text,text)') is not null
      or to_regprocedure('public.satispay_prepara_prima(uuid,text,text,text,text,uuid)') is not null)
    and to_regprocedure('public.satispay_stato_pagamento(uuid)') is not null
    and to_regprocedure('public.importo_corso(uuid,text,date)') is not null
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'pagamenti_satispay' and column_name = 'email')
    and exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'pagamenti_satispay' and column_name = 'preso_il')
    -- Rilanciare 06 o 74 dopo 83 rimette la invia_iscrizione che ignora il pagamento: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%pagamento_satispay%' and corpo like '%preso_il%')),
  ('84-avvisi-segreteria.sql', 'gli avvisi alla segreteria: indirizzi, registro e la famiglia che avvisa una volta',
    to_regclass('public.avvisi_indirizzi') is not null
    and to_regclass('public.avvisi_segreteria') is not null
    and to_regprocedure('public.avvisi_da_mandare()') is not null
    and to_regprocedure('public.avviso_mandato(uuid)') is not null
    and to_regprocedure('public.avviso_preso(uuid)') is not null
    and to_regprocedure('public.avvisi_non_mandati_oggi()') is not null
    -- Rilanciare 06, 74 o 83 dopo 84 rimette la invia_iscrizione che ignora l'invio: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%inv := %')
    and exists (select 1 from pg_constraint where conname = 'avvisi_segreteria_tipo_check' and pg_get_constraintdef(oid) like '%satispay_scarico%')),
  ('85-solleciti.sql', 'i solleciti su WhatsApp: chi ha sollecitato e quando',
    to_regclass('public.solleciti') is not null
    and to_regprocedure('public.segna_sollecito(uuid)') is not null
    and to_regprocedure('public.ultimo_sollecito(uuid)') is not null),
  ('86-ricevuta-una-volta.sql', 'una ricevuta fatta una volta sola: la chiave del modulo',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'ricevute' and column_name = 'chiave')
    and to_regprocedure('public.ricevuta_gia_fatta(uuid,uuid)') is not null
    -- Rilanciare 55 o 73 dopo 86 rimette le funzioni che ignorano la chiave: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome in ('emetti_ricevuta', 'fai_ricevuta') and corpo like '%ricevuta_gia_fatta%')
    and exists (select 1 from dentro where nome = 'emetti_ricevuta_satispay' and corpo like '%ricevuta_gia_fatta%')),
  ('87-solleciti-elenco.sql', 'i solleciti nell''elenco ISCRITTI: gli ultimi di tutti e Annulla',
    to_regprocedure('public.ultimi_solleciti()') is not null
    and to_regprocedure('public.togli_sollecito(uuid)') is not null),
  ('88-pagamento-una-volta.sql', 'un pagamento a mano registrato una volta sola: la chiave della ricevuta e il Satispay arrivato',
    -- Rilanciare 64 dopo 88 rimette la funzione che ignora chiave e Satispay: la riga torna «da lanciare».
    exists (select 1 from dentro where nome = 'registra_pagamento_diretto' and corpo like '%chiave_ricevuta%' and corpo like '%pagamenti_satispay%')),
  ('89-pagamento-diventa-ricevuta.sql', 'il pagamento a mano diventa ricevuta, e torna se la ricevuta si annulla',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'pagamenti_diretti' and column_name = 'ricevuta_id')
    and to_regprocedure('public.emetti_ricevuta_da_pagamento(jsonb,uuid)') is not null
    -- Rilanciare 55 dopo 89 rimette l'annullo che lascia il pagamento a mano annullato: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'annulla_ricevuta' and corpo like '%pagamenti_diretti%')),
  ('91-richieste-accolte-restano.sql', 'una richiesta accolta non si elimina finché c''è la scheda',
    exists (select 1 from pg_policies where tablename = 'richieste_iscrizione' and policyname = 'richieste_cancella' and qual like '%accolta%')
    and not has_table_privilege('authenticated', 'public.richieste_iscrizione', 'update')),
  ('92-ricevuta-cassa-chiusa.sql', 'i contanti di un giorno di cassa chiusa non entrano dalla ricevuta, e la segreteria sa fin quando è chiusa',
    to_regprocedure('public.cassa_contanti_chiusa_fino()') is not null
    and exists (select 1 from dentro where nome = 'fai_ricevuta' and corpo like '%cassa_giorno_chiuso%')
    -- Rilanciare 86 o 89 dopo 92 rimette le funzioni che non guardano il giorno chiuso: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'emetti_ricevuta' and corpo like '%fai_ricevuta%')
    and exists (select 1 from dentro where nome = 'emetti_ricevuta_da_pagamento' and corpo like '%fai_ricevuta%')),
  ('93-ricevuta-data-numero.sql', 'la ricevuta non si fa nel futuro, e il numero a mano solo in un anno senza ricevute',
    -- Rilanciare 92 dopo 93 rimette la fai_ricevuta senza data né numero: la riga torna «da lanciare».
    exists (select 1 from dentro where nome = 'fai_ricevuta' and corpo like '%contabilita_oggi%' and corpo like '%cassa_giorno_chiuso%')
    and exists (select 1 from dentro where nome = 'emetti_ricevuta' and corpo like '%fai_ricevuta%')),
  ('94-disattiva-chiude-iscrizioni.sql', 'disattivare una scheda chiude le sue iscrizioni',
    exists (select 1 from pg_trigger where tgname = 'persone_iscrizioni_disattivata' and tgrelid = 'public.persone'::regclass)),
  ('95-certificato-piu-lontano.sql', 'accogliendo vince il certificato che scade dopo',
    to_regprocedure('public.accogli_iscrizione(uuid, uuid, date)') is not null and to_regprocedure('public.accogli_iscrizione(uuid, uuid)') is null),
  ('96-compensi-extra.sql', 'la ricevuta di compenso extra: più d''una per tecnico e mese, accanto a quella del mese',
    exists (select 1 from information_schema.columns
            where table_schema = 'public' and table_name = 'ricevute_compensi' and column_name = 'extra')
    and to_regprocedure('public.fai_ricevuta_compenso_extra(uuid,date,text,integer)') is not null
    and to_regprocedure('public.modifica_ricevuta_compenso_extra(uuid,text,integer)') is not null
    and exists (select 1 from pg_indexes where indexname = 'ricevute_compensi_valida' and indexdef like '%extra IS NULL%')
    -- Rilanciare 80 o 81 dopo 96 rimette le funzioni che non sanno delle extra: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'fai_ricevuta_compenso' and corpo like '%r.extra is null%')
    and exists (select 1 from dentro where nome = 'paga_compensi' and corpo like '%x.extra%')),
  ('97-satispay-scarico.sql', 'i pagamenti Satispay del negozio entrano da soli in contabilità',
    to_regclass('public.satispay_negozio') is not null and to_regprocedure('public.satispay_negozio_applica(boolean)') is not null
    and exists (select 1 from casse where nome = 'Satispay')
    and to_regprocedure('public.satispay_scarico_avvisa(jsonb,text)') is not null),
  ('97-satispay-scarico.sql', 'lo scarico Satispay tiene la descrizione del pagamento',
    exists (select 1 from information_schema.columns where table_name = 'satispay_negozio' and column_name = 'descrizione')
    and exists (select 1 from dentro where nome = 'satispay_negozio_salva' and corpo like '%descrizione = coalesce(s.descrizione%')),
  ('97-satispay-scarico.sql', 'lo scarico Satispay scrive anche con safeupdate',
    exists (select 1 from dentro where nome = 'satispay_negozio_applica' and corpo like '%primo_fatto = true where id%')
    and exists (select 1 from dentro where nome = 'satispay_scarico_segna' and corpo like '%where id%')
    and exists (select 1 from dentro where nome = 'satispay_scarico_ripresa' and corpo like '%where id%')),
  ('98-quote-persona.sql', 'le quote e i corsi scritti a mano hanno la persona',
    to_regprocedure('public.cambia_voce_movimenti(uuid[],uuid,uuid)') is not null
    and to_regprocedure('public.voce_vuole_persona(text,uuid)') is not null
    -- Rilanciare 60 o 70 dopo 98 rimette le funzioni senza la persona (in 70 anche `collegamento_perche`): la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'registra_movimento' and corpo like '%voce_vuole_persona%')
    and exists (select 1 from dentro where nome = 'storico_persona' and corpo like '%prima-nota:%')
    and not exists (select 1 from dentro where nome = 'collegamento_perche' and corpo like '%non viene dal vecchio programma%')
    -- Rilanciare 67 dopo 98 rimette la versione a due argomenti accanto a questa: l'app non sa più quale chiamare.
    and to_regprocedure('public.cambia_voce_movimenti(uuid[],uuid)') is null),
  ('99-email-unica.sql', 'una sola email per persona: unica solo per chi ha un accesso, la stessa per ricevute e avvisi',
    exists (select 1 from pg_indexes where indexname = 'persone_email_unica' and indexdef like '%ruolo%')
    -- Rilanciare 45, 53, 90 o 95 dopo 99 rimette le funzioni che scrivono il contatto: la riga torna «da lanciare».
    and not exists (select 1 from dentro where nome in ('accogli_iscrizione', 'unisci_persone') and corpo like '%email_contatto%')
    and exists (select 1 from dentro where nome = 'indirizzo_ricevuta' and corpo not like '%email_contatto%')),
  ('100-nucleo.sql', 'il nucleo familiare sul database',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'persone' and column_name = 'nucleo')
    and to_regprocedure('public.metti_nel_nucleo(uuid,uuid)') is not null
    and to_regprocedure('public.togli_dal_nucleo(uuid)') is not null
    and to_regprocedure('public.rendi_titolare(uuid)') is not null
    -- Rilanciare 45, 84, 95 o 99 dopo 100 rimette le funzioni senza il nucleo: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'unione_possibile' and corpo like '%nucleo%')
    and exists (select 1 from dentro where nome = 'accogli_iscrizione' and corpo like '%nucleo_di%')
    and exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%nucleo_di%')),
  ('101-iscritto.sql', 'l''area degli iscritti sul database',
    to_regclass('public.presenze_segnalate') is not null
    and to_regprocedure('public.iscritto_scheda(uuid)') is not null
    and to_regprocedure('public.iscritto_lezioni(uuid,date,date)') is not null
    and to_regprocedure('public.iscritto_presenze(uuid,integer)') is not null
    and to_regprocedure('public.iscritto_ricevute(uuid)') is not null
    and to_regprocedure('public.iscritto_nucleo(uuid)') is not null
    and to_regprocedure('public.iscritto_titolare(uuid)') is not null
    and to_regprocedure('public.iscritto_aggiunte(uuid)') is not null
    and to_regprocedure('public.iscritto_dati_del_nucleo(uuid)') is not null
    and to_regprocedure('public.iscritto_segnala(uuid,uuid,text)') is not null
    and to_regprocedure('public.iscritto_segnalate(uuid)') is not null
    -- Rilanciare 55 dopo 101 rimette il primo accesso senza gli iscritti: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'collega_utente' and corpo like '%iscritto%')),
  ('102-certificato-iscritto.sql', 'l''iscritto manda il suo certificato',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'schede_iscritti' and column_name = 'certificato_in_attesa')
    and to_regprocedure('public.iscritto_manda_certificato(uuid,text)') is not null
    and to_regprocedure('public.conferma_certificato_iscritto(uuid,date)') is not null
    and to_regprocedure('public.rifiuta_certificato_iscritto(uuid)') is not null
    -- Rilanciare 45, 99 o 101 dopo 102 rimette le funzioni senza il file in attesa: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'pulisci_certificati' and corpo like '%certificato_in_attesa%')
    and exists (select 1 from dentro where nome = 'unisci_persone' and corpo like '%unisci_persone_0%')
    and exists (select 1 from dentro where nome = 'iscritto_scheda_di' and corpo like '%certificato_in_attesa_il%')),
  ('103-saldo-satispay.sql', 'il saldo della quota con Satispay',
    exists (select 1 from information_schema.columns where table_name = 'pagamenti_satispay' and column_name = 'saldo_di')
    and to_regprocedure('public.satispay_prepara_saldo(uuid,uuid)') is not null
    and to_regprocedure('public.satispay_saldo_stato(uuid,uuid)') is not null),
  ('104-importa-banca.sql', 'si può annullare in un colpo un''intera importazione dal file della banca',
    to_regprocedure('public.annulla_importazione_banca(timestamptz)') is not null),
  ('107-sito-accessibilita.sql', 'la Dichiarazione di accessibilità del sito, con la voce nel footer',
    exists (select 1 from sito_pagine where slug = 'dichiarazione-accessibilita' and di_legge)
    and exists (select 1 from sito_menu m join sito_pagine p on p.id = m.pagina_id where p.slug = 'dichiarazione-accessibilita' and m.dove = 'footer')
    and exists (select 1 from dentro where nome = 'salva_menu_sito' and corpo like '%pag.di_legge%')),
  ('116-satispay-separato.sql', 'Satispay separato dal Conto Corrente: cassa dal 2025, candidati solo in Satispay',
    exists (select 1 from casse where nome = 'Satispay' and dal <= date '2025-01-01')
    -- Il 132 riscrive queste funzioni senza candidati: vale anche il suo corpo.
    and exists (select 1 from dentro where nome = 'satispay_negozio_applica' and (corpo like '%from casse where nome = ''Satispay''%' or corpo like '%nel_versamento%'))
    and exists (select 1 from dentro where nome = 'satispay_scollega' and (corpo like '%c.nome = ''Satispay''%' or corpo like '%nel_versamento%'))),
  ('114-importazioni.sql', 'IMPORTAZIONI: gruppi Satispay, «Non è questo», movimenti della banca già scritti',
    to_regclass('public.banca_coperti') is not null
    and exists (select 1 from dentro where nome = 'banca_non_e_questo')
    -- Dal 132 Satispay non collega più movimenti: niente da tenere lontano dalla banca.
    and exists (select 1 from dentro where nome = 'satispay_scarico_stato' and (corpo like '%m.banca_chiave is null%' or corpo like '%''da_decidere'', ''[]''::jsonb%'))
    and exists (select 1 from dentro where nome = 'satispay_negozio_applica' and (corpo like '%m.banca_chiave is null%' or corpo like '%nel_versamento%'))),
  ('112-sito-accessibilita-agid.sql', 'la traccia della Dichiarazione di accessibilità ha le parti AgID (norma, data di redazione, tempo di risposta, segnalazione)',
    not exists (select 1 from sito_pagine
                 where slug = 'dichiarazione-accessibilita' and pubblicato is null
                   and bozza like '%Data dell’ultima verifica: [DA COMPILARE%' and bozza not like '%EN 301 549%')),
  ('109-privilegi-e-certificati.sql', 'anon e authenticated non possono svuotare le tabelle, e i file del certificato in attesa hanno un tetto',
    not exists (select 1 from pg_class c, unnest(array['anon', 'authenticated']) r, unnest(array['TRUNCATE', 'TRIGGER', 'REFERENCES']) p
                 where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and has_table_privilege(r, c.oid, p))
    and exists (select 1 from pg_trigger where tgname = 'limita_file_certificato' and not tgisinternal)),
  ('110-tetto-certificato-messaggio.sql', 'il tetto ai file del certificato scatta con un codice suo (Storage lascia passare il testo) e solo per chi può caricare',
    exists (select 1 from dentro where nome = 'limita_file_certificato' and corpo like '%54000%' and corpo like '%iscritto_puo_mandare%')),
  ('111-iscrizione-troppo-grande.sql', 'una richiesta d''iscrizione enorme si rifiuta all''ingresso',
    exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%pg_column_size(dati)%')),
  ('113-genitore-non-iscritto.sql', 'la segreteria aggiunge il genitore non iscritto come titolare del nucleo dei figli',
    exists (select 1 from dentro where nome = 'aggiungi_genitore' and corpo like '%genitore_non_iscritto%')
    and exists (select 1 from pg_trigger where tgname = 'iscrizioni_togli_genitore_non_iscritto' and not tgisinternal)),
  ('115-carta.sql', 'si paga anche con la carta nel modulo di iscrizione (PayPal)',
    to_regprocedure('public.carta_esito(text, text)') is not null
    and exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%con la carta%')
    and to_regprocedure('public.pagamento_prima(text, uuid, text, text, text, text, uuid)') is not null),
  ('117-gare.sql', 'le gare, con la quota a voci, chi accompagna, gli atleti e l''incasso in CONTABILITÀ',
    exists (select 1 from dentro where nome = 'incassa_gara' and corpo like '%registra_pagamento_diretto%')
    and exists (select 1 from pg_trigger where tgname = 'gare_atleti_unione' and not tgisinternal)),
  ('118-chiusure.sql', 'le chiusure della palestra, che annullano le lezioni di un periodo e si tolgono',
    to_regclass('public.chiusure_lezioni') is not null
    and to_regprocedure('public.togli_chiusura(uuid)') is not null
    and exists (select 1 from pg_trigger where tgname = 'sessioni_in_chiusura' and not tgisinternal)),
  ('119-abbina-movimenti.sql', 'i movimenti non identificati propongono le persone anche dal genitore, dal codice fiscale e dall''importo',
    to_regclass('public.movimenti_codici_letti') is not null
    and exists (select 1 from dentro where nome = 'abbina_pagatori_movimento')
    and exists (select 1 from dentro where nome = 'abbina_testo_banca')),
  ('120-abbina-cognome-nome-corso.sql', 'i movimenti non identificati propongono le persone anche dal solo cognome e dal nome col corso',
    exists (select 1 from dentro where nome = 'abbina_pagatori_movimento' and corpo like '%nome e corso%')),
  ('121-punteggio-movimenti.sql', 'i movimenti non identificati scelgono la persona con un punteggio, e preselezionano solo il primo «sicuro»',
    exists (select 1 from dentro where nome = 'abbina_pagatori_movimento' and corpo like '%ci := array%')),
  ('122-avvisi-senza-quote.sql', 'una quota o un corso pagati dal telefono non sono un «pagamento senza richiesta»',
    exists (select 1 from dentro where nome = 'avvisi_da_mandare' and corpo like '%s.persona_id is null%')),
  ('123-quadratura-banca.sql', 'il saldo dell''estratto della banca mese per mese, per la quadratura del Conto Corrente',
    to_regclass('public.saldo_banca') is not null
    and exists (select 1 from pg_constraint where conname = 'saldo_banca_torna')
    and exists (select 1 from dentro where nome = 'saldo_banca_chi_verifica' and corpo like '%impronta_verifica := null%')),
  ('124-dominio-sale.sql', 'nessun tablet con l''email sul dominio vecchio (non registrato)',
    not exists (select 1 from auth.users u join postazioni p on p.utente_id = u.id where u.email ilike '%@sale.ods-corsi.it')),
  ('125-satispay-chiave.sql', 'il pagamento Satispay (e della carta) lo prende solo il browser che ha pagato',
    to_regprocedure('public.satispay_prepara_prima(uuid,text,text,text,text,uuid)') is not null
    and to_regprocedure('public.satispay_prepara_prima(uuid,text,text,text,text)') is null
    -- Rilanciare 83 o 115 dopo 125 rimette l'invia_iscrizione che non guarda la chiave: la riga torna «da lanciare».
    and exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%chiave_pag%')),
  ('126-metodi-pagamento.sql', 'i metodi di pagamento che la segreteria spegne (REGOLE → COME SI PAGA)',
    exists (select 1 from information_schema.columns where table_name = 'impostazioni' and column_name = 'metodi_spenti')
    and to_regprocedure('public.metodi_spenti()') is not null),
  ('127-verbali.sql', 'i verbali delle riunioni (VERBALI)',
    to_regclass('public.verbali') is not null
    and to_regprocedure('public.firma_verbale(uuid,date)') is not null),
  ('128-ricevuta-pagamento-perso.sql', 'la ricevuta non rifà i soldi di un pagamento a mano',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'pagamenti_diretti' and column_name = 'chiave_ricevuta')
    and exists (select 1 from pg_trigger where tgname = 'ricevute_non_due_volte')
    and coalesce((select pg_get_functiondef(to_regprocedure('public.registra_pagamento_diretto(jsonb)'))), '') like '%creato_da, chiave_ricevuta%'),
  ('129-metodo-spento-nel-database.sql', 'un metodo di pagamento online spento lo ferma anche il database',
    exists (select 1 from pg_trigger where tgname = 'pagamenti_satispay_metodo_acceso' and tgrelid = 'public.pagamenti_satispay'::regclass)),
  ('131-quadratura-nel-database.sql', 'un mese della banca si verifica solo se torna, e torna da verificare se cambia il mese prima',
    exists (select 1 from dentro where nome = 'saldo_banca_regole' and corpo like '%Da classificare%')
    and exists (select 1 from pg_trigger where tgname = 'saldo_banca_mese_dopo')),
  ('132-satispay-solo-chi-ha-pagato.sql', 'lo scarico Satispay dice solo chi ha pagato: niente movimenti, la cassa Satispay chiusa',
    exists (select 1 from pg_trigger where tgname = 'movimenti_cassa_satispay_chiusa' and not tgisinternal)
    and exists (select 1 from dentro where nome = 'satispay_negozio_applica' and corpo like '%nel_versamento%')
    and exists (select 1 from dentro where nome = 'satispay_scarico_avvisa' and corpo like '%errore is null%')
    and exists (select 1 from voci_contabili where nome = 'Incassi Satispay')),
  ('133-verbali-semplici.sql', 'un verbale si firma col solo PDF firmato, senza ore, luogo, presidente e presenti',
    exists (select 1 from dentro where nome = 'firma_verbale' and corpo like '%Per firmare serve il PDF%' and corpo not like '%ora d’inizio%')),
  ('134-banca-coperti-incassi.sql', 'un bonifico della banca già in una ricevuta o in un pagamento a mano resta coperto da quello, senza fermare l''import',
    exists (select 1 from information_schema.columns where table_name = 'banca_coperti' and column_name = 'con_id' and data_type = 'text')
    and exists (select 1 from dentro where nome = 'banca_segna_coperti' and corpo like '%incasso:diretto:%')),
  -- Rifà `annulla_movimento` (60) e `annulla_ricevuta` (89): rilanciando quelli, il controllo torna «manca».
  ('135-assegna-movimento.sql', 'il bonifico collegato si assegna a quota e corsi, e da lì la ricevuta, senza contare due volte i soldi',
    to_regprocedure('public.assegna_movimento(uuid,jsonb)') is not null
    and to_regprocedure('public.emetti_ricevuta_da_movimento(jsonb,uuid)') is not null
    and to_regprocedure('public.abbina_ricevuta_movimento(uuid,uuid)') is not null
    and exists (select 1 from dentro where nome = 'annulla_movimento' and corpo like '%Annulla prima la ricevuta%')
    and exists (select 1 from dentro where nome = 'annulla_ricevuta' and corpo like '%movimento_id is null%')
    and exists (select 1 from dentro where nome = 'annulla_ricevuta' and corpo like '%select x.movimento_id from ricevute x%')
    and exists (select 1 from pg_trigger where tgname = 'assegnazione_solo_dal_movimento')
    and exists (select 1 from pg_trigger where tgname = 'movimento_assegnato_resta')),
  -- Rifà `assegna_movimento` (135) e `incassi_vecchio_programma` (71): rilanciando quelli, il controllo torna «manca».
  ('136-assegna-una-volta.sql', 'un bonifico assegnato non si scrive due volte, la quota non supera il listino, e il vecchio programma lo sa',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'pagamenti_diretti' and column_name = 'chiave')
    and exists (select 1 from dentro where nome = 'assegna_movimento' and corpo like '%Alla quota mancano%' and corpo like '%x.chiave = k%')
    and coalesce((select pg_get_function_result(to_regprocedure('public.incassi_vecchio_programma()'))), '') like '%assegnato%'),
  -- Rifà `fai_ricevuta` (93): rilanciando la 93 (o la 92), il controllo torna «manca».
  ('137-annuale-tre-rate.sql', 'la ricevuta di un annuale non si emette con più di 3 rate',
    exists (select 1 from dentro where nome = 'fai_ricevuta' and corpo like '%al massimo 3 rate%' and corpo like '%contabilita_oggi%')),
  -- Rifà `avvisi_da_mandare` (122) e `avviso_da_registro` (84): rilanciando quelli, il controllo torna «manca».
  ('139-avviso-certificato.sql', 'un certificato mandato dall''area iscritti fa partire un''email alla segreteria',
    exists (select 1 from dentro where nome = 'avvisi_da_mandare' and corpo like '%''certificato:''%')
    and exists (select 1 from dentro where nome = 'avviso_da_registro' and corpo like '%''certificato''%')),
  -- Rifà `fai_ricevuta_compenso` (96): rilanciando 80 o 96, il controllo torna «manca».
  ('140-compenso-arrotondamento.sql', 'l''importo di una riga del compenso si divide per 60 alla fine, come nell''app',
    exists (select 1 from dentro where nome = 'fai_ricevuta_compenso' and corpo like '%::numeric * (t->>''centesimi_ora'')::int / 60)%')),
  -- Rifà `iscrizioni_regole` (49), le schede dell'area iscritti (102) e avvolge `invia_iscrizione`: rilanciando quelli, il controllo torna «manca».
  ('141-certificato-dopo.sql', 'ci si iscrive anche senza certificato, con un termine per portarlo',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'schede_iscritti' and column_name = 'certificato_entro')
    and exists (select 1 from dentro where nome = 'iscrizioni_regole' and corpo like '%certificato_giorni%')
    and exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo ~ 'invia_iscrizione_[0-9]+\(dati\)')
    and exists (select 1 from dentro where nome = 'iscritto_scheda_di' and corpo like '%certificato_termine%')
    and to_regprocedure('public.certificati_con_pin(text,uuid)') is not null
    and exists (select 1 from pg_trigger where tgname = 'richieste_accolta_termine')),
  ('142-certificato-link.sql', 'il certificato si carica da un link, senza password',
    to_regclass('public.link_certificato') is not null
    and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'schede_iscritti' and column_name = 'certificato_in_attesa_scade')
    and to_regprocedure('public.link_manda_certificato(uuid,text,date)') is not null
    and to_regprocedure('public.segna_sollecito_link(uuid,uuid)') is not null
    and exists (select 1 from pg_trigger where tgname = 'schede_chiude_link')),
  ('143-solleciti-certificato.sql', 'i solleciti del certificato partono da soli per email',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'impostazioni' and column_name = 'solleciti_momenti')
    and to_regprocedure('public.solleciti_certificato_dovuti()') is not null
    and to_regprocedure('public.sospendi_solleciti(uuid,boolean)') is not null
    and exists (select 1 from dentro where nome = 'avvisi_da_mandare' and corpo like '%sollecito_certificato%')
    and exists (select 1 from dentro where nome = 'avviso_da_registro' and corpo like '%sollecito_ancora_dovuto%')
    and exists (select 1 from dentro where nome = 'avviso_mandato' and corpo like '%solleciti%')),
  -- Rifà `banca_segna_coperti` (114, 134): rilanciando quelli, il controllo torna «manca».
  ('144-banca-ricevuta-a-rate.sql', 'un bonifico della banca che paga una ricevuta in più rate la copre intera, senza contare due volte',
    exists (select 1 from pg_indexes where indexname = 'banca_coperti_una_ricevuta')
    and exists (select 1 from dentro where nome = 'banca_segna_coperti' and corpo like '%^ricevuta:%')),
  -- Rifà funzioni di 04, 05, 22 e 101: rilanciando quelli, il controllo torna «manca».
  ('145-doppio-turno.sql', 'chi è presente a un turno non è nell''appello dell''altro dello stesso giorno',
    exists (select 1 from dentro where nome = 'presente_altrove')
    and exists (select 1 from dentro where nome = 'elenco_sala' and corpo like '%presente_altrove%')
    and exists (select 1 from dentro where nome = 'lezioni_sala' and corpo like '%presente_altrove%')
    and exists (select 1 from dentro where nome = 'appello_con_pin' and corpo like '%presente_altrove%')
    and exists (select 1 from dentro where nome = 'segna_con_pin' and corpo like '%presente_altrove%')
    and exists (select 1 from dentro where nome = 'segna_dal_tablet' and corpo like '%altro_turno%')
    and exists (select 1 from dentro where nome = 'statistiche' and corpo like '%presente_altrove%')
    and exists (select 1 from dentro where nome = 'iscritto_presenze' and corpo like '%presente_altrove%')
    and exists (select 1 from dentro where nome = 'frequenze' and corpo like '%bool_or%')),
  -- Rifà funzioni di 103, 105, 106 e 141: rilanciando quelli, il controllo torna «manca».
  ('146-pagato-in-segreteria.sql', 'quel che la segreteria ha già (bonifico assegnato, pagamento a mano) conta anche per l''iscritto',
    exists (select 1 from dentro where nome = 'quota_della_segreteria')
    and exists (select 1 from dentro where nome = 'quota_importo' and corpo like '%quota_in_segreteria%')
    and exists (select 1 from dentro where nome = 'saldo_mancano' and corpo like '%quota_in_segreteria%')
    and exists (select 1 from dentro where nome = 'corso_importo' and corpo like '%corso_in_segreteria%')
    and exists (select 1 from dentro where nome = 'satispay_corsi_chi' and corpo like '%corso_in_segreteria%')
    and exists (select 1 from dentro where nome = 'iscritto_scheda_di' and corpo like '%quota_della_segreteria%')),
  -- Rifà due funzioni del 77: rilanciando quello, il controllo torna «manca».
  ('147-chat-bonifici-assegnati.sql', 'nei conti della chat un bonifico assegnato conta una volta sola',
    coalesce((select pg_get_function_result(to_regprocedure('public.chat_ricevute()'))), '') like '%movimento_id%'
    and coalesce((select pg_get_function_result(to_regprocedure('public.chat_pagamenti_diretti()'))), '') like '%movimento_id%'),
  -- Rifà `accogli_iscrizione` di 100: rilanciando 06, 44, 45, 53, 90, 95, 99 o 100, il controllo torna «manca».
  ('148-nome-compatto.sql', 'accogliere riconosce lo stesso nome scritto con un altro apostrofo, accento o trattino',
    exists (select 1 from dentro where nome = 'nome_compatto')
    and exists (select 1 from dentro where nome = 'accogli_iscrizione' and corpo like '%nome_compatto(p.cognome) = nome_compatto(r.cognome)%')),
  -- Rifà `anteprima_unione` del 29: rilanciando quello, il controllo torna «manca».
  ('149-unione-non-si-ferma.sql', 'unire due schede non si ferma su presenze segnalate e pagamenti online in attesa; l''anteprima conta di più',
    exists (select 1 from pg_trigger where tgname = 'presenze_segnalate_unione')
    and exists (select 1 from pg_trigger where tgname = 'pagamenti_satispay_unione')
    and exists (select 1 from dentro where nome = 'anteprima_unione' and corpo like '%pagamentiOnline%')),
  ('150-corso-archiviato-il.sql', 'i conti di un corso archiviato si fermano al giorno dell''archiviazione',
    exists (select 1 from pg_trigger where tgname = 'corsi_archiviato_il' and tgrelid = 'public.corsi'::regclass)),
  -- Rifà `abbina_ricevuta_movimento` del 135: se si rilancia 135 dopo, va rilanciato anche questo.
  ('151-abbina-famiglia-da-classificare.sql', 'il bonifico del genitore o Da classificare si abbina alla ricevuta in Bonifico',
    position('da_classificare' in pg_get_functiondef('public.abbina_ricevuta_movimento(uuid,uuid)'::regprocedure)) > 0),
  -- Rifà funzioni di 105, 106 e 146: rilanciando quelli, il controllo torna «manca».
  ('152-corso-gia-pagato.sql', '«questo corso è già pagato» nel database come in segreteria (nomi del listino, voci che partono domani, fuori app fino a fine stagione)',
    exists (select 1 from dentro where nome = 'nomi_del_corso')
    and exists (select 1 from dentro where nome = 'corso_in_segreteria' and corpo like '%nome_corso%')
    and exists (select 1 from dentro where nome = 'corso_importo' and corpo like '%nomi_del_corso%' and corpo like '%corso_in_segreteria%')
    and exists (select 1 from dentro where nome = 'quota_importo' and corpo like '%fine_fuori_app%' and corpo like '%quota_in_segreteria%')
    and exists (select 1 from dentro where nome = 'satispay_corsi_chi' and corpo like '%senzaPrezzoVaBene%' and corpo like '%corso_in_segreteria%')),
  -- Rifà `abbina_ricevuta_movimento` del 151: se si rilancia 135 o 151 dopo, va rilanciato anche questo.
  ('153-collegati-prima-nome.sql', 'un Da classificare si abbina solo se la causale nomina la famiglia della ricevuta',
    position('parole_pagatori(m.descrizione)' in pg_get_functiondef('public.abbina_ricevuta_movimento(uuid,uuid)'::regprocedure)) > 0),
  ('154-compensi-dal-bonifico.sql', 'i compensi si pagano con un bonifico già in banca',
    to_regprocedure('public.abbina_compensi_movimento(uuid[],uuid)') is not null),
  ('155-sicuro-nome-intero.sql', 'chi è già iscritto, col nome intero nella causale, è «sicuro»',
    exists (select 1 from dentro where nome = 'abbina_pagatori_movimento' and corpo like '%not o.gi or o.cm = ''nome intero''%')),
  -- Rifà `nome_corso` e `nomi_del_corso` del 152: se si rilancia 152 dopo, va rilanciato anche questo.
  ('156-piu-corsi.sql', '«Annuale più corsi» paga ogni annuale anche per l''area iscritti, e lo sconto famiglia non è del nome',
    exists (select 1 from dentro where nome = 'nomi_del_corso' and corpo like '%più corsi%')
    and exists (select 1 from dentro where nome = 'nome_corso' and corpo like '%sconto famiglia%')),
  -- Rifà `assegna_movimento` del 136: se si rilancia 135 o 136 dopo, va rilanciato anche questo.
  ('157-vestiario-dal-bonifico.sql', 'il bonifico salda l''ordine del vestiario che copre tutto',
    to_regprocedure('public.ordini_vestiario_da_saldare()') is not null
    and exists (select 1 from dentro where nome = 'assegna_movimento' and corpo like '%ordine_vestiario_assegnato%')
    and exists (select 1 from information_schema.columns where table_name = 'pagamenti_diretti' and column_name = 'ordine_vestiario')),
  -- Rifà `cerca_pagatori` del 55: se si rilancia 55 dopo, va rilanciato anche questo.
  ('158-cerca-pagatori-ruolo.sql', 'la ricerca per nome dice il ruolo, e due omonimi si distinguono',
    exists (select 1 from information_schema.parameters p join information_schema.routines r on r.specific_name = p.specific_name
            where r.routine_schema = 'public' and r.routine_name = 'cerca_pagatori' and p.parameter_mode = 'OUT' and p.parameter_name = 'ruolo')),
  -- Rifà `candidati_persona_movimento` del 70: se si rilancia 70 dopo, va rilanciato anche questo.
  ('159-candidati-dal-testo.sql', '«Chi e per cosa» suggerisce chi ha nome e cognome nel testo del bonifico',
    to_regprocedure('public.collegamento_testo(text)') is not null
    and exists (select 1 from dentro where nome = 'candidati_persona_movimento' and corpo like '%collegamento_testo%')),
  ('160-abbina-pagatori-testo.sql', 'l''import della banca propone chi è nel testo del bonifico (nome intero o genitore)',
    to_regprocedure('public.abbina_pagatori_testo(text)') is not null),
  -- Rifà `abbina_pagatori_movimento` del 155 e `abbina_testo_banca` del 121: se si rilancia 121 o 155 dopo, va rilanciato anche questo.
  ('161-genitore-senza-parole.sql', 'un genitore di sola punteggiatura non è nel testo di ogni bonifico',
    exists (select 1 from dentro where nome = 'abbina_pagatori_movimento' and corpo like '%cardinality(parole_pagatori(a.genitore_nome%')
    and exists (select 1 from dentro where nome = 'abbina_testo_banca' and corpo like '%cardinality(parole_pagatori(a.genitore_nome%')),
  -- Rifà `abbina_pagatori_movimento` e `abbina_testo_banca` del 161, `abbina_pagatori_testo` del 160 e `abbina_ricevuta_movimento` del 153.
  ('162-genitore-una-parola.sql', 'il genitore vale solo con almeno una lettera nel nome e una nel cognome',
    (select count(*) from dentro where nome in ('abbina_pagatori_movimento', 'abbina_testo_banca', 'abbina_pagatori_testo')
       and corpo like '%a.genitore_nome ~ ''[[:alpha:]]'' and a.genitore_cognome ~ ''[[:alpha:]]''%') = 3
    and exists (select 1 from dentro where nome = 'abbina_ricevuta_movimento' and corpo like '%x.g ~ ''[[:alpha:]]''%')),
  -- Avvolge `invia_iscrizione` di 141, e con la catena vuole anche `certificato_dopo`: rilanciando 06 o 125, il controllo torna «manca».
  ('163-come-paga.sql', 'nell''iscrizione online si sceglie bonifico o contanti, la ricevuta è facoltativa',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'richieste_iscrizione' and column_name = 'come_paga')
    and exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'invia_iscrizione' and prosrc like '%come_paga%')
    and exists (select 1 from dentro where nome = 'invia_iscrizione' and corpo like '%certificato_dopo%')
    and to_regprocedure('public.richieste_con_ricevuta()') is not null),
  -- Rilanciando 102 dopo, `unisci_persone` torna quella senza le tre colonne: il controllo dice «manca».
  ('164-unione-tiene-anagrafica.sql', 'unire due schede tiene provincia, provincia di nascita e IBAN',
    exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'unisci_persone' and prosrc like '%iban = coalesce(r.iban, v.iban)%')),
  -- Rilanciando 131 dopo, `saldo_banca_regole` torna a contare i soli movimenti: il controllo dice «manca».
  ('165-quadratura-come-contabilita.sql', 'la verifica col saldo della banca conta anche ricevute e pagamenti a mano',
    exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'saldo_banca_regole' and prosrc like '%from pagamenti_diretti d%')),
  -- Rifà funzioni di 21 e 145: rilanciando quelli, il controllo torna «manca».
  ('166-pin-nella-finestra.sql', 'dal tablet col PIN l''appello si segna solo nella finestra della lezione',
    (select count(*) = 4 from pg_proc where pronamespace = 'public'::regnamespace
      and proname in ('segna_con_pin', 'aggiungi_prova_con_pin', 'segna_prova_con_pin', 'elenco_sala')
      and prosrc like '%lezione_nella_finestra%')),
  -- Rifà `accogli_iscrizione` di 148: rilanciando 06, 44, 45, 53, 90, 95, 99, 100 o 148 dopo, il controllo torna «manca».
  ('167-accogli-senza-presa-account.sql', 'accogliere non scrive l''email di chi scrive sulla scheda di un omonimo',
    exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'accogli_iscrizione' and prosrc like '%case when contatti then coalesce(email, r.email)%')),
  -- Rilanciando 02 dopo, la tabella torna con i grant ad authenticated (l'RLS la tiene chiusa lo stesso): il controllo dice «manca».
  ('168-limite-frequenza.sql', 'un limite alle richieste a raffica sui pagamenti online',
    exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'limite_frequenza')
    and not has_function_privilege('authenticated', 'public.limite_frequenza(text, text, integer, integer)', 'execute')
    and not has_table_privilege('authenticated', 'public.limite_frequenza_conti', 'select, insert, update, delete')),
  ('169-movimenti-stampati.sql', 'la casella «Stampato» sui movimenti di CONTABILITÀ',
    exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'segna_stampati')
    and not has_table_privilege('authenticated', 'public.movimenti_stampati', 'insert, update, delete')),
  -- Rifà `importa_tessere` di 61: rilanciando 61 dopo, il controllo torna «manca».
  ('170-tessere-rasd-sostituisce.sql', 'l''import del RASD sostituisce la tessera scritta a mano',
    exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'importa_tessere' and prosrc like '%on conflict (persona_id, ente, tipo, dal) do update%')),
  ('171-voci-fisse.sql', 'il segno «costo fisso» sulle voci di uscita, per la proiezione in BILANCIO',
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'voci_contabili' and column_name = 'fissa')
    and exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'imposta_voce_fissa')
    and not has_function_privilege('anon', 'public.imposta_voce_fissa(uuid, boolean)', 'execute')),
  -- Rifà `nomi_del_corso` del 156 e `corso_importo` del 152: se si rilancia 152 o 156 dopo, va rilanciato anche questo.
  ('172-judo-agonisti.sql', 'chi ha pagato Judo agonisti ha pagato ogni suo corso anche per l''area iscritti',
    exists (select 1 from dentro where nome = 'nomi_del_corso' and corpo like '%judo agonisti%')
    and exists (select 1 from dentro where nome = 'corso_importo' and corpo like '%judo agonisti%'))
) as x(file, cosa, c)
order by file, cosa;
