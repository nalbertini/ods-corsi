-- L'import del RASD sostituisce la tessera scritta a mano con la stessa chiave
-- (la spunta di un rinnovo in ISCRITTI): numero vero, fine, origine «rasd» e
-- chi l'ha importata. Una del RASD con la stessa chiave resta «già presente».
-- Solo la segreteria importa; istruttore, iscritto, tablet e anon no.
-- Si lancia dopo finto-supabase.sql, i file dello schema,
-- 18-anagrafiche.sql, 61-tessere.sql e 170-tessere-rasd-sostituisce.sql.
\set ON_ERROR_STOP on
set timezone = 'Europe/Rome';

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'anna@ods.it'),
  ('22222222-2222-2222-2222-222222222222', 'maura@ods.it'),
  ('33333333-3333-3333-3333-333333333333', 'luca@ods.it'),
  ('66666666-6666-6666-6666-666666666666', 'lotta@sale.ods-corsi.it');
insert into persone (id, nome, cognome, ruolo, email, utente_id, attiva) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Anna', 'Segreteria', 'staff', 'anna@ods.it', '11111111-1111-1111-1111-111111111111', true),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Maura', 'Uno', 'istruttore', 'maura@ods.it', '22222222-2222-2222-2222-222222222222', true),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'Luca', 'Rossi', 'iscritto', 'luca@ods.it', '33333333-3333-3333-3333-333333333333', true),
  ('aaaaaaaa-0000-0000-0000-000000000010', 'Mario', 'Rossi', 'iscritto', null, null, true);
insert into anagrafiche (persona_id, codice_fiscale) values
  ('aaaaaaaa-0000-0000-0000-000000000010', 'RSSMRA10A01L219X');
-- Il rinnovo 2027 spuntato in ISCRITTI: a mano, numero «—», dal 1° gennaio. E una FIPE già dal RASD.
insert into tessere (persona_id, ente, tipo, codice, dal, al, origine) values
  ('aaaaaaaa-0000-0000-0000-000000000010', 'FIJLKAM', 'praticante', '—', '2027-01-01', '2027-12-31', 'manuale'),
  ('aaaaaaaa-0000-0000-0000-000000000010', 'FIPE', 'praticante', 'F-1', '2027-01-01', '2027-12-31', 'rasd');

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
-- Il codice dell'errore, per dire «non hai il permesso» (42501) e non un'altra cosa.
create or replace function codice(sql text) returns text language plpgsql as $$
begin
  execute sql;
  return 'nessun errore';
exception when others then return sqlstate;
end $$;
create or replace function atteso(cosa text, avuto text, voluto text) returns text language plpgsql as $$
begin
  if avuto is distinct from voluto and not (voluto like '%…' and avuto like replace(voluto, '…', '%')) then
    raise exception '% · atteso «%», avuto «%»', cosa, voluto, avuto;
  end if;
  return 'ok  ' || cosa || ' → ' || avuto;
end $$;
grant execute on function tenta(text), codice(text), atteso(text, text, text), chi(text) to anon, authenticated;

create or replace function rinnovo() returns jsonb language sql as $$
select '[
  {"ente":"FIJLKAM","nome":"ROSSI MARIO","codice_fiscale":"RSSMRA10A01L219X","tipo":"praticante","codice":"2027-0042","dal":"2027-01-01","al":"2027-12-31"},
  {"ente":"FIPE","nome":"ROSSI MARIO","codice_fiscale":"RSSMRA10A01L219X","tipo":"praticante","codice":"F-2","dal":"2027-01-01","al":"2027-12-31"}
]'::jsonb
$$;
grant execute on function rinnovo() to authenticated;

\echo ''
\echo '--- 1. la segreteria: la riga del RASD prende il posto di quella a mano ---'
select chi('11111111-1111-1111-1111-111111111111');
set role authenticated;
select atteso('l''anteprima: la FIJLKAM a mano conta fra le nuove, la FIPE del RASD è già presente',
  tenta($$select (importa_tessere(rinnovo(), true) - 'non_abbinate')::text$$),
  '{"nuove": 1, "scritto": false, "gia_presenti": 1}');
select atteso('l''anteprima non tocca niente', (select codice || ' ' || origine from tessere where ente = 'FIJLKAM'), '— manuale');
select atteso('l''import la sostituisce',
  tenta($$select (importa_tessere(rinnovo(), false) - 'non_abbinate')::text$$),
  '{"nuove": 1, "scritto": true, "gia_presenti": 1}');
select atteso('una tessera sola, col numero vero, dal RASD, scritta da chi ha importato',
  (select string_agg(codice || ' ' || origine || ' ' || al::text || ' ' || coalesce(creata_da::text, '-'), ', ') from tessere where ente = 'FIJLKAM'),
  '2027-0042 rasd 2027-12-31 aaaaaaaa-0000-0000-0000-000000000001');
select atteso('la FIPE del RASD non cambia', (select codice from tessere where ente = 'FIPE'), 'F-1');
select atteso('lo stesso foglio di nuovo: niente di nuovo',
  tenta($$select (importa_tessere(rinnovo(), false) - 'non_abbinate')::text$$),
  '{"nuove": 0, "scritto": true, "gia_presenti": 2}');
select atteso('sempre due tessere', (select count(*)::text from tessere), '2');
reset role;

\echo ''
\echo '--- 2. gli altri non importano ---'
select chi('22222222-2222-2222-2222-222222222222');
set role authenticated;
select atteso('l''istruttore no', codice($$select importa_tessere(rinnovo(), false)$$), '42501');
reset role;
select chi('33333333-3333-3333-3333-333333333333');
set role authenticated;
select atteso('l''iscritto no', codice($$select importa_tessere(rinnovo(), false)$$), '42501');
reset role;
select chi('66666666-6666-6666-6666-666666666666');
set role authenticated;
select atteso('il tablet no', codice($$select importa_tessere(rinnovo(), false)$$), '42501');
reset role;
select chi('');
set role anon;
select atteso('anon no', codice($$select importa_tessere('[]'::jsonb, false)$$), '42501');
reset role;

\echo ''
\echo 'TUTTO A POSTO'
