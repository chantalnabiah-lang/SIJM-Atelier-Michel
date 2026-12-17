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
  if (!f || (preview && !allowed(f, user)))
    return new Response(null, { status: 403 });
  let q = f.quotes[+b.v - 1];
  if (preview) {
    const input = form.parse(b.input),
      params = current(state.history),
      result = price(input, params);
    if (result.alerts.length) return new Response(null, { status: 400 });
    q = {
      input,
      result,
      params,
      at: b.at,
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
  return new Response(new Uint8Array(await render(q)), {
    headers: {
      "content-type": "application/pdf",
      "cache-control": "private, no-store",
    },
  });
}
export { pdf as GET, pdf as POST };
