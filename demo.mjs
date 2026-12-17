import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
const secret = () => randomBytes(32).toString("hex");
writeFileSync(
  ".env.local",
  ["DEMO_PASSWORD", "SESSION_SECRET", "CRON_SECRET"]
    .map((k) => k + "=" + secret())
    .join("\n") + "\n",
  { flag: "wx", mode: 0o600 },
);
