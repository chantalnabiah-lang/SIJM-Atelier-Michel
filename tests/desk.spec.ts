import { execFileSync } from "node:child_process";
import { expect, test, Page, APIRequestContext } from "@playwright/test";
async function login(page: Page) {
  await page.goto("/");
  await page.getByLabel("Mot de passe").fill(process.env.DEMO_ANAIS!);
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
    const text = execFileSync("pdftotext", ["-layout", "-", "-"], {
      input: await pdf.body(),
      encoding: "utf8",
    });
    const state = await (await post(page.request, "read")).json();
    const archived = state.files.find((f: { id: number }) => f.id === 1)
      .quotes[0];
    const { money } = await import("../src/modules/pricing");
    expect(text.replace(/\s/g, "")).toContain(
      "TotalTTC" + money(archived.result.total).replace(/\s/g, ""),
    );
    expect(text).toContain("Bon pour accord");
    expect(text).toContain("Formulaire de rétractation");
    expect(text).not.toMatch(/remise|accord fournisseur/i);
    expect(text).toContain("1 sur 3");
    expect(text).toContain("2 sur 3");
    expect(text).toContain("3 sur 3");
    const match = text.match(/DEV-(\d{4})-(\d{2})(\d{2})-/);
    expect(match).toBeTruthy();
    expect(text).toContain(match![3] + "/" + match![2] + "/" + match![1]);
    expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  });
