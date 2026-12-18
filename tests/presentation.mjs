import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const code = randomBytes(24).toString("hex");
const env = {
  ...process.env,
  VERCEL: "",
  SUPABASE_URL: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  SESSION_SECRET: randomBytes(32).toString("hex"),
  DEMO_ACCESS_CODE: code,
  DB_FILE: join(mkdtempSync(join(tmpdir(), "michel-")), "state.sqlite"),
};
const start = async (port, mode) => {
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    { env: { ...env, DEMO_MODE: String(mode) }, stdio: "ignore" },
  );
  const url = "http://127.0.0.1:" + port;
  try {
    for (let i = 0; i < 60; i++) {
      if (server.exitCode !== null) throw Error("Démarrage impossible");
      const res = await fetch(url).catch(() => null);
      if (res?.ok) return { server, url };
      await delay(250);
    }
    throw Error("Serveur indisponible");
  } catch (e) {
    server.kill();
    throw e;
  }
};
const servers = [];
try {
  const demo = await start(3255, true);
  servers.push(demo);
  const normal = await start(3256, false);
  servers.push(normal);
  const post = (instance, action, data = {}, cookie = "") =>
    fetch(instance.url + "/api/desk", {
      method: "POST",
      headers: { "x-michel": "1", "content-type": "application/json", cookie },
      body: JSON.stringify({ action, ...data }),
    });
  assert.equal(
    (await post(demo, "login", { user: "Bruno", password: "incorrect" }))
      .status,
    401,
  );
  for (const user of ["Anaïs", "Bruno", "Nicolas"]) {
    const login = await post(demo, "login", { user, password: code });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie").split(";")[0];
    const read = await post(demo, "read", {}, cookie);
    assert.equal((await read.json()).user, user);
    assert.equal((await post(normal, "read", {}, cookie)).status, 401);
  }
  console.log(
    "Présentation · refus du mauvais code, trois rôles et isolation des sessions validés",
  );
} finally {
  for (const { server } of servers) server.kill();
}
