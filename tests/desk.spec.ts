import { expect, test, Page, APIRequestContext } from "@playwright/test";
async function login(page: Page) {
  await page.goto("/");
  await page.locator("input").fill(process.env.DEMO_PASSWORD!);
  await page.getByText("Se connecter").click();
  await expect(page.getByText("Bonjour, Anaïs")).toBeVisible();
}
const post = (r: APIRequestContext, action: string, b = {}) =>
  r.post("/api/desk", { headers: { "x-michel": "1" }, data: { action, ...b } });
for (const width of [1440, 375])
  test("Gaudin " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await login(page);
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.locator(".entry").filter({ hasText: "Gaudin" }).first().click();
    await page.getByText(/Ouvrir le relevé|Créer une version/).click();
    await page.getByText("Structurer le relevé").click();
    for (let n = 0; n < 3; n++) {
      await page.getByText("Continuer").click();
      expect(
        await page.evaluate(() => document.body.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await page.getByText("Valider et prévisualiser").click();
    const send = page.getByText("Simuler l’envoi");
    await expect(send).toBeDisabled({ timeout: 15000 });
    await expect(async () => {
      await page
        .getByRole("checkbox", { name: /Je valide/ })
        .check({ timeout: 2000 });
    }).toPass({ timeout: 8000 });
    await expect(send).toBeEnabled();
    await send.click();
    await expect(page.getByText("Envoi simulé enregistré")).toBeVisible();
    const pdf = await page.request.get("/api/pdf?id=1&v=1");
    expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  });
test("accès et délégation", async ({ request: r }) => {
  expect((await post(r, "read")).status()).toBe(401);
  const login = (user: string) =>
    post(r, "login", { user, password: process.env.DEMO_PASSWORD });
  await login("Anaïs");
  const call = () => post(r, "call", { id: 2, text: "Rappel" });
  expect((await call()).status()).toBe(403);
  await login("Nicolas");
  expect((await call()).status()).toBe(200);
  await login("Bruno");
  expect(
    (
      await post(r, "delegate", { id: 2, agent: "Anaïs", until: "2099-12-31" })
    ).status(),
  ).toBe(200);
  await login("Anaïs");
  expect((await call()).status()).toBe(200);
});
test("cron protégé et idempotent", async ({ request: r }) => {
  const url = "/api/jobs/morning-brief";
  expect((await r.get(url)).status()).toBe(401);
  for (const changed of [true, false])
    expect(
      await (
        await r.get(url, {
          headers: { authorization: "Bearer " + process.env.CRON_SECRET },
        })
      ).json(),
    ).toEqual({ changed });
});
test("prix indicatif, confirmation, v2", async ({ request: r }) => {
  await post(r, "login", {
    user: "Anaïs",
    password: process.env.DEMO_PASSWORD,
  });
  const file = async () =>
    (await (await post(r, "read")).json()).files.find(
      (f: { id: number }) => f.id === 5,
    );
  const { initial } = await import("../src/modules/model");
  const { price } = await import("../src/modules/pricing");
  const input = {
    ...initial,
    lines: [{ qty: 1, ref: "KL-FEN-ALU-01", w: 2000, h: 1800 }],
  };
  const send = async (version: number, force: boolean, a = input) => {
    const at = Date.now();
    const preview = await r.post("/api/pdf", {
      headers: { "x-michel": "1" },
      data: { id: 5, input: a, version, at },
    });
    expect(preview.status()).toBe(200);
    return post(r, "send", {
      proof: preview.headers()["x-approval"],
      id: 5,
      input: a,
      total: price(a).total,
      version,
      accept: true,
      force,
      at,
    });
  };
  expect((await send(0, false)).status()).toBe(400);
  expect((await send(0, true)).status()).toBe(200);
  const first = (await file()).quotes[0];
  expect((await post(r, "confirm", { id: 5, prices: [280000] })).status()).toBe(
    200,
  );
  expect((await send(1, false, (await file()).draft)).status()).toBe(200);
  expect((await file()).quotes[0]).toEqual(first);
  expect((await file()).quotes[1].version).toBe(2);
});
