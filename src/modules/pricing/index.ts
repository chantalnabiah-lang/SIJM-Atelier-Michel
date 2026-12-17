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
export const catalog = [0, 1, 2, 3].flatMap((i) =>
  bases.map(([ref, name, vendor, w, h, price, hours]) => ({
    ref: i ? "SIM-" + i + "-" + ref : ref,
    name,
    vendor,
    w: w + i * 10,
    h,
    price: Math.round((price * (100 + i * 8)) / 100),
    hours,
  })),
);
const positive = z.number().int().positive();
export const line = z.object({
  ref: z.string(),
  qty: positive.max(100),
  w: positive.max(900),
  h: positive.max(900),
  confirmed: positive.max(10000000).optional(),
});
export const form = z.object({
  lines: z.array(line).min(1).max(30),
  minutes: z.number().int().min(0).max(720),
  km: z.number().min(0).max(1500),
  crew: positive.max(12),
  remove: z.boolean(),
  access: z.boolean(),
  center: z.boolean(),
  lift: z.boolean(),
  crane: z.boolean(),
  trim: z.number().min(0).max(1000),
  tax: z.union([z.literal(20), z.literal(10), z.literal(5.5)]),
});
export type Form = z.infer<typeof form>;
export function get(ref: string) {
  const p = catalog.find((c) => c.ref === ref);
  if (!p) throw Error("Référence inconnue");
  return p;
}
export function dimension(l: Form["lines"][number]) {
  const p = get(l.ref),
    custom = p.w !== l.w || p.h !== l.h;
  if (!custom && l.confirmed) throw Error("Tarif standard fixe");
  return {
    custom,
    unit: custom
      ? (l.confirmed ??
        Math.round(p.price * Math.max(1, (l.w * l.h) / (p.w * p.h)) * 1.2))
      : p.price,
  };
}
export function price(input: Form) {
  const f = form.parse(input),
    round = Math.round;
  let hours = 0,
    labor = 0,
    pending = false;
  const items = f.lines.map((l) => {
    const p = get(l.ref),
      { unit, custom } = dimension(l);
    if (custom && !l.confirmed) pending = true;
    const time =
      round(
        (p.hours *
          l.qty *
          (100 +
            Math.min(25, +f.access * 15 + +f.center * 10) +
            +f.remove * 25)) /
          10,
      ) / 10;
    hours += time;
    labor += round(time * (p.vendor === "Atelier Michel" ? 6000 : 5500));
    return {
      name:
        p.name + " · " + p.ref + " · " + l.w + " × " + l.h + " cm × " + l.qty,
      amount: unit * l.qty,
    };
  });
  const goods = items.reduce((s, l) => s + l.amount, 0);
  const days = Math.ceil(round(hours * 10) / (35 * f.crew)) / 2,
    trips = Math.ceil(days),
    vehicles = Math.ceil(f.crew / 2);
  const travel = round((2 * f.km * vehicles * 65 + f.crew * 1250) * trips),
    charged = f.minutes > 45 ? travel : 0;
  const rows = [
    ...items,
    { name: "Pose et dépose", amount: labor },
    { name: "Déplacements", amount: charged },
    {
      name: "Restauration",
      amount: round((hours + (f.minutes * trips * f.crew) / 30) * 200),
    },
    { name: "Énergie", amount: round(((goods + charged) * 35) / 1000) },
    { name: "Manutention", amount: +f.lift * 45000 + +f.crane * 140000 },
    { name: "Habillage", amount: round(f.trim * 1800) },
  ];
  const ht = rows.reduce((s, r) => s + r.amount, 0),
    vat = round((ht * (f.tax * 10)) / 1000);
  return {
    rows,
    ht,
    vat,
    total: ht + vat,
    pending,
    days,
    vehicles,
    hours: round(hours * 10) / 10,
    absorbed: travel - charged,
  };
}
export function purchase(cost: number, vendor: string, date: string) {
  const rebate: Record<string, number> = {
    "K-Line": 8,
    Deceuninck: 5,
    Bubendorff: 6,
    Somfy: 6,
  };
  return Math.round(
    (cost * (100 - (date.startsWith("2026-") ? rebate[vendor] || 0 : 0))) / 100,
  );
}
