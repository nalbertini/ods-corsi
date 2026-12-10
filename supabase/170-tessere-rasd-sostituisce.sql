-- ---------------------------------------------------------------------------
-- 170 · L'import del RASD sostituisce la tessera scritta a mano
--
-- Da ottobre la segreteria spunta in ISCRITTI i rinnovi per l'anno dopo: la
-- spunta scrive una tessera a mano (numero «—») dal 1° gennaio. Quando poi lo
-- stesso rinnovo arriva dal foglio del RASD con la stessa persona, ente, tipo e
-- «valido dal», `importa_tessere` lo contava «già presente» e lo scartava: il
-- numero vero non arrivava mai e da ISCRITTI la tessera si poteva ancora togliere.
-- Ora la riga del RASD prende il posto di quella a mano (numero, fine, origine
-- e chi l'ha scritta) e conta fra le nuove. Una del RASD con la stessa chiave
-- resta «già presente», come prima.
--
-- Chi può cosa: come in `61-tessere.sql`, solo la segreteria (`e_staff()`).
-- Si lancia dopo `61-tessere.sql`; non chiede di rilanciare
-- `06-iscrizioni.sql`. Finché non c'è, l'import scarta la riga del RASD e
-- resta la tessera a mano. Si può rilanciare.
-- ---------------------------------------------------------------------------

create or replace function importa_tessere(righe jsonb, solo_prova boolean default true)
  returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  r jsonb;
  chi uuid;
  n_nuove int := 0;
  n_gia int := 0;
  esiti jsonb := '[]'::jsonb;
  viste text[] := '{}';
  v_ente text;
  v_cf text;
  v_nome text;
  v_chiave text;
  v_dal date;
  v_al date;
  v_motivo text;
begin
  if not e_staff() then raise exception 'solo la segreteria' using errcode = '42501'; end if;
  if righe is null or jsonb_typeof(righe) <> 'array' or jsonb_array_length(righe) > 2000 then
    raise exception 'Il foglio non è nel formato giusto, o ha più di 2000 righe' using errcode = '22023';
  end if;

  for r in select * from jsonb_array_elements(righe) loop
    v_ente := upper(btrim(coalesce(r ->> 'ente', '')));
    v_cf := upper(btrim(coalesce(r ->> 'codice_fiscale', '')));
    v_nome := btrim(coalesce(r ->> 'nome', ''));
    v_motivo := null;
    v_dal := null;
    v_al := null;
    begin
      -- Solo la forma AAAA-MM-GG: «01/09/2026» il database lo leggerebbe a modo suo, e sbagliando.
      if (r ->> 'dal') !~ '^\d{4}-\d{2}-\d{2}$' or (r ->> 'al') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'data'; end if;
      v_dal := (r ->> 'dal')::date;
      v_al := (r ->> 'al')::date;
    exception when others then v_motivo := 'riga_non_valida';
    end;
    if v_motivo is null and (
         char_length(v_ente) not between 1 and 40
         or (r ->> 'tipo') is null or (r ->> 'tipo') not in ('praticante', 'agonista', 'dirigente', 'tecnico', 'altro')
         or char_length(btrim(coalesce(r ->> 'codice', ''))) not between 1 and 20
         or v_dal is null or v_al is null or v_al < v_dal
         or v_dal not between date '2000-01-01' and date '2100-12-31'
         or v_al not between date '2000-01-01' and date '2100-12-31') then
      v_motivo := 'riga_non_valida';
    end if;

    chi := null;
    if v_motivo is null then
      select a.persona_id into chi
        from anagrafiche a join persone p on p.id = a.persona_id and p.ruolo = 'iscritto'
       where a.codice_fiscale = v_cf and parole_nome(p.nome || ' ' || p.cognome) = parole_nome(v_nome)
       limit 1;
      if chi is null then
        v_motivo := case when exists (select 1 from anagrafiche a join persone p on p.id = a.persona_id and p.ruolo = 'iscritto' where a.codice_fiscale = v_cf)
                         then 'nome_diverso' else 'nessuna_scheda' end;
      end if;
    end if;

    if v_motivo is not null then
      esiti := esiti || jsonb_build_object('nome', v_nome, 'codice_fiscale', v_cf, 'ente', v_ente, 'esito', v_motivo);
      continue;
    end if;

    v_chiave := chi::text || '|' || v_ente || '|' || (r ->> 'tipo') || '|' || v_dal::text;
    -- Una tessera a mano con la stessa chiave (la spunta di un rinnovo in ISCRITTI) non è «già presente»: la sostituisce quella del RASD.
    if v_chiave = any (viste) or exists (select 1 from tessere t
                                          where t.persona_id = chi and t.ente = v_ente
                                            and t.tipo = r ->> 'tipo' and t.dal = v_dal
                                            and t.origine <> 'manuale') then
      n_gia := n_gia + 1;
      continue;
    end if;
    viste := viste || v_chiave;
    n_nuove := n_nuove + 1;
    if not solo_prova then
      insert into tessere (persona_id, ente, tipo, codice, dal, al, origine, creata_da)
      values (chi, v_ente, r ->> 'tipo', btrim(r ->> 'codice'), v_dal, v_al, 'rasd', persona_corrente())
      on conflict (persona_id, ente, tipo, dal) do update
        set codice = excluded.codice, al = excluded.al, origine = 'rasd', creata_da = excluded.creata_da
        where tessere.origine = 'manuale';
    end if;
  end loop;

  return jsonb_build_object('nuove', n_nuove, 'gia_presenti', n_gia,
                            'non_abbinate', esiti, 'scritto', not solo_prova);
end $$;

revoke all on function importa_tessere(jsonb, boolean) from public, anon;
grant execute on function importa_tessere(jsonb, boolean) to authenticated;

notify pgrst, 'reload schema';
