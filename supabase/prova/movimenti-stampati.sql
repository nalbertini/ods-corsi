-- «Stampato» in CONTABILITÀ › MOVIMENTI (169-movimenti-stampati.sql): la tabella
-- `movimenti_stampati` dice quali righe sono già sul foglio di carta, con chi
-- l'ha spuntata e quando, e l'impronta (data, importo, cassa) che aveva la riga
-- in quel momento. La leggono solo l'amministrazione e la segreteria che ha
-- anche quel ruolo; nessuno scrive sulla tabella, si passa da `segna_stampati`.
-- Le stesse regole della modalità prova, provate da scripts/prova-segreteria.mjs
-- e scripts/prova-contabilita.mjs (`righeDaSegnare`, `conStampati`).
-- Si lancia dopo finto-supabase.sql e i file dello schema, su un database suo.
\set ON_ERROR_STOP on
set timezone = 'Europe/Rome';

select (to_regclass('public.movimenti_stampati') is not null)::text as c \gset
create or replace function atteso(cosa text, avuto text, voluto text) returns text language plpgsql as $$
begin
  if avuto is distinct from voluto and not (voluto like '%…' and avuto like replace(voluto, '…', '%')) then
    raise exception '% · atteso «%», avuto «%»', cosa, voluto, avuto;
  end if;
  return 'ok  ' || cosa || ' → ' || avuto;
end $$;
select atteso('169-movimenti-stampati.sql è stato lanciato: c''è la tabella', :'c', 'true');

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'anna@ods.it'),
  ('22222222-2222-2222-2222-222222222222', 'ada@ods.it'),
  ('33333333-3333-3333-3333-333333333333', 'sandro@ods.it'),
  ('44444444-4444-4444-4444-444444444444', 'ivo@ods.it'),
  ('55555555-5555-5555-5555-555555555555', 'maura@ods.it'),
  ('66666666-6666-6666-6666-666666666666', 'senza@ods.it'),
  ('77777777-7777-7777-7777-777777777777', 'luca@ods.it'),
  ('99999999-9999-9999-9999-999999999999', 'tablet@ods.it');
-- Anna: solo segreteria. Ada: solo amministrazione. Sandro: segreteria e
-- amministrazione. Ivo: amministrazione e istruttore. Maura: istruttore.
-- Luca: iscritto. «senza» ha un accesso ma nessuna scheda.
insert into persone (id, nome, cognome, ruolo, anche_istruttore, anche_amministrazione, email, utente_id) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Anna', 'Segreteria', 'staff', false, false, 'anna@ods.it', '11111111-1111-1111-1111-111111111111'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Ada', 'Conti', 'amministrazione', false, false, 'ada@ods.it', '22222222-2222-2222-2222-222222222222'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'Sandro', 'Doppio', 'staff', false, true, 'sandro@ods.it', '33333333-3333-3333-3333-333333333333'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'Ivo', 'Conti', 'amministrazione', true, false, 'ivo@ods.it', '44444444-4444-4444-4444-444444444444'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'Maura', 'Uno', 'istruttore', false, false, 'maura@ods.it', '55555555-5555-5555-5555-555555555555'),
  ('aaaaaaaa-0000-0000-0000-000000000007', 'Luca', 'Rossi', 'iscritto', false, false, 'luca@ods.it', '77777777-7777-7777-7777-777777777777');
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
-- Come finisce un'istruzione: «ok», oppure «codice messaggio». 42501 è «non tocca a te», 22023 «i dati non vanno».
create or replace function esito(sql text) returns text language plpgsql as $$
begin execute sql; return 'ok';
exception when others then return sqlstate || ' ' || sqlerrm;
end $$;
create or replace function id_mov(d text) returns uuid language sql stable security definer set search_path = public as $$
  select id from movimenti where descrizione = d $$;
-- Un pacchetto di n righe che non sono movimenti (le righe di MOVIMENTI sono anche ricevute e pagamenti): `riga` è un testo.
create or replace function pacchetto(n int) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object('riga', 'r' || i, 'impronta', '2026-09-10|100|c')), '[]'::jsonb) from generate_series(1, n) i $$;
-- Le righe segnate, viste dal proprietario (senza passare dai permessi).
create or replace function segnate() returns text language sql stable security definer set search_path = public as $$
  select coalesce(string_agg(riga || '=' || impronta, ', ' order by riga), '—') from movimenti_stampati $$;
-- Quante righe vede chi chiama, e i tre tentativi di scrivere dritto (insert, update, delete): quanti finiscono in «permission denied».
create or replace function da_visto(utente text, ruolo text) returns text language plpgsql as $$
declare r text;
begin
  perform set_config('prova.utente', utente, false);
  execute format('set role %I', ruolo);
  r := tenta('select count(*)::text from movimenti_stampati');
  reset role;
  return r;
