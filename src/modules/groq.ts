import { z } from "zod";
import type { LlmProvider } from "./ai";

async function request(path: string, body: string | FormData) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw Error("Non configuré");
  const res = await fetch("https://api.groq.com/openai/v1/" + path, {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(typeof body === "string" ? 8000 : 25000),
    headers: {
      Authorization: "Bearer " + key,
      ...(typeof body === "string"
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body,
  });
  if (!res.ok) throw Error(res.status === 429 ? "Quota" : "Indisponible");
  return res.json();
}
export class Groq implements LlmProvider {
  usage = {};
  async parse(safe: string) {
    const data = await request(
      "chat/completions",
      JSON.stringify({
        model: process.env.GROQ_TEXT_MODEL || "llama-3.1-8b-instant",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'Restitue les lignes reçues au format JSON {"lines": [...]}. Ne change aucune valeur ni aucun champ.',
          },
          { role: "user", content: safe },
        ],
      }),
    );
    this.usage = {
      prompt: data.usage?.prompt_tokens,
      completion: data.usage?.completion_tokens,
    };
    const parsed = JSON.parse(data.choices[0].message.content);
    return z
      .object({
        lines: z.array(
          z
            .object({
              ref: z.string(),
              qty: z.number(),
              w: z.number(),
              h: z.number(),
            })
            .strict(),
        ),
      })
      .strict()
      .parse(parsed).lines;
  }
}
export async function groqAudio(bytes: Uint8Array, name: string) {
  const ext = name.split(".").at(-1);
  if (
    !ext ||
    !["wav", "mp3", "webm", "m4a", "ogg", "mp4"].includes(ext) ||
    bytes.length > 4000000
  )
    throw Error("Format invalide");
  const form = new FormData();
  form.set("file", new Blob([Uint8Array.from(bytes)]), "memo." + ext);
  form.set("language", "fr");
  form.set("temperature", "0");
  form.set("response_format", "verbose_json");
  form.set("model", process.env.GROQ_AUDIO_MODEL || "whisper-large-v3-turbo");
  const result = await request("audio/transcriptions", form);
  return z
    .object({
      text: z.string().trim().min(1).max(2000),
      duration: z.number().positive().max(300),
    })
    .parse(result).text;
}
