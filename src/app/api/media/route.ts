import { NextRequest } from "next/server";
import { agents, allowed, seed } from "@/modules/model";
import { open, sign, equal, cloud } from "@/modules/store";
import { DatabaseSync } from "node:sqlite";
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
};
function local() {
  const db = new DatabaseSync(process.env.DB_FILE || "michel.sqlite");
  db.exec(
    "create table if not exists media(path text primary key, content blob)",
  );
  return db;
}
async function media(req: NextRequest) {
  const [i, exp, sig] = (req.cookies.get("session")?.value || "").split("."),
    user = agents[+i];
  if (!user || !(+exp > Date.now()) || !equal(sig || "", sign(i + "." + exp)))
    return new Response(null, { status: 401 });
  const { state, save } = await open(seed),
    params = req.nextUrl.searchParams,
    f = state.files.find((f) => f.id === Number(params.get("id")));
  if (!f) return new Response(null, { status: 404 });
  const bucket = cloud()?.storage.from("releves");
  const files = (f.media ??= []);
  const key = params.get("key");
  if (req.method === "GET") {
    if (!key || !files.includes(key))
      return new Response(null, { status: 404 });
    const path = f.id + "/" + key;
    let content: Blob | Uint8Array<ArrayBuffer> | undefined;
    if (bucket) content = (await bucket.download(path)).data ?? undefined;
    else {
      const db = local();
      try {
        const v = db
          .prepare("select content from media where path=?")
          .get(path)?.content;
        if (v instanceof Uint8Array) content = new Uint8Array(v);
      } finally {
        db.close();
      }
    }
    if (!content) return new Response(null, { status: 404 });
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
  if (req.method === "DELETE") {
    if (!key || !files.includes(key))
      return new Response(null, { status: 404 });
    const path = f.id + "/" + key;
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
    files.splice(files.indexOf(key), 1);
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
    const name = kind.data + "-" + randomUUID() + "." + kinds[type],
      path = f.id + "/" + name;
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