end $$;
create or replace function da_scritture(utente text, ruolo text) returns text language plpgsql as $$
declare r text; negati int := 0;
begin
  perform set_config('prova.utente', utente, false);
  execute format('set role %I', ruolo);
  foreach r in array array[
    $q$insert into movimenti_stampati (riga, impronta) values ('x', 'y')$q$,
    $q$update movimenti_stampati set impronta = 'z'$q$,
    $q$delete from movimenti_stampati$q$] loop
    if tenta(r) = 'NEGATO: permission denied for table movimenti_stampati' then negati := negati + 1; end if;
  end loop;
  reset role;
  return negati || '/3';
end $$;
-- La funzione chiamata con una riga qualunque: chi non può deve sentirsi dire di no prima di ogni altro controllo.
create or replace function da_chiamata(utente text, ruolo text) returns text language plpgsql as $$
declare e text;
begin
  perform set_config('prova.utente', utente, false);
  execute format('set role %I', ruolo);
  e := esito($q$select segna_stampati('[{"riga": "x", "impronta": "y"}]'::jsonb, true)$q$);
  reset role;
  return e;
end $$;
grant execute on function atteso(text, text, text), chi(text), tenta(text), esito(text), id_mov(text), pacchetto(int), segnate() to anon, authenticated;

\echo ''
\echo '--- 1. la tabella: sicurezza a livello di riga, nessun permesso di scrittura ---'
select atteso('la sicurezza a livello di riga è accesa', (select relrowsecurity::text from pg_class where oid = 'public.movimenti_stampati'::regclass), 'true');
select atteso('le colonne', (select string_agg(attname || ' ' || format_type(atttypid, atttypmod) || case when attnotnull then ' not null' else '' end, ', ' order by attnum)
  from pg_attribute where attrelid = 'public.movimenti_stampati'::regclass and attnum > 0 and not attisdropped),
  'riga text not null, impronta text not null, da uuid, il timestamp with time zone not null');
select atteso('la chiave è `riga`', (select a.attname from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = 'public.movimenti_stampati'::regclass and i.indisprimary), 'riga');
select atteso('`da` guarda le persone e, se la scheda sparisce, si svuota (on delete set null)', (select confrelid::regclass::text || ' ' || confdeltype::text from pg_constraint where conrelid = 'public.movimenti_stampati'::regclass and contype = 'f'), 'persone n');
select atteso('nessuno scrive sulla tabella: né authenticated né anon', (select count(*)::text from unnest(array['authenticated', 'anon']) r, unnest(array['insert', 'update', 'delete']) p where has_table_privilege(r, 'public.movimenti_stampati', p)), '0');
select atteso('anon non esegue segna_stampati', has_function_privilege('anon', 'public.segna_stampati(jsonb, boolean)', 'execute')::text, 'false');

\echo ''
\echo '--- 2. due movimenti veri, uno annullato, e uno che resta da stampare ---'
select chi('22222222-2222-2222-2222-222222222222');
set role authenticated;
select salva_voce('{"nome": "Donazioni", "tipo": "entrata"}');
select registra_movimento(jsonb_build_object('tipo', 'entrata', 'data', '2026-09-10', 'importo', 4000,
  'voce_id', (select id from voci_contabili where nome = 'Donazioni'), 'cassa_id', (select id from casse where nome = 'Conto Corrente'), 'descrizione', d))
  from unnest(array['Offerta A', 'Offerta B', 'Offerta annullata']) d;
select annulla_movimento(id_mov('Offerta annullata'));
reset role;
select atteso('i tre movimenti ci sono, uno annullato', (select count(*) || '/' || count(annullato_il) from movimenti), '3/1');
select atteso('la tabella parte vuota', segnate(), '—');

\echo ''
\echo '--- 3. segnare, risegnare, togliere: chi, quando e quante righe ---'
select chi('22222222-2222-2222-2222-222222222222');
set role authenticated;
select atteso('si segnano due righe: ne cambia due', tenta(format('select segna_stampati(%L::jsonb, true)', jsonb_build_array(
  jsonb_build_object('riga', id_mov('Offerta A'), 'impronta', '2026-09-10|4000|c'),
  jsonb_build_object('riga', id_mov('Offerta B'), 'impronta', '2026-09-10|4000|c')))), '2');
