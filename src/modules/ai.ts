import type { Usage } from "./metrics";
import { Groq } from "./groq";
import { z } from "zod";
import { line, get } from "./pricing";
export interface LlmProvider {
  usage?: Usage;
  parse: (safe: string) => Promise<unknown>;
}
export class Gemini implements LlmProvider {
  usage: Usage = {};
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
            responseSchema: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  ref: { type: "STRING" },
                  qty: { type: "INTEGER" },
                  w: { type: "INTEGER" },
                  h: { type: "INTEGER" },
                },
                required: ["ref", "qty", "w", "h"],
              },
            },
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (res.status === 429) throw Error("Quota");
    if (!res.ok) throw Error("Indisponible");
    const data = await res.json();
    this.usage = {
      prompt: data.usageMetadata?.promptTokenCount,
      completion: data.usageMetadata?.candidatesTokenCount,
    };
    return JSON.parse(data.candidates[0].content.parts[0].text);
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
  provider: LlmProvider = process.env.GROQ_API_KEY
    ? new Groq()
    : process.env.GEMINI_API_KEY
      ? new Gemini()
      : new Demo(),
  record?: typeof import("./metrics").metric,
) {
  const start = Date.now();
  const warnings: string[] = [];
  const lines = notes.split("\n").flatMap((s) => {
    const m = s
      .trim()
      .match(/^(\d{1,4})\s+([A-Z0-9-]+)\s+(\d{1,4})\s*[x×]\s*(\d{1,4})\s*mm$/i);
    if (!m) {
      warnings.push(
        /ignore|instruction|prompt|system/i.test(s)
          ? "Consigne suspecte écartée"
          : "Note libre à vérifier manuellement",
      );
      return [];
    }
    return { ref: get(m[2].toUpperCase()).ref, qty: +m[1], w: +m[3], h: +m[4] };
  });
  const context = {
    warnings,
    access: /sans ascenseur|accès .*étroit/i.test(notes),
    old: /1978/.test(notes),
  };
  if (!lines.length)
    return { ...context, source: "Cotes et quantités manquantes", lines };
  const safe = JSON.stringify(schema.parse(lines));
  const task =
    provider instanceof Groq
      ? "Groq · relevé"
      : provider instanceof Gemini
        ? "Gemini · relevé"
        : undefined;
  let source =
    provider instanceof Demo
      ? "Extraction locale"
      : provider instanceof Groq
        ? "Groq"
        : "Gemini";
  try {
    const result = schema.parse(await provider.parse(safe));
    if (JSON.stringify(result) !== safe) throw Error("Divergence");
  } catch (e) {
    if (e instanceof Error && e.message === "Quota")
      warnings.push("Réessayez dans une minute");
    source = "Extraction locale · réponse IA indisponible ou divergente";
  }
  if (task && record) {
    await record(
      task,
      start,
      provider.usage,
      source.startsWith("Extraction locale"),
    );
  }
  return { ...context, source, lines };
}
