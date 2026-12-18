import { execFileSync } from "node:child_process";
const files = execFileSync("git", ["ls-files", "-z"], {
  encoding: "utf8",
}).split("\0");
if (
  files.some(
    (f) =>
      (/(^|\/)\.env($|\.)/.test(f) && f !== ".env.example") ||
      f.endsWith(".sqlite"),
  )
)
  throw Error("Fichier confidentiel suivi");
try {
  execFileSync(
    "git",
    [
      "grep",
      "-IlE",
      "(BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{30,}|AIza[A-Za-z0-9_-]{35}|gsk_[a-zA-Z0-9_-]{30,}|sb_secret_[a-zA-Z0-9_-]{25,})",
    ],
    { stdio: "ignore" },
  );
  throw Error("Empreinte de secret détectée");
} catch (e) {
  if (e.status !== 1) throw e;
}
