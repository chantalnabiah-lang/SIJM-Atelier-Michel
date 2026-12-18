import { cloud, databasePath } from "./store";
import { DatabaseSync } from "node:sqlite";
export type Usage = { prompt?: number; completion?: number };
type Task =
  "Gemini · relevé" | "Groq · relevé" | "Gemini · image" | "Groq · audio";
function count(value?: number) {
  return value !== undefined &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= 2147483647
    ? value
    : null;
}
export async function metric(
  task: Task,
  start: number,
  usage: Usage = {},
  failed = false,
) {
  const row = {
    tache: task + (failed ? " · erreur" : ""),
    duree_ms: Math.max(0, Date.now() - start),
    prompt_token_count: count(usage.prompt),
    candidates_token_count: count(usage.completion),
  };
  try {
    const supabase = cloud();
    if (supabase) {
      const { error } = await supabase
        .from("appels_ia")
        .insert(row)
        .abortSignal(AbortSignal.timeout(2500));
      if (error) throw Error();
    } else {
      const db = new DatabaseSync(databasePath);
      try {
        db.exec(
          "create table if not exists appels_ia(tache text,duree_ms integer,prompt_token_count integer,candidates_token_count integer)",
        );
        db.prepare(
          "insert into appels_ia(tache,duree_ms,prompt_token_count,candidates_token_count) values(?,?,?,?)",
        ).run(
          row.tache,
          row.duree_ms,
          row.prompt_token_count,
          row.candidates_token_count,
        );
      } finally {
        db.close();
      }
    }
  } catch {
    console.warn("Métrique IA non enregistrée", row);
  }
}
