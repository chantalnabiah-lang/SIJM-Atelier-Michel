begin;
create table if not exists ateliers_michel.demo_state (
 id integer primary key check (id=1),
 revision integer not null default 0,
 payload jsonb not null
);
alter table ateliers_michel.demo_state enable row level security;
revoke all on ateliers_michel.demo_state from public, anon, authenticated;
grant select,insert,update on ateliers_michel.demo_state to service_role;
commit;
