import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useState } from "react";
import { FileData, day, agents } from "@/modules/model";
import { money, get } from "@/modules/pricing";
import table from "@/modules/pricing/parametres.json";
import type { Desk, Action } from "./home";
import { Button } from "@/components/ui/button";
export function Analytics({ files }: { files: FileData[] }) {
  const [period, choose] = useState(90);
  const [now] = useState(() => Date.now());
  const sent = files.filter(
    (f) => f.quotes.length && now - f.quotes.at(-1)!.at <= period * 86400000,
  );
  const signed = sent.filter((f) => f.status === "Signé"),
    waiting = sent.filter((f) => ["Envoyé", "Relancé"].includes(f.status));
  const total = (list: FileData[]) =>
    list.reduce((a, f) => a + f.quotes.at(-1)!.result.ht, 0);
  const pct = (n: number, d: number) =>
    d ? Math.round((n * 100) / d) + " %" : "—";
  const lines = sent.flatMap((f) => f.quotes.at(-1)!.input.lines);
  const counts = [
    { name: "Dossiers", n: files.length },
    { name: "Envoyés", n: sent.length },
    {
      name: "Relancés",
      n: sent.filter(
        (f) =>
          f.log.some((l) => l.includes("follow-ups")) || f.status === "Relancé",
      ).length,
    },
    { name: "Signés", n: signed.length },
  ];
  const stats = {
    "CA signé HT": money(total(signed)),
    "En attente HT": money(total(waiting)),
    Transformation: pct(signed.length, sent.length),
    "Devis moyen HT": sent.length
      ? money(Math.round(total(sent) / sent.length))
      : "—",
    "Délai de signature": signed.length
      ? Math.round(
          signed.reduce((a, f) => a + (f.closed! - f.quotes.at(-1)!.at), 0) /
            86400000 /
            signed.length,
        ) + " j"
      : "—",
    "Fournisseurs préférés": pct(
      lines.filter((l) => get(l.ref).vendor !== "Millet").length,
      lines.length,
    ),
    Révisions: pct(sent.filter((f) => f.quotes.length > 1).length, sent.length),
    "Absorbé HT": money(sent.reduce((a, f) => a + (f.absorbed || 0), 0)),
    Expirés: sent.filter((f) => f.status === "Expiré").length,
    "Prix à confirmer": sent.filter((f) => f.supplier === "Prix à confirmer")
      .length,
    "Création · référence 75 min": "Non mesurée",
  };
  return (
    <>
      <select
        aria-label="Période"
        value={period}
        onChange={(e) => choose(+e.target.value)}
      >
        {[7, 30, 90].map((t) => (
          <option key={t} value={t}>
            {t} derniers jours
          </option>
        ))}
      </select>
      <div className="stats">
        {Object.entries(stats).map(([k, v]) => (
          <div key={k} className="panel">
            <small>{k}</small>
            <h2>{v}</h2>
          </div>
        ))}
      </div>
      <div className="panel stack">
        <h2>Parcours commercial</h2>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={counts}>
            <XAxis dataKey="name" />
            <YAxis width={28} />
            <Tooltip />
            <Bar
              dataKey="n"
              name="Dossiers"
              fill="#23564c"
              radius={[8, 8, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
        {agents.slice(0, 2).map((a) => {
          const list = sent.filter((f) => f.owner === a);
          return (
            <p key={a}>
              {a} · {list.length} devis ·{" "}
              {pct(
                list.filter((f) => f.status === "Signé").length,
                list.length,
              )}{" "}
              signés
            </p>
          );
        })}
        <p>
          Motifs de refus ·{" "}
          {sent
            .map((f) => f.reason)
            .filter(Boolean)
            .join(", ") || "Aucun"}
        </p>
      </div>
    </>
  );
}
export function Admin({ desk, act }: { desk: Desk; act: Action }) {
  const [p, set] = useState(desk.params);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        act("params", {
          params: p,
          date: new FormData(e.currentTarget).get("date"),
        });
      }}
    >
      {["Main-d’œuvre", "Déplacements", "Majorations", "Devis et relances"].map(
        (title, i) => (
          <section className="panel stack" key={title}>
            <h2>{title}</h2>
            <div className="cols">
              {(Object.keys(table) as Array<keyof typeof table>)
                .filter(
                  (_, j) => j >= [0, 3, 11, 23][i] && j < [3, 11, 23, 32][i],
                )
                .map((k) => {
                  const v = p[k];
                  return (
                    <label key={k}>
                      {k.replaceAll("_", " ")} {table[k].unit}
                      {typeof v === "boolean" ? (
                        <input
                          type="checkbox"
                          checked={v}
                          onChange={(e) => set({ ...p, [k]: e.target.checked })}
                        />
                      ) : typeof v === "number" || v === null ? (
                        <input
                          type="number"
                          step="any"
                          min="0.001"
                          value={v ?? ""}
                          onChange={(e) =>
                            set({
                              ...p,
                              [k]:
                                e.target.value === "" ? null : +e.target.value,
                            })
                          }
                        />
                      ) : (
                        <p>{String(v)}</p>
                      )}
                      <small>{table[k].help}</small>
                    </label>
                  );
                })}
            </div>
          </section>
        ),
      )}
      <label>
        Date d’effet
        <input name="date" type="date" defaultValue={day()} required />
      </label>
      <Button>Enregistrer les paramètres</Button>
      {desk.history.map((h, i) => (
        <p key={i}>
          {h.by} · effet au {h.date}
        </p>
      ))}
    </form>
  );
}
