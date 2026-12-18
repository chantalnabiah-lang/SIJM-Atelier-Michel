import { uncertainRows } from "@/modules/measurements";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Mic, Square, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
export function MeasureAlert({ text }: { text: string }) {
  const rows = uncertainRows(text);
  if (!rows.length) return null;
  return (
    <p role="status" className="notice warn">
      Mesures à contrôler sur les lignes {rows.join(", ")}. Ces lignes restent
      en commentaire. Pour les chiffrer, précisez la quantité, la référence et
      les deux cotes avec leur unité.
    </p>
  );
}
type Props = { id: number; files: string[]; set: (files: string[]) => void };
const base = (id: number) => "/api/media?id=" + id;
async function upload(id: number, kind: string, file: Blob) {
  if (file.size > 4000000)
    throw Error("Fichier trop volumineux (4 Mo maximum).");
  const r = await fetch(base(id) + "&type=" + kind, {
    method: "POST",
    headers: { "x-michel": "1" },
    body: file,
  });
  if (!r.ok)
    throw Error(
      "Vérifiez le format du fichier et la limite de 20 pièces par dossier.",
    );
  return (await r.json()) as string[];
}
export function Picture({ id, name }: { id: number; name: string }) {
  return (
    <Image
      unoptimized
      src={base(id) + "&preview=1&key=" + name}
      alt="Illustration du produit"
      width={104}
      height={78}
      className="rounded-lg object-contain h-[78px]"
    />
  );
}
export function ProductPhoto({
  id,
  files,
  set,
  value,
  choose,
}: { value?: string; choose: (key?: string) => void } & Props) {
  const [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const photos = files.filter((n) => n.startsWith("photo-"));
  return (
    <section className="stack rounded-xl bg-gray-50 p-4">
      <div className="spread">
        <b>Illustration du produit</b>
        {value && <button onClick={() => choose()}>Retirer du devis</button>}
      </div>
      {value && <Picture id={id} name={value} />}
      <small>
        Seule la photo choisie apparaît sur cette ligne du PDF client.
      </small>
      {photos.length > 0 && (
        <div className="row">
          {photos.map((name, i) => (
            <button
              disabled={busy}
              key={name}
              aria-label={"Choisir la photo " + (i + 1)}
              aria-pressed={name === value}
              className={name === value ? "ring-2 ring-green-800" : ""}
              onClick={() => choose(name)}
            >
              <Picture id={id} name={name} />
            </button>
          ))}
        </div>
      )}
      <label>
        Importer une photo du produit
        <input
          type="file"
          accept="image/png,image/jpeg"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            fail("");
            wait(true);
            try {
              const names = await upload(id, "photo", file);
              set(names);
              choose(names.at(-1));
            } catch (e) {
              fail((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      {busy && "Préparation de la photo…"}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  );
}
export function Media({
  id,
  files,
  set,
  append,
  notes,
}: Props & { notes: string; append: (text: string) => Promise<boolean> }) {
  const [busy, wait] = useState(""),
    [error, fail] = useState(""),
    [text, write] = useState(""),
    [recording, record] = useState(false);
  const [reading, review] = useState<{
    key: string;
    lines: {
      ref: string | null;
      w: number | null;
      h: number | null;
      qty: number | null;
    }[];
  } | null>(null);
  async function inspect(key: string) {
    if (
      !confirm(
        "Envoyer cette image à Gemini pour lire les annotations ? Vérifiez que vous êtes autorisé à la transmettre et qu’elle ne contient ni visage, ni nom, ni adresse, ni autre information personnelle.",
      )
    )
      return;
    wait("Lecture des annotations…");
    fail("");
    review(null);
    try {
      const r = await fetch(base(id) + "&action=vision&key=" + key, {
        method: "POST",
        headers: { "x-michel": "1", "x-vision-consent": "1" },
      });
      if (!r.ok)
        throw Error(
          r.status === 503
            ? "Lecture Gemini non configurée. Saisissez les cotes dans la note."
            : r.status === 429
              ? "Quota atteint. Réessayez plus tard."
              : "Lecture impossible. Vérifiez le croquis manuellement.",
        );
      review({ key, lines: (await r.json()).lines });
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait("");
    }
  }
  const recorder = useRef<MediaRecorder | null>(null);
  useEffect(
    () => () => {
      const r = recorder.current;
      if (r) {
        r.onstop = null;
        r.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );
  const [source, showSource] = useState("");
  async function convert(key: string, remote = false) {
    if (
      remote &&
      !confirm(
        "Transmettre cet enregistrement à Groq pour transcription ? Utilisez uniquement un mémo sans données personnelles, avec l’accord de la personne enregistrée.",
      )
    )
      return;
    showSource("");
    wait("Transcription en français…");
    fail("");
    try {
      const path = base(id) + "&key=" + key;
      const r = await fetch(path + "&action=transcribe", {
        method: "POST",
        headers: { "x-michel": "1", "x-groq-consent": remote ? "1" : "0" },
      });
      if (r.status === 503) {
        wait(
          "Chargement de Whisper dans votre navigateur. Premier téléchargement d’environ 40 Mo…",
        );
        const { browserTranscript } = await import("./speech");
        write(await browserTranscript(path));
        showSource(
          remote
            ? "Groq indisponible · Whisper navigateur"
            : "Whisper navigateur",
        );
      } else {
        const data = await r.json();
        if (!r.ok) throw Error(data.error || "Transcription indisponible");
        write(data.text);
        showSource(
          data.source ||
            (remote ? "Groq indisponible · Whisper local" : "Whisper local"),
        );
      }
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait("");
    }
  }
  async function add(kind: string, list: Blob[]) {
    wait("Enregistrement…");
    fail("");
    try {
      for (const file of list) {
        const names = await upload(id, kind, file);
        set(names);
        if (kind === "memo") await convert(names.at(-1)!);
      }
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait("");
    }
  }
  async function start() {
    fail("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream, { audioBitsPerSecond: 64000 });
      recorder.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      const timer = setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 300000);
      r.onstop = () => {
        clearTimeout(timer);
        record(false);
        r.stream.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        add("memo", [new Blob(chunks, { type: r.mimeType })]);
      };
      r.start();
      record(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      fail(
        "Micro indisponible. Autorisez-le sur HTTPS ou importez un fichier audio.",
      );
    }
  }
  const locked = !!busy || recording;
  return (
    <section className="stack">
      <h2>Mémo vocal</h2>
      {source && text && <small>{source}</small>}
      <small>
        Français · 5 min et 4 Mo maximum. Transcription locale par défaut. Pour
        demander Groq, ouvrez les pièces jointes après avoir ajouté ou écarté le
        texte. Ne joignez aucune donnée personnelle.
      </small>
      <Button
        variant="outline"
        disabled={!!busy || !!text}
        onClick={() => (recording ? recorder.current?.stop() : start())}
      >
        {recording ? (
          <>
            <Square />
            Arrêter et transcrire
          </>
        ) : (
          <>
            <Mic />
            Enregistrer un mémo
          </>
        )}
      </Button>
      <label>
        Importer et transcrire un mémo
        <input
          type="file"
          disabled={locked || !!text}
          accept="audio/wav,audio/mpeg,audio/webm,audio/mp4,audio/ogg,.m4a"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) add("memo", [file]);
          }}
        />
      </label>
      {busy && <p role="status">{busy}</p>}
      {error && (
        <p className="error notice" role="alert">
          {error}
        </p>
      )}
      {text !== "" && (
        <div className="stack">
          <label>
            Transcription à relire
            <textarea
              rows={5}
              value={text}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <MeasureAlert text={text} />
          <small>
            Vérifiez les nombres, les cotes et les références. Les lignes
            chiffrées doivent être saisies au format indiqué dans le relevé.
          </small>
          <div className="row">
            <Button
              disabled={!text.trim() || locked}
              onClick={async () => {
                if (await append(text.trim())) write("");
              }}
            >
              Ajouter au relevé
            </Button>
            <button onClick={() => write("")}>Écarter le texte</button>
          </div>
        </div>
      )}
      <details>
        <summary>
          <Paperclip className="inline" /> Photos, croquis et mémos ·{" "}
          {files.length}/20
        </summary>
        {["photo", "croquis"].map((k) => (
          <label key={k}>
            {k === "photo" ? "Photos" : "Croquis"} · JPEG ou PNG
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png"
              disabled={locked}
              onChange={(e) => {
                const list = Array.from(e.target.files ?? []);
                e.target.value = "";
                add(k, list);
              }}
            />
          </label>
        ))}
        {files.map((key, i) => (
          <div className="stack" key={key}>
            {key.startsWith("memo-") ? (
              <audio
                controls
                preload="none"
                style={{ width: "100%" }}
                src={base(id) + "&listen=1&key=" + key}
              />
            ) : (
              <>
                <Picture id={id} name={key} />
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => inspect(key)}
                >
                  Lire les cotes avec Gemini
                </button>
                {reading?.key === key && (
                  <div className="notice stack" role="status">
                    <b>Annotations à contrôler</b>
                    {!reading.lines.length && (
                      <p>
                        Aucune cote lisible. Vérifiez le document et saisissez
                        les mesures dans la note.
                      </p>
                    )}
                    {reading.lines.map((l, n) => {
                      const matches = notes
                        .split("\n")
                        .filter(
                          (row) =>
                            l.ref &&
                            row.toUpperCase().split(/\s+/).includes(l.ref),
                        );
                      const line =
                        l.qty && l.ref && l.w && l.h
                          ? l.qty + " " + l.ref + " " + l.w + "x" + l.h + " mm"
                          : "";
                      const known = matches.some(
                        (row) =>
                          row
                            .toUpperCase()
                            .replaceAll("×", "X")
                            .replace(/\s/g, "") ===
                          line.toUpperCase().replace(/\s/g, ""),
                      );
                      return (
                        <div key={n}>
                          <p>
                            {l.ref ?? "Référence à vérifier"} · Qté{" "}
                            {l.qty ?? "—"} · {l.w ?? "—"} × {l.h ?? "—"} mm
                          </p>
                          {!line ? (
                            <small>
                              Lecture incomplète. À vérifier sur le document
                              original —{" "}
                              {[
                                !l.ref && "référence",
                                !l.qty && "quantité",
                                !l.w && "largeur",
                                !l.h && "hauteur",
                              ]
                                .filter(Boolean)
                                .join(", ")}
                              .
                            </small>
                          ) : known ? (
                            <small>Déjà présent dans le relevé.</small>
                          ) : matches.length ? (
                            <p className="warn">
                              Écart avec la note ou le mémo. Comparez les
                              mesures et corrigez la note manuellement.
                            </p>
                          ) : (
                            <button
                              type="button"
                              disabled={locked}
                              onClick={async () => {
                                if (
                                  confirm(
                                    "Confirmez-vous avoir vérifié ces valeurs sur le document original ?",
                                  )
                                )
                                  await append(line);
                              }}
                            >
                              Confirmer la ligne et ajouter au relevé
                            </button>
                          )}
                        </div>
                      );
                    })}
                    <button onClick={() => review(null)}>
                      Fermer la lecture
                    </button>
                  </div>
                )}
              </>
            )}
            <a href={base(id) + "&key=" + key}>
              Télécharger {key.split("-")[0]} {i + 1}
            </a>
            {key.startsWith("memo-") && (
              <>
                <button
                  type="button"
                  disabled={locked || !!text}
                  onClick={() => convert(key)}
                >
                  Transcrire
                </button>
                <button
                  type="button"
                  disabled={locked || !!text}
                  onClick={() => convert(key, true)}
                >
                  Essayer Groq
                </button>
              </>
            )}
            <button
              disabled={locked}
              onClick={async () => {
                if (!confirm("Supprimer cette pièce ?")) return;
                wait("Suppression…");
                fail("");
                try {
                  const r = await fetch(base(id) + "&key=" + key, {
                    method: "DELETE",
                    headers: { "x-michel": "1" },
                  });
                  if (!r.ok)
                    throw Error(
                      r.status === 409
                        ? "Cette photo est liée à un devis ou à un brouillon."
                        : "Suppression impossible",
                    );
                  set(await r.json());
                } catch (e) {
                  fail((e as Error).message);
                } finally {
                  wait("");
                }
              }}
            >
              Supprimer
            </button>
          </div>
        ))}
      </details>
    </section>
  );
}
