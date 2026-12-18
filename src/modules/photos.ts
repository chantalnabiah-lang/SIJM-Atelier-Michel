import { DatabaseSync } from "node:sqlite";
import { cloud, mediaBucket, databasePath, mediaPrefix } from "./store";
import sharp from "sharp";
export function local() {
  const db = new DatabaseSync(databasePath);
  db.exec(
    "create table if not exists media(path text primary key, content blob)",
  );
  return db;
}
export async function readMedia(id: number, key: string) {
  const path = mediaPrefix + id + "/" + key,
    bucket = cloud()?.storage.from(mediaBucket);
  if (bucket) {
    const file = (await bucket.download(path)).data;
    return file ? new Uint8Array(await file.arrayBuffer()) : undefined;
  }
  const db = local();
  try {
    const v = db
      .prepare("select content from media where path=?")
      .get(path)?.content;
    return v instanceof Uint8Array ? new Uint8Array(v) : undefined;
  } finally {
    db.close();
  }
}
export async function thumbnail(bytes: Uint8Array) {
  if (
    !(bytes[0] === 255 && bytes[1] === 216) &&
    !(bytes[0] === 137 && bytes[1] === 80)
  )
    throw Error("Format");
  return sharp(bytes, { limitInputPixels: 40000000 })
    .rotate()
    .resize(480, 360, { fit: "inside", withoutEnlargement: true })
    .flatten({ background: "white" })
    .jpeg({ quality: 82 })
    .toBuffer();
}
