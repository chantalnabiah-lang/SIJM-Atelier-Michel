import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
import { installation } from "../supabase/installation.mjs";
const db = new PGlite();
await db.exec(`create role anon;
 create role authenticated;
 create role service_role bypassrls;
 create schema ateliers_michel;
 create table public.profiles(id text);
 insert into public.profiles values ('autre application');
 create table public.clients(id text);
 create table public.parametres(cle text);
 create table public.produits(ref text);
 create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('app.agent',true),'')::uuid$$;
 grant usage on schema auth to authenticated;
 create schema storage;
 create table storage.buckets(id text primary key,name text, public boolean);
 create table storage.objects(bucket_id text);
 insert into storage.buckets values ('releves','releves',true);
 insert into storage.objects values ('releves'),('ateliers-michel-releves');
 alter table storage.objects enable row level security;
 grant usage on schema storage to anon, authenticated;
 grant select,insert on storage.objects to anon, authenticated;
 create policy pieces on storage.objects for all to anon, authenticated using(true) with check(true);`);
const result = await db.exec(installation);
assert.deepEqual(result.at(-1).rows, [
  {
    tables_michel: 22,
    tables_rls: 22,
    parametres: 32,
    produits: 60,
    fournisseurs: 4,
    stockage_prive: true,
  },
]);
await db.exec(fs.readFileSync("supabase/seed.sql", "utf8"));
const rows = async (sql) => (await db.query(sql)).rows;
assert.deepEqual(await rows("select * from public.profiles"), [
  { id: "autre application" },
]);
assert.deepEqual(await rows("select * from public.produits"), []);
assert.deepEqual(await rows("select * from public.parametres"), []);
assert.deepEqual(await rows("select * from storage.buckets where public"), [
  { id: "releves", name: "releves", public: true },
]);
assert.equal(
  (
    await rows(
      "select * from pg_tables where schemaname='ateliers_michel' and rowsecurity",
    )
  ).length,
  22,
);
await db.exec(`begin;
insert into ateliers_michel.tarifs(produit,effet,prix_ht)
select id,'2026-07-01',123.45 from ateliers_michel.produits where ref='KL-FEN-ALU-01';
set local role service_role;`);
const rate = (day) =>
  rows(
    `select effet::text, prix_ht::float, remise_interne::float from ateliers_michel.tarif_a_date('KL-FEN-ALU-01','${day}')`,
  );
assert.deepEqual(await rate("2025-12-31"), []);
const [old] = await rate("2026-06-30");
assert.equal(old.effet, "2026-01-01");
assert.notEqual(old.prix_ht, 123.45);
assert.deepEqual(await rate("2026-07-01"), [
  { effet: "2026-07-01", prix_ht: 123.45, remise_interne: 8 },
]);
assert.equal((await rate("2026-12-31"))[0].remise_interne, 8);
assert.equal((await rate("2027-01-01"))[0].remise_interne, null);
await db.exec("rollback");
for (const role of ["anon", "authenticated"]) {
  await db.exec("set role " + role);
  await assert.rejects(rate("2026-07-01"), /permission denied/);
  assert.deepEqual(await rows("select * from storage.objects"), [
    { bucket_id: "releves" },
  ]);
  await assert.rejects(
    rows("insert into storage.objects values ('ateliers-michel-releves')"),
    /row-level security/,
  );
  await db.exec("reset role");
}
await db.exec(
  "set search_path=ateliers_michel, pg_temp; set role authenticated",
);
assert.deepEqual(await rows("select * from produits"), []);
await db.exec("reset role");
assert.equal((await rows("select * from parametres")).length, 32);
assert.equal((await rows("select * from produits")).length, 60);
const [a, n, b] = ["Anaïs", "Nicolas", "Bruno"].map(() => crypto.randomUUID());
await db.exec(`insert into auth.users values('${a}'),('${n}'),('${b}');
 insert into profiles(id,agent) values('${a}','Anaïs'),('${n}','Nicolas'),('${b}','Bruno');
 insert into clients(nom,commercial) values('Gaudin','${a}'),('Pasquier','${n}');
 set role service_role;
 insert into workspace_state(id,payload) values(1,'{"history":[]}');
 update workspace_state set payload='{"history":[{"date":"2026-12-18","params":{"taux_horaire":59},"by":"Bruno"}]}'; reset role;`);
assert.deepEqual(
  (
    await rows(
      "select valeur from parametres where cle='taux_horaire' order by effet desc",
    )
  ).map((r) => r.valeur),
  [59, 53],
);
const login = (id) => db.exec(`set role authenticated;set app.agent='${id}'`);
const edit = async () =>
  (await rows("update clients set adresse='Démo' returning nom")).length;
await login(a);
assert.deepEqual(
  (await rows("select nom from clients")).map((r) => r.nom),
  ["Gaudin"],
);
assert.equal(await edit(), 1);
await assert.rejects(
  rows("select * from workspace_state"),
  /permission denied/,
);
await db.exec(
  `reset role;insert into delegations(client,agent,expires) select id,'${a}',now()+interval '1 day' from clients where commercial='${n}'`,
);
await login(a);
assert.equal(await edit(), 2);
await db.exec(
  "reset role;update delegations set expires=now()-interval '1 day'",
);
await login(a);
assert.equal(await edit(), 1);
assert.equal((await rows("select * from clients")).length, 1);
await login(n);
assert.equal(await edit(), 1);
await login(b);
assert.equal(await edit(), 2);
await db.exec("reset role");
await assert.rejects(
  db.exec(
    fs.readFileSync("supabase/migrations/202612170001_michel.sql", "utf8"),
  ),
  /déjà utilisé/,
);
await db.exec("rollback");
assert.equal((await rows("select * from produits")).length, 60);
await db.exec(fs.readFileSync("supabase/demo.sql", "utf8"));
await db.exec(
  "set role service_role; insert into demo_state(id,payload) values(1,'{}'); reset role",
);
await login(b);
await assert.rejects(rows("select * from demo_state"), /permission denied/);
await db.exec("reset role");
assert.equal((await rows("select * from workspace_state")).length, 1);
await db.close();
console.log(
  "PostgreSQL · migrations, seed répétable, paramètres, rôles et délégation vérifiés",
);
