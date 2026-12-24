-- ---------------------------------------------------------------------------
-- 172 · Judo agonisti paga ogni corso di chi l'ha pagato, anche nel database
--
-- Judo agonisti nel listino è «solo in aggiunta» e costa già il massimo di chi
-- fa più corsi: chi l'ha pagato, a trimestre o ad annuale, non deve altro fino
-- alla scadenza. Il database che decide se un corso si paga online
-- (`corso_importo`, e `satispay_corsi_chi.assegnato`) cercava nella voce il
-- nome del corso, e agli agonisti chiedeva anche Judo adulti o i pesi. Da qui,
-- come `nomiDel` (src/lib/corsiDaPagare.ts), «judo agonisti» è uno dei nomi di
-- ogni corso (`nomi_del_corso`), anche di uno col solo trimestre.
--
-- Rifatte: `nomi_del_corso`, da quella del 156, e `corso_importo`, da quella
-- del 152: anche Judo agonisti pagato con Satispay e ancora senza ricevuta
-- ferma gli altri corsi. Chi può cosa: come prima, non si chiamano da fuori.
--
-- Si lancia dopo `156-piu-corsi.sql`; non chiede di rilanciare
-- `06-iscrizioni.sql`. Se si rilancia `152` o `156` dopo, va rilanciato anche
-- questo (`controllo.sql` lo dice). Finché non c'è, l'area iscritti mostra «da
-- pagare» gli altri corsi di chi ha pagato Judo agonisti, e il database ne
-- accetta il pagamento online.
-- ---------------------------------------------------------------------------

create or replace function nomi_del_corso(corso uuid, voce jsonb) returns text[]
  language sql stable security definer set search_path = public, pg_temp as $$
  select array_agg(distinct nome_corso(n)) filter (where nome_corso(n) <> '') from (
    select c.nome as n from corsi c where c.id = corso
    union all select voce->>'corso'
    union all select (voce->>'corso') || ' ' || (r->>'etichetta') from jsonb_array_elements(coalesce(voce->'prezzi', '[]'::jsonb)) r where r->>'etichetta' is not null
    -- La voce che paga tutti gli annuali (156): non un corso col solo trimestre, che nel tetto non entra.
    union all select 'più corsi' where exists (select 1 from jsonb_array_elements(coalesce(voce->'prezzi', '[]'::jsonb)) r
                                                where coalesce((r->>'annuale')::numeric, 0) > 0)
    -- Il corso che paga tutti gli altri (`CORSO_CHE_COPRE_TUTTI`, src/lib/nucleo.ts).
    union all select 'judo agonisti'
  ) x
$$;
revoke all on function nomi_del_corso(uuid, jsonb) from public, anon, authenticated;

-- --- 152: Judo agonisti pagato con Satispay, ancora senza ricevuta, ferma ogni corso ---------
create or replace function corso_importo(persona uuid, corso uuid, formula text) returns int
  language plpgsql security definer set search_path = public, pg_temp as $$
declare
  l jsonb;
  v jsonb;
  p int;
  nomi text[];
  s schede_iscritti;
  oggi date := (now() at time zone 'Europe/Rome')::date;
begin
  if not exists (select 1 from iscrizioni i where i.persona_id = persona and i.corso_id = corso
                   and i.dal <= oggi and (i.al is null or i.al >= oggi)) then
    raise exception 'Questa persona non è iscritta a questo corso' using errcode = '22023';
  end if;
  if formula is null or formula not in ('annuale', 'trimestre') then
    raise exception 'Scegli se pagare l’annuale o il trimestre' using errcode = '22023';
  end if;
  select listino into l from impostazioni limit 1;
  select x into v from jsonb_array_elements(coalesce(l->'corsi', '[]'::jsonb)) x where x->>'corsoId' = corso::text limit 1;
  if jsonb_array_length(coalesce(v->'prezzi', '[]'::jsonb)) > 1 then
    raise exception 'Per questo corso il prezzo lo fa la segreteria: chiedi lì o paga in palestra' using errcode = '22023';
  end if;
  p := case when v is null then null else prezzo_dal_listino(v, formula, oggi, (l->>'saldoEntro')::date) end;
  -- Senza prezzo, o «va bene senza prezzo» (`aPagamento`, corsiDaPagare.ts): non si paga online.
  if p is null or p <= 0 or coalesce(l->'senzaPrezzoVaBene', '[]'::jsonb) ? corso::text then raise exception 'Il corso non è nel listino: chiedi alla segreteria' using errcode = '22023'; end if;
  -- Una voce del corso pagata, o in parte, che non è finita: anche se parte domani o non ha date, come in segreteria.
  nomi := nomi_del_corso(corso, v);
  if exists (
    select 1 from ricevute r, jsonb_array_elements(r.voci) x,
         regexp_match(btrim(testo_piano(x->>'descrizione')), '^(annuale|trimestre|saldo)\s+(.+)$') m
      where r.persona_id = persona and r.annullata_il is null
        and nome_corso(m[2]) = any(nomi)
        and coalesce((x->>'al')::date, oggi) >= oggi
  ) then
    raise exception 'Il corso ha già una ricevuta: per quel che manca chiedi alla segreteria' using errcode = '22023';
  end if;
  if corso_in_segreteria(persona, nomi) then
    raise exception 'Il corso risulta già pagato in segreteria: per quel che manca chiedi alla segreteria' using errcode = '22023';
  end if;
  -- L'eccezione «pagato fuori dall'app»; «in parte» è della quota, il corso resta da pagare.
  select * into s from schede_iscritti where persona_id = persona;
  if s.persona_id is not null and s.pagamento = 'pagato' and fine_fuori_app(s.pagato_fino, (s.cambiata_il at time zone 'Europe/Rome')::date) >= oggi then
    raise exception 'Il corso risulta già pagato fuori dall’app: chiedi alla segreteria' using errcode = '22023';
  end if;
  if exists (select 1 from pagamenti_satispay x where x.persona_id = persona and x.stato = 'pagato' and x.ricevuta_id is null
               and ((x.voce = 'corso' and (x.corso_id = corso
                      or exists (select 1 from corsi k where k.id = x.corso_id and nome_corso(k.nome) = 'judo agonisti')))
                    or (x.voce is null and x.saldo_di is null))) then
    raise exception 'Hai già pagato con Satispay: la segreteria prepara la ricevuta' using errcode = '22023';
  end if;
  return p;
end $$;
revoke all on function corso_importo(uuid, uuid, text) from public, anon, authenticated;

notify pgrst, 'reload schema';