test("accès et délégation", async ({ request: r }) => {
  expect((await post(r, "read")).status()).toBe(401);
  const login = (user: string) =>
    post(r, "login", {
      user,
      password:
        user === "Anaïs"
          ? process.env.DEMO_ANAIS
          : user === "Bruno"
            ? process.env.DEMO_BRUNO
            : process.env.DEMO_NICOLAS,
    });
  await login("Anaïs");
  const call = () => post(r, "call", { id: 2, text: "Rappel" });
  expect((await call()).status()).toBe(403);
  await login("Nicolas");
  expect((await r.get("/api/pdf?id=1&v=1")).status()).toBe(403);
  expect(
    (await (await post(r, "read")).json()).files.map(
      (f: { id: number }) => f.id,
    ),
  ).not.toContain(1);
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
    password: process.env.DEMO_ANAIS,
  });
  const file = async () =>
    (await (await post(r, "read")).json()).files.find(
      (f: { id: number }) => f.id === 5,
    );
  const { initial } = await import("../src/modules/model");
  const { price } = await import("../src/modules/pricing");
  const input = {
    ...initial,
    lines: [
      { qty: 1, ref: "KL-FEN-ALU-01", w: 2000, h: 1800, feasible: true },
      { qty: 1, ref: "PVC-FEN-CONF-04", w: 2000, h: 1800, feasible: true },
    ],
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
  const confirmPrices = (lines: unknown, prices: (number | null)[]) =>
    post(r, "confirm", {
      id: 5,
      version: 1,
      snapshot: JSON.stringify(lines),
      prices,
    });
  expect((await post(r, "close", { id: 5, status: "Signé" })).status()).toBe(
    200,
  );
  expect((await confirmPrices(first.input.lines, [null, null])).status()).toBe(
    400,
  );
  expect(
    (await confirmPrices(first.input.lines, [280000, null])).status(),
  ).toBe(200);
  const partial = await file();
  expect(partial.supplier).toBe("Prix à confirmer");
  expect(partial.quotes[0]).toEqual(first);
  const lines = partial.supplierResponses[1].lines;
  expect(lines[0].confirmed).toBe(280000);
  expect((await confirmPrices(first.input.lines, [null, 54000])).status()).toBe(
    409,
  );
  expect((await confirmPrices(lines, [120000, null])).status()).toBe(400);
  expect((await confirmPrices(lines, [null, 54000])).status()).toBe(200);
  expect((await file()).status).toBe("En contrôle");
  expect((await send(1, false, (await file()).draft)).status()).toBe(200);
  expect((await file()).quotes[0]).toEqual(first);
  expect((await file()).quotes[1].version).toBe(2);
});
test("fichier privé, session et suppression", async ({ request: r }) => {
  const url = "/api/media?id=1";
  expect((await r.get(url)).status()).toBe(401);
  expect(
    (
      await post(r, "login", {
        user: "Bruno",
        password: process.env.DEMO_ANAIS,
      })
    ).status(),
  ).toBe(401);
  await post(r, "login", { user: "Anaïs", password: process.env.DEMO_ANAIS });
  const data = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  const response = await r.post(url + "&type=photo", {
    headers: { "x-michel": "1", "content-type": "image/png" },
    data,
  });
  expect(response.status()).toBe(200);
  const path = url + "&key=" + (await response.json())[0];
  const download = await r.get(path);
  expect(await download.body()).toEqual(data);
  expect(download.headers()["cache-control"]).toContain("no-store");
  await post(r, "logout");
  for (const suffix of ["", "&preview=1"])
    expect((await r.get(path + suffix)).status()).toBe(401);
  await post(r, "login", {
    user: "Nicolas",
    password: process.env.DEMO_NICOLAS,
  });
  for (const suffix of ["", "&preview=1"])
    expect((await r.get(path + suffix)).status()).toBe(403);
  await post(r, "login", { user: "Anaïs", password: process.env.DEMO_ANAIS });
  expect(
    (await r.delete(path, { headers: { "x-michel": "1" } })).status(),
  ).toBe(200);
  expect((await r.get(path)).status()).toBe(404);
});
test("TVA réduite et preuve de prévisualisation", async ({ request: r }) => {
  await post(r, "login", { user: "Anaïs", password: process.env.DEMO_ANAIS });
  const { initial } = await import("../src/modules/model");
  const { price } = await import("../src/modules/pricing");
  const input = {
    ...initial,
    lines: [{ ref: "KL-FEN-ALU-01", w: 1200, h: 1150, qty: 1 }],
    old: true,
    tax: 5.5,
  };
  const data = {
    id: 3,
    at: Date.now(),
    input,
    version: 0,
    total: price(input).total,
    accept: true,
  };
  const preview = await r.post("/api/pdf", {
    headers: { "x-michel": "1" },
    data,
  });
  expect(preview.status()).toBe(200);
  const legal = execFileSync("pdftotext", ["-", "-"], {
    input: await preview.body(),
    encoding: "utf8",
  }).replace(/\s+/g, " ");
  for (const mention of [
    "SIRET",
    "RGE",
    "Médiateur",
    "Garanties",
    "14 jours",
    "Formulaire de rétractation",
    "Non compris",
    "raccordements",
    "Attestation de TVA réduite",
    "Bon pour accord",
    "Total TTC",
  ])
    expect(legal).toContain(mention);
  expect(legal.match(/conserver les pièces remplacées/g)).toHaveLength(1);
  const proof = preview.headers()["x-approval"];
  expect((await post(r, "send", { ...data, proof })).status()).toBe(400);
  expect((await post(r, "send", { ...data, attest: true })).status()).toBe(400);
  expect(
    (await post(r, "send", { ...data, proof, attest: true })).status(),
  ).toBe(200);
  expect(
    (await post(r, "send", { ...data, proof, attest: true })).status(),
  ).toBe(409);
});
test("transcription française relue avant intégration", async ({ page }) => {
  test.setTimeout(150000);
  await login(page);
  await page.locator(".entry").filter({ hasText: "Gaudin" }).first().click();
  await page.getByText(/Ouvrir le relevé|Créer une version/).click();
  const note = page.getByLabel("Note de chantier");
  const before = await note.inputValue();
  await page
    .getByLabel("Importer et transcrire")
    .setInputFiles("tests/fixtures/chantier.mp3");
  const transcript = page.getByLabel("Transcription à relire");
  await expect(transcript).toHaveValue(/fenêtres|salon/i, { timeout: 120000 });
  expect(await note.inputValue()).toBe(before);
  await transcript.fill("Deux fenêtres dans le salon, hauteur illisible.");
  await expect(
    page.getByText(/Mesures à contrôler sur les lignes/).last(),
  ).toBeVisible();
  expect(await note.inputValue()).toBe(before);
  await transcript.fill("Deux fenêtres dans le salon, à contrôler.");
  await page.getByText("Ajouter au relevé").click();
  await expect(note).toHaveValue(/Deux fenêtres dans le salon/);
  const saved = await (await post(page.request, "read")).json();
  expect(saved.files[0].note).toContain("Deux fenêtres dans le salon");
});
test("illustration privée conservée sur la ligne et dans le PDF envoyé", async ({
  page,
}) => {
  await login(page);
  await page.locator(".entry").filter({ hasText: "Gaudin" }).first().click();
  await page.getByText(/Ouvrir le relevé|Créer une version/).click();
  await page.getByText("Structurer le relevé").click();
  const image = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  await page.getByLabel("Importer une photo du produit").first().setInputFiles({
    name: "produit.png",
    mimeType: "image/png",
    buffer: image,
  });
  await expect(page.getByText("Retirer du devis")).toHaveCount(1);
  for (let n = 0; n < 3; n++) await page.getByText("Continuer").click();
  await expect(page.getByAltText("Illustration du produit")).toHaveCount(1);
  await page.getByText("Valider et prévisualiser").click();
  await expect(async () => {
    await page
      .getByRole("checkbox", { name: /Je valide/ })
      .check({ timeout: 2000 });
  }).toPass({ timeout: 10000 });
  await page.getByText("Simuler l’envoi").click();
  await expect(page.getByText("Envoi simulé enregistré")).toBeVisible();
  const r = page.request;
  const quote = (await (await post(r, "read")).json()).files[0].quotes.at(-1);
  const key = quote.input.lines[0].photo;
  expect(key).toMatch(/^photo-/);
  expect(quote.input.lines[1].photo).toBeUndefined();
  const pdf = await r.get("/api/pdf?id=1&v=" + quote.version);
  expect(
    execFileSync("pdfimages", ["-list", "-"], {
      input: await pdf.body(),
      encoding: "utf8",
    }),
  ).toMatch(/image\s+1\s+1/);
  expect(
    (
      await r.delete("/api/media?id=1&key=" + key, {
        headers: { "x-michel": "1" },
      })
    ).status(),
  ).toBe(409);
  const data = { id: 3, at: Date.now(), input: quote.input, version: 1 };
  const other = (await (await post(r, "read")).json()).files.find(
    (file: { id: number }) => file.id === 3,
  );
  data.version = other.quotes.length;
  expect(
    (await r.post("/api/pdf", { headers: { "x-michel": "1" }, data })).status(),
  ).toBe(400);
});
test("Absence, rendez-vous et classement des fournisseurs", async ({
  request: r,
}) => {
  await post(r, "login", { user: "Anaïs", password: process.env.DEMO_ANAIS });
  const data = { start: "2101-03-14", end: "2101-03-15" };
  const rdv = { id: 1, date: data.start, time: "14:30", kind: "Pose" };
  const rank = {
    family: "Fenêtre",
    order: ["Millet", "Deceuninck", "K-Line", "Bubendorff/Somfy"],
  };
  expect((await post(r, "priorities", rank)).status()).toBe(403);
  expect((await post(r, "absence", data)).ok()).toBeTruthy();
  expect((await post(r, "appointment", rdv)).ok()).toBeFalsy();
  expect(
    (await post(r, "absence", { ...data, cancel: true })).ok(),
  ).toBeTruthy();
  expect((await post(r, "appointment", rdv)).ok()).toBeTruthy();
  await post(r, "login", { user: "Bruno", password: process.env.DEMO_BRUNO });
  expect((await post(r, "priorities", rank)).ok()).toBeTruthy();
  expect((await (await post(r, "read")).json()).priorities["Fenêtre"]).toEqual(
    rank.order,
  );
});
test("Appel conservé et CA signé rapproché des dossiers", async ({ page }) => {
  const r = page.request;
  await post(r, "login", { user: "Bruno", password: process.env.DEMO_BRUNO });
  expect(
    (await post(r, "call", { id: 4, text: "Rappel pour le relevé" })).ok(),
  ).toBeTruthy();
  await page.goto("/");
  const { files, user } = (await (await post(r, "read")).json()) as {
    files: import("../src/modules/model").FileData[];
    user: string;
  };
  expect(user).toBe("Bruno");
  expect(files.find((f) => f.id === 4)?.log[0]).toContain(
    "Rappel pour le relevé",
  );
  const total = files
    .filter(
      (f) =>
        f.status === "Signé" &&
        f.quotes.length &&
        f.quotes.at(-1)!.at >= Date.now() - 90 * 86400000,
    )
    .reduce((n, f) => n + f.quotes.at(-1)!.result.ht, 0);
  const { money } = await import("../src/modules/pricing");
  await page.getByText("Performances", { exact: true }).first().click();
  await expect(
    page.getByText("CA signé HT", { exact: true }).locator("..").locator("h2"),
  ).toHaveText(money(total));
  await expect(page.getByText("Suivi par mois d’envoi")).toBeVisible();
});
test("Nicolas confirme un brouillon en deux fois sans modifier les références standard", async ({
  request: r,
}) => {
  await post(r, "login", {
    user: "Nicolas",
    password: process.env.DEMO_NICOLAS,
  });
  const { initial } = await import("../src/modules/model");
  const input = {
    ...initial,
    lines: [
      { qty: 1, ref: "KL-FEN-ALU-01", w: 2000, h: 1800, feasible: true },
      { qty: 2, ref: "PVC-FEN-CONF-04", w: 2000, h: 1800, feasible: true },
      { qty: 1, ref: "PVC-FEN-CONF-04", w: 1250, h: 1200 },
    ],
  };
  const data = { id: 4, version: 0 };
  const file = async () =>
    (await (await post(r, "read")).json()).files.find(
      (f: { id: number }) => f.id === 4,
    );
  expect(
    (
      await post(r, "draft", { ...data, input, notes: "Trois lignes" })
    ).status(),
  ).toBe(200);
  const confirm = async (prices: (number | null)[]) =>
    post(r, "confirmDraft", {
      ...data,
      prices,
      snapshot: JSON.stringify((await file()).draft.lines),
    });
  expect((await confirm([null, null, 45000])).status()).toBe(400);
  expect((await confirm([null, 57000, null])).status()).toBe(200);
  expect((await file()).supplier).toBe("Prix à confirmer");
  expect((await confirm([240000, null, null])).status()).toBe(200);
  const saved = await file();
  expect(saved.supplier).toBe("Confirmé");
  expect(saved.draft.lines[1].confirmed).toBe(57000);
  expect(saved.quotes).toHaveLength(0);
});
test("SIJM-09 et 20 · correction du contact, rejet et version envoyée intacte", async ({
  request: r,
}) => {
  await post(r, "login", { user: "Anaïs", password: process.env.DEMO_ANAIS });
  const file = async () =>
    (await (await post(r, "read")).json()).files.find(
      (f: { id: number }) => f.id === 7,
    );
  const before = await file();
  const contact = {
    id: 7,
    name: before.name,
    phone: before.phone,
    contact: before.contact,
    address: "14 rue des Ateliers, Angers",
  };
  expect(
    (await post(r, "contact", { ...contact, phone: "0200000000" })).status(),
  ).toBe(409);
  expect((await post(r, "contact", contact)).status()).toBe(200);
  expect((await file()).address).toBe(contact.address);
  expect((await file()).quotes).toEqual(before.quotes);
  const version = (await (await post(r, "read")).json()).files.find(
    (f: { id: number }) => f.id === 3,
  ).quotes.length;
  expect(
    (
      await post(r, "reject", {
        id: 3,
        version: version + 1,
        reason: "Version périmée",
      })
    ).status(),
  ).toBe(409);
  expect(
    (await post(r, "reject", { id: 3, version, reason: " " })).status(),
  ).toBe(400);
  const response = await post(r, "reject", {
    id: 3,
    version,
    reason: "Nouvelle mesure requise",
  });
  expect(
    (await response.json()).files.find((f: { id: number }) => f.id === 3)
      .log[0],
  ).toContain("Nouvelle mesure requise");
});
test("SIJM-11 · dix images sur mobile, refus du micro et accès direct protégé", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          throw new Error("refus");
        },
      },
    }),
  );
  await login(page);
  await page
    .locator(".entry")
    .filter({ hasText: "SCI Les Tilleuls" })
    .first()
    .click();
  await page.getByText(/Ouvrir le relevé|Créer une version/).click();
  const note = page.getByLabel("Note de chantier");
  await note.fill("Mesures à vérifier");
  await page.getByText("Enregistrer un mémo").click();
  await expect(page.getByText(/Micro indisponible/)).toBeVisible();
  await expect(note).toHaveValue("Mesures à vérifier");
  await page.getByText(/Photos, croquis et mémos/).click();
  const { readFileSync } = await import("node:fs");
  const buffer = readFileSync("public/michel.png");
  await page.getByLabel("Photos · JPEG ou PNG").setInputFiles(
    Array.from({ length: 10 }, (_, i) => ({
      name: i + ".png",
      mimeType: "image/png",
      buffer,
    })),
  );
  const imgs = page.getByAltText("Illustration du produit");
  await expect(imgs).toHaveCount(10);
  await imgs.last().scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      imgs.evaluateAll(
        (nodes) =>
          nodes.filter((n) => (n as HTMLImageElement).naturalWidth > 0).length,
      ),
    )
    .toBe(10);
  const url = (await imgs.first().getAttribute("src"))!;
  expect(
    (
      await page.request.post(url + "&action=vision", {
        headers: { "x-michel": "1" },
      })
    ).status(),
  ).toBe(403);
  await post(page.request, "login", {
    user: "Nicolas",
    password: process.env.DEMO_NICOLAS,
  });
  expect((await page.request.get(url)).status()).toBe(403);
});
test("SIJM-28 · une visite du dimanche peut être annulée puis replanifiée", async ({
  request: r,
}) => {
  await post(r, "login", { user: "Anaïs", password: process.env.DEMO_ANAIS });
  const visit = { id: 1, date: "2027-07-18", time: "16:15", kind: "Visite" };
  const read = async () =>
    (await (await post(r, "read")).json()).files.find(
      (f: { id: number }) => f.id === 1,
    );
  const before = await read();
  expect((await post(r, "appointment", visit)).status()).toBe(200);
  expect((await post(r, "cancelVisit", { id: 1 })).status()).toBe(200);
  expect((await read()).cancelled).toBe(true);
  expect(
    (await post(r, "appointment", { ...visit, time: "16:30" })).status(),
  ).toBe(200);
  const after = await read();
  expect(after.cancelled).toBe(false);
  expect(after.visitRevision).toBe((before.visitRevision ?? 0) + 3);
  expect(after.quotes).toEqual(before.quotes);
});

