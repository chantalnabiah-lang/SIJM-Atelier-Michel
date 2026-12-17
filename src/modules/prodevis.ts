import { catalog, get, dimension, Form, price } from "./pricing";
export interface ProDevisConnector {
  searchProducts: (term: string) => typeof catalog;
  getProduct: typeof get;
  getPriceForDimensions: typeof dimension;
  exportQuote: (
    input: Form,
    format: "json" | "csv",
    snapshot?: ReturnType<typeof price>,
  ) => string;
}
export class SimulatedProDevis implements ProDevisConnector {
  getProduct = get;
  getPriceForDimensions = dimension;
  searchProducts(term: string) {
    return catalog.filter((p) =>
      [p.name, p.vendor, p.ref]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase()),
    );
  }
  exportQuote(
    input: Form,
    format: "json" | "csv",
    snapshot?: ReturnType<typeof price>,
  ) {
    const p = snapshot ?? price(input);
    return format === "json"
      ? JSON.stringify({ input, ...p }, null, 2)
      : [
          "Poste;Centimes",
          ...p.rows.map(
            (r) => JSON.stringify(r.name.replaceAll(";", " ")) + ";" + r.amount,
          ),
          "HT;" + p.ht,
          "TVA;" + p.vat,
          "TTC;" + p.total,
        ].join("\n");
  }
}
/* Adaptateur réservé à la future API Elcia, sans accès réel. */
export abstract class ElciaApiProDevis {}
