import { company } from "./company";
import { sign } from "./store";
import type { FileData } from "./model";
import type { Form, Params } from "./pricing";
export function approval(
  f: FileData,
  agent: string,
  at: number,
  input: Form,
  params: Params,
) {
  return sign(
    JSON.stringify([
      company(),
      f.id,
      f.name,
      f.contact,
      f.address,
      f.phone,
      f.date,
      f.cancelled,
      f.visitRevision,
      f.quotes.length,
      agent,
      at,
      input,
      params,
    ]),
  );
}
export function authenticPrices(f: FileData, input: Form) {
  return input.lines.every((l, i) => {
    if (l.photo && !f.media?.includes(l.photo)) return false;
    if (l.confirmed === undefined) return true;
    const saved = f.draft?.lines[i];
    return (
      saved &&
      saved.confirmed === l.confirmed &&
      l.ref === saved.ref &&
      l.w === saved.w &&
      l.h === saved.h &&
      l.qty === saved.qty
    );
  });
}
