import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
let occupied = false;
export async function transcribe(bytes: Uint8Array) {
  const python = join(
    process.cwd(),
    ".voix",
    process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
  );
  const fail = (error: string, status = 422) =>
    Response.json({ error }, { status });
  if (
    process.env.VERCEL ||
    !existsSync(python) ||
    !existsSync(join(process.cwd(), ".voix/model/model.bin"))
  )
    return fail(
      "Transcription locale indisponible. Installer le module vocal sur le serveur local.",
      503,
    );
  if (occupied)
    return fail(
      "Un autre mémo est en cours de transcription. Réessayez dans un instant.",
      429,
    );
  occupied = true;
  try {
    return await new Promise<Response>((resolve) => {
      const child = spawn(python, ["-I", "tools/voice/transcribe.py"], {
        stdio: ["pipe", "pipe", "ignore"],
        timeout: 110000,
        env: {
          NODE_ENV: process.env.NODE_ENV,
          PATH: process.env.PATH,
          SYSTEMROOT: process.env.SYSTEMROOT,
          HF_HUB_OFFLINE: "1",
        },
      });
      let output = "";
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk) => (output += chunk));
      child.stdin.on("error", () => {});
      child.on("error", () =>
        resolve(fail("Le module vocal ne démarre pas.", 503)),
      );
      child.on("close", (code) => {
        if (code === 3)
          return resolve(fail("Limitez chaque mémo à deux minutes."));
        if (code !== 0)
          return resolve(
            fail(
              "Impossible de transcrire cet audio. Vérifiez le format ou réessayez avec un mémo plus court.",
            ),
          );
        resolve(
          output.trim()
            ? Response.json(
                { text: output.trim() },
                { headers: { "Cache-Control": "no-store" } },
              )
            : fail("Aucune parole détectée. Vérifiez le mémo."),
        );
      });
      child.stdin.end(bytes);
    });
  } finally {
    occupied = false;
  }
}
