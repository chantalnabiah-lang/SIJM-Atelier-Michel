import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useState } from "react";
import { preferredVendor, FileData, day, agents } from "@/modules/model";
import { money, get, defaults } from "@/modules/pricing";
import table from "@/modules/pricing/parametres.json";
import type { Desk, Action } from "./home";
import { Button } from "@/components/ui/button";
export function Analytics({ files: all }: { files: FileData[] }) {
  const [owner, selectOwner] = useState("");
  const files = all.filter((f) => !owner || f.owner === owner);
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
  const preferences = sent.flatMap((f) => {
    const q = f.quotes.at(-1)!;
    return (
      q.preferred ??
      q.input.lines.map((l) => {
        const item = get(l.ref);
        return (
          item.vendor ===
          preferredVendor(item.name, undefined, day(new Date(q.at)))
        );
      })
    );
  });
  const counts = [
    { name: "Dossiers", n: files.length },
    { name: "Envoyés", n: sent.length },
    {
      name: "Relancés",
      n: sent.filter(
        (f) =>
          f.log.some((l) => l.includes("Relance à effectuer")) ||
          f.status === "Relancé",
      ).length,
    },
    { name: "Signés", n: signed.length },
  ];
  const durations = sent.flatMap((f) =>
    f.quotes
      .filter((q) => q.creationMs && now - q.at <= period * 86400000)
      .map((q) => q.creationMs!),
  );
  const confirmed = sent.filter(
    (f) => f.confirmedAt && f.quotes.some((q) => q.result.pending),
  );
  const previous = files.filter((f) => {
    const q = f.quotes.at(-1);
    return (
      q &&
      now - q.at > period * 86400000 &&
      now - q.at <= 2 * period * 86400000 &&
      f.status === "Signé"
    );
  });
  const months = Array.from(
    new Set(sent.map((f) => day(new Date(f.quotes.at(-1)!.at)).slice(0, 7))),
  ).sort();
  const stats = {
    "Évolution du CA signé": total(previous)
      ? pct(total(signed) - total(previous), total(previous))
      : "Sans historique",
    "Réponse fournisseur": confirmed.length
      ? Math.round(
          confirmed.reduce(
            (n, f) =>
              n +
              Math.max(
                0,
                f.confirmedAt! -
                  f.quotes.filter((q) => q.result.pending).at(-1)!.at,
              ),
            0,
          ) /
            confirmed.length /
            86400000,
        ) + " j"
      : "Non mesurée",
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
      preferences.filter(Boolean).length,
      preferences.length,
    ),
    Révisions: pct(sent.filter((f) => f.quotes.length > 1).length, sent.length),
    "Absorbé HT": money(sent.reduce((a, f) => a + (f.absorbed || 0), 0)),
    Expirés: sent.filter((f) => f.status === "Expiré").length,
    "Prix à confirmer": sent.filter((f) => f.supplier === "Prix à confirmer")
      .length,
    "Session · référence 75 min": durations.length
      ? (
          durations.reduce((a, b) => a + b, 0) /
          60000 /
          durations.length
        ).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " min"
      : "Non mesurée",
  };
  return (
    <>
      <select
        aria-label="Commercial"
        value={owner}
        onChange={(e) => selectOwner(e.target.value)}
      >
        <option value="">Tous les commerciaux</option>
        {agents.map((a) => (
          <option key={a}>{a}</option>
        ))}
      </select>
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
        <Budget durations={durations} />
        <h2>Suivi par mois d’envoi</h2>
        <small>
          Dernière version par dossier sur la période choisie, selon le statut
          actuel.
        </small>
        {months.length === 0 && <p>Aucun devis envoyé sur la période.</p>}
        {months.map((m) => {
          const list = sent.filter((f) =>
            day(new Date(f.quotes.at(-1)!.at)).startsWith(m),
          );
          const won = list.filter((f) => f.status === "Signé");
          return (
            <p key={m}>
              <strong>
                {new Date(m + "-01T12:00Z").toLocaleDateString("fr-FR", {
                  month: "long",
                  year: "numeric",
                })}
              </strong>{" "}
              · {list.length} devis · {won.length} signés (
              {pct(won.length, list.length)}) · {money(total(won))} HT signés
            </p>
          );
        })}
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
              signés · {money(total(list.filter((f) => f.status === "Signé")))}{" "}
              HT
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
  const [status, report] = useState("");
  const [running, run] = useState(false);
  async function checkServices() {
    run(true);
    report("Vérification en cours…");
    try {
      const response = await fetch("/api/desk", {
        method: "POST",
        headers: { "content-type": "application/json", "x-michel": "1" },
        body: JSON.stringify({ action: "diagnostic" }),
      });
      const result = await response.json();
      report(
        response.ok
          ? `Groq — ${result.groq} · Supabase — ${result.base} · Stockage — ${result.storage}`
          : result.error,
      );
    } catch {
      report("Connexion au serveur impossible");
    } finally {
      run(false);
    }
  }
  const labels =
    "Taux horaire|Durée quotidienne par poseur|Pas d’arrondi de la durée|Adresse de départ|Franchise par trajet|Coût par kilomètre|Poseurs par véhicule|Véhicule supplémentaire pour matériel lourd|Seuil de grand déplacement|Restauration par heure|Inclure le trajet dans les repas|Surcharge énergétique|Étage sans ascenseur|Centre-ville|Plafond des majorations|Dépose suggérée|Location de grue|Échafaudage|Nacelle|Robot ventouse|Habillage par mètre|Habillage par ouvrage|Heures par mètre|Tolérance par côté|Majoration sur mesure|Seuil de révision|Plafond d’absorption|Validité du devis|Jours des relances|Heure de rappel|Revue des fournisseurs|Taux de TVA".split(
      "|",
    );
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
      <section className="panel stack">
        <h2>Connexions</h2>
        <p>
          Un appel texte Groq sans données client et une vérification en lecture
          seule de Supabase. Aucun fichier ne sera envoyé.
        </p>
        <button type="button" disabled={running} onClick={checkServices}>
          Tester Groq et Supabase
        </button>
        <output aria-live="polite">{status}</output>
      </section>
      {["Main-d’œuvre", "Déplacements", "Majorations", "Devis et relances"].map(
        (title, i) => (
          <section className="panel stack" key={title}>
            <h2>{title}</h2>
            <div className="cols">
              {(Object.keys(table) as Array<keyof typeof table>)
                .filter(
                  (_, j) => j >= [0, 3, 11, 24][i] && j < [3, 11, 24, 32][i],
                )
                .map((k) => {
                  const v = p[k];
                  return (
                    <label key={k}>
                      {labels[Object.keys(table).indexOf(k)]} {table[k].unit}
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
                      ) : k === "adresse_depart" ||
                        k === "heure_rappel_matin" ? (
                        <input
                          type={k === "heure_rappel_matin" ? "time" : "text"}
                          required
                          value={String(v)}
                          onChange={(e) => set({ ...p, [k]: e.target.value })}
                        />
                      ) : k === "relances_jours" ? (
                        <input
                          defaultValue={String(v)}
                          onChange={(e) =>
                            set({
                              ...p,
                              relances_jours: e.target.value
                                .split(",")
                                .map(Number),
                            })
                          }
                        />
                      ) : (
                        <p>
                          {Array.isArray(v)
                            ? v
                                .map((t) => t.toLocaleString("fr-FR"))
                                .join(" · ")
                            : String(v)}
                        </p>
                      )}
                      <small className="block font-normal">
                        {table[k].help}
                      </small>
                      <small className="block font-normal">
                        {(() => {
                          const last = desk.history
                            .filter(
                              (h, i) =>
                                JSON.stringify(h.params[k]) !==
                                JSON.stringify(
                                  (desk.history[i - 1]?.params ?? defaults)[
                                    k as keyof typeof h.params
                                  ],
                                ),
                            )
                            .at(-1);
                          return last
                            ? last.by + " · " + last.date
                            : "Valeur initiale · 01/01/2026";
                        })()}
                      </small>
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

function Budget({ durations }: { durations: number[] }) {
  const costs = [
    "Abonnements mensuels",
    "Hébergement mensuel",
    "Stockage mensuel",
    "IA par devis",
    "Cartographie par devis",
  ];
  const [values, set] = useState<string[]>(() => costs.map(() => ""));
  const [date, stamp] = useState("");
  const complete =
    date &&
    values.every(
      (v) => v !== "" && Number.isFinite(+v) && +v >= 0 && +v <= 100000,
    );
  const amount = values.reduce(
    (sum, v, i) => sum + Math.round(+v * 10000) * (i < 3 ? 1 : 22),
    0,
  );
  const mean = durations.length
    ? durations.reduce((a, b) => a + b, 0) / 60000 / durations.length
    : null;
  return (
    <details className="panel">
      <summary>Budget et temps de préparation · 22 devis par mois</summary>
      <div className="stack">
        <p>
          Référence déclarée : 75 minutes. Objectif annoncé : 5 minutes.
          Échantillon de {durations.length} session(s) chronométrée(s),
          révisions incluses.
        </p>
        {mean !== null ? (
          <p>
            Moyenne observée :{" "}
            {mean.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} min.
            Écart mensuel extrapolé avec la référence :{" "}
            {(((75 - mean) * 22) / 60).toLocaleString("fr-FR", {
              maximumFractionDigits: 2,
            })}{" "}
            h. Les interruptions et essais sont inclus.
          </p>
        ) : (
          <p>Aucune mesure disponible.</p>
        )}
        <small>
          Renseignez les tarifs HT après déduction des quotas. Saisissez zéro
          pour un service gratuit. Ces hypothèses restent dans cet écran jusqu’à
          sa fermeture.
        </small>
        <label>
          Date des tarifs
          <input
            type="date"
            value={date}
            onChange={(e) => stamp(e.target.value)}
          />
        </label>
        <div className="cols">
          {costs.map((label, i) => (
            <label key={label}>
              {label} (€)
              <input
                type="number"
                step=".0001"
                min="0"
                max="100000"
                value={values[i]}
                onChange={(e) =>
                  set(values.map((v, k) => (k === i ? e.target.value : v)))
                }
              />
            </label>
          ))}
        </div>
        <output>
          {complete
            ? "Budget mensuel HT · " +
              money(Math.round(amount / 100)) +
              " · " +
              money(Math.round(amount / 2200)) +
              " par devis"
            : "Date et cinq montants valides nécessaires."}
        </output>
      </div>
    </details>
  );
}
