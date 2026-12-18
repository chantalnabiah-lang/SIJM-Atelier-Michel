"use client";

import { useState, useEffect } from "react";
import {
  PanelsTopLeft,
  FolderOpen,
  CalendarDays,
  Phone,
  Truck,
  ChartColumn,
  Settings,
  LogOut,
  ArrowRight,
  Plus,
  ChevronRight,
  X,
  Menu,
  ClipboardPen,
  BookOpen,
  Users,
  Check,
} from "lucide-react";
import { Button as B } from "@/components/ui/button";
import {
  agents,
  allowed,
  followUp,
  day,
  FileData,
  State,
  Quote,
  numberOf,
} from "@/modules/model";
import { money, Params, dimension, catalog } from "@/modules/pricing";
import { SimulatedProDevis } from "@/modules/prodevis";
import { drawing } from "@/modules/illustration";
import Image from "next/image";
import { Agenda, Team, Suppliers } from "./planning";
import Wizard from "./wizard";
import { Admin, Analytics } from "./reports";
export type Desk = Omit<State, "jobs"> & { user: string; params: Params };
export type Action = (
  action: string,
  data?: Record<string, unknown>,
) => Promise<boolean>;
export async function api(action: string, data: Record<string, unknown> = {}) {
  const res = await fetch("/api/desk", {
    method: "POST",
    headers: { "content-type": "application/json", "x-michel": "1" },
    body: JSON.stringify({ action, ...data }),
  });
  const v = await res.json();
  if (!res.ok) throw Error(v.error);
  return v;
}
const tabs = [
  "Ma journée",
  "Dossiers",
  "Agenda",
  "Relances",
  "Prix fournisseurs",
  "Catalogue",
  "Performances",
  "Paramètres",
  "Équipe",
];
const icons = [
  PanelsTopLeft,
  FolderOpen,
  CalendarDays,
  Phone,
  Truck,
  BookOpen,
  ChartColumn,
  Settings,
  Users,
];
function Brand() {
  return (
    <div className="brand">
      <Image
        src="/michel.png"
        width={164}
        height={65}
        alt="Les Ateliers Michel"
        unoptimized
        priority
      />
    </div>
  );
}
function amount(f: FileData) {
  return f.quotes.at(-1)?.result.total || 0;
}
const date = (s: string) =>
  new Date(s + "T12:00:00").toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
