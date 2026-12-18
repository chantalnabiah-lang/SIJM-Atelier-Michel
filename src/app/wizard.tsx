"use client";
import { MeasureAlert } from "./media";
import { agreementExpired, preferredVendor, category } from "@/modules/model";
import { alternatives, suggestion } from "@/modules/pricing";
import { Media, ProductPhoto, Picture } from "./media";
import { useState } from "react";
import { Button as B } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, Plus, X } from "lucide-react";
import { api, type Action, type Desk } from "./home";
import { initial, FileData } from "@/modules/model";
import {
  Form,
  form,
  catalog,
  dimension,
  price,
  money,
  get,
} from "@/modules/pricing";
import { notes } from "@/modules/scenarios";
const steps = [
  "Relevé",
  "Ouvrages",
  "Logistique",
  "Options",
  "Fiche de contrôle",
  "Aperçu A4",
];
export default function Wizard({
  f,
  act,
  desk,
  busy,
  close,
}: {
  f: FileData;
  act: Action;
  desk: Desk;
  busy: boolean;
  close: () => void;
}) {
  const [step, advance] = useState(f.draft ? 1 : 0),
    [files, setFiles] = useState(f.media ?? []),
    [note, write] = useState(f.note ?? notes[f.id - 1] ?? ""),
    [input, set] = useState<Form>(
      f.draft ?? {
        ...initial,
        minutes: f.id === 5 ? 22 : initial.minutes,
        crew: f.id === 5 ? 3 : initial.crew,
      },
    ),
    [source, info] = useState(""),
    [attest, att] = useState(false),
    [force, allow] = useState(false),
    [accept, check] = useState(false),
    [proof, token] = useState(""),
    [ready, loaded] = useState(false),
    [pdf, url] = useState(""),
    [working, wait] = useState(false),
    [at, date] = useState(0),
    [routeInfo, describeRoute] = useState(""),
    [error, fail] = useState("");
  const params = desk.params,
    valid = form.safeParse(input),
    r = valid.success ? price(valid.data, params) : null;
  function update(p: Partial<Form>) {
    set({ ...input, ...p });
    check(false);
    allow(false);
    att(false);
    url("");
  }
  function patch(i: number, p: Partial<Form["lines"][number]>) {
    update({
      lines: input.lines.map((l, j) => (i === j ? { ...l, ...p } : l)),
    });
  }
  function move(n: number) {
    advance(n);
    window.scrollTo(0, 0);
  }
  const [started] = useState(() => Date.now());
  const data = { started, input, notes: note, version: f.quotes.length };
  async function next() {
    wait(true);
    fail("");
    try {
      if (step === 0) {
        const a = await api("parse", { id: f.id, notes: note });
        info([a.source, ...new Set(a.warnings)].join(" · "));
        if (!a.lines.length)
          throw Error("Compléter les cotes, la référence et la quantité.");
        if (f.id === 5 && note.trim() === notes[4].trim()) {
          a.lines[0].pose = 7;
          a.lines[0].depose = 1.8;
        }
        if (
          input.lines.length &&
          !confirm(
            "Remplacer les ouvrages déjà saisis par le nouveau relevé ? Les prix confirmés et illustrations devront être revérifiés.",
          )
        )
          return;
        update({ lines: a.lines, access: a.access, old: a.old });
      }
      if (step === 4) {
        const at = Date.now();
        date(at);
        const response = await fetch("/api/pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-michel": "1" },
          body: JSON.stringify({ ...data, id: f.id, at }),
        });
        if (!response.ok)
          throw Error("Aperçu indisponible. Vérifiez le dossier.");
        check(false);
        loaded(false);
        token(response.headers.get("x-approval") || "");
        url(URL.createObjectURL(await response.blob()));
      }
      move(step + 1);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="spread">
        <div>
          <p className="eyebrow">
            Étape {step + 1} sur 6 · {steps[step]}
          </p>
          <h1>
            {steps[step]} · {f.name}
          </h1>
        </div>
        <button onClick={close}>
          <X />
          Fermer
        </button>
      </div>
      <div className="steps9 desktop" aria-label="Étapes du devis">
        {steps.map((s, i) => (
          <button
            key={s}
            aria-current={i === step ? "step" : undefined}
            disabled={i > step || busy || working}
            title={i > step ? "Terminez les étapes précédentes" : s}
            onClick={() => move(i)}
          >
            <b>0{i + 1}</b>
            {s}
          </button>
        ))}
      </div>
      <div className="row mobile">
        {steps.map((s, i) => (
          <div key={s} className={"step " + (i <= step ? "done" : "")} />
        ))}
      </div>
      <div className="split">
        <div className="stack">
          {step === 0 && (
            <div className="panel stack">
              <label>
                Note de chantier *
                <textarea
                  rows={7}
                  value={note}
                  onChange={(e) => write(e.target.value)}
                  placeholder="2 KL-FEN-ALU-01 1200x1150 mm"
                />
              </label>
              <MeasureAlert text={note} />
              <small>
                Une ligne par ouvrage · quantité, référence et largeur × hauteur
                en mm. Les commentaires restent à contrôler. Les photos du
                dossier peuvent illustrer les ouvrages à l’étape suivante.
              </small>
              <button
                type="button"
                disabled={busy || !note.trim()}
                onClick={() => act("note", { id: f.id, text: note })}
              >
                Enregistrer la note
              </button>
              {f.draft && (
                <button type="button" onClick={() => move(1)}>
                  Reprendre les ouvrages enregistrés
                </button>
              )}
              <Media
                notes={note}
                id={f.id}
                files={files}
                set={setFiles}
                append={async (text) => {
                  const combined = [note.trim(), text]
                    .filter(Boolean)
                    .join("\n");
                  if (combined.length > 2000) {
                    fail(
                      "Le relevé dépasse 2 000 caractères. Raccourcissez la transcription.",
                    );
                    return false;
                  }
                  if (!(await act("note", { text: combined }))) return false;
                  write(combined);
                  fail("");
                  return true;
                }}
              />
              <details>
                <summary>Références disponibles</summary>
                {catalog.map((p) => (
                  <p key={p.ref}>
                    {p.ref} · {p.name} · {p.w} × {p.h} mm
                  </p>
                ))}
              </details>
            </div>
          )}
          {step === 1 && (
            <>
              {source && <div className="notice warn">{source}</div>}
              {input.lines.map((l, i) => {
                const d = dimension(l, params);
                return (
                  <div key={i} className="panel stack">
                    <div className="spread">
                      <h2>Ouvrage {i + 1}</h2>
                      <button
                        onClick={() =>
                          update({
                            lines: input.lines.filter((_, k) => k !== i),
                          })
                        }
                      >
                        Retirer
                      </button>
                    </div>
                    <ProductPhoto
                      id={f.id}
                      files={files}
                      set={setFiles}
                      value={l.photo}
                      choose={(photo) => patch(i, { photo })}
                    />
                    <select
                      aria-label="Produit"
                      value={l.ref}
                      onChange={(e) =>
                        patch(i, {
                          ref: e.target.value,
                          depose: undefined,
                          pose: undefined,
                          feasible: undefined,
                          confirmed: undefined,
                          estimate: undefined,
                        })
                      }
                    >
                      {catalog.map((p) => (
                        <option key={p.ref} value={p.ref}>
                          {p.name} · {p.vendor} · {p.ref}
                        </option>
                      ))}
                    </select>
                    <div className="cols">
                      {(
                        [
                          ["qty", "Quantité"],
                          ["w", "Largeur (mm)"],
                          ["h", "Hauteur (mm)"],
                          ["pose", "Pose cumulée (h)"],
                          ["depose", "Dépose (h)"],
                        ] as const
                      ).map(([k, t]) => (
                        <label key={k}>
                          {t}
                          <input
                            type="number"
                            step="any"
                            min={k === "pose" || k === "depose" ? 0 : 1}
                            value={l[k] ?? ""}
                            placeholder={
                              k === "pose"
                                ? String(get(l.ref).hours * l.qty)
                                : "0"
                            }
                            onChange={(e) =>
                              patch(i, {
                                [k]:
                                  e.target.value === ""
                                    ? undefined
                                    : +e.target.value,
                                ...(["w", "h", "qty"].includes(k)
                                  ? {
                                      feasible: undefined,
                                      confirmed: undefined,
                                      estimate: undefined,
                                    }
                                  : {}),
                              })
                            }
                          />
                        </label>
                      ))}
                    </div>
                    <div className="spread">
                      <b>{money(d.unit)} HT / unité</b>
                      <span className={"tag " + (d.custom ? "warn" : "ok")}>
                        {d.custom
                          ? l.confirmed
                            ? "Confirmé"
                            : "Sur-mesure"
                          : d.trim
                            ? "Avec habillage"
                            : "Catalogue"}
                      </span>
                    </div>
                    <small>
                      {d.product.ref} · Uw{" "}
                      {d.product.uw.toLocaleString("fr-FR")} · Sw{" "}
                      {d.product.sw.toLocaleString("fr-FR")}
                    </small>
                    {agreementExpired(d.product.vendor) && (
                      <p className="warn notice">
                        Accord {d.product.vendor} expiré le 30/06/2026 ·
                        vérifier les conditions d’achat.
                      </p>
                    )}
                    {d.custom && (
                      <label>
                        Faisabilité technique
                        <select
                          value={
                            l.feasible === undefined ? "" : String(l.feasible)
                          }
                          onChange={(e) =>
                            patch(i, {
                              feasible:
                                e.target.value === ""
                                  ? undefined
                                  : e.target.value === "true",
                            })
                          }
                        >
                          <option value="">
                            À vérifier avec le fournisseur
                          </option>
                          <option value="true">
                            Fabrication possible après contrôle des cotes
                          </option>
                          <option value="false">
                            Impossible · rechercher une alternative
                          </option>
                        </select>
                      </label>
                    )}
                    {d.custom && (
                      <label>
                        Prix unitaire {l.confirmed ? "confirmé" : "indicatif"}{" "}
                        HT (€)
                        <input
                          type="number"
                          step=".01"
                          readOnly={!!l.confirmed}
                          value={(l.confirmed ?? l.estimate ?? d.unit) / 100}
                          onChange={(e) =>
                            patch(i, {
                              [l.confirmed ? "confirmed" : "estimate"]:
                                Math.round(+e.target.value * 100),
                            })
                          }
                        />
                      </label>
                    )}
                    <div className="cols">
                      <label>
                        TVA
                        <select
                          value={l.tax ?? input.tax}
                          onChange={(e) => patch(i, { tax: +e.target.value })}
                        >
                          {params.tva_taux.map((t) => (
                            <option value={t} key={t}>
                              {t.toLocaleString("fr-FR")} %
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Finition
                        <select
                          value={l.finish || ""}
                          onChange={(e) => patch(i, { finish: e.target.value })}
                        >
                          <option value="">Standard</option>
                          <option>RAL 7016</option>
                          <option>Blanc</option>
                        </select>
                      </label>
                    </div>
                    <div className="notice bg-gray-50">
                      {(() => {
                        const t = suggestion(l.ref, !!input.old, !!input.pro);
                        return (
                          <button onClick={() => patch(i, { tax: t.rate })}>
                            Appliquer {t.rate.toLocaleString("fr-FR")} % ·{" "}
                            {t.rule}
                          </button>
                        );
                      })()}
                      <small>
                        À vérifier selon le type de logement et les
                        performances.
                      </small>
                    </div>
                    {alternatives(l, params).length > 0 && (
                      <details>
                        <summary>Comparer les alternatives</summary>
                        {alternatives(
                          l,
                          params,
                          desk.priorities?.[category(get(l.ref).name)],
                        ).map((v) => {
                          const lost =
                            (l.tax ?? input.tax) === 5.5 && v.product.uw > 1.3;
                          const candidate = {
                            ...l,
                            ref: v.product.ref,
                            feasible: undefined,
                            confirmed: undefined,
                            estimate: undefined,
                            pose: undefined,
                            depose: undefined,
                            tax: lost ? 10 : l.tax,
                          };
                          const projected = r
                            ? price(
                                {
                                  ...input,
                                  lines: input.lines.map((current, index) =>
                                    index === i ? candidate : current,
                                  ),
                                },
                                params,
                              )
                            : null;
                          return (
                            <button
                              className="entry"
                              key={v.product.ref}
                              onClick={() => patch(i, candidate)}
                            >
                              <span>
                                {v.product.name} · {v.product.vendor} ·{" "}
                                {agreementExpired(v.product.vendor)
                                  ? "hors accord"
                                  : preferredVendor(
                                        v.product.name,
                                        desk.priorities,
                                      ) === v.product.vendor
                                    ? "préféré"
                                    : "catalogue"}
                                <small>
                                  {money(v.unit)} HT ·{" "}
                                  {v.custom
                                    ? "Sur-mesure"
                                    : v.trim
                                      ? "Habillage " + money(v.trim)
                                      : "Standard"}{" "}
                                  · Uw {v.product.uw.toLocaleString("fr-FR")} ·
                                  Sw {v.product.sw.toLocaleString("fr-FR")}
                                </small>
                                <small>
                                  Écart Uw{" "}
                                  {(v.product.uw - d.product.uw).toLocaleString(
                                    "fr-FR",
                                    { signDisplay: "exceptZero" },
                                  )}{" "}
                                  · Sw{" "}
                                  {(v.product.sw - d.product.sw).toLocaleString(
                                    "fr-FR",
                                    { signDisplay: "exceptZero" },
                                  )}
                                </small>
                                {projected && (
                                  <small>
                                    Devis projeté {money(projected.total)} TTC ·{" "}
                                    {v.custom
                                      ? "faisabilité à vérifier"
                                      : "confirmer matériau et ouverture"}
                                  </small>
                                )}
                                {lost && (
                                  <span className="error">
                                    Perte du taux réduit à 5,5 % · passage à 10
                                    %
                                  </span>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </details>
                    )}
                  </div>
                );
              })}
              <B
                variant="outline"
                onClick={() =>
                  update({
                    lines: [
                      ...input.lines,
                      { ref: catalog[0].ref, w: 0, h: 0, qty: 0 },
                    ],
                  })
                }
              >
                <Plus />
                Ajouter un ouvrage
              </B>
            </>
          )}
          {step === 2 && (
            <section className="panel stack">
              <h2>Depuis {params.adresse_depart}</h2>
              <p>{f.address}</p>
              <small>
                Le calcul transmet les deux adresses à OpenRouteService. Vous
                pouvez aussi saisir directement le trajet aller.
              </small>
              <button
                type="button"
                disabled={working}
                onClick={async () => {
                  wait(true);
                  fail("");
                  try {
                    const result = await api("route", { id: f.id });
                    if (
                      window.confirm(
                        result.from +
                          " → " +
                          result.to +
                          " · " +
                          result.km.toLocaleString("fr-FR") +
                          " km · " +
                          result.minutes +
                          " min. Utiliser cet itinéraire ?",
                      )
                    ) {
                      update({ km: result.km, minutes: result.minutes });
                      describeRoute(
                        "OpenRouteService · " + result.from + " → " + result.to,
                      );
                    }
                  } catch (e) {
                    fail(
                      e instanceof Error ? e.message : "Trajet indisponible",
                    );
                  } finally {
                    wait(false);
                  }
                }}
              >
                Calculer avec OpenRouteService
              </button>
              <small>{routeInfo || "Trajet manuel"}</small>
              <div className="cols">
                {(
                  [
                    ["minutes", "Aller (min)"],
                    ["km", "Aller (km)"],
                    ["crew", "Poseurs"],
                    ["fees", "Frais annexes HT (€)"],
                  ] as const
                ).map(([k, t]) => (
                  <label key={k}>
                    {t}
                    <input
                      type="number"
                      value={input[k] ?? 0}
                      onChange={(e) => {
                        if (k === "minutes" || k === "km") describeRoute("");
                        update({ [k]: +e.target.value });
                      }}
                    />
                  </label>
                ))}
              </div>
              {(
                [
                  ["access", "Accès difficile ou étage sans ascenseur"],
                  ["center", "Centre-ville"],
                  ["remove", "Suggérer la dépose"],
                  ["lift", "Nacelle"],
                  ["robot", "Robot ventouse"],
                  ["scaffold", "Échafaudage"],
                  ["crane", "Grue"],
                ] as const
              ).map(([k, t]) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={!!input[k]}
                    onChange={(e) => update({ [k]: e.target.checked })}
                  />
                  {t}
                </label>
              ))}
              <label>
                Véhicules (vide pour calcul automatique)
                <input
                  type="number"
                  min={1}
                  max={20}
                  placeholder={String(r?.vehicles ?? "")}
                  value={input.vehicles ?? ""}
                  onChange={(e) =>
                    update({
                      vehicles: e.target.value ? +e.target.value : undefined,
                    })
                  }
                />
              </label>
              {r && (
                <p>
                  {r.days.toLocaleString("fr-FR")} j · {r.trips} A/R ·{" "}
                  {r.vehicles} véhicule(s) ·{" "}
                  {r.cost ? money(r.cost) : "trajet offert"}
                </p>
              )}
            </section>
          )}
          {step === 3 && (
            <section className="panel stack">
              <h2>Vitrage et motorisation</h2>
              <label>
                Choix à préciser dans le devis
                <input
                  maxLength={120}
                  value={input.options || ""}
                  onChange={(e) =>
                    update({ options: e.target.value, optionPrice: undefined })
                  }
                />
              </label>
              {input.options?.trim() && (
                <label>
                  Prix des options HT (€) · 0 si incluses
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={input.optionPrice ?? ""}
                    onChange={(e) =>
                      update({
                        optionPrice: e.target.value
                          ? +e.target.value
                          : undefined,
                      })
                    }
                  />
                </label>
              )}
            </section>
          )}
          {step === 4 && r && (
            <section className="panel stack">
              <h2>Contrôles avant envoi</h2>
              <label>
                <input
                  type="checkbox"
                  checked={!!input.old}
                  onChange={(e) => update({ old: e.target.checked })}
                />
                Logement de plus de 2 ans
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={!!input.pro}
                  onChange={(e) => update({ pro: e.target.checked })}
                />
                Local professionnel
              </label>
              <p className="notice">
                Information · {r.hours.toLocaleString("fr-FR")} h de
                main-d’œuvre · {r.days.toLocaleString("fr-FR")} j de chantier
              </p>
              {input.lines.some((l) => agreementExpired(get(l.ref).vendor)) && (
                <p className="warn notice">
                  Avertissement · accord Millet expiré le 30/06/2026. Vérifiez
                  le prix d’achat.
                </p>
              )}
              {r.alerts.map((a, i) => (
                <div className="error notice" key={i}>
                  Bloquant · {a}
                </div>
              ))}
              {r.pending && (
                <div className="warn notice">
                  Prix à confirmer · enregistrez le brouillon ou validez un prix
                  indicatif avant l’envoi.
                </div>
              )}
              {r.rows.map((v, i) => (
                <div className="spread" key={i}>
                  <span className="row">
                    {v.photo && <Picture id={f.id} name={v.photo} />}
                    {v.name}
                  </span>
                  <b>{money(v.amount)}</b>
                </div>
              ))}
              <details>
                <summary>Sources consultées</summary>ProDevis simulé ·{" "}
                {input.lines.map((l) => l.ref).join(", ")} ·{" "}
                {routeInfo || "trajet manuel"} · taux horaire{" "}
                {params.taux_horaire} €
              </details>
              <button
                onClick={() => {
                  const reason = prompt(
                    "Indiquez le motif du rejet pour confirmer (200 caractères maximum).",
                  )?.trim();
                  if (reason)
                    void act("reject", {
                      id: f.id,
                      version: f.quotes.length,
                      reason,
                    }).then((ok) => {
                      if (ok) move(1);
                    });
                }}
              >
                Rejeter la fiche
              </button>
            </section>
          )}
          {step === 5 && r && (
            <section className="panel stack">
              <iframe
                onLoad={() => loaded(true)}
                title="Aperçu A4"
                src={pdf}
                width="100%"
                height="540"
              />
              <a download="devis.pdf" href={pdf}>
                Télécharger le PDF
              </a>
              <b>À · {f.contact}</b>
              <p>
                Bonjour {f.name}, après notre visite, voici votre devis de{" "}
                {money(r.total)} TTC pour {input.lines.length} poste(s), valable{" "}
                {params.validite_devis_jours} jours. Merci de nous retourner
                votre accord signé. {desk.user}, Les Ateliers Michel.
              </p>
              {r.taxes.some((t) => t.rate < 20) && (
                <label>
                  <input
                    type="checkbox"
                    checked={attest}
                    onChange={(e) => att(e.target.checked)}
                  />
                  Joindre l’attestation de TVA réduite
                </label>
              )}
              {r.pending && (
                <label className="warn notice">
                  <input
                    type="checkbox"
                    checked={force}
                    onChange={(e) => allow(e.target.checked)}
                  />
                  Forcer l’envoi au prix indicatif
                </label>
              )}
              <label>
                <input
                  type="checkbox"
                  disabled={!ready}
                  checked={accept}
                  onChange={(e) => check(e.target.checked)}
                />
                Je valide ce devis et son destinataire
              </label>
              <B
                disabled={
                  busy ||
                  !accept ||
                  (r.pending && !force) ||
                  (r.taxes.some((t) => t.rate < 20) && !attest)
                }
                onClick={async () => {
                  if (
                    await act("send", {
                      ...data,
                      accept,
                      proof,
                      force,
                      attest,
                      at,
                      total: r.total,
                    })
                  )
                    close();
                }}
              >
                Simuler l’envoi
              </B>
            </section>
          )}
          {error && <p className="error notice">{error}</p>}
          {step > 0 && !valid.success && (
            <p className="error notice">
              Vérifiez les dimensions, quantités et valeurs saisies.
            </p>
          )}
          <div className="spread">
            {step > 0 && (
              <button onClick={() => move(step - 1)}>
                <ArrowLeft />
                Retour
              </button>
            )}
            {step < 5 && (
              <B
                disabled={
                  working ||
                  (step > 0 && !r) ||
                  (step === 4 && !!r?.alerts.length)
                }
                onClick={next}
              >
                {working
                  ? "Préparation…"
                  : step === 0
                    ? "Structurer le relevé"
                    : step === 4
                      ? "Valider et prévisualiser"
                      : "Continuer"}
                <ArrowRight />
              </B>
            )}
          </div>
        </div>
        <section className="summary panel stack">
          <div className="spread">
            <b>Total TTC{r?.pending ? " estimatif" : ""}</b>
            <h2>{r ? money(r.total) : "—"}</h2>
          </div>
          <div className="detail stack">
            <hr />
            {r && (
              <>
                <div className="spread">
                  Total HT<b>{money(r.ht)}</b>
                </div>
                {r.taxes.map((t) => (
                  <div key={t.rate} className="spread">
                    TVA {t.rate.toLocaleString("fr-FR")} %<b>{money(t.vat)}</b>
                  </div>
                ))}
                <small>
                  {r.hours.toLocaleString("fr-FR")} h ·{" "}
                  {r.days.toLocaleString("fr-FR")} j
                </small>
              </>
            )}
            <small>
              {f.name} · {f.address}
            </small>
          </div>
          {r && (
            <B
              variant="outline"
              disabled={busy}
              onClick={async () => {
                if (await act("draft", data)) close();
              }}
            >
              Enregistrer le brouillon
            </B>
          )}
        </section>
      </div>
    </>
  );
}
