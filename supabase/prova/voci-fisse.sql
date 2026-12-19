-- Il «costo fisso» di una voce (171-voci-fisse.sql): la colonna `voci_contabili.fissa` (di partenza falso) e
-- `imposta_voce_fissa(id, fissa)`, fatta come `imposta_voce_attiva`: solo l'amministrazione, solo le voci
-- di uscita (anche quelle di sistema, come «Compensi istruttori»). `salva_voce` non cambia: crea voci non fisse.
-- Le stesse regole di src/lib/proiezione.ts (`proiezioneCostiFissi`), provata da scripts/prova-proiezione.mjs.
-- Si lancia dopo finto-supabase.sql e i file dello schema, su un database suo.
\set ON_ERROR_STOP on
set timezone = 'Europe/Rome';

select (to_regprocedure('public.imposta_voce_fissa(uuid, boolean)') is not null)::text as c171 \gset
create or replace function atteso(cosa text, avuto text, voluto text) returns text language plpgsql as $$
begin
  if avuto is distinct from voluto and not (voluto like '%…' and avuto like replace(voluto, '…', '%')) then
    raise exception '% · atteso «%», avuto «%»', cosa, voluto, avuto;
  end if;
  return 'ok  ' || cosa || ' → ' || avuto;
end $$;
select atteso('171-voci-fisse.sql è stato lanciato: c''è imposta_voce_fissa', :'c171', 'true');
select atteso('la colonna fissa c''è, boolean, not null, di partenza false',
  (select data_type || ':' || is_nullable || ':' || column_default from information_schema.columns where table_name = 'voci_contabili' and column_name = 'fissa'),
  'boolean:NO:false');

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'anna@ods.it'),
  ('22222222-2222-2222-2222-222222222222', 'ada@ods.it'),
  ('33333333-3333-3333-3333-333333333333', 'sandro@ods.it'),
  ('44444444-4444-4444-4444-444444444444', 'ivo@ods.it'),
  ('55555555-5555-5555-5555-555555555555', 'maura@ods.it'),
  ('66666666-6666-6666-6666-666666666666', 'senza@ods.it'),
  ('77777777-7777-7777-7777-777777777777', 'luca@ods.it'),
  ('88888888-8888-8888-8888-888888888888', 'teo@ods.it'),
  ('99999999-9999-9999-9999-999999999999', 'tablet@ods.it');
-- Anna: solo segreteria. Ada: solo amministrazione. Sandro: segreteria e
-- amministrazione. Ivo: amministrazione e istruttore. Maura: istruttore.
-- Luca: iscritto. Teo: amministrazione, poi la scheda sparisce.
-- «senza» ha un accesso ma nessuna scheda.
insert into persone (id, nome, cognome, ruolo, anche_istruttore, anche_amministrazione, email, utente_id) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Anna', 'Segreteria', 'staff', false, false, 'anna@ods.it', '11111111-1111-1111-1111-111111111111'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Ada', 'Conti', 'amministrazione', false, false, 'ada@ods.it', '22222222-2222-2222-2222-222222222222'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'Sandro', 'Doppio', 'staff', false, true, 'sandro@ods.it', '33333333-3333-3333-3333-333333333333'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'Ivo', 'Conti', 'amministrazione', true, false, 'ivo@ods.it', '44444444-4444-4444-4444-444444444444'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'Maura', 'Uno', 'istruttore', false, false, 'maura@ods.it', '55555555-5555-5555-5555-555555555555'),
  ('aaaaaaaa-0000-0000-0000-000000000007', 'Luca', 'Rossi', 'iscritto', false, false, 'luca@ods.it', '77777777-7777-7777-7777-777777777777'),
  ('aaaaaaaa-0000-0000-0000-000000000008', 'Teo', 'Passeggero', 'amministrazione', false, false, 'teo@ods.it', '88888888-8888-8888-8888-888888888888');
insert into sale (id, nome) values ('bbbbbbbb-0000-0000-0000-000000000001', 'Tatami');
insert into postazioni (id, nome, sala_id, utente_id) values
  ('dddddddd-0000-0000-0000-000000000001', 'Tablet', 'bbbbbbbb-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999999');

create or replace function chi(u text) returns void language plpgsql as $$
begin perform set_config('prova.utente', u, false); end $$;
create or replace function tenta(sql text) returns text language plpgsql as $$
declare n int; esito text;
begin
  if sql ~* '^\s*select' then execute sql into esito; else execute sql; end if;
  get diagnostics n = row_count;
  return coalesce(esito, case when n = 0 then 'a vuoto (0 righe)' else 'FATTO (' || n || ' righe)' end);
exception when others then return 'NEGATO: ' || sqlerrm;
end $$;
create or replace function esito(sql text) returns text language plpgsql as $$
begin execute sql; return 'ok';
exception when others then return sqlstate || ' ' || sqlerrm;
end $$;
create or replace function id_voce(n text, t text) returns uuid language sql stable security definer set search_path = public as $$
  select id from voci_contabili where nome = n and tipo::text = t $$;
create or replace function fissa_di(n text, t text) returns text language sql stable security definer set search_path = public as $$
  select fissa::text from voci_contabili where nome = n and tipo::text = t $$;
-- Chi chiama imposta_voce_fissa, con che ruolo: l'esito («ok» o «codice messaggio»).
create or replace function segna(utente text, ruolo text, voce uuid, fissa boolean) returns text language plpgsql as $$
declare r text;
begin
  perform set_config('prova.utente', utente, false);
  execute format('set role %I', ruolo);
  r := esito(format('select imposta_voce_fissa(%L, %L)', voce, fissa));
  reset role;
  return r;
