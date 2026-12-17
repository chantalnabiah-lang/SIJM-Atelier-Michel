import { useState } from "react";
import { FileData } from "@/modules/model";
export function Media({ f }: { f: FileData }) {
  const [files, set] = useState(f.media ?? []),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const base = "/api/media?id=" + f.id;
  async function send(path: string, file?: File) {
    wait(true);
    fail("");
    try {
      const res = await fetch(base + path, {
        method: file ? "POST" : "DELETE",
        body: file,
        headers: { "x-michel": "1" },
      });
      if (!res.ok) throw Error();
      set(await res.json());
      return true;
    } catch {
      fail("Échec de la pièce jointe. Vérifiez le format et la taille.");
      return false;
    } finally {
      wait(false);
    }
  }
  return (
    <details>
      <summary>Photos, croquis et mémos · {files.length}/20</summary>
      <p>4 Mo par fichier · données fictives uniquement</p>
      {Object.entries({
        photo: "Photos",
        croquis: "Croquis",
        memo: "Mémo vocal",
      }).map(([k, v]) => (
        <label key={k}>
          {v}
          <input
            type="file"
            disabled={busy}
            multiple
            accept={
              k === "memo"
                ? "audio/wav,audio/mpeg,audio/webm,audio/mp4"
                : "image/png,image/jpeg"
            }
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              for (const file of files)
                if (!(await send("&type=" + k, file))) break;
            }}
          />
        </label>
      ))}
      {busy && "Enregistrement…"}
      {error && <p className="error">{error}</p>}
      {files.map((name, i) => (
        <div className="spread" key={name}>
          <a href={base + "&key=" + name}>
            Télécharger {name.split("-")[0]} {i + 1}
          </a>
          <button
            disabled={busy}
            onClick={() => {
              if (confirm("Supprimer cette pièce ?")) send("&key=" + name);
            }}
          >
            Supprimer
          </button>
        </div>
      ))}
    </details>
  );
}