export default function Home({ demo = false }: { demo?: boolean }) {
  const [desk, set] = useState<Desk>(),
    [loading, load] = useState(true),
    [error, err] = useState(""),
    [msg, notify] = useState(""),
    [visitDate, plan] = useState(""),
    [tab, route] = useState(0),
    [selected, select] = useState(0),
    [wizard, edit] = useState(0),
    [owner, chooseOwner] = useState(""),
    [search, find] = useState(""),
    [board, toggle] = useState(false),
    [busy, wait] = useState(false);
  useEffect(() => {
    api("read")
      .then(set)
      .catch(() => {})
      .finally(() => load(false));
    navigator.serviceWorker?.register("/sw.js");
  }, []);
  function go(i: number) {
    plan("");
    route(i);
    select(0);
    edit(0);
    find("");
    chooseOwner("");
    err("");
    window.scrollTo(0, 0);
  }
  async function act(action: string, data: Record<string, unknown> = {}) {
    wait(true);
    err("");
    try {
      const r = await api(action, { id: selected || wizard, ...data });
      if (action === "logout") {
        set(undefined);
        go(0);
      } else {
        set(action === "login" ? await api("read") : r);
        if (action !== "login") {
          notify(
            action === "send"
              ? "Envoi simulé enregistré"
              : "Modifications enregistrées",
          );
          setTimeout(() => notify(""), 3500);
        }
      }
      return true;
    } catch (e) {
      err((e as Error).message);
      return false;
    } finally {
      wait(false);
    }
  }
  if (loading)
    return <div className="login text-white">Chargement de votre espace…</div>;
  if (!desk)
    return (
      <div className="login">
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            act("login", Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          <Brand />
          <h1>Bienvenue</h1>
          <p className="muted">
            {demo
              ? "Espace partagé · Chaque participant peut choisir les trois rôles."
              : "Espace commercial"}
          </p>
          <label>
            Votre profil
            <select name="user">
              {agents.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            {demo ? "Code d’accès" : "Mot de passe"}
            <input required type="password" name="password" />
          </label>
          {error && <p className="error notice">{error}</p>}
          <B disabled={busy}>
            {demo ? "Ouvrir l’espace" : "Se connecter"} <ArrowRight />
          </B>
        </form>
      </div>
    );
  const { files, user } = desk,
    admin = user === "Bruno",
    mine = files.filter((f) => allowed(f, user)),
    today = mine.filter((f) => f.date === day()),
    follow = mine.filter(followUp),
    pending = mine.filter((f) => f.supplier === "Prix à confirmer"),
    f = files.find((f) => f.id === selected),
    w = files.find((f) => f.id === wizard);
  const visible = (
    tab === 0 ? today : tab === 3 ? follow : tab === 4 ? pending : files
  ).filter(
    (f) =>
      (!owner || f.owner === owner) &&
      [f.name, f.contact, f.phone, f.address]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  function menu(i: number) {
    const Icon = icons[i];
    return (
      <button
        key={i}
        className={tab === i && !w ? "active" : ""}
        onClick={() => go(i)}
      >
        <Icon />
        {tabs[i]}
      </button>
    );
  }
  function entry(f: FileData) {
    return (
      <button className="entry" key={f.id} onClick={() => select(f.id)}>
        <span className="avatar">{f.name.slice(0, 2).toUpperCase()}</span>
        <span>
          <strong>{f.name}</strong>
          <small>
            {tab === 3
              ? f.phone
              : tab === 4
                ? dimension((f.draft ?? f.quotes.at(-1)!.input).lines[0])
                    .product.vendor
                : f.address}{" "}
            · {f.owner}
          </small>
        </span>
        <span className="end">
          <span className="tag" data-state={f.status}>
            {f.status}
          </span>
          <small>{amount(f) ? money(amount(f)) : date(f.date)}</small>
        </span>
        <ChevronRight />
      </button>
    );
  }
  const stats: [string, number, number][] = [
    ["Visites du jour", today.length, 2],
    ["Relances", follow.length, 3],
    ["Prix à confirmer", pending.length, 4],
    ["Dossiers", mine.length, 1],
  ];
  const title = tabs[tab] || ["Nouveau contact", "Menu"][tab - 9];
  return (
    <>
      <aside>
        <Brand />
        {tabs.map((_, i) => (i < 6 || i === 8 || admin ? menu(i) : null))}
        <div className="mt-auto row">
          <span className="avatar">{user[0]}</span>
          <div>
            <b>{user}</b>
            <br />
            <small>{admin ? "Direction" : "Commercial"}</small>
          </div>
        </div>
        <button onClick={() => act("logout")}>
          <LogOut /> Déconnexion
        </button>
      </aside>
      <main>
        <header>
          <span className="desktop muted">
            Espace commercial　 /　 <b>{w ? "Nouveau devis" : title}</b>
          </span>
          <b className="mobile">Ateliers Michel</b>
          <span className="tag">{user}</span>
          <button aria-label="Menu" className="mobile" onClick={() => go(10)}>
            <Menu />
          </button>
        </header>
        {(error || msg) && (
          <button
            className={"toast notice " + (error ? "error" : "ok")}
            onClick={() => {
              err("");
              notify("");
            }}
          >
            {error || msg}
            <X />
          </button>
        )}
        <div className="wrap stack">
          {w ? (
            <Wizard
              key={w.id}
              f={w}
              desk={desk}
              busy={busy}
              act={act}
              close={() => {
                api("read")
                  .then(set)
                  .catch(() => err("Actualisation impossible"));
                go(1);
                select(w.id);
              }}
            />
          ) : (
            <>
              <div className="spread">
                <div>
                  <p className="eyebrow">
                    {new Date().toLocaleDateString("fr-FR", {
                      timeZone: "Europe/Paris",
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                  </p>
                  <h1>{tab === 0 ? "Bonjour, " + user : title}</h1>
                </div>
                {tab < 3 && (
                  <B onClick={() => go(9)}>
                    <Plus />
                    {tab === 2 ? "Planifier une visite" : "Nouveau contact"}
                  </B>
                )}
              </div>
              {tab === 0 && (
                <div className="stats">
                  {stats.map(([label, n, i]) => {
                    const Icon = icons[i];
                    return (
                      <button
                        className="panel spread text-left"
                        key={i}
                        onClick={() => go(i)}
                      >
                        <span>
                          <span className="muted">{label}</span>
                          <span className="block metric">{n}</span>
                        </span>
                        <span className="symbol">
                          <Icon />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              {tab === 0 &&
                mine
                  .filter(
                    (file) =>
                      file.supplier === "Révisé" ||
                      (file.supplier === "Prix à confirmer" &&
                        file.status === "Signé"),
                  )
                  .map((file) => (
                    <button
                      key={file.id}
                      className="notice warn"
                      onClick={() => select(file.id)}
                    >
                      {file.name} ·{" "}
                      {file.supplier === "Révisé"
                        ? "Contrôler le devis v" + (file.quotes.length + 1)
                        : "Commande bloquée · prix à confirmer"}
                    </button>
                  ))}
              {[0, 1, 3, 4].includes(tab) && (
                <div className={tab === 0 ? "split" : ""}>
                  <section className="panel stack">
                    <div className="spread">
                      <h2>
                        {tab === 0 ? "Visites du jour" : title} ·{" "}
                        {visible.length}
                      </h2>
                      {tab === 0 ? (
                        <button onClick={() => go(2)}>
                          Agenda <ArrowRight />
                        </button>
                      ) : tab === 1 ? (
                        <button onClick={() => toggle(!board)}>
                          {board ? "Liste" : "Kanban"}
                        </button>
                      ) : null}
                    </div>
                    {admin && tab !== 0 && (
                      <select
                        aria-label="Responsable du dossier"
                        value={owner}
                        onChange={(e) => chooseOwner(e.target.value)}
                      >
                        <option value="">Tous les responsables</option>
                        {agents.map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </select>
                    )}
                    {tab !== 0 && (
                      <input
                        placeholder="Rechercher un dossier"
                        value={search}
                        onChange={(e) => find(e.target.value)}
                      />
                    )}
                    {!visible.length && (
                      <button onClick={() => go(1)}>
                        Aucun résultat · Voir les dossiers
                      </button>
                    )}
                    {tab === 1 && board ? (
                      <div className="cols">
                        {[...new Set(visible.map((f) => f.status))].map((s) => {
                          const group = visible.filter((f) => f.status === s);
                          return (
                            <div className="panel" key={s}>
                              <b>
                                {s} ·{" "}
                                {money(
                                  group.reduce((a, f) => a + amount(f), 0),
                                )}
                              </b>
                              {group.map(entry)}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div>{visible.map(entry)}</div>
                    )}
                  </section>
                  {tab === 0 && (
                    <section className="stack">
                      <div className="panel hero stack">
                        <small>PROCHAINE ACTION</small>
                        <h2>{today[0]?.name || "Préparer une visite"}</h2>
                        <small>
                          {today[0]?.address || "Votre journée est libre"}
                        </small>
                        <button
                          onClick={() =>
                            today[0] ? select(today[0].id) : go(9)
                          }
                        >
                          Ouvrir <ArrowRight />
                        </button>
                      </div>
                      <div className="panel stack">
                        <h2>À suivre</h2>
                        {[...pending, ...follow].map(entry)}
                        {!pending.length && !follow.length && (
                          <p>Tout est à jour.</p>
                        )}
                        {desk.alerts.slice(0, 4).map((a) => (
                          <small key={a}>{a}</small>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}
              {tab === 2 && (
                <Agenda
                  files={mine}
                  select={select}
                  create={(d) => {
                    go(9);
                    plan(d);
                  }}
                />
              )}
              {tab === 4 && (
                <Suppliers
                  desk={desk}
                  act={act}
                  files={visible}
                  select={select}
                />
              )}
              {tab === 5 && (
                <>
                  <input
                    placeholder="Référence, produit ou fournisseur"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                  <div className="cols">
                    {new SimulatedProDevis().searchProducts(search).map((p) => (
                      <article key={p.ref} className="panel stack">
                        <small>
                          {p.vendor} · {p.ref}
                        </small>
                        <Image
                          unoptimized
                          width={144}
                          height={110}
                          alt={p.name}
                          src={
                            "data:image/svg+xml;charset=utf-8," +
                            encodeURIComponent(drawing(p.name))
                          }
                        />
                        <b>{p.name}</b>
                        {p.w} × {p.h} mm · Uw {p.uw.toLocaleString("fr-FR")}
                        <h2>{money(p.price)} HT</h2>
                      </article>
                    ))}
                  </div>
                </>
              )}
              {tab === 6 && admin && <Analytics files={files} />}
              {tab === 7 && admin && <Admin desk={desk} act={act} />}
              {tab === 8 && <Team desk={desk} act={act} />}
              {tab === 9 && (
                <form
                  className="panel stack"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (
                      await act(
                        "create",
                        Object.fromEntries(new FormData(e.currentTarget)),
                      )
                    )
                      go(1);
                  }}
                >
                  <label>
                    Heure de visite
                    <input
                      type="time"
                      required
                      name="time"
                      defaultValue="09:00"
                    />
                  </label>
                  {Object.entries({
                    name: "Nom et prénom",
                    contact: "E-mail",
                    phone: "Téléphone",
                    address: "Adresse",
                    date: "Date de visite",
                  }).map(([k, t]) => (
                    <label key={k}>
                      {t} *
                      <input
                        name={k}
                        required
                        type={
                          k === "date"
                            ? "date"
                            : k === "contact"
                              ? "email"
                              : "text"
                        }
                        defaultValue={k === "date" ? visitDate || day() : ""}
                      />
                    </label>
                  ))}
                  <label>
                    Origine
                    <select name="origin">
                      <option>Recommandation</option>
                      <option>Site internet</option>
                      <option>Salon</option>
                      <option>Téléphone</option>
                    </select>
                  </label>
                  {admin && (
                    <label>
                      Commercial
                      <select name="owner">
                        <option>Anaïs</option>
                        <option>Nicolas</option>
                      </select>
                    </label>
                  )}
                  <B disabled={busy}>Créer et planifier la visite</B>
                </form>
              )}
              {tab === 10 && (
                <>
                  {tabs.map((_, i) =>
                    i < 6 || i === 8 || admin ? menu(i) : null,
                  )}
                  <button onClick={() => act("logout")}>Déconnexion</button>
                </>
              )}
            </>
          )}
        </div>
      </main>
      <nav>
        {menu(0)}
        {menu(1)}
        <B onClick={() => go(1)}>
          <ClipboardPen />
          Relevé
        </B>
        {menu(2)}
        <button onClick={() => go(10)}>
          <Menu />
          Menu
        </button>
      </nav>
      {f && (
        <Drawer
          key={f.id}
          params={desk.params}
          f={f}
          user={user}
          act={act}
          close={() => select(0)}
          start={() => {
            select(0);
            edit(f.id);
            window.scrollTo(0, 0);
          }}
        />
      )}
    </>
  );
}
function download(q: Quote, format: "json" | "csv") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([new SimulatedProDevis().exportQuote(q.input, format, q.result)]),
  );
  a.download = numberOf(q) + "." + format;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Drawer({
  params,
  f,
  user,
  act,
  close,
  start,
}: {
  f: FileData;
  user: string;
  act: Action;
  close: () => void;
  params: Params;
  start: () => void;
}) {
  const last = f.quotes.at(-1),
    can = allowed(f, user),
    pending =
      f.supplier === "Prix à confirmer" && !f.draft && last?.result.pending,
    request =
      f.supplier === "Prix à confirmer"
        ? pending
          ? (f.supplierResponses?.[last.version] ?? last.input)
          : f.draft
        : undefined;
  const [prices, record] = useState<Record<number, number>>({});
  const [joint, setJoint] = useState(true);
  const [call, show] = useState(false);
  return (
    <div className="backdrop" onClick={close}>
      <section className="drawer stack" onClick={(e) => e.stopPropagation()}>
        <div className="spread">
          <h1>{f.name}</h1>
          <button aria-label="Fermer" onClick={close}>
            <X />
          </button>
        </div>
        <div className="row">
          <span className="tag" data-state={f.status}>
            {f.status}
          </span>
          {f.supplier && <span className="tag warn">{f.supplier}</span>}
          <small>{f.owner}</small>
        </div>
        <div className="panel">
          <h2>Contact</h2>
          <small>{f.origin}</small>
          <a href={"tel:" + f.phone}>{f.phone}</a>
          <a href={"mailto:" + f.contact}>{f.contact}</a>
          <a
            target="_blank"
            rel="noreferrer"
            href={
              "https://www.openstreetmap.org/search?query=" +
              encodeURIComponent(f.address)
            }
          >
            {f.address}
          </a>
        </div>
        {!can ? (
          <p>Lecture seule · dossier de {f.owner}</p>
        ) : (
          <>
            {!pending && !["Signé", "Refusé"].includes(f.status) && (
              <B onClick={start}>
                <ClipboardPen />
                {f.draft
                  ? "Reprendre le devis"
                  : last
                    ? "Créer une version"
                    : "Ouvrir le relevé"}
              </B>
            )}
            <details>
              <summary>Planifier ou modifier un rendez-vous</summary>
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  act(
                    "appointment",
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
                }}
              >
                <select aria-label="Rendez-vous" name="kind">
                  <option>Visite</option>
                  <option>Pose</option>
                  <option>Rappel</option>
                </select>
                <input name="date" type="date" required defaultValue={f.date} />
                <input
                  name="time"
                  type="time"
                  required
                  defaultValue={f.time ?? "09:00"}
                />
                <button>Enregistrer le rendez-vous</button>
              </form>
            </details>
            <a href={"tel:" + f.phone}>
              {f.phone} · {f.calls ?? 0} appel(s)
            </a>
            <B
              variant="outline"
              onClick={() => {
                setJoint(true);
                show(!call);
              }}
            >
              <Phone />
              Noter un appel
            </B>
            {call && (
              <form
                className="panel stack"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (
                    await act("call", {
                      ...Object.fromEntries(new FormData(e.currentTarget)),
                      text: Array.from(
                        new FormData(e.currentTarget).values(),
                      ).join(" · "),
                    })
                  )
                    show(false);
                }}
              >
                <h2>Appel · {f.name}</h2>
                <select
                  name="result"
                  onChange={(e) => setJoint(e.target.value === "Joint")}
                >
                  <option>Joint</option>
                  <option>Pas joint</option>
                  <option>Messagerie</option>
                </select>
                {joint && (
                  <select name="issue">
                    <option>Intéressé</option>
                    <option>Réfléchit</option>
                    <option>Veut une modification</option>
                    <option>Refuse</option>
                  </select>
                )}
                <textarea
                  name="note"
                  placeholder="Note ou motif"
                  required
                  maxLength={120}
                />
                <label>
                  Rappel
                  <input name="date" type="date" />
                </label>
                <B>Enregistrer</B>
              </form>
            )}
            {request && (
              <form
                className="panel stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  act(pending ? "confirm" : "confirmDraft", {
                    version: f.quotes.length,
                    snapshot: JSON.stringify(request.lines),
                    prices: request.lines.map(
                      (_, i) =>
                        Math.round(Number(fd.get("p" + i)) * 100) || null,
                    ),
                  });
                }}
              >
                <h2>Prix fournisseur</h2>
                <small>
                  Saisissez les prix unitaires HT reçus. Laissez les autres
                  lignes vides.
                </small>
                {request.lines.map((l, i) => {
                  const d = dimension(l, pending ? last.params : params);
                  return l.confirmed ? (
                    <p key={i} className="ok">
                      {d.product.vendor} · {l.ref} · {money(l.confirmed)} HT
                      confirmé
                    </p>
                  ) : d.custom ? (
                    <label key={i}>
                      {d.product.vendor} · {l.ref} · {money(d.unit)} HT
                      <a
                        href={
                          "mailto:contact@" +
                          d.product.vendor
                            .toLowerCase()
                            .replace(/[^a-z]/g, "") +
                          ".example.invalid"
                        }
                      >
                        Relancer
                      </a>
                      {prices[i] > 0 && (
                        <span className={prices[i] > d.unit ? "warn" : "ok"}>
                          Écart {money(prices[i] - d.unit)}
                        </span>
                      )}
                      <input
                        type="number"
                        step=".01"
                        min=".01"
                        name={"p" + i}
                        onChange={(e) =>
                          record({
                            ...prices,
                            [i]: Math.round(+e.target.value * 100),
                          })
                        }
                        placeholder="Prix confirmé HT"
                      />
                    </label>
                  ) : null;
                })}
                <B>Confirmer les prix</B>
              </form>
            )}
            {["Envoyé", "Relancé"].includes(f.status) && (
              <div className="row">
                {["Signé", "Refusé"].map((status) => (
                  <B
                    variant="outline"
                    key={status}
                    onClick={() => {
                      if (confirm("Passer au statut " + status + " ?"))
                        act("close", {
                          status,
                          reason:
                            status === "Refusé"
                              ? prompt("Motif du refus")
                              : undefined,
                        });
                    }}
                  >
                    {status}
                  </B>
                ))}
              </div>
            )}
            {f.status === "Signé" &&
              (pending ? (
                <p className="error notice">
                  Commande bloquée · prix à confirmer
                </p>
              ) : (
                last && (
                  <B onClick={() => download(last, "json")}>
                    Préparer la commande JSON
                  </B>
                )
              ))}
            {(user === "Bruno" || user === f.owner) && (
              <form
                className="panel stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = Object.fromEntries(
                    new FormData(e.currentTarget),
                  );
                  act(data.until ? "delegate" : "transfer", data);
                }}
              >
                <h3>
                  {user === "Bruno"
                    ? "Transférer ou déléguer"
                    : "Déléguer pendant une absence"}
                </h3>
                <label>
                  Début de délégation
                  <input name="since" type="date" defaultValue={day()} />
                </label>
                <select name="agent">
                  <option>Anaïs</option>
                  <option>Nicolas</option>
                </select>
                <label>
                  Fin de délégation{" "}
                  {user === "Bruno" ? "· vide pour transférer" : ""}
                  <input required={user !== "Bruno"} name="until" type="date" />
                </label>
                <B>Appliquer</B>
              </form>
            )}
          </>
        )}
        {[...f.quotes].reverse().map((q) => (
          <section className="panel stack" key={q.version}>
            <b>{numberOf(q)}</b>
            <h2>{money(q.result.total)} TTC</h2>
            <small>
              {money(q.result.ht)} HT · {q.by}
            </small>
            <div className="row">
              <a
                href={"/api/pdf?id=" + f.id + "&v=" + q.version}
                target="_blank"
              >
                Voir le devis PDF
              </a>
              <a
                download={numberOf(q) + ".pdf"}
                href={"/api/pdf?id=" + f.id + "&v=" + q.version}
              >
                Télécharger le PDF
              </a>
              <button onClick={() => download(q, "json")}>JSON</button>
              <button onClick={() => download(q, "csv")}>CSV</button>
            </div>
          </section>
        ))}
        <section className="panel stack">
          <h2>Historique</h2>
          {f.log.map((l, i) => (
            <div className="row" key={i}>
              <Check />
              {l}
            </div>
          ))}
          <small>Visite · {date(f.date)}</small>
        </section>
      </section>
    </div>
  );
}
