// Exécuter avec Node depuis la racine du dépôt. La sortie est le SQL prêt à coller.
import { readFileSync } from "node:fs";
const sql = (name) =>
  readFileSync(new URL(name, import.meta.url), "utf8").trim();
const migration = sql("migrations/202612170001_michel.sql");
const seed = sql("seed.sql");
if (!migration.endsWith("commit;") || !seed.startsWith("begin;"))
  throw Error("Vérifiez les limites de transaction avant de publier le SQL.");
export const installation = [
  "-- Ateliers Michel · première installation dans un schéma vide uniquement",
  migration.slice(0, -7),
  sql("migrations/202612180001_portefeuilles.sql").slice(6, -7),
  sql("migrations/202612180002_metriques.sql").slice(6, -7),
  sql("migrations/202612180003_tarifs.sql").slice(6, -7),
  seed.slice(6),
  sql("verification.sql"),
].join("\n");
if (import.meta.main) console.log(installation);
