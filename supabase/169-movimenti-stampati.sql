-- ---------------------------------------------------------------------------
-- 169 · «Stampato» sui movimenti di CONTABILITÀ
--
-- La prima nota su carta si stampa dopo, e l'app la aggiornano in più
-- persone: la casella «Stampato» dice cosa è già sulla carta, così non si
-- perdono pezzi e non si stampa due volte.
--
--   - `movimenti_stampati`: una riga per movimento spuntato. `riga` è l'id
--     della riga dell'elenco MOVIMENTI: l'uuid di un movimento a mano, o
--     `incasso:<id>` per l'incasso di un iscritto (che l'app ricava da
--     ricevute e pagamenti, e qui non ha una tabella sua). `impronta` è
--     data, importo e cassa (e cassa d'arrivo per un giroconto) al momento
--     della spunta: se cambiano, l'app
--     torna a dire «da stampare», perché la carta non è più giusta.
--     `da` e `il` li scrive il database, mai chi chiama.
--   - `segna_stampati(righe, stampato)`: spunta o toglie un lotto (al più
--     500), tutto o niente. Un movimento a mano annullato si rifiuta: non va
--     sulla carta.
--
-- Chi può cosa: legge e scrive chi cura la contabilità (`e_amministrazione()`,
-- come `59-contabilita.sql`); sulla tabella nessuno scrive da fuori, si passa
-- dalla funzione.
-- Si lancia dopo `59-contabilita.sql` (e `168`); non chiede di rilanciare
-- `06-iscrizioni.sql` e non rifà funzioni di altri file. Finché non c'è,
-- MOVIMENTI si apre come prima, senza la casella e senza «Da stampare».
-- Si può rilanciare.
-- ---------------------------------------------------------------------------

create table if not exists movimenti_stampati (
  riga text primary key check (riga <> '' and length(riga) <= 100),
  impronta text not null check (impronta <> '' and length(impronta) <= 200),
  da uuid references persone on delete set null,
  il timestamptz not null default now()
);

alter table movimenti_stampati enable row level security;
revoke all on movimenti_stampati from anon, authenticated;
grant select on movimenti_stampati to authenticated;

drop policy if exists movimenti_stampati_legge on movimenti_stampati;
create policy movimenti_stampati_legge on movimenti_stampati for select to authenticated using (e_amministrazione());

create or replace function segna_stampati(righe jsonb, stampato boolean) returns integer
  language plpgsql security definer set search_path = public, extensions as $$
declare
  n integer;
begin
  perform contabilita_porta();
  if righe is null or jsonb_typeof(righe) <> 'array' or stampato is null then
    raise exception 'Scegli i movimenti da segnare' using errcode = '22023';
  end if;
  if jsonb_array_length(righe) > 500 then
    raise exception 'Al massimo 500 movimenti alla volta: restringi il filtro' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(righe) e
             where jsonb_typeof(e) <> 'object' or coalesce(e->>'riga', '') = '' or length(e->>'riga') > 100
                or length(coalesce(e->>'impronta', '')) > 200 or (stampato and coalesce(e->>'impronta', '') = '')) then
    raise exception 'Un movimento della scelta non si riconosce: ricarica la pagina' using errcode = '22023';
  end if;
  -- Un annullato non va sulla carta; toglierne la spunta invece si può sempre.
  if stampato and exists (select 1 from jsonb_array_elements(righe) e join movimenti m on m.id::text = e->>'riga'
                          where m.annullato_il is not null) then
    raise exception 'Un movimento annullato non si segna stampato: toglilo dalla scelta' using errcode = '22023';
  end if;

  if stampato then
    insert into movimenti_stampati as s (riga, impronta, da, il)
      select distinct on (e->>'riga') e->>'riga', e->>'impronta', persona_corrente(), now()
      from jsonb_array_elements(righe) e
      on conflict (riga) do update set impronta = excluded.impronta, da = excluded.da, il = excluded.il
        where s.impronta is distinct from excluded.impronta;
  else
    delete from movimenti_stampati s where s.riga in (select e->>'riga' from jsonb_array_elements(righe) e);
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function segna_stampati(jsonb, boolean) from public, anon;
grant execute on function segna_stampati(jsonb, boolean) to authenticated;

notify pgrst, 'reload schema';