for (const width of [375, 1440])
  test("Navigation clavier et droits " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await login(page);
    const open = async (label: string) => {
      const button = page
        .getByRole("button", { name: new RegExp("^" + label) })
        .first();
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("h1").first()).toHaveText(
        label === "Ma journée" ? "Bonjour, Anaïs" : label,
      );
    };
    for (const label of [
      "Agenda",
      "Dossiers",
      "Relances",
      "Prix fournisseurs",
      "Catalogue",
      "Équipe",
      "Ma journée",
    ]) {
      if (width === 375) await open("Menu");
      await expect(
        page.getByRole("button", { name: /^(Paramètres|Performances)/ }),
      ).toHaveCount(0);
      await open(label);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  });

test("Diagnostic réservé à Bruno sans clés externes", async ({ page }) => {
  const r = page.request;
  expect((await post(r, "diagnostic")).status()).toBe(401);
  await login(page);
  expect((await post(r, "diagnostic")).status()).toBe(403);
  await post(r, "login", { user: "Bruno", password: process.env.DEMO_BRUNO });
  await page.goto("/");
  await page.getByRole("button", { name: "Paramètres" }).click();
  await page.getByRole("button", { name: "Tester Groq et Supabase" }).click();
  await expect(
    page.locator("output").filter({ hasText: "Clé absente" }),
  ).toContainText("SQLite local");
  expect((await post(r, "diagnostic")).status()).toBe(429);
});

