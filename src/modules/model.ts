import { price, Form, catalog, defaults, Params } from "./pricing";
export const agents = ["Anaïs", "Nicolas", "Bruno"];
export const day = (date = new Date()) =>
  date.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
export const initial: Form = {
  lines: [],
  minutes: 45,
  km: 50,
  crew: 2,
  remove: false,
  center: false,
  access: false,
  lift: false,
  crane: false,
  tax: 20,
};
export function numberOf(q: Quote) {
  const date = new Date(q.origin ?? q.at);
  const d = day(date).replace(/-(\d\d)$/, "$1");
  return (
    "DEV-" +
    d +
    "-" +
    date
      .toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris" })
      .replaceAll(":", "") +
    (q.dossier ? "-D" + q.dossier : "") +
    (q.version > 1 ? "-v" + q.version : "")
  );
}
export type Quote = {
  company?: ReturnType<typeof import("./company").company>;
  preferred?: boolean[];
  dossier?: number;
  visit?: string;
  creationMs?: number;
  params: Params;
  origin?: number;
  address: string;
  phone: string;
  contact: string;
  input: Form;
  result: ReturnType<typeof price>;
  at: number;
  by: string;
  version: number;
  client: string;
};
export type Appointment = {
  date: string;
  time: string;
  kind: "Visite" | "Pose" | "Rappel";
};
export type Absence = { agent: string; start: string; end: string };
export type FileData = {
  cancelled?: boolean;
  visitRevision?: number;
  time?: string;
  pose?: Appointment;
  callback?: Appointment;
  calls?: number;
  lastCall?: string;
  requestedAt?: number;
  media?: string[];
  origin?: string;
  id: number;
  address: string;
  phone: string;
  note?: string;
  draft?: Form;
  supplier?: string;
  supplierResponses?: Record<number, Form>;
  absorbed?: number;
  confirmedAt?: number;
  name: string;
  contact: string;
  owner: string;
  date: string;
  delegate?: string;
  since?: string;
  reports?: {
    at: string;
    result: string;
    issue?: string;
    note: string;
    date?: string;
  }[];
  until?: string;
  log: string[];
  quotes: Quote[];
  status: string;
  closed?: number;
  reason?: string;
};
export type Change = { date: string; params: Params; by: string };
export function current(history: Change[], date = day()) {
  return (
    [...history]
      .reverse()
      .sort((a, b) => b.date.localeCompare(a.date))
      .find((h) => h.date <= date)?.params ?? defaults
  );
}
export type State = {
  absences?: Absence[];
  priorities?: Record<string, string[]>;
  rankingHistory?: {
    date: string;
    by: string;
    family: string;
    order: string[];
  }[];
  history: Change[];
  files: FileData[];
  jobs: string[];
  alerts: string[];
};
export function allowed(f: FileData, user: string, date = day()) {
  return (
    user === "Bruno" ||
    user === f.owner ||
    (user === f.delegate &&
      !!f.until &&
      f.until >= date &&
      (!f.since || f.since <= date))
  );
}
export function seed(): State {
  return {
    history: [],
    jobs: [],
    alerts: [],
    files:
      "Gaudin|Pasquier|SCI Les Tilleuls|Rouxel|Dupont|Martin|Girard|Leroy|Brun|Forest|Collet|Blanc|Vallet|Dubois|Perrot|Moreau|Renard|Petit|Robin|Lucas"
        .split("|")
        .map((name, i) => {
          const p = catalog[i],
            owner = agents[i % 2],
            input = {
              ...initial,
              lines: [
                {
                  ref: p.ref,
                  feasible: true,
                  w: p.w + (i === 5 || i === 6 ? 450 : 0),
                  h: p.h,
                  qty: 1,
                },
              ],
            },
            at = Date.now() - i * 86400000;
          const status =
            i < 5
              ? [
                  "Brouillon",
                  "En contrôle",
                  "Brouillon",
                  "Brouillon",
                  "Validé",
                ][i]
              : i === 7
                ? "Expiré"
                : i === 9
                  ? "Relancé"
                  : i === 5
                    ? "Envoyé"
                    : i % 4 === 0
                      ? "Signé"
                      : i % 5 === 0
                        ? "Refusé"
                        : "Envoyé";
          return {
            id: i + 1,
            supplier: i === 5 || i === 6 ? "Prix à confirmer" : undefined,
            phone: "02000000" + String(i).padStart(2, "0"),
            address: i + 1 + " rue des Ateliers, Angers",
            name,
            owner,
            contact: "client" + i + "@example.invalid",
            date: day(new Date(Date.now() + Math.floor(i / 5) * 86400000)),
            log: [],
            status,
            reason: status === "Refusé" ? "Budget" : undefined,
            closed: status === "Signé" ? at + 3 * 86400000 : undefined,
            quotes:
              i < 5
                ? []
                : [
                    {
                      input,
                      result: price(input),
                      dossier: i + 1,
                      by: owner,
                      client: name,
                      at,
                      version: 1,
                      params: defaults,
                      address: i + 1 + " rue des Ateliers, Angers",
                      phone: "02000000" + String(i).padStart(2, "0"),
                      contact: "client" + i + "@example.invalid",
                    },
                  ],
          };
        }),
  };
}
export const jobs = [
  "morning-brief",
  "follow-ups",
  "expire-quotes",
  "supplier-confirmations",
  "parameters-review",
  "errors",
];
export function run(state: State, job: string, now = new Date()) {
  const key =
    (job === "parameters-review" ? day(now).slice(0, 7) : day(now)) + " " + job;
  if (!jobs.includes(job) || state.jobs.includes(key)) return false;
  state.jobs.push(key);
  let count = 0;
  for (const f of state.files) {
    const q = f.quotes.at(-1),
      age = q
        ? (Date.parse(day(now)) - Date.parse(day(new Date(q.at)))) / 86400000
        : 0;
    if (
      job === "expire-quotes" &&
      q &&
      age >= q.params.validite_devis_jours &&
      ["Envoyé", "Relancé"].includes(f.status)
    ) {
      f.status = "Expiré";
      count++;
    }
    if (
      (job === "follow-ups" &&
        q &&
        age < q.params.validite_devis_jours &&
        (!f.callback || f.callback.date <= day(now)) &&
        q.params.relances_jours.includes(Math.floor(age)) &&
        ["Envoyé", "Relancé"].includes(f.status)) ||
      (job === "morning-brief" &&
        (events(f).some((a) => a.date === day(now)) ||
          followUp(f, day(now)) ||
          f.supplier === "Prix à confirmer")) ||
      (job === "supplier-confirmations" && f.supplier === "Prix à confirmer")
    ) {
      if (job === "follow-ups") {
        f.status = "Relancé";
        if (!f.callback)
          f.callback = { date: day(now), time: "09:00", kind: "Rappel" };
      }
      f.log.unshift(
        day(now) +
          " · " +
          ({
            "follow-ups": "Relance à effectuer",
            "morning-brief": "Brief du jour",
            "supplier-confirmations": "Confirmation attendue",
          }[job] ?? job),
      );
      count++;
    }
  }
  state.alerts.unshift(
    day(now) +
      " · " +
      ({
        "morning-brief": "Brief du matin",
        "follow-ups": "Relances",
        "supplier-confirmations": "Confirmations",
        "expire-quotes": "Expirations",
        "parameters-review": "Paramètres",
        errors: "Contrôles",
      }[job] ?? job) +
      " · " +
      (job === "parameters-review"
        ? "Revoir les fournisseurs préférés et les accords" +
          (["01", "07"].includes(day(now).slice(5, 7))
            ? " · vérifier la surcharge énergétique"
            : "")
        : job === "errors"
          ? state.files.filter((f) => !f.contact).length + " contacts manquants"
          : count + " dossier(s)"),
  );
  return true;
}

