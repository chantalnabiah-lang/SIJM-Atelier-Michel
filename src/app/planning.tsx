import { useState } from "react";
import {
  agents,
  events,
  day,
  families,
  vendors,
  FileData,
} from "@/modules/model";
import { dimension } from "@/modules/pricing";
import type { Desk, Action } from "./home";
export function Agenda({
  files,
  select,
  create,
}: {
  files: FileData[];
  select: (id: number) => void;
  create: (date: string) => void;
}) {
  const [week, move] = useState(0);
  return (
    <>
      <div className="spread">
        <button onClick={() => move(week - 1)}>← Précédente</button>
        <button onClick={() => move(0)}>Cette semaine</button>
        <button onClick={() => move(week + 1)}>Suivante →</button>
      </div>
      <div className="cols">
        {Array.from({ length: 7 }, (_, i) => {
          const d = new Date(day() + "T12:00Z");
          d.setUTCDate(
            d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + i + week * 7,
          );
          const date = day(d);
          const rows = files
            .flatMap((f) =>
              events(f)
                .filter((a) => a.date === date)
                .map((a) => ({ ...a, f })),
            )
            .sort((a, b) => a.time.localeCompare(b.time));
          return (
            <section className="panel stack" key={date}>
              <h3>
                {d.toLocaleDateString("fr-FR", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  timeZone: "Europe/Paris",
                })}
              </h3>
              {rows.map(({ f, time, kind }) => (
                <button
                  key={f.id + kind}
                  data-state={
                    kind === "Pose"
                      ? "Signé"
                      : kind === "Visite"
                        ? "Envoyé"
                        : "Brouillon"
                  }
                  onClick={() => select(f.id)}
                >
                  {time} · {kind}
                  <br />
                  {f.name}
                </button>
              ))}
              <button onClick={() => create(date)}>+ Visite</button>
            </section>
          );
        })}
      </div>
    </>
  );
}
type Props = { desk: Desk; act: Action };
export function Team({ desk, act }: Props) {
  const admin = desk.user === "Bruno";
  return (
    <section className="panel stack">
      <h2>Équipe et absences</h2>
      {agents.map((a) => (
        <p key={a}>
          {a} · {a === "Bruno" ? "Administrateur" : "Commercial"}
        </p>
      ))}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          act("absence", Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        {admin && (
          <label>
            Collaborateur
            <select name="agent">
              {agents.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Du
          <input required name="start" type="date" />
        </label>
        <label>
          Au inclus
          <input required name="end" type="date" />
        </label>
        <button>Déclarer une absence</button>
      </form>
      {desk.absences?.map((a) => (
        <div className="spread" key={a.agent + a.start}>
          {a.agent} · {a.start} — {a.end}
          {(admin || a.agent === desk.user) && (
            <button onClick={() => act("absence", { ...a, cancel: true })}>
              Annuler
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
export function Suppliers({
  desk,
  act,
  files,
  select,
}: Props & { files: FileData[]; select: (id: number) => void }) {
  const [family, set] = useState(families[0]);
  const order = desk.priorities?.[family] ?? vendors;
  function move(i: number, j: number) {
    const next = [...order];
    next.splice(j, 0, ...next.splice(i, 1));
    act("priorities", { family, order: next });
  }
  const rows = files.flatMap(
    (f) =>
      (
        f.draft ??
        f.supplierResponses?.[f.quotes.length] ??
        f.quotes.at(-1)?.input
      )?.lines.flatMap((l) => {
        const d = dimension(
          l,
          f.draft ? desk.params : (f.quotes.at(-1)?.params ?? desk.params),
        );
        return d.custom && !l.confirmed
          ? [{ f, v: d.product.vendor, ref: l.ref }]
          : [];
      }) ?? [],
  );
  return (
    <>
      {vendors.map((v) => (
        <section className="panel stack" key={v}>
          <h3>
            {v} · {rows.filter((r) => r.v === v).length} en attente
          </h3>
          {rows
            .filter((r) => r.v === v)
            .map(({ f, ref }, i) => (
              <button key={i} onClick={() => select(f.id)}>
                {f.name} · {ref}{" "}
                {f.requestedAt &&
                  " · depuis le " +
                    new Date(f.requestedAt).toLocaleDateString("fr-FR")}
              </button>
            ))}
        </section>
      ))}
      {desk.user === "Bruno" && (
        <section className="panel stack">
          <h2>Ordre des alternatives à disponibilité égale</h2>
          <select
            aria-label="Famille"
            value={family}
            onChange={(e) => set(e.target.value)}
          >
            {families.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          <small>
            Glissez un fournisseur ou utilisez les flèches. L’ordre ne change
            pas les prix catalogue.
          </small>
          <details>
            <summary>Historique du classement</summary>
            {desk.rankingHistory?.some((h) => h.family === family) ? (
              desk.rankingHistory
                .filter((h) => h.family === family)
                .map((h, i) => (
                  <p key={i}>
                    {h.date} · {h.by} · {h.order.join(" → ")}
                  </p>
                ))
            ) : (
              <p>Aucune modification pour cette famille.</p>
            )}
          </details>
          {order.map((v, i) => (
            <div
              className="spread"
              key={v}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/plain", v)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const index = order.indexOf(
                  e.dataTransfer.getData("text/plain"),
                );
                if (index >= 0 && index !== i) move(index, i);
              }}
            >
              {i + 1}. {v}
              <div>
                {i > 0 && (
                  <button
                    aria-label={"Monter " + v}
                    onClick={() => move(i, i - 1)}
                  >
                    ↑
                  </button>
                )}
                {i < order.length - 1 && (
                  <button
                    aria-label={"Descendre " + v}
                    onClick={() => move(i, i + 1)}
                  >
                    ↓
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
