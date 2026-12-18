begin;
-- Consultation interne. Aucune remise ne modifie le prix catalogue.
create or replace function ateliers_michel.tarif_a_date(reference_produit text, jour date)
returns table (effet date, prix_ht numeric, remise_interne numeric)
language sql stable strict security invoker
set search_path = pg_catalog
as $$
  select t.effet, t.prix_ht,
    (select a.remise from ateliers_michel.accords a
     where a.fournisseur = p.fournisseur and a.debut <= jour
       and (a.fin is null or jour <= a.fin)
     order by a.debut desc limit 1)
  from ateliers_michel.produits p
  cross join lateral (
    select v.effet, v.prix_ht from ateliers_michel.tarifs v
    where v.produit = p.id and v.effet <= jour
    order by v.effet desc limit 1
  ) t
  where p.ref = reference_produit and t.prix_ht > 0
$$;
revoke all on function ateliers_michel.tarif_a_date(text,date) from public, anon, authenticated;
grant select on ateliers_michel.produits, ateliers_michel.tarifs, ateliers_michel.accords to service_role;
grant execute on function ateliers_michel.tarif_a_date(text,date) to service_role;
commit;
