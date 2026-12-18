import { metric } from "@/modules/metrics";
import { inspectImage } from "@/modules/vision";
import { groqAudio } from "@/modules/groq";
import { NextRequest } from "next/server";
import { agents, allowed, seed } from "@/modules/model";
import {
  open,
  sign,
  equal,
  cloud,
  mediaBucket,
  mediaPrefix,
} from "@/modules/store";
import { local, readMedia, thumbnail } from "@/modules/photos";
import { transcribe } from "@/modules/transcription";
import { randomUUID } from "node:crypto";
import { z } from "zod";
const kinds = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "audio/mpeg": "mp3",
  "audio/webm": "webm",
  "audio/wav": "wav",
  "audio/mp4": "m4a",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "audio/x-m4a": "m4a",
};
async function media(req: NextRequest) {
  const [i, exp, sig] = (req.cookies.get("session")?.value || "").split("."),
    user = agents[+i];
  if (!user || !(+exp > Date.now()) || !equal(sig || "", sign(i + "." + exp)))
    return new Response(null, { status: 401 });
  const { state, save } = await open(seed),
    params = req.nextUrl.searchParams,
    f = state.files.find((f) => f.id === Number(params.get("id")));
  if (!f) return new Response(null, { status: 404 });
  if (!allowed(f, user)) return new Response(null, { status: 403 });
  const bucket = cloud()?.storage.from(mediaBucket);
  const files = (f.media ??= []);
  const key = params.get("key");
  if (req.method === "GET") {
    if (!key || !files.includes(key))
      return new Response(null, { status: 404 });
    const content = await readMedia(f.id, key);
    if (
      content &&
      params.get("preview") === "1" &&
      /^(photo|croquis)-/.test(key)
    ) {
      try {
        return new Response(new Uint8Array(await thumbnail(content)), {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "private,no-store",
          },
        });
      } catch {
        return new Response(null, { status: 422 });
      }
    }
    if (!content) return new Response(null, { status: 404 });
    if (params.get("listen") === "1" && key.startsWith("memo-")) {
      const mime = Object.entries(kinds).find(([, ext]) =>
        key.endsWith("." + ext),
      )?.[0];
      if (!mime?.startsWith("audio/"))
        return new Response(null, { status: 415 });
      return new Response(content, {
        headers: {
          "Content-Type": mime,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private,no-store",
        },
      });
    }
    return new Response(content, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": 'attachment; filename="' + key + '"',
        "Content-Type": "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  if (!allowed(f, user) || req.headers.get("x-michel") !== "1")
    return new Response(null, { status: 403 });
  if (req.method === "POST" && params.get("action") === "vision") {
    if (req.headers.get("x-vision-consent") !== "1")
      return new Response(null, { status: 403 });
    if (!key || !files.includes(key) || !/^(photo|croquis)-/.test(key))
      return new Response(null, { status: 404 });
    if (
      !process.env.GEMINI_API_KEY ||
      process.env.GEMINI_VISION_ENABLED !== "true"
    )
      return new Response(null, { status: 503 });
    const bytes = await readMedia(f.id, key);
    if (!bytes) return new Response(null, { status: 404 });
    const start = Date.now(),
      usage = {};
    try {
      const lines = await inspectImage(bytes, usage);
      await metric("Gemini · image", start, usage);
      return Response.json(
        { lines },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    } catch (e) {
      await metric("Gemini · image", start, usage, true);
      return new Response(null, {
        status: e instanceof Error && e.message === "Quota" ? 429 : 422,
      });
    }
  }
  if (req.method === "POST" && params.get("action") === "transcribe") {
    if (!key?.startsWith("memo-") || !files.includes(key))
      return new Response(null, { status: 404 });
    const bytes = await readMedia(f.id, key);
    if (!bytes) return new Response(null, { status: 404 });
    if (
      req.headers.get("x-groq-consent") === "1" &&
      process.env.GROQ_API_KEY &&
      process.env.GROQ_AUDIO_ENABLED === "true"
    ) {
      const start = Date.now();
      try {
        const text = await groqAudio(bytes, key);
        await metric("Groq · audio", start);
        return Response.json({
          text,
          source: "Groq",
        });
      } catch {
        await metric("Groq · audio", start, {}, true);
        /* Repli sur Whisper sans exposer de réponse du fournisseur. */
      }
    }
    return transcribe(bytes);
  }
  if (req.method === "DELETE") {
    if (!key || !files.includes(key))
      return new Response(null, { status: 404 });
    if (
      [f.draft, ...f.quotes.map((q) => q.input)].some((input) =>
        input?.lines.some((l) => l.photo === key),
      )
    )
      return new Response(null, { status: 409 });
    files.splice(files.indexOf(key), 1);
    f.log.unshift(user + " · Suppression de pièce");
    await save();
    const path = mediaPrefix + f.id + "/" + key;
    if (bucket) {
      if ((await bucket.remove([path])).error)
        return new Response(null, { status: 502 });
    } else {
      const db = local();
      try {
        db.prepare("delete from media where path=?").run(path);
      } finally {
        db.close();
      }
    }
    return Response.json(files);
  } else {
    const kind = z
      .enum(["photo", "croquis", "memo"])
      .safeParse(params.get("type"));
    const type = req.headers
      .get("content-type")
      ?.split(";")[0] as keyof typeof kinds;
    if (
      !kind.success ||
      !Object.hasOwn(kinds, type) ||
      type.startsWith("audio") !== (kind.data === "memo") ||
      files.length >= 20
    )
      return new Response(null, { status: 400 });
    const size = Number(req.headers.get("content-length"));
    if (!(size > 0 && size <= 4000000))
      return new Response(null, { status: 413 });
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (bytes.length !== size) return new Response(null, { status: 400 });
    if (kind.data !== "memo") {
      try {
        await thumbnail(bytes);
      } catch {
        return new Response(null, { status: 422 });
      }
    }
    const name = kind.data + "-" + randomUUID() + "." + kinds[type],
      path = mediaPrefix + f.id + "/" + name;
    if (bucket) {
      if ((await bucket.upload(path, bytes, { contentType: type })).error)
        return new Response(null, { status: 502 });
    } else {
      const db = local();
      try {
        db.prepare("insert into media values(?,?)").run(path, bytes);
      } finally {
        db.close();
      }
    }
    files.push(name);
  }
  f.log.unshift(user + " · " + (key ? "Suppression" : "Ajout") + " de pièce");
  await save();
  return Response.json(files);
}
export { media as GET, media as POST, media as DELETE };
