import { z } from "zod";
export const money = (c: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(
    c / 100,
  );
const bases: [string, string, string, number, number, number, number][] = [
  ["KL-FEN-ALU-01", "Fenêtre aluminium", "K-Line", 115, 100, 60900, 2.5],
  ["KL-BAIE-ALU-02", "Baie coulissante", "K-Line", 210, 215, 147000, 4.5],
  ["KL-PORTE-ALU-03", "Porte aluminium", "K-Line", 90, 215, 203000, 4],
  ["PVC-FEN-CONF-04", "Fenêtre PVC", "Deceuninck", 125, 120, 43500, 2],
  ["PVC-PORTE-FEN-05", "Porte-fenêtre", "Deceuninck", 120, 215, 71040, 3],
  [
    "BOIS-FEN-CHENE-06",
    "Fenêtre chêne",
    "Atelier Michel",
    135,
    100,
    115200,
    3.5,
  ],
  [
    "BOIS-PORTE-MASSIF-07",
    "Porte bois massif",
    "Atelier Michel",
    90,
    215,
    260400,
    5,
  ],
  ["VR-SOLAIRE-BUB-08", "Volet solaire", "Bubendorff", 120, 120, 52200, 1.5],
  ["VR-ELEC-SOMFY-09", "Volet électrique", "Somfy", 210, 215, 71050, 2],
  ["AGENC-DRESSING-10", "Dressing", "Atelier Michel", 250, 200, 206250, 7],
  ["AGENC-BIBLIO-12", "Bibliothèque", "Atelier Michel", 260, 300, 305250, 8.5],
  ["BOIS-FEN-MELEZE-13", "Fenêtre mélèze", "Millet", 145, 110, 90280, 3],
  ["KL-BAIE-GALAND-14", "Baie à galandage", "K-Line", 150, 215, 168000, 5],
  [
    "PVC-OSCILLO-015",
    "Fenêtre oscillo-battante",
    "Deceuninck",
    95,
    80,
    31920,
    1.8,
  ],
  ["DEMO-15", "Volet battant", "Atelier Michel", 115, 100, 52000, 2],
];
import table from "./parametres.json";
export type Params = {
  [K in keyof typeof table]: (typeof table)[K]["value"] extends null
    ? number | null
    : (typeof table)[K]["value"];
};
export const defaults = Object.fromEntries(
  Object.entries(table).map(([k, v]) => [k, v.value]),
) as Params;
export const catalog = [0, 1, 2, 3].flatMap((i) =>
  bases.map(([ref, name, vendor, w, h, price, hours], j) => ({
    ref: i ? "SIM-" + i + "-" + ref : ref,
    family: ref,
    name,
    vendor:
      vendor === "Atelier Michel"
        ? "Millet"
        : ["Somfy", "Bubendorff"].includes(vendor)
          ? "Bubendorff/Somfy"
          : vendor,
    w: j === 0 ? (120 + i * 10) * 10 : (w + i * 10) * 10,
    h: j === 0 ? 1150 : h * 10,
    price: j === 0 && !i ? 157378 : Math.round((price * (100 + i * 8)) / 100),
    hours,
    uw: j === 11 ? 1.5 : 1.2,
    sw: 0.35,
  })),
);
const positive = z.number().int().positive(),
  amount = positive.max(10000000),
  time = z.number().min(0).max(1000);
export const line = z.object({
  photo: z
    .string()
    .regex(/^photo-[a-f0-9-]{36}\.(jpg|png)$/)
    .optional(),
  feasible: z.boolean().optional(),
  ref: z.string(),
  qty: positive.max(100),
  w: positive.max(9000),
  h: positive.max(9000),
  confirmed: amount.optional(),
  estimate: amount.optional(),
  pose: time.optional(),
  depose: time.optional(),
  tax: z.number().optional(),
  finish: z.string().max(80).optional(),
});
export const form = z.object({
  lines: z.array(line).min(1).max(30),
  minutes: z.number().int().min(0).max(720),
  km: z.number().min(0).max(1500),
  crew: positive.max(12),
  remove: z.boolean(),
  access: z.boolean(),
  center: z.boolean(),
  extra: z.number().min(0).max(100).optional(),
  lift: z.boolean(),
  crane: z.boolean(),
  scaffold: z.boolean().optional(),
  robot: z.boolean().optional(),
  fees: time.optional(),
  vehicles: positive.max(20).optional(),
  optionPrice: z.number().min(0).max(100000).optional(),
  tax: z.number(),
  old: z.boolean().optional(),
  pro: z.boolean().optional(),
  options: z.string().max(120).optional(),
});
export type Form = z.infer<typeof form>;
type Line = Form["lines"][number];
export function get(ref: string) {
  const p = catalog.find((c) => c.ref === ref);
  if (!p) throw Error("Référence inconnue");
  return p;
}
const round = (x: number) => Math.round(x + 1e-7);
export function dimension(l: Line, p = defaults) {
  const list = catalog.filter((c) => c.family === get(l.ref).family);
  const lower = list
    .filter((c) => c.w <= l.w && c.h <= l.h)
    .sort((a, b) => b.w * b.h - a.w * a.h)[0];
  const near = list.sort(
    (a, b) =>
      Math.hypot(a.w - l.w, a.h - l.h) - Math.hypot(b.w - l.w, b.h - l.h),
  )[0];
  const custom =
    !lower ||
    Math.max(l.w - lower.w, l.h - lower.h) > 2 * p.tolerance_habillage_mm;
  const product = custom ? near : lower;
  const perimeter =
    !custom && (product.w !== l.w || product.h !== l.h)
      ? (2 * (product.w + product.h)) / 1000
      : 0;
  const trim = round(perimeter * p.habillage_prix_ml * 100);
  const trimHours = perimeter
    ? Math.ceil(
        (p.habillage_forfait_h + p.habillage_h_par_ml * perimeter) * 2,
      ) / 2
    : 0;
  return {
    product,
    custom,
    perimeter,
    trim,
    trimHours,
    unit: custom
      ? (l.confirmed ??
        l.estimate ??
        round((product.price * (100 + p.majoration_sur_mesure)) / 100))
      : product.price,
  };
}
export function energyCost(goods: number, labor: number, p = defaults) {
  return round(((goods + labor) * p.surcharge_energetique) / 100);
}
export function travel(
  minutes: number,
  km: number,
  crew: number,
  days: number,
  heavy: boolean,
  p = defaults,
  override?: number,
) {
  const excess = Math.max(0, minutes - p.franchise_trajet_min),
    trips = Math.ceil(days),
    vehicles =
      override ??
      Math.ceil(crew / p.poseurs_par_vehicule) +
        (heavy ? p.vehicule_materiel_lourd : 0);
  const duration = round(
      (excess / 60) * 2 * p.taux_horaire * crew * trips * 100,
    ),
    distance = round(
      ((2 * km * excess) / (minutes || 1)) * p.cout_km * vehicles * trips * 100,
    );
  return {
    trips,
    vehicles,
    duration,
    distance,
    cost: duration + distance,
    blocked: minutes > p.seuil_grand_deplacement_min && days > 1,
  };
}
export function revision(
  total: number,
  delta: number,
  ht: number,
  p = defaults,
) {
  return delta <= 0
    ? "Maintenu"
    : delta * 100 <= total * p.seuil_revision_pct &&
        ht <= p.plafond_absorption_ht * 100
      ? "Absorbé"
      : "Révisé";
}
export function allocate(base: Record<string, number>, fees: number) {
  const total = Object.values(base).reduce((a, b) => a + b, 0);
  let acc = 0,
    used = 0;
  return Object.entries(base).map(([rate, value]) => {
    acc += value;
    const share = round((acc * fees) / total);
    const ht = value + share - used;
    used = share;
    return { rate: +rate, ht, vat: round((ht * Number(rate)) / 100) };
  });
}
export function price(input: Form, p = defaults) {
  const f = form.parse(input),
    alerts: string[] = [],
    rows: {
      quantity?: number;
      detail?: string;
      name: string;
      amount: number;
      photo?: string;
      tax?: number;
    }[] = [],
    base: Record<string, number> = {};
  let pose = 0,
    depose = 0,
    goods = 0,
    labor = 0,
    pending = false,
    fees = 0;
  const access = f.access ? p.maj_etage_sans_ascenseur : 0,
    combined = access + (f.center ? p.maj_centre_ville : 0) + (f.extra || 0),
    maj = Math.min(combined, p.plafond_majorations);
  if (combined > maj) alerts.push("Visite technique nécessaire");
  for (const l of f.lines) {
    const {
      unit,
      product: c,
      custom,
      trim,
      trimHours,
      perimeter,
    } = dimension(l, p);
    const tax = l.tax ?? f.tax;
    if (
      !p.tva_taux.includes(tax) ||
      (tax < 20 && (!f.old || f.pro)) ||
      (tax === 5.5 && (!eligiblePerformance(c) || c.ref.includes("AGENC")))
    )
      alerts.push("TVA incompatible avec le chantier ou le produit");
    if (custom && l.feasible !== true)
      alerts.push(
        c.name +
          " : " +
          (l.feasible === false
            ? "fabrication impossible, changer de solution"
            : "vérifier la faisabilité du sur-mesure"),
      );
    if (custom && !l.confirmed) pending = true;
    const install = l.pose ?? c.hours * l.qty;
    const a = round(install * (100 + maj)) / 100 + trimHours * l.qty;
    const b =
      round(
        (l.depose ?? (f.remove ? (install * p.depose_suggeree) / 100 : 0)) *
          (100 + access),
      ) / 100;
    pose += a;
    depose += b;
    function add(
      name: string,
      amount: number,
      work = false,
      photo?: string,
      quantity = l.qty,
      detail?: string,
    ) {
      rows.push({ name, amount, tax, photo, quantity, detail });
      base[tax] = (base[tax] || 0) + amount;
      if (work) labor += amount;
      else goods += amount;
    }
    add(
      c.name +
        " · " +
        c.ref +
        " · " +
        l.w +
        " × " +
        l.h +
        " mm × " +
        l.qty +
        " " +
        (l.finish || ""),
      unit * l.qty,
      false,
      l.photo,
      l.qty,
      [c.ref, c.vendor, l.w + " × " + l.h + " mm", l.finish]
        .filter(Boolean)
        .join(" · "),
    );
    if (trim)
      add(
        "Habillage et finition périphérique — ajustement de la menuiserie à la cote de l’ouverture existante · " +
          perimeter.toLocaleString("fr-FR") +
          " ml × " +
          l.qty,
        trim * l.qty,
      );
    add(
      "Pose · " + a.toLocaleString("fr-FR") + " h",
      round(a * p.taux_horaire * 100),
      true,
      undefined,
      a,
      c.name + " · " + c.ref + (maj ? " · majoration " + maj + " %" : ""),
    );
    if (b)
      add(
        "Dépose · " + b.toLocaleString("fr-FR") + " h",
        round(b * p.taux_horaire * 100),
        true,
        undefined,
        b,
        c.name + " · " + c.ref + (access ? " · accès +" + access + " %" : ""),
      );
  }
  const hours = round((pose + depose) * 100) / 100;
  const days =
    Math.ceil(hours / f.crew / p.heures_par_jour_poseur / p.arrondi_duree) *
    p.arrondi_duree;
  const t = travel(
    f.minutes,
    f.km,
    f.crew,
    days,
    !!(f.lift || f.crane || f.scaffold || f.robot),
    p,
    f.vehicles,
  );
  if (t.blocked) alerts.push("Grand déplacement : chiffrage manuel");
  function fee(name: string, amount: number) {
    fees += amount;
    rows.push({ name, amount });
  }
  fee("Le Lion-d’Angers → chantier · " + f.minutes + " min de trajet", t.cost);
  const meals = round(
    (hours +
      (p.restauration_inclut_trajet
        ? (f.minutes * t.trips * f.crew) / 30
        : 0)) *
      p.restauration_horaire *
      100,
  );
  fee("Restauration", meals);
  const energy = energyCost(goods, labor, p);
  fee("Surcharge énergétique - indexation carburant et énergie", energy);
  for (const [active, label, value] of [
    [f.crane, "Grue", p.location_grue],
    [f.lift, "Nacelle", p.nacelle],
    [f.scaffold, "Échafaudage", p.echafaudage],
    [f.robot, "Robot ventouse", p.robot_ventouse],
  ] as const)
    if (active) {
      if (!value) alerts.push(label + " : tarif manquant");
      else fee(label, round(value * 100));
    }
  if (f.options?.trim()) {
    if (f.optionPrice === undefined)
      alerts.push("Renseigner le prix des options ou préciser 0 € si incluses");
    else fee("Options · " + f.options, round(f.optionPrice * 100));
  }
  if (f.fees) fee("Frais annexes", round(f.fees * 100));
  const taxes = allocate(base, fees),
    ht = goods + labor + fees,
    vat = taxes.reduce((s, t) => s + t.vat, 0);
  return {
    rows,
    ht,
    vat,
    total: ht + vat,
    pending,
    days,
    ...t,
    hours,
    alerts,
    taxes,
    pose,
    depose,
    labor,
    meals,
    energy,
    maj,
  };
}
export function alternatives(l: Line, p = defaults, order?: string[]) {
  const product = get(l.ref);
  const family = (name: string) => name.split(" ")[0];
  return catalog
    .filter(
      (c) =>
        c.family !== product.family &&
        family(c.name) === family(product.name) &&
        c.ref === c.family,
    )
    .map((c) =>
      dimension(
        { ...l, ref: c.ref, confirmed: undefined, estimate: undefined },
        p,
      ),
    )
    .sort(
      (a, b) =>
        Number(a.custom) - Number(b.custom) ||
        (order
          ? order.indexOf(a.product.vendor) - order.indexOf(b.product.vendor)
          : 0) ||
        Number(a.product.vendor === "Millet") -
          Number(b.product.vendor === "Millet") ||
        a.unit - b.unit,
    )
    .slice(0, 3);
}
export function eligiblePerformance(item: { uw?: number; sw?: number }) {
  return (
    typeof item.uw === "number" &&
    item.uw > 0 &&
    item.uw <= 1.3 &&
    typeof item.sw === "number" &&
    item.sw > 0 &&
    item.sw <= 1
  );
}
export function suggestion(ref: string, old: boolean, pro: boolean) {
  const item = get(ref);
  if (pro || !old || ref.includes("AGENC"))
    return { rate: 20, rule: "TVA-NEUF-AGENC-06" };
  if (!eligiblePerformance(item)) return { rate: 10, rule: "TVA-RENO-STD-05" };
  return {
    rate: 5.5,
    rule: item.name.startsWith("Baie")
      ? "RGE-BAIE-02"
      : item.name.startsWith("Porte")
        ? "RGE-PORTE-03"
        : item.name.startsWith("Volet")
          ? "RGE-VOLET-04"
          : "RGE-FEN-01",
  };
}
