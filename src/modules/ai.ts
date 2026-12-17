import { z } from "zod";
import { line, get } from "./pricing";
export interface LlmProvider {
  parse: (safe: string) => Promise<unknown>;
}
export class Gemini implements LlmProvider {
  async parse(safe: string) {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) +
        ":generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY!,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text:
                    "Restitue exactement ce tableau JSON, sans ajout. " + safe,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) throw Error("Indisponible");
    return JSON.parse((await res.json()).candidates[0].content.parts[0].text);
  }
}
export class Demo implements LlmProvider {
  async parse(safe: string) {
    return JSON.parse(safe);
  }
}
const schema = z
  .array(line.omit({ confirmed: true }).strict())
  .min(1)
  .max(30);
export async function analyze(
  notes: string,
  provider: LlmProvider = process.env.GEMINI_API_KEY
    ? new Gemini()
    : new Demo(),
) {
  const start = Date.now();
  const lines = notes.split("\n").map((s) => {
    const m = s
      .trim()
      .match(/^(\d{1,3})\s+([A-Z0-9-]+)\s+(\d{1,3})\s*[x×]\s*(\d{1,3})\s*cm$/i);
    if (!m) throw Error("Relevé incomplet");
    return { ref: get(m[2].toUpperCase()).ref, qty: +m[1], w: +m[3], h: +m[4] };
  });
  const safe = JSON.stringify(schema.parse(lines));
  let source = provider instanceof Demo ? "Démo déterministe" : "Gemini";
  try {
    const result = schema.parse(await provider.parse(safe));
    if (JSON.stringify(result) !== safe) throw Error("Divergence");
  } catch {
    source = "Démo · réponse IA indisponible ou divergente";
  }
  console.info({ source, ms: Date.now() - start, count: lines.length });
  return { source, lines };
}
