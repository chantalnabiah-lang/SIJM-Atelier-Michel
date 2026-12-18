import { catalog, get, dimension, Form, price } from "./pricing";
import type { FileData, Quote } from "./model";
import { z } from "zod";
const required = z.string().trim().min(1);
const product = z.object({
  ref: required,
  name: required,
  vendor: required,
  family: required,
  w: z.number().positive(),
  h: z.number().positive(),
  price: z.number().int().positive(),
  hours: z.number().nonnegative(),
  uw: z.number().positive(),
  sw: z.number().nonnegative(),
});
export interface ProDevisConnector {
  validateImport(data: unknown): typeof catalog;
  searchClients(files: FileData[], term: string): FileData[];
  saveQuote(file: FileData, q: Quote): void;
  readQuote(file: FileData, version: number): Quote | undefined;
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
  validateImport(data: unknown) {
    const products = z.array(product).min(1).parse(data);
    const refs = new Set<string>();
    for (const p of products) {
      const key = p.ref.toUpperCase();
      if (refs.has(key)) throw new Error("Référence en double : " + p.ref);
      refs.add(key);
    }
    return products;
  }
  searchClients(files: FileData[], term: string) {
    return files.filter((f) =>
      [f.name, f.contact, f.phone]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
    );
  }
  saveQuote(file: FileData, q: Quote) {
    if (q.dossier !== file.id || q.version !== file.quotes.length + 1)
      throw new Error("Version de devis invalide");
    file.quotes.push(structuredClone(q));
  }
  readQuote(file: FileData, version: number) {
    return structuredClone(file.quotes.find((q) => q.version === version));
  }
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
