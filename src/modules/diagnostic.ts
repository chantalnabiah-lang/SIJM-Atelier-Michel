import { cloud, demoMode, mediaBucket } from "./store";
import { Groq } from "./groq";

async function groqTest() {
  if (!process.env.GROQ_API_KEY) return "Clé absente";
  try {
    const sample = { ref: "TEST", qty: 1, w: 800, h: 900 };
    const rows = await new Groq().parse(JSON.stringify({ lines: [sample] }));
    return rows.length === 1 &&
      rows[0].ref === sample.ref &&
      rows[0].qty === 1 &&
      rows[0].w === 800 &&
      rows[0].h === 900
      ? "Réponse texte vérifiée"
      : "Réponse non conforme";
  } catch (e) {
    return e instanceof Error && e.message === "Quota"
      ? "Quota atteint"
      : "Échec de la requête ou du format";
  }
}
async function supabaseTest() {
  try {
    const db = cloud();
    if (!db) return { base: "SQLite local", storage: "Non configuré" };
    const [base, storage] = await Promise.allSettled([
      db
        .from(demoMode ? "demo_state" : "workspace_state")
        .select("id")
        .limit(1)
        .abortSignal(AbortSignal.timeout(8000)),
      db.storage.getBucket(mediaBucket),
    ]);
    return {
      base:
        base.status === "fulfilled" && !base.value.error
          ? "Lecture du schéma réussie"
          : "Lecture impossible",
      storage:
        storage.status === "fulfilled" && storage.value.data
          ? storage.value.data.public
            ? "Attention, espace public"
            : "Espace privé détecté"
          : "Espace non vérifié",
    };
  } catch {
    return { base: "Configuration à vérifier", storage: "Non vérifié" };
  }
}
export async function diagnostic() {
  const [groq, supabase] = await Promise.all([groqTest(), supabaseTest()]);
  return { groq, ...supabase };
}
