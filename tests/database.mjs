import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(`create role anon;
 create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('app.agent',true),'')::uuid$$;
 grant usage on schema auth to authenticated;
 create schema storage;
 create table storage.buckets(id text primary key,name text, public boolean);
 create table storage.objects(bucket_id text);`);
for (const file of [
  "migrations/202612170001_michel.sql",
  "seed.sql",
  "seed.sql",
])
  await db.exec(fs.readFileSync("supabase/" + file, "utf8"));
const rows = async (sql) => (await db.query(sql)).rows;
assert.equal((await rows("select * from parametres")).length, 32);
assert.equal((await rows("select * from produits")).length, 60);
const [a, n, b] = ["Anaïs", "Nicolas", "Bruno"].map(() => crypto.randomUUID());
await db.exec(`insert into auth.users values('${a}'),('${n}'),('${b}');
 insert into profiles(id,agent) values('${a}','Anaïs'),('${n}','Nicolas'),('${b}','Bruno');
 insert into clients(nom,commercial) values('Gaudin','${a}'),('Pasquier','${n}');
 insert into workspace_state(id,payload) values(1,'{"history":[]}');
 update workspace_state set payload='{"history":[{"date":"2026-12-18","params":{"taux_horaire":59},"by":"Bruno"}]}';`);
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
assert.equal((await rows("select * from clients")).length, 2);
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
await login(n);
assert.equal(await edit(), 1);
await login(b);
assert.equal(await edit(), 2);
await db.close();
console.log(
  "PostgreSQL · migrations, seed répétable, paramètres, rôles et délégation vérifiés",
);
