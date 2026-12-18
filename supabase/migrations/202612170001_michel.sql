begin;
-- Première installation uniquement. Aucun objet de public ne doit être résolu.
create schema if not exists ateliers_michel;
set local search_path = ateliers_michel, pg_temp;
do $$ begin
 if exists(select from pg_class where relnamespace='ateliers_michel'::regnamespace)
 or exists(select from pg_proc where pronamespace='ateliers_michel'::regnamespace)
 then raise exception 'Schéma ateliers_michel déjà utilisé. Installation annulée.'; end if;
 if exists(select from storage.buckets where id='ateliers-michel-releves' or name='ateliers-michel-releves')
 then raise exception 'Bucket déjà utilisé. Installation annulée.'; end if;
end $$;
revoke all on schema ateliers_michel from public, anon, authenticated;
grant usage on schema ateliers_michel to authenticated, service_role;

create table workspace_state(id integer primary key check(id=1), revision integer not null default 0,payload jsonb not null);
create table profiles(id uuid primary key references auth.users,agent text unique not null check(agent in ('Anaïs','Bruno','Nicolas')),role text generated always as (case when agent='Bruno' then 'admin' else 'commercial' end) stored);
create table absences(agent uuid references profiles,debut date,fin date check(fin>=debut));
create table clients(nom text not null,prenom text,telephone text,email text,adresse text,origine text,commercial uuid not null references profiles,id uuid primary key default gen_random_uuid());
create table delegations(client uuid references clients,agent uuid references profiles,expires timestamptz not null,unique(client,agent));
create table chantiers(client uuid references clients,adresse text,etage int,ascenseur boolean,acces boolean,centre boolean,ancien boolean,pro boolean,id uuid primary key default gen_random_uuid());
create table rendez_vous(chantier uuid references chantiers,debut timestamptz,type text);
create table releves(chantier uuid references chantiers,note text,transcription text,structure jsonb,statut text,id uuid primary key default gen_random_uuid());
create table medias(releve uuid references releves,chemin text unique,type text);
create table fournisseurs(id uuid primary key default gen_random_uuid(),nom text unique,contact text,delai int,accord boolean,remise numeric,fin date,prefere boolean,priorite int,famille text);
create table produits(id uuid primary key default gen_random_uuid(),ref text unique,famille text,fournisseur uuid references fournisseurs,designation text,materiau text,ouverture text,dimensions jsonb,limites jsonb,coloris text,vitrage text,uw numeric,sw numeric,prix_ht numeric check(prix_ht>0),pose numeric,image text,descriptif text);
create table tarifs(produit uuid references produits,effet date,prix_ht numeric,unique(produit,effet));
create table accords(fournisseur uuid references fournisseurs,debut date,fin date check(fin>=debut),remise numeric check(remise between 0 and 100));
create table devis(id uuid primary key default gen_random_uuid(),chantier uuid references chantiers,numero text,version int check(version>0),statut text,fournisseur text,validite date,ht numeric,ttc numeric,unique(numero,version));
create table lignes_devis(devis uuid references devis,type text,quantite int,heures numeric,prix numeric,tva numeric,badge text,mention text);
create table versions_devis(devis uuid references devis,version int,instantane jsonb not null,parametres jsonb not null,unique(devis,version));
create table relances(devis uuid references devis,echeance date,unique(devis,echeance));
create table appels(client uuid references clients,resultat text,issue text,note text,rappel date);
create table confirmations_fournisseurs(devis uuid references devis,indicatif numeric,confirme numeric,ecart numeric,statut text,jours int);
create table parametres(cle text,valeur jsonb,unite text,libelle text,aide text,effet date,unique(cle,effet));
create table journal_actions(action text,cible uuid);
create table appels_ia(prompt_token_count int,candidates_token_count int,duree_ms int,tache text);
do $$ declare t text; begin
foreach t in array array['profiles','workspace_state','absences','clients','delegations','chantiers','rendez_vous','releves','medias','fournisseurs','produits','tarifs','accords','devis','lignes_devis','versions_devis','relances','appels','confirmations_fournisseurs','parametres','journal_actions','appels_ia'] loop
if t not in ('profiles','workspace_state','clients','chantiers','releves','fournisseurs','produits','devis') then execute format('alter table %I add id uuid primary key default gen_random_uuid()',t); end if;
execute format('alter table %I add created_at timestamptz default now(), add updated_at timestamptz default now(), add created_by uuid references auth.users default auth.uid()',t);
execute format('alter table %I enable row level security',t);
execute format('revoke all on %I from public, anon, authenticated',t);
if t not in ('workspace_state','accords','journal_actions','appels_ia','fournisseurs') then
execute format('grant select on %I to authenticated',t);
execute format('create policy lecture on %I for select to authenticated using(exists(select from profiles where id=auth.uid()))',t);
end if;
end loop; end $$;
drop policy lecture on profiles;
create policy propre on profiles for select to authenticated using(id=auth.uid());
grant update(nom,prenom,telephone,email,adresse,origine) on clients to authenticated;
create policy modification on clients for update using(commercial=auth.uid() or exists(select from profiles where role='admin') or exists(select from delegations where client=clients.id and agent=auth.uid() and expires>now()));
create index on clients(commercial);
create index on relances(echeance);
create index on chantiers(client);
create index on devis(chantier);
grant select on profiles, parametres to service_role;
grant select,insert,update on workspace_state, parametres to service_role;
insert into storage.buckets(id,name,public) values('ateliers-michel-releves','ateliers-michel-releves',false);
-- Seul le serveur utilise Storage. Les autres buckets conservent leurs politiques.
create policy ateliers_michel_medias_prives on storage.objects as restrictive
for all to anon, authenticated
using (bucket_id is distinct from 'ateliers-michel-releves')
with check (bucket_id is distinct from 'ateliers-michel-releves');
-- Le serveur écrit le nouvel état et les paramètres dans la même transaction.
create function ateliers_michel.index_parametres() returns trigger language plpgsql set search_path=ateliers_michel, pg_temp as $$
declare changement jsonb;
begin
 if new.payload->'history' is distinct from old.payload->'history' then
 changement := new.payload->'history'->-1;
 insert into parametres(cle,valeur,unite,libelle,aide,effet,created_by)
 select p.cle,changement->'params'->p.cle,p.unite,p.libelle,p.aide,(changement->>'date')::date,(select id from profiles where agent=changement->>'by')
 from (select distinct on(cle) * from parametres order by cle,effet desc) p
 on conflict(cle,effet) do update set valeur=excluded.valeur,updated_at=now(),created_by=excluded.created_by;
 end if;
 return new;
end $$;
create trigger historiser after update on workspace_state for each row execute function ateliers_michel.index_parametres();
commit;
