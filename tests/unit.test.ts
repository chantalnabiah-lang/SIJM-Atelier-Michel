import { it, expect } from "vitest";
import {
  price,
  defaults,
  revision,
  travel,
  dimension,
  catalog,
  allocate,
} from "../src/modules/pricing";
import { initial } from "../src/modules/model";
const line = {
  ref: catalog[0].ref,
  w: 1200,
  h: 1150,
  qty: 1,
  pose: 7,
  depose: 1.8,
};
const f = {
  ...initial,
  lines: [line],
  crew: 3,
  access: true,
  minutes: 22,
  tax: 5.5,
  old: true,
};
const d = price(f);
it("Dupont MO", () =>
  expect(d).toMatchObject({
    pose: 8.05,
    depose: 2.07,
    hours: 10.12,
    labor: 53636,
    days: 0.5,
  }));
it("Dupont déplacement", () =>
  expect(d.rows.find((r) => r.name.includes("trajet"))?.amount).toBe(0));
it("Dupont repas", () => expect(d.meals).toBe(2464));
it("Dupont surcharge", () => expect(d.energy).toBe(7385));
it.each([
  [3, 19800],
  [2, 23700],
])("trajet avec %i places", (n, cost) =>
  expect(
    travel(60, 60, 3, 1.5, false, { ...defaults, poseurs_par_vehicule: n }),
  ).toMatchObject({ cost, duration: 15900, distance: cost - 15900 }),
);
it("habillage", () => {
  const l = { ...line, w: 1230, h: 1180, pose: 0, depose: 0 };
  expect(dimension(l)).toMatchObject({
    perimeter: 4.7,
    trim: 8460,
    trimHours: 1,
  });
  expect(price({ ...f, lines: [l] }).labor).toBe(5300);
});
it("plafond", () =>
  expect(price({ ...f, center: true, extra: 10 })).toMatchObject({
    maj: 30,
    alerts: ["Visite technique nécessaire"],
  }));
it("absorption", () => expect(revision(231273, 9495, 9000)).toBe("Absorbé"));
it("révision", () => expect(revision(800000, 21100, 20000)).toBe("Révisé"));
it("prix inférieur", () => expect(revision(800000, -1, -1)).toBe("Maintenu"));
it("grand déplacement", () =>
  expect(travel(100, 50, 3, 2, false).blocked).toBe(true));
it("instantané", () => {
  const p = { ...defaults };
  const saved = price(f, p);
  p.taux_horaire = 100;
  expect(price(f, p).labor).not.toBe(saved.labor);
  expect(saved.labor).toBe(53636);
});
it("ventilation", () =>
  expect(
    allocate({ "5.5": 10000, "20": 10000 }, 333).reduce((a, t) => a + t.ht, 0),
  ).toBe(20333));
it("jamais de taille supérieure", () =>
  expect(dimension({ ...line, w: 1199 }).custom).toBe(true));
import {SimulatedProDevis} from '../src/modules/prodevis'
it('exports figés',()=>{const p=new SimulatedProDevis();expect(p.exportQuote(f,'csv',d)).toContain(line.ref);expect(JSON.parse(p.exportQuote(f,'json',d)).total).toBe(d.total)})