end $$;
grant execute on function atteso(text, text, text), chi(text), tenta(text), esito(text), id_voce(text, text), fissa_di(text, text), segna(text, text, uuid, boolean) to anon, authenticated;

\echo ''
\echo '--- 1. di partenza nessuna voce è fissa; salva_voce non la segna ---'
select chi('22222222-2222-2222-2222-222222222222');
set role authenticated;
select salva_voce('{"nome": "Affitto sala", "tipo": "uscita"}') is not null as a1 \gset
select salva_voce('{"nome": "Donazioni", "tipo": "entrata"}') is not null as a2 \gset
select salva_voce('{"nome": "Gare e trasferte", "tipo": "uscita", "fissa": true}') is not null as a3 \gset
reset role;
select atteso('una voce nuova non è un costo fisso', fissa_di('Affitto sala', 'uscita'), 'false');
select atteso('salva_voce non segna il costo fisso nemmeno se glielo si chiede', fissa_di('Gare e trasferte', 'uscita'), 'false');
select atteso('«Compensi istruttori» (di sistema) di partenza non è fissa', fissa_di('Compensi istruttori', 'uscita'), 'false');

\echo ''
\echo '--- 2. chi può segnare: solo l''amministrazione ---'
select atteso('la segreteria semplice no', segna('11111111-1111-1111-1111-111111111111', 'authenticated', id_voce('Affitto sala', 'uscita'), true), '42501 la contabilità la cura l’amministrazione');
select atteso('l''istruttore no', segna('55555555-5555-5555-5555-555555555555', 'authenticated', id_voce('Affitto sala', 'uscita'), true), '42501 la contabilità la cura l’amministrazione');
select atteso('l''iscritto no', segna('77777777-7777-7777-7777-777777777777', 'authenticated', id_voce('Affitto sala', 'uscita'), true), '42501 la contabilità la cura l’amministrazione');
select atteso('il tablet no', segna('99999999-9999-9999-9999-999999999999', 'authenticated', id_voce('Affitto sala', 'uscita'), true), '42501 la contabilità la cura l’amministrazione');
select atteso('chi non ha una scheda no', segna('66666666-6666-6666-6666-666666666666', 'authenticated', id_voce('Affitto sala', 'uscita'), true), '42501 la contabilità la cura l’amministrazione');
select atteso('anon non ha nemmeno il permesso di chiamarla', segna('00000000-0000-0000-0000-000000000000', 'anon', id_voce('Affitto sala', 'uscita'), true), '42501 permission denied for function imposta_voce_fissa');
select atteso('dopo i rifiuti la voce è com''era', fissa_di('Affitto sala', 'uscita'), 'false');

\echo ''
\echo '--- 3. l''amministrazione segna e toglie ---'
select atteso('l''amministrazione segna «Affitto sala»', segna('22222222-2222-2222-2222-222222222222', 'authenticated', id_voce('Affitto sala', 'uscita'), true), 'ok');
select atteso('…ed è fissa', fissa_di('Affitto sala', 'uscita'), 'true');
select atteso('segnarla due volte non è un errore', segna('22222222-2222-2222-2222-222222222222', 'authenticated', id_voce('Affitto sala', 'uscita'), true), 'ok');
select atteso('anche la segreteria con anche_amministrazione toglie il segno', segna('33333333-3333-3333-3333-333333333333', 'authenticated', id_voce('Affitto sala', 'uscita'), false), 'ok');
select atteso('…e non è più fissa', fissa_di('Affitto sala', 'uscita'), 'false');
select atteso('anche l''amministrazione che è anche istruttore', segna('44444444-4444-4444-4444-444444444444', 'authenticated', id_voce('Affitto sala', 'uscita'), true), 'ok');
select atteso('una voce di sistema si può segnare: «Compensi istruttori»', segna('22222222-2222-2222-2222-222222222222', 'authenticated', id_voce('Compensi istruttori', 'uscita'), true), 'ok');
select atteso('…ed è fissa', fissa_di('Compensi istruttori', 'uscita'), 'true');
select atteso('segnare una voce non ne cambia il nome né l''attiva',
  (select nome || ':' || attiva::text from voci_contabili where id = id_voce('Affitto sala', 'uscita')), 'Affitto sala:true');

\echo ''
\echo '--- 4. i rifiuti: entrata, voce che non c''è ---'
select atteso('una voce di entrata non è un costo fisso', segna('22222222-2222-2222-2222-222222222222', 'authenticated', id_voce('Donazioni', 'entrata'), true), '22023 Solo le voci di uscita sono costi fissi');
select atteso('nemmeno una di sistema (entrate)', segna('22222222-2222-2222-2222-222222222222', 'authenticated', id_voce('Corsi e altri pagamenti', 'entrata'), true), '22023 Solo le voci di uscita sono costi fissi');
select atteso('…e la voce di entrata resta com''era', fissa_di('Donazioni', 'entrata'), 'false');
select atteso('una voce che non c''è', segna('22222222-2222-2222-2222-222222222222', 'authenticated', gen_random_uuid(), true), 'P0002 La voce non c’è');
select atteso('un id vuoto è come una voce che non c''è', segna('22222222-2222-2222-2222-222222222222', 'authenticated', null, true), 'P0002 La voce non c’è');

\echo ''
\echo '--- 5. la colonna non si scrive direttamente, nemmeno dall''amministrazione ---'
select chi('33333333-3333-3333-3333-333333333333');
set role authenticated;
select atteso('un UPDATE diretto di fissa è negato', esito($$update voci_contabili set fissa = true where nome = 'Affitto sala'$$), '42501 permission denied for table voci_contabili');
reset role;
select atteso('…e la voce resta com''era', fissa_di('Affitto sala', 'uscita'), 'true');
