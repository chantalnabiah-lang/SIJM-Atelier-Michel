begin;
create table public.profiles(id uuid primary key references auth.users, agent text unique not null check(agent in ('Anaïs','Bruno','Nicolas')));
create table public.workspace_state(id integer primary key check(id=1), revision integer not null default 0, payload jsonb not null);
create table public.dossiers(id bigint generated always as identity primary key, owner_id uuid not null references profiles, client text not null, appointment timestamptz);
create index on dossiers(owner_id);
create table public.delegations(dossier bigint references dossiers, agent uuid references profiles, expires timestamptz not null, primary key(dossier,agent));
create table public.quotes(dossier bigint references dossiers, version integer check(version>0), snapshot jsonb not null, sent_at timestamptz default now(),primary key(dossier,version));
create table public.suppliers(id text primary key);
create table public.catalog(ref text primary key, supplier text references suppliers, price_cents integer check(price_cents>0));
create table public.agreements(supplier text references suppliers, starts date, ends date not null, discount numeric check(discount between 0 and 1),check(ends>=starts),primary key(supplier,starts));
create table public.parameters(code text, starts date, value numeric not null, primary key(code,starts));
create table public.job_log(job text, business_date date,primary key(job,business_date));
do $$ declare t text; begin
foreach t in array array['profiles','workspace_state','dossiers','delegations','quotes','suppliers','catalog','agreements','parameters','job_log'] loop
execute format('alter table public.%I enable row level security',t);
execute format('revoke all on public.%I from anon, authenticated',t);
end loop; end $$;
grant select on profiles,dossiers,delegations,quotes,suppliers,catalog to authenticated;
grant update(client,appointment) on dossiers to authenticated;
create policy own on profiles for select using(id=auth.uid());
create policy assigned on delegations for select using(agent=auth.uid() and expires>now());
create policy team on dossiers using(owner_id=auth.uid() or exists(select from profiles where agent='Bruno') or exists(select from delegations where dossier=dossiers.id));
create policy visible on quotes for select using(exists(select from dossiers where id=quotes.dossier));
create policy products on catalog for select to authenticated using(true);
create policy vendors on suppliers for select to authenticated using(true);
insert into storage.buckets(id,name,public) values('releves','releves',false) on conflict do nothing;
create policy attachments on storage.objects for select to authenticated using(bucket_id='releves' and exists(select from public.dossiers where id::text=(storage.foldername(name))[1]));
commit;
