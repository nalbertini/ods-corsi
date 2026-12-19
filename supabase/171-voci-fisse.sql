-- ---------------------------------------------------------------------------
-- 171 · Il segno «costo fisso» sulle voci di uscita
--
-- La proiezione in BILANCIO conta i costi che tornano ogni mese (affitto,
-- utenze, compensi), non le gare che entrano ed escono. Quali sono lo dice la
-- casella «Costo fisso» in CONTABILITÀ → VOCI, che scrive questa colonna.
-- Le voci di sistema si possono segnare: «Compensi istruttori» è un costo fisso.
--
-- Chi può cosa: come le altre funzioni delle voci in `59-contabilita.sql`,
-- solo chi cura i conti (`contabilita_porta()`).
-- Si lancia dopo `59-contabilita.sql`; non chiede di rilanciare
-- `06-iscrizioni.sql` e non rifà funzioni di altri file. Finché non c'è, VOCI
-- non mostra la casella e la proiezione dice di sceglierle. Si può rilanciare.
-- ---------------------------------------------------------------------------

alter table voci_contabili add column if not exists fissa boolean not null default false;

create or replace function imposta_voce_fissa(id uuid, fissa boolean) returns void
  language plpgsql security definer set search_path = public as $$
declare v voci_contabili;
begin
  perform contabilita_porta();
  select * into v from voci_contabili x where x.id = imposta_voce_fissa.id;
  if not found then raise exception 'La voce non c’è' using errcode = 'P0002'; end if;
  if v.tipo <> 'uscita' and coalesce(imposta_voce_fissa.fissa, false) then
    raise exception 'Solo le voci di uscita sono costi fissi' using errcode = '22023';
  end if;
  update voci_contabili x set fissa = coalesce(imposta_voce_fissa.fissa, false) where x.id = v.id;
end $$;

revoke all on function imposta_voce_fissa(uuid, boolean) from public, anon;
grant execute on function imposta_voce_fissa(uuid, boolean) to authenticated;

notify pgrst, 'reload schema';