export function events(f: FileData): Appointment[] {
  const list: Appointment[] = f.cancelled
    ? []
    : [{ date: f.date, time: f.time ?? "09:00", kind: "Visite" }];
  if (f.pose) list.push(f.pose);
  if (f.callback && !["Refusé", "Signé", "Expiré"].includes(f.status))
    list.push(f.callback);
  return list;
}
export function followUp(f: FileData, date = day()) {
  return (
    !["Refusé", "Signé", "Expiré"].includes(f.status) &&
    (f.callback
      ? f.callback.date <= date
      : f.status === "Relancé" && !f.lastCall)
  );
}
export const vendors = ["K-Line", "Deceuninck", "Bubendorff/Somfy", "Millet"];
export const families = ["Fenêtre", "Porte", "Baie", "Volet", "Agencement"];
export function agreementExpired(vendor: string, date = day()) {
  return vendor === "Millet" && date > "2026-06-30";
}
export function preferredVendor(
  name: string,
  priorities: State["priorities"],
  date = day(),
) {
  const family = category(name);
  return (priorities?.[family] ?? vendors).find(
    (v) =>
      !agreementExpired(v, date) &&
      catalog.some((p) => category(p.name) === family && p.vendor === v),
  );
}
export function category(name: string) {
  return families.find((f) => name.startsWith(f)) ?? "Agencement";
}
