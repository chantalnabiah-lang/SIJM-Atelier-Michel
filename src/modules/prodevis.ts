import { catalog, get, dimension, Form, price } from "./pricing";
export interface ProDevisConnector {
  search: (term: string) => typeof catalog;
  product: typeof get;
  tariff: typeof dimension;
  export: (input: Form, format: "json" | "csv") => string;
}
export class SimulatedProDevis implements ProDevisConnector {
  product = get;
  tariff = dimension;
  search(term: string) {
    return catalog.filter((p) =>
      [p.name, p.vendor, p.ref]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase()),
    );
  }
  export(input: Form, format: "json" | "csv") {
    const p = price(input);
    return format === "json"
      ? JSON.stringify({ input, ...p }, null, 2)
      : [
          "Poste;Centimes",
          ...p.rows.map((r) => r.name + ";" + r.amount),
          "HT;" + p.ht,
          "TVA;" + p.vat,
          "TTC;" + p.total,
        ].join("\n");
  }
}
