import { createClient } from "@supabase/supabase-js";
import { DatabaseSync } from "node:sqlite";
import { createHmac, timingSafeEqual } from "node:crypto";
export const demoMode = process.env.DEMO_MODE === "true";
const localFile = process.env.DB_FILE || "michel.sqlite";
export const databasePath = demoMode ? localFile + ".demo.sqlite" : localFile;
export const mediaPrefix = demoMode ? "demo/" : "";
export const mediaBucket = "ateliers-michel-releves";
export const cloud = () => {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key)
    return createClient(url, key, {
      db: { schema: "ateliers_michel" },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  if (process.env.VERCEL || url || key)
    throw Error("Configuration Supabase incomplète");
};
export function equal(a: string, b?: string) {
  return (
    !!b &&
    Buffer.byteLength(a) === Buffer.byteLength(b) &&
    timingSafeEqual(Buffer.from(a), Buffer.from(b))
  );
}
export function sign(value: string) {
  const key = process.env.SESSION_SECRET;
  if (!key || key.length < 32) throw Error("Session non configurée");
  return createHmac("sha256", key)
    .update(
      demoMode ? "demo:" + process.env.DEMO_ACCESS_CODE + ":" + value : value,
    )
    .digest("hex");
}
export async function authenticate(agent: string, password: string) {
  if (demoMode) {
    const code = process.env.DEMO_ACCESS_CODE;
    return !!code && code.length >= 16 && equal(password, code);
  }
  const db = cloud();
  if (!db)
    return equal(
      password,
      agent === "Anaïs"
        ? process.env.DEMO_ANAIS
        : agent === "Nicolas"
          ? process.env.DEMO_NICOLAS
          : process.env.DEMO_BRUNO,
    );
  const email = agent === "Anaïs" ? "anais" : agent.toLowerCase();
  const { data } = await db.auth.signInWithPassword({
    email: email + "@michel.example.com",
    password,
  });
  if (!data.user) return false;
  const profile = await db
    .from("profiles")
    .select("agent")
    .eq("id", data.user.id)
    .single();
  return profile.data?.agent === agent;
}
export async function open<T extends import("./model").State>(seed: () => T) {
  const db = cloud();
  if (db) {
    const table = () => db.from(demoMode ? "demo_state" : "workspace_state");
    let r = await table().select().eq("id", 1).maybeSingle();
    if (r.error) throw r.error;
    if (!r.data && !r.error) {
      const payload = seed();
      if (!demoMode) {
        const rows = await db
          .from("parametres")
          .select("cle,effet,valeur")
          .order("effet");
        if (rows.error || !rows.data.length) throw Error("Paramètres absents");
        const { defaults } = await import("./pricing");
        const params = { ...defaults };
        for (const row of rows.data) {
          Object.assign(params, { [row.cle]: row.valeur });
          const last = payload.history.at(-1);
          if (last && last.date === row.effet) last.params = { ...params };
          else
            payload.history.push({
              date: row.effet,
              params: { ...params },
              by: "Initialisation",
            });
        }
      }
      r = await table().insert({ id: 1, payload }).select().single();
    }
    if (r.error) throw r.error;
    const { revision, payload } = r.data;
    return {
      state: payload as T,
      save: async () => {
        const result = await table()
          .update({ revision: revision + 1, payload })
          .eq("id", 1)
          .eq("revision", revision)
          .select("id")
          .single();
        if (result.error) throw Error("Conflit de version");
      },
    };
  }
  const sql = new DatabaseSync(databasePath);
  sql.exec(
    "CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY, rev INTEGER, data TEXT)",
  );
  sql
    .prepare("INSERT OR IGNORE INTO state VALUES(1,0,?)")
    .run(JSON.stringify(seed()));
  const { rev, data } = sql.prepare("SELECT * FROM state").get()!;
  sql.close();
  const state: T = JSON.parse(String(data));
  return {
    state,
    save: async () => {
      const conn = new DatabaseSync(databasePath);
      try {
        if (
          !conn
            .prepare("UPDATE state SET data=?,rev=rev+1 WHERE rev=?")
            .run(JSON.stringify(state), rev).changes
        )
          throw Error("Conflit de version");
      } finally {
        conn.close();
      }
    },
  };
}