test("Session de huit heures ou sept jours sur demande", async ({ page }) => {
  for (const remember of [false, true]) {
    await page.goto("/");
    const box = page.getByRole("checkbox", { name: /Se souvenir/ });
    await expect(box).not.toBeChecked();
    if (remember) await box.check();
    await page.getByLabel("Mot de passe").fill(process.env.DEMO_ANAIS!);
    await page.getByText("Se connecter").click();
    await expect(page.getByText("Bonjour, Anaïs")).toBeVisible();
    const session = (await page.context().cookies()).find(
      (c) => c.name === "session",
    )!;
    expect(session.httpOnly).toBe(true);
    expect(
      Math.abs(
        session.expires - Date.now() / 1000 - (remember ? 604800 : 28800),
      ),
    ).toBeLessThan(10);
    expect(
      Math.abs(Number(session.value.split(".")[1]) / 1000 - session.expires),
    ).toBeLessThan(2);
    await page.reload();
    await expect(page.getByText("Bonjour, Anaïs")).toBeVisible();
    await post(page.request, "logout");
    expect((await post(page.request, "read")).status()).toBe(401);
  }
});

test("Photo et croquis incomplets : aucune mesure ajoutée automatiquement", async ({
  page,
}) => {
  await login(page);
  await page.locator(".entry").filter({ hasText: "Gaudin" }).first().click();
  await page.getByText(/Ouvrir le relevé|Créer une version/).click();
  const note = page.getByLabel("Note de chantier");
  const before = await note.inputValue();
  await page.getByText(/Photos, croquis et mémos/).click();
  await page.route(/action=vision/, (route) =>
    route.fulfill({
      json: { lines: [{ ref: "KL-FEN-ALU-01", qty: 1, w: 1200, h: null }] },
    }),
  );
  page.on("dialog", (dialog) => dialog.accept());
  const buttons = page.getByRole("button", {
    name: "Lire les cotes avec Gemini",
  });
  for (const kind of ["Photos", "Croquis"]) {
    const count = await buttons.count();
    await page
      .getByLabel(kind + " · JPEG ou PNG")
      .setInputFiles("public/michel.png");
    await expect(buttons).toHaveCount(count + 1);
    await buttons.last().click();
    await expect(page.getByText(/Lecture incomplète.*hauteur/)).toBeVisible();
    await expect(
      page.getByText("Confirmer la ligne et ajouter au relevé"),
    ).toHaveCount(0);
    expect(await note.inputValue()).toBe(before);
  }
});
