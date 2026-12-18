begin;
set local search_path = ateliers_michel, pg_temp;
alter table delegations add column if not exists debut timestamptz not null default '-infinity';
alter policy lecture on delegations using (agent=auth.uid() or exists(select from profiles where role='admin'));
alter policy lecture on clients using (
 commercial=auth.uid() or exists(select from profiles where role='admin')
 or exists(select from delegations where client=clients.id and agent=auth.uid() and debut<=now() and expires>now()));
alter policy modification on clients using (
 commercial=auth.uid() or exists(select from profiles where role='admin')
 or exists(select from delegations where client=clients.id and agent=auth.uid() and debut<=now() and expires>now()));
alter policy lecture on chantiers using(exists(select from clients where id=chantiers.client));
alter policy lecture on rendez_vous using(exists(select from chantiers where id=rendez_vous.chantier));
alter policy lecture on releves using(exists(select from chantiers where id=releves.chantier));
alter policy lecture on medias using(exists(select from releves where id=medias.releve));
alter policy lecture on devis using(exists(select from chantiers where id=devis.chantier));
alter policy lecture on appels using(exists(select from clients where id=appels.client));
alter policy lecture on absences using(agent=auth.uid() or exists(select from profiles where role='admin'));
do $$ declare t text; begin
foreach t in array array['lignes_devis','versions_devis','relances','confirmations_fournisseurs'] loop
execute format('alter policy lecture on %I using(exists(select from devis d where d.id=%I.devis))',t,t);
end loop; end $$;
commit;