reset role;
select atteso('…con la loro impronta', (select count(*) || ' ' || string_agg(distinct impronta, ',') from movimenti_stampati where riga in (id_mov('Offerta A')::text, id_mov('Offerta B')::text)), '2 2026-09-10|4000|c');
select atteso('…da chi le ha spuntate (la sua scheda)', (select string_agg(distinct da::text, ',') from movimenti_stampati), 'aaaaaaaa-0000-0000-0000-000000000002');
select atteso('…e adesso', (select (min(il) > now() - interval '1 minute' and max(il) <= now())::text from movimenti_stampati), 'true');
select chi('22222222-2222-2222-2222-222222222222');
set role authenticated;
select atteso('«il» e «da» non li sceglie chi chiama', tenta(format('select segna_stampati(%L::jsonb, true)', jsonb_build_array(
  jsonb_build_object('riga', 'rx', 'impronta', '2026-09-10|4000|c', 'il', '2000-01-01T00:00:00Z', 'da', 'aaaaaaaa-0000-0000-0000-000000000007')))), '1');
reset role;
select atteso('…restano quelli veri', (select (il > now() - interval '1 minute')::text || ' ' || da from movimenti_stampati where riga = 'rx'), 'true aaaaaaaa-0000-0000-0000-000000000002');
delete from movimenti_stampati where riga = 'rx';
select chi('33333333-3333-3333-3333-333333333333');
set role authenticated;
select atteso('risegnata con un''impronta nuova: la sovrascrive', tenta(format('select segna_stampati(%L::jsonb, true)', jsonb_build_array(
  jsonb_build_object('riga', id_mov('Offerta A'), 'impronta', '2026-09-11|4000|c')))), '1');
reset role;
select atteso('…una riga sola cambiata, due in tutto', (select count(*) || ' ' || (select impronta from movimenti_stampati where riga = id_mov('Offerta A')::text) from movimenti_stampati), '2 2026-09-11|4000|c');
select atteso('…ora è di chi l''ha rifatta (la segreteria con l''amministrazione)', (select da::text from movimenti_stampati where riga = id_mov('Offerta A')::text), 'aaaaaaaa-0000-0000-0000-000000000003');
select chi('44444444-4444-4444-4444-444444444444');
set role authenticated;
select atteso('si toglie la spunta: ne cambia una', tenta(format('select segna_stampati(%L::jsonb, false)', jsonb_build_array(jsonb_build_object('riga', id_mov('Offerta A'), 'impronta', 'qualunque')))), '1');
select atteso('…e togliere una riga che non è segnata non cambia niente', tenta(format('select segna_stampati(%L::jsonb, false)', jsonb_build_array(jsonb_build_object('riga', id_mov('Offerta A'), 'impronta', 'qualunque')))), '0');
reset role;
select atteso('…resta solo l''altra', (select string_agg(riga, ',') from movimenti_stampati), id_mov('Offerta B')::text);

\echo ''
\echo '--- 4. i rifiuti: annullato, vuoto, troppo grande; tutto o niente ---'
select chi('22222222-2222-2222-2222-222222222222');
set role authenticated;
select atteso('un movimento annullato non si segna (22023, e lo dice)', (esito(format('select segna_stampati(%L::jsonb, true)', jsonb_build_array(
  jsonb_build_object('riga', id_mov('Offerta annullata'), 'impronta', 'x')))) ~ '^22023 .*annullat')::text, 'true');
select atteso('tutto o niente: con un annullato fra due, nemmeno quello buono', (esito(format('select segna_stampati(%L::jsonb, true)', jsonb_build_array(
  jsonb_build_object('riga', id_mov('Offerta A'), 'impronta', 'x'),
  jsonb_build_object('riga', id_mov('Offerta annullata'), 'impronta', 'x')))) ~ '^22023 .*annullat')::text, 'true');
select atteso('una riga vuota no', left(esito($$select segna_stampati('[{"riga": "", "impronta": "x"}]'::jsonb, true)$$), 5), '22023');
select atteso('una riga senza id no', left(esito($$select segna_stampati('[{"impronta": "x"}]'::jsonb, true)$$), 5), '22023');
select atteso('un''impronta vuota no', left(esito($$select segna_stampati('[{"riga": "r1", "impronta": ""}]'::jsonb, true)$$), 5), '22023');
select atteso('senza impronta no', left(esito($$select segna_stampati('[{"riga": "r1"}]'::jsonb, true)$$), 5), '22023');
select atteso('500 righe vanno', tenta(format('select segna_stampati(%L::jsonb, true)', pacchetto(500))), '500');
select atteso('501 no', left(esito(format('select segna_stampati(%L::jsonb, true)', pacchetto(501))), 5), '22023');
reset role;
select atteso('dei rifiuti non è entrato niente: A no, B e le 500 sì', (select (count(*) filter (where riga like 'r%'))::text || ' ' || count(*) filter (where riga = id_mov('Offerta A')::text)::text || ' ' || count(*) filter (where riga = id_mov('Offerta B')::text)::text from movimenti_stampati), '500 0 1');
delete from movimenti_stampati where riga like 'r%';

