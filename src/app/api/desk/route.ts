import { approval, authenticPrices } from "@/modules/approval";
import { NextRequest, NextResponse } from "next/server";
import { agents, allowed, seed, day, current } from "@/modules/model";
import { open, sign, equal, authenticate } from "@/modules/store";
import { analyze } from "@/modules/ai";
import { form, price, revision, defaults } from "@/modules/pricing";
import { z } from "zod";
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
const short = z.string().trim().min(1).max(200);
export async function POST(req: NextRequest) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("x-michel") !== "1"
  )
    return fail("Accès refusé", 403);
  try {
    const b = await req.json();
    if (b.action === "logout") {
      const r = NextResponse.json({});
      r.cookies.delete("session");
      return r;
    }
    if (b.action === "login") {
      const i = agents.indexOf(b.user);
      if (
        i < 0 ||
        typeof b.password !== "string" ||
        !(await authenticate(b.user, b.password))
      )
        return fail("Connexion refusée", 401);
      const v = i + "." + (Date.now() + 28800000);
      const r = NextResponse.json({ user: b.user });
      r.cookies.set("session", v + "." + sign(v), {
        httpOnly: true,
        sameSite: "strict",
        secure: req.nextUrl.protocol === "https:",
        path: "/",
        maxAge: 28800,
      });
      return r;
    }
    const [i, exp, sig] = (req.cookies.get("session")?.value || "").split("."),
      user = agents[+i];
    if (!user || !(+exp > Date.now()) || !equal(sig || "", sign(i + "." + exp)))
      return fail("Session expirée", 401);
    const { state, save } = await open(seed);
    const admin = user === "Bruno";
    const view = () =>
      NextResponse.json({
        user,
        files: state.files,
        params: current(state.history),
        history: admin ? state.history : [],
        alerts: admin ? state.alerts : [],
      });
    if (b.action === "read") return view();
    if (b.action === "params") {
      if (!admin) return fail("Administration requise", 403);
      const params = { ...defaults, ...b.params };
      if (
        ![2, 3].includes(params.poseurs_par_vehicule) ||
        !Number.isInteger(params.validite_devis_jours) ||
        !Number.isInteger(params.vehicule_materiel_lourd)
      )
        return fail("Vérifiez les places, les véhicules et la validité");
      for (const [k, v] of Object.entries(defaults)) {
        const a = params[k];
        if (typeof v === "number" || v === null) {
          if (
            !(a === null && v === null) &&
            !(typeof a === "number" && a > 0 && a < 100000)
          )
            return fail("Valeur invalide");
        } else if (typeof v === "boolean") {
          if (typeof a !== "boolean") return fail("Option invalide");
        } else if (k === "adresse_depart") {
          short.parse(a);
        } else if (k === "heure_rappel_matin") {
          z.string()
            .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
            .parse(a);
        } else if (k === "relances_jours") {
          z.array(z.number().int().positive().lt(params.validite_devis_jours))
            .nonempty()
            .parse(a);
        } else if (JSON.stringify(a) !== JSON.stringify(v))
          return fail("Champ fixe");
      }
      state.history.push({
        params,
        date: z.iso.date().parse(b.date),
        by: user,
      });
    } else if (b.action === "create") {
      state.files.unshift({
        id: Math.max(...state.files.map((f) => f.id)) + 1,
        name: short.parse(b.name),
        contact: z.email().parse(b.contact),
        address: short.parse(b.address),
        phone: short.parse(b.phone),
        date: z.iso.date().parse(b.date),
        owner: admin ? z.enum(["Anaïs", "Nicolas"]).parse(b.owner) : user,
        origin: short.parse(b.origin),
        status: "Brouillon",
        log: [],
        quotes: [],
      });
    } else {
      const f = state.files.find((f) => f.id === b.id);
      if (!f || !allowed(f, user)) return fail("Dossier non attribué", 403);
      const last = f.quotes.at(-1);
      let event = "";
      switch (b.action) {
        case "note":
          f.note = z.string().trim().min(1).max(2000).parse(b.text);
          event = "Relevé relu et enregistré";
          break;
        case "parse":
          return NextResponse.json(
            await analyze(z.string().max(2000).parse(b.notes)),
          );
        case "delegate":
          if (!admin || !agents.slice(0, 2).includes(b.agent))
            return fail("Administration requise", 403);
          f.delegate = b.agent;
          f.until = z.iso.date().parse(b.until);
          event = "Délégation à " + b.agent + " au " + f.until;
          break;
        case "transfer":
          if (!admin || !agents.slice(0, 2).includes(b.agent))
            return fail("Accès refusé", 403);
          f.owner = b.agent;
          delete f.delegate;
          event = "Transfert à " + b.agent;
          break;
        case "call":
          event = "Appel · " + short.parse(b.text);
          break;
        case "appointment":
          f.date = z.iso.date().parse(b.date);
          event = "Visite le " + f.date;
          break;
        case "draft":
        case "send": {
          if (
            b.version !== f.quotes.length ||
            ["Signé", "Refusé"].includes(f.status) ||
            (f.supplier === "Prix à confirmer" && last?.result.pending)
          )
            return fail("Version indisponible", 409);
          const input = form.parse(b.input),
            params = current(state.history),
            result = price(input, params);
          if (!authenticPrices(f, input))
            return fail("Confirmation fournisseur invalide");
          if (b.action === "draft") {
            f.draft = input;
            f.note = z.string().max(2000).parse(b.notes);
            event = "Brouillon enregistré";
            if (result.pending) f.supplier = "Prix à confirmer";
            else if (!last) delete f.supplier;
            break;
          }
          if (
            b.accept !== true ||
            typeof b.proof !== "string" ||
            !equal(b.proof, approval(f, user, b.at, input, params)) ||
            !Number.isSafeInteger(b.at) ||
            Math.abs(Date.now() - b.at) > 1800000 ||
            b.total !== result.total ||
            result.alerts.length ||
            !f.contact ||
            (result.pending && b.force !== true) ||
            (result.taxes.some((t) => t.rate < 20) && b.attest !== true)
          )
            return fail("Contrôle ou validation manquante");
          const q = {
            creationMs:
              typeof b.started === "number" &&
              b.started < b.at &&
              b.at - b.started < 86400000
                ? b.at - b.started
                : undefined,
            input,
            result,
            params,
            by: user,
            at: b.at,
            origin: f.quotes[0]?.at,
            version: f.quotes.length + 1,
            client: f.name,
            address: f.address,
            contact: f.contact,
            phone: f.phone,
          };
          f.quotes.push(q);
          delete f.draft;
          f.status = "Envoyé";
          f.supplier = result.pending ? "Prix à confirmer" : "Confirmé";
          event =
            "Envoi simulé v" +
            q.version +
            (result.pending ? " · prix indicatif validé" : "");
          break;
        }
        case "confirmDraft": {
          if (
            !f.draft ||
            f.supplier !== "Prix à confirmer" ||
            last?.result.pending
          )
            return fail("Aucune demande");
          const input = form.parse({
            ...f.draft,
            lines: f.draft.lines.map((l, i) => ({
              ...l,
              confirmed: b.prices[i] ?? l.confirmed,
            })),
          });
          if (price(input, current(state.history)).pending)
            return fail("Prix manquant");
          f.draft = input;
          f.supplier = "Confirmé";
          event = "Prix confirmés sur brouillon";
          break;
        }
        case "confirm": {
          if (
            !last ||
            !last.result.pending ||
            f.supplier !== "Prix à confirmer"
          )
            return fail("Confirmation indisponible");
          const input = form.parse({
            ...last.input,
            lines: last.input.lines.map((l, i) => ({
              ...l,
              confirmed: b.prices[i] ?? undefined,
            })),
          });
          const result = price(input, last.params);
          if (result.pending) return fail("Prix manquant");
          f.confirmedAt = Date.now();
          const delta = result.ht - last.result.ht;
          const decision = revision(
            last.result.total,
            result.total - last.result.total,
            delta,
            last.params,
          );
          if (decision === "Révisé") {
            f.draft = input;
            f.supplier = decision;
            f.status = "En contrôle";
            event = "Envoyer la version révisée au client";
          } else {
            f.absorbed = Math.max(delta, 0);
            f.supplier = "Confirmé";
            event = decision;
          }
          event += " · écart HT en centimes " + delta;
          break;
        }
        case "close":
          if (
            !last ||
            !["Envoyé", "Relancé"].includes(f.status) ||
            !["Signé", "Refusé"].includes(b.status)
          )
            return fail("Décision impossible");
          f.status = b.status;
          if (f.supplier === "Prix à confirmer" && b.status === "Signé")
            state.alerts.unshift(f.name + " · commande bloquée");
          f.closed = Date.now();
          if (b.status === "Refusé") f.reason = short.parse(b.reason);
          event = f.status;
          break;
        default:
          return fail("Action inconnue");
      }
      f.log.unshift(day() + " · " + user + " · " + event);
    }
    await save();
    return view();
  } catch (e) {
    return fail(
      e instanceof Error && e.message === "Conflit de version"
        ? "Rechargez le dossier, une autre modification a eu lieu."
        : "Vérifiez les données, la référence et la configuration serveur.",
    );
  }
}
