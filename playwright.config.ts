import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
for (const k of [
  "DEMO_ANAIS",
  "DEMO_NICOLAS",
  "DEMO_BRUNO",
  "SESSION_SECRET",
  "CRON_SECRET",
])
  process.env[k] = process.env["TEST_" + k] ??= randomBytes(32).toString("hex");
export default defineConfig({
  workers: 1,
  testMatch: "**/*.spec.ts",
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3222",
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
    },
  },
  webServer: {
    command: "npm run start -- -p 3222 -H 127.0.0.1",
    port: 3222,
    env: {
      DB_FILE: "/tmp/recette-" + randomBytes(10).toString("hex") + ".sqlite",
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      GEMINI_API_KEY: "",
      GROQ_API_KEY: "",
      ORS_API_KEY: "",
      DEMO_MODE: "false",
      VERCEL: "",
    },
  },
});