\echo ''
\echo '--- 5. chi vede e chi scrive ---'
-- Vedere: l'amministrazione, anche se insegna, e la segreteria che ha anche quel ruolo (è rimasta una riga).
select atteso(label || ': legge', da_visto(utente, ruolo), voluto)
  from (values
    ('l''amministrazione', '22222222-2222-2222-2222-222222222222', 'authenticated', '1'),
    ('segreteria e amministrazione', '33333333-3333-3333-3333-333333333333', 'authenticated', '1'),
    ('amministrazione e istruttore', '44444444-4444-4444-4444-444444444444', 'authenticated', '1'),
    ('la segreteria senza il ruolo', '11111111-1111-1111-1111-111111111111', 'authenticated', '0'),
    ('l''istruttore', '55555555-5555-5555-5555-555555555555', 'authenticated', '0'),
    ('l''iscritto', '77777777-7777-7777-7777-777777777777', 'authenticated', '0'),
    ('il tablet di sala', '99999999-9999-9999-9999-999999999999', 'authenticated', '0'),
    ('un accesso senza scheda', '66666666-6666-6666-6666-666666666666', 'authenticated', '0'),
    ('chi non ha l''accesso', '', 'anon', 'NEGATO: permission denied for table movimenti_stampati')
  ) v(label, utente, ruolo, voluto);
-- Scrivere dritto sulla tabella: nessuno, nemmeno l'amministrazione.
select atteso(label || ': non scrive sulla tabella', da_scritture(utente, ruolo), '3/3')
  from (values
    ('l''amministrazione', '22222222-2222-2222-2222-222222222222', 'authenticated'),
    ('segreteria e amministrazione', '33333333-3333-3333-3333-333333333333', 'authenticated'),
    ('amministrazione e istruttore', '44444444-4444-4444-4444-444444444444', 'authenticated'),
    ('la segreteria senza il ruolo', '11111111-1111-1111-1111-111111111111', 'authenticated'),
    ('l''istruttore', '55555555-5555-5555-5555-555555555555', 'authenticated'),
    ('l''iscritto', '77777777-7777-7777-7777-777777777777', 'authenticated'),
    ('il tablet di sala', '99999999-9999-9999-9999-999999999999', 'authenticated'),
    ('chi non ha l''accesso', '', 'anon')
  ) v(label, utente, ruolo);
-- La funzione: guardia (42501 e la frase della contabilità) per chi non è amministrazione, permesso tolto per anon.
select atteso(label || ': segna_stampati', da_chiamata(utente, ruolo), voluto)
  from (values
    ('la segreteria senza il ruolo', '11111111-1111-1111-1111-111111111111', 'authenticated', '42501 la contabilità la cura l’amministrazione'),
    ('l''istruttore', '55555555-5555-5555-5555-555555555555', 'authenticated', '42501 la contabilità la cura l’amministrazione'),
    ('l''iscritto', '77777777-7777-7777-7777-777777777777', 'authenticated', '42501 la contabilità la cura l’amministrazione'),
    ('il tablet di sala', '99999999-9999-9999-9999-999999999999', 'authenticated', '42501 la contabilità la cura l’amministrazione'),
    ('un accesso senza scheda', '66666666-6666-6666-6666-666666666666', 'authenticated', '42501 la contabilità la cura l’amministrazione'),
    ('chi non ha l''accesso', '', 'anon', '42501 permission denied for function segna_stampati')
  ) v(label, utente, ruolo, voluto);
update persone set attiva = false where id = 'aaaaaaaa-0000-0000-0000-000000000002';
select atteso('amministrazione disattivata: non spunta', da_chiamata('22222222-2222-2222-2222-222222222222', 'authenticated'), '42501 la contabilità la cura l’amministrazione');
update persone set attiva = true where id = 'aaaaaaaa-0000-0000-0000-000000000002';
select atteso('chi non può non ha cambiato niente', segnate(), id_mov('Offerta B') || '=2026-09-10|4000|c');

\echo ''
\echo '--- 6. il file si rilancia senza danni ---'
\i supabase/169-movimenti-stampati.sql
select atteso('rilanciato, le righe segnate sono le stesse', segnate(), id_mov('Offerta B') || '=2026-09-10|4000|c');
select atteso('…e i permessi sono gli stessi', (select count(*)::text from unnest(array['authenticated', 'anon']) r, unnest(array['insert', 'update', 'delete']) p where has_table_privilege(r, 'public.movimenti_stampati', p)), '0');
