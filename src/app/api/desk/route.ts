import { diagnostic } from "@/modules/diagnostic";
import { metric } from "@/modules/metrics";
import { parisInstant } from "@/modules/calendar";
import { company } from "@/modules/company";
import { SimulatedProDevis } from "@/modules/prodevis";
import { OpenRouteService } from "@/modules/routing";
import { preferredVendor, vendors, families } from "@/modules/model";
import { approval, authenticPrices } from "@/modules/approval";
import { NextRequest, NextResponse } from "next/server";
import { events, agents, allowed, seed, day, current } from "@/modules/model";
import { open, sign, equal, authenticate } from "@/modules/store";
import { analyze } from "@/modules/ai";
import { dimension, form, price, revision, defaults } from "@/modules/pricing";
import { z } from "zod";
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const short = z.string().trim().min(1).max(200);
let nextProbe = 0;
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
      const maxAge = (b.remember === true ? 7 * 24 : 8) * 3600;
      const v = i + "." + (Date.now() + maxAge * 1000);
      const r = NextResponse.json({ user: b.user });
      r.cookies.set("session", v + "." + sign(v), {
        httpOnly: true,
        sameSite: "strict",
        secure: req.nextUrl.protocol === "https:",
        path: "/",
        maxAge,
      });
      return r;
    }
    const [i, exp, sig] = (req.cookies.get("session")?.value || "").split("."),
      user = agents[+i];
    if (!user || !(+exp > Date.now()) || !equal(sig || "", sign(i + "." + exp)))
      return fail("Session expirée", 401);
    if (b.action === "diagnostic") {
      if (user !== "Bruno") return fail("Accès refusé", 403);
      if (Date.now() < nextProbe) return fail("Réessayez dans une minute", 429);
      nextProbe = Date.now() + 60000;
      return NextResponse.json(await diagnostic(), {
        headers: { "Cache-Control": "no-store" },
      });
    }
    const { state, save } = await open(seed);
    const admin = user === "Bruno";
    const view = () =>
      NextResponse.json({
        user,
        files: state.files.filter((f) => allowed(f, user)),
        absences: (state.absences ?? []).filter(
          (a) => admin || a.agent === user,
        ),
        rankingHistory: admin ? (state.rankingHistory ?? []) : [],
        priorities: state.priorities ?? {},
        params: current(state.history),
        history: admin ? state.history : [],
        alerts: admin ? state.alerts : [],
      });
    if (b.action === "read") return view();
    const conflict = (
      owner: string,
      date: string,
      hour: string,
      except?: number,
    ) =>
      state.files.some(
        (f) =>
          f.id !== except &&
          f.owner === owner &&
          events(f).some((a) => a.date === date && a.time === hour),
      );
    const absent = (owner: string, date: string) =>
      state.absences?.some(
        (a) => a.agent === owner && date >= a.start && date <= a.end,
      );
    if (b.action === "absence") {
      const agent = admin ? z.enum(agents).parse(b.agent) : user;
      const list = (state.absences ??= []);
      const start = z.iso.date().parse(b.start),
        end = z.iso.date().parse(b.end);
      if (end < start) return fail("La fin précède le début");
      if (b.cancel === true)
        state.absences = list.filter(
          (a) => !(a.agent === agent && a.start === start && a.end === end),
        );
      else {
        if (
          list.some(
            (a) => a.agent === agent && a.start <= end && a.end >= start,
          )
        )
          return fail("Absence déjà enregistrée sur cette période");
        list.push({ agent, start, end });
      }
    } else if (b.action === "priorities") {
      if (!admin) return fail("Administration requise", 403);
      const family = z.enum(families).parse(b.family),
        order = z.array(z.enum(vendors)).length(vendors.length).parse(b.order);
      if (new Set(order).size !== vendors.length)
        return fail("Classement invalide");
      const priorities = (state.priorities ??= {});
      if ((priorities[family] ?? vendors).join() !== order.join()) {
        (state.rankingHistory ??= []).unshift({
          date: day(),
          by: user,
          family,
          order,
        });
        priorities[family] = order;
      }
    } else if (b.action === "params") {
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
      const owner = admin ? z.enum(["Anaïs", "Nicolas"]).parse(b.owner) : user;
      if (absent(owner, z.iso.date().parse(b.date)))
        return fail("Commercial absent à cette date");
      if (
        state.files.some(
          (f) =>
            f.contact.toLowerCase() ===
              z.email().parse(b.contact).toLowerCase() ||
            f.phone.replace(/\D/g, "") ===
              short.parse(b.phone).replace(/\D/g, ""),
        )
      )
        return fail(
          "Contact déjà enregistré. Rechercher son dossier ou contacter Bruno.",
          409,
        );
      parisInstant(b.date, time.parse(b.time ?? "09:00"));
      if (conflict(owner, b.date, b.time ?? "09:00"))
        return fail("Créneau occupé. Choisissez une autre heure.", 409);
      state.files.unshift({
        id: Math.max(...state.files.map((f) => f.id)) + 1,
        name: short.parse(b.name),
        contact: z.email().parse(b.contact),
        address: short.parse(b.address),
        phone: short.parse(b.phone),
        date: z.iso.date().parse(b.date),
        time: time.parse(b.time ?? "09:00"),
        owner,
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
      const unavailable = (date: string) =>
        absent(f.owner, date) &&
        !(
          f.delegate &&
          f.until &&
          f.until >= date &&
          (!f.since || f.since <= date) &&
          !absent(f.delegate, date)
        );
      switch (b.action) {
        case "route": {
          if (!process.env.ORS_API_KEY)
            return fail(
              "OpenRouteService non configuré. Saisissez le trajet manuellement.",
              503,
            );
          try {
            return NextResponse.json(
              await new OpenRouteService(process.env.ORS_API_KEY).route(
                current(state.history).adresse_depart,
                f.address,
              ),
            );
          } catch {
            return fail(
              "Itinéraire indisponible. Vérifiez les adresses ou saisissez le trajet.",
              502,
            );
          }
        }
        case "contact": {
          const contact = z
            .email()
            .max(200)
            .parse(b.contact.trim().toLowerCase());
          const phone = short.parse(b.phone);
          if (
            !/^\+?[0-9 .()-]+$/.test(phone) ||
            phone.replace(/\D/g, "").length < 6
          )
            return fail("Numéro de téléphone invalide");
          if (
            state.files.some(
              (other) =>
                other.id !== f.id &&
                (other.contact.toLowerCase() === contact ||
                  other.phone.replace(/\D/g, "") === phone.replace(/\D/g, "")),
            )
          )
            return fail("Coordonnées déjà enregistrées", 409);
          Object.assign(f, {
            contact,
            phone,
            name: short.parse(b.name),
            address: short.parse(b.address),
          });
          event = "Coordonnées mises à jour";
          break;
        }
        case "reject": {
          if (
            b.version !== f.quotes.length ||
            ["Signé", "Refusé"].includes(f.status)
          )
            return fail("Version indisponible", 409);
          event = "Fiche rejetée · " + short.parse(b.reason);
          break;
        }
        case "note":
          f.note = z.string().trim().min(1).max(2000).parse(b.text);
          event = "Relevé relu et enregistré";
          break;
        case "parse":
          return NextResponse.json(
            await analyze(
              z.string().max(2000).parse(b.notes),
              undefined,
              metric,
            ),
          );
        case "delegate":
          if (
            (!admin && user !== f.owner) ||
            b.agent === f.owner ||
            !agents.slice(0, 2).includes(b.agent)
          )
            return fail("Délégation impossible", 403);
          f.since = z.iso.date().parse(b.since || day());
          if (b.until < f.since) return fail("Dates de délégation invalides");
          f.delegate = b.agent;
          f.until = z.iso.date().parse(b.until);
          event =
            "Délégation à " + b.agent + " du " + f.since + " au " + f.until;
          break;
        case "transfer":
          if (!admin || !agents.slice(0, 2).includes(b.agent))
            return fail("Accès refusé", 403);
          f.owner = b.agent;
          delete f.delegate;
          delete f.since;
          delete f.until;
          event = "Transfert à " + b.agent;
          break;
        case "call":
          if (b.date && unavailable(z.iso.date().parse(b.date)))
            return fail("Commercial absent à cette date");
          if (b.result) {
            const result = z
              .enum(["Joint", "Pas joint", "Messagerie"])
              .parse(b.result);
            const issue =
              result === "Joint"
                ? z
                    .enum([
                      "Intéressé",
                      "Réfléchit",
                      "Veut une modification",
                      "Refuse",
                    ])
                    .parse(b.issue)
                : undefined;
            const note = short.parse(b.note);
            const date = b.date ? z.iso.date().parse(b.date) : undefined;
            if (date && date < day()) return fail("Rappel dans le passé");
            (f.reports ??= []).unshift({
              at: day(),
              result,
              issue,
              note,
              date,
            });
            event = ["Appel", result, issue, note, date]
              .filter(Boolean)
              .join(" · ");
          } else event = "Appel · " + short.parse(b.text);
          f.calls = (f.calls || 0) + 1;
          f.lastCall = day();
          if (b.date)
            f.callback = {
              date: z.iso.date().parse(b.date),
              time: "09:00",
              kind: "Rappel",
            };
          else delete f.callback;
          break;
        case "cancelVisit":
          if (f.cancelled) return fail("Visite déjà annulée", 409);
          f.cancelled = true;
          f.visitRevision = (f.visitRevision ?? 0) + 1;
          event = "Visite annulée · " + f.date;
          break;
        case "appointment":
          {
            const date = z.iso.date().parse(b.date),
              hour = time.parse(b.time),
              kind = z.enum(["Visite", "Rappel", "Pose"]).parse(b.kind);
            if (
              conflict(f.owner, date, hour, f.id) ||
              events(f).some(
                (a) => a.kind !== kind && a.date === date && a.time === hour,
              )
            )
              return fail("Créneau occupé. Choisissez une autre heure.", 409);
            if (unavailable(date))
              return fail(
                "Commercial absent. Déléguez ou choisissez une autre date.",
              );
            parisInstant(date, hour);
            if (kind === "Visite") {
              f.cancelled = false;
              f.visitRevision = (f.visitRevision ?? 0) + 1;
              f.date = date;
              f.time = hour;
            } else if (kind === "Pose") f.pose = { date, time: hour, kind };
            else f.callback = { date, time: hour, kind };
            event = kind + " le " + date + " à " + hour;
          }
          break;
        case "draft":
        case "send": {
          if (
            b.version !== f.quotes.length ||
            ["Signé", "Refusé"].includes(f.status) ||
            (f.supplier === "Prix à confirmer" &&
              !f.draft &&
              last?.result.pending)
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
            if (result.pending) {
              f.supplier = "Prix à confirmer";
              f.requestedAt ??= Date.now();
            } else if (!last) delete f.supplier;
            else if (f.supplier === "Prix à confirmer") f.supplier = "Confirmé";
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
          const preferred = input.lines.map((l) => {
            const product = dimension(l, params).product;
            return (
              preferredVendor(product.name, state.priorities) === product.vendor
            );
          });
          const baseline = f.draft ?? last?.input;
          const changed = baseline
            ? Object.keys({ ...baseline, ...input }).filter(
                (k) =>
                  JSON.stringify(baseline[k as keyof typeof input]) !==
                  JSON.stringify(input[k as keyof typeof input]),
              )
            : [];
          f.log.unshift(
            day() +
              " · " +
              user +
              " · Fiche validée avant émission v" +
              (f.quotes.length + 1) +
              (changed.length
                ? " · modifications : " + changed.join(", ")
                : ""),
          );
          const q = {
            company: company(),
            preferred,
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
            dossier: f.id,
            visit: f.cancelled ? undefined : f.date,
            origin: f.quotes[0]?.at,
            version: f.quotes.length + 1,
            client: f.name,
            address: f.address,
            contact: f.contact,
            phone: f.phone,
          };
          new SimulatedProDevis().saveQuote(f, q);
          delete f.draft;
          f.status = "Envoyé";
          delete f.callback;
          delete f.lastCall;
          if (result.pending) f.requestedAt = b.at;
          f.supplier = result.pending ? "Prix à confirmer" : "Confirmé";
          event =
            "Envoi simulé v" +
            q.version +
            (result.pending ? " · prix indicatif validé" : "");
          break;
        }
        case "confirmDraft":
        case "confirm": {
          const sent = b.action === "confirm";
          if (
            f.supplier !== "Prix à confirmer" ||
            sent !== (!f.draft && !!last?.result.pending) ||
            b.version !== f.quotes.length
          )
            return fail("Demande périmée, rechargez le dossier", 409);
          const source =
            sent && last
              ? (f.supplierResponses?.[last.version] ?? last.input)
              : f.draft;
          if (!source || JSON.stringify(source.lines) !== b.snapshot)
            return fail("Les lignes ont changé, rechargez le dossier", 409);
          const params = sent && last ? last.params : current(state.history);
          const prices = z
            .array(z.number().int().positive().nullable())
            .length(source.lines.length)
            .parse(b.prices);
          const updates: string[] = [];
          const input = form.parse({
            ...source,
            lines: source.lines.map((l, i) => {
              const amount = prices[i];
              if (amount === null) return l;
              const d = dimension(l, params);
              if (!d.custom || l.confirmed)
                throw new Error("Ligne non modifiable");
              updates.push(
                d.product.vendor +
                  " · " +
                  l.ref +
                  " · ligne " +
                  (i + 1) +
                  " · " +
                  (amount / 100).toLocaleString("fr-FR") +
                  " € HT/unité",
              );
              return { ...l, confirmed: amount };
            }),
          });
          if (!updates.length) return fail("Renseignez au moins un prix");
          const result = price(input, params);
          event = updates.join(" / ");
          if (!sent || !last) {
            f.draft = input;
            if (!result.pending) f.supplier = "Confirmé";
            break;
          }
          (f.supplierResponses ??= {})[last.version] = input;
          if (result.pending) break;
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
            event += " · Envoyer la version révisée au client";
            delete f.closed;
          } else {
            f.absorbed = Math.max(delta, 0);
            f.supplier = "Confirmé";
            event += " · " + decision;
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
