import { company } from "@/modules/company";
import { SimulatedProDevis } from "@/modules/prodevis";
import { readMedia, thumbnail } from "@/modules/photos";
import { approval, authenticPrices } from "@/modules/approval";
import { NextRequest } from "next/server";
import { allowed, agents, current, seed } from "@/modules/model";
import { sign, equal, open } from "@/modules/store";
import { price, form } from "@/modules/pricing";
import { render } from "@/modules/document";
async function pdf(req: NextRequest) {
  const [i, exp, sig] = (req.cookies.get("session")?.value || "").split("."),
    user = agents[+i];
  if (!user || !(+exp > Date.now()) || !equal(sig || "", sign(i + "." + exp)))
    return new Response(null, { status: 401 });
  const preview = req.method === "POST";
  const b = preview
    ? await req.json()
    : Object.fromEntries(req.nextUrl.searchParams);
  const { state } = await open(seed),
    f = state.files.find((f) => f.id === +b.id);
  if (!f || !allowed(f, user)) return new Response(null, { status: 403 });
  let q = new SimulatedProDevis().readQuote(f, +b.v);
  if (preview) {
    if (
      req.headers.get("x-michel") !== "1" ||
      !Number.isSafeInteger(b.at) ||
      Math.abs(Date.now() - b.at) > 1800000 ||
      b.version !== f.quotes.length
    )
      return new Response(null, { status: 400 });
    const parsed = form.safeParse(b.input);
    if (!parsed.success || !authenticPrices(f, parsed.data))
      return new Response(null, { status: 400 });
    const input = parsed.data,
      params = current(state.history),
      result = price(input, params);
    if (result.alerts.length) return new Response(null, { status: 400 });
    q = {
      input,
      result,
      params,
      at: b.at,
      company: company(),
      dossier: f.id,
      visit: f.cancelled ? undefined : f.date,
      origin: f.quotes[0]?.at,
      by: user,
      version: f.quotes.length + 1,
      client: f.name,
      phone: f.phone,
      contact: f.contact,
      address: f.address,
    };
  }
  if (!q) return new Response(null, { status: 404 });
  const photos = new Map<string, Buffer>();
  for (const line of q.input.lines) {
    if (!line.photo || photos.has(line.photo)) continue;
    if (!f.media?.includes(line.photo))
      return new Response(null, { status: 409 });
    const data = await readMedia(f.id, line.photo);
    if (!data) return new Response(null, { status: 409 });
    photos.set(line.photo, await thumbnail(data));
  }
  return new Response(new Uint8Array(await render(q, photos)), {
    headers: {
      "content-type": "application/pdf",
      "x-approval": preview ? approval(f, user, b.at, q.input, q.params) : "",
      "cache-control": "private, no-store",
    },
  });
}
export { pdf as GET, pdf as POST };
