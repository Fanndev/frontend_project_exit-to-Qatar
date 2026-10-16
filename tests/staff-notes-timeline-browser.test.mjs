import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createRequire } from "node:module";
import { realpath, mkdir } from "node:fs/promises";
import { createServer } from "vite";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5294";
let server, browser;
before(async () => {
  server = await createServer({
    logLevel: "error",
    cacheDir: "node_modules/.vite-notes-timeline",
    server: {
      host: "127.0.0.1",
      port: 5294,
      strictPort: true,
      fs: { allow: [process.cwd(), await realpath("node_modules")] },
    },
  });
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    executablePath:
      process.env.BROWSER_EXECUTABLE_PATH ||
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  });
  await mkdir(".qa_runtime/staff-notes-timeline", { recursive: true });
});
after(async () => {
  await browser?.close();
  await server?.close();
});
const tokenFor = (role, id = role === "admin" ? 1 : 2) =>
  `e30.${Buffer.from(JSON.stringify({ user_id: id, role, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url")}.fixture`;
async function open(
  t,
  {
    role = "staff",
    width = 1440,
    count = 12,
    initialFail = false,
    task = "",
    hidden = false,
    initialDelay = 0,
  } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
  });
  t.after(() => context.close());
  if (hidden)
    await context.addInitScript(() => {
      window.qaHidden = true;
      Object.defineProperty(document, "visibilityState", {
        get: () => (window.qaHidden ? "hidden" : "visible"),
      });
    });
  await context.addInitScript(
    ({ token, role }) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem(
        "adminSession",
        JSON.stringify({ accessToken: token, role }),
      );
    },
    { token: tokenFor(role), role },
  );
  const notes = Array.from({ length: count }, (_, i) => ({
    id: `note-${i + 1}`,
    title: `Instruksi ${i + 1}`,
    body: i
      ? `Pesan panjang ${i + 1}\n${"jamaah ".repeat(110)}\nAkhir pesan ${i + 1}`
      : "Siapkan air minum.\nPeriksa jumlah sebelum berangkat.",
    sender: 1,
    sender_name: "Admin Pengirim",
    recipient: 2,
    recipient_name: "Staff Penerima",
    sent_at: "2026-10-16T03:15:00Z",
    read_at: null,
  }));
  const state = {
    requests: [],
    notes,
    fail: initialFail,
    failRead: false,
    failSend: false,
    delay: initialDelay,
    errors: [],
  };
  const envelope = (data) => ({ status: true, data });
  const paged = (data, count = data.length, pages = 1) => ({
    ...envelope(data),
    pagination: { count, num_pages: pages, next: null, previous: null },
  });
  await context.route("**/api/**", async (route) => {
    const r = route.request(),
      url = new URL(r.url());
    const claims = JSON.parse(
      Buffer.from(
        r.headers().authorization.split(" ")[1].split(".")[1],
        "base64url",
      ),
    );
    state.requests.push({
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      method: r.method(),
      auth: r.headers().authorization,
      body: r.postDataJSON(),
    });
    const send = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(data),
      });
    if (url.pathname.endsWith("/accounts/me/"))
      return send({
        id: claims.user_id,
        username: "QA",
        role: claims.role,
        is_active: true,
      });
    if (url.pathname.endsWith("/accounts/users/"))
      return send(
        paged([
          { id: 2, username: "Staff Penerima", role: "staff", is_active: true },
        ]),
      );
    if (url.pathname.endsWith("/unread-count/"))
      return send(
        envelope({
          unread_count:
            claims.user_id === 22 ? 0 : notes.filter((n) => !n.read_at).length,
        }),
      );
    if (url.pathname.endsWith("/read/")) {
      if (state.failRead)
        return send({ detail: "Status baca gagal disimpan" }, 503);
      const n = notes.find((n) => url.pathname.includes(`/${n.id}/`));
      n.read_at = "2026-10-16T04:00:00Z";
      return send(envelope(n));
    }
    if (/\/staff-notes\/[^/]+\/$/.test(url.pathname)) {
      const n = notes.find((n) => url.pathname.endsWith(`/${n.id}/`));
      return n
        ? send(envelope(n))
        : send({ detail: "Catatan tidak ditemukan atau tidak diizinkan" }, 404);
    }
    if (url.pathname.endsWith("/staff-notes/")) {
      if (r.method() === "POST") {
        if (state.failSend)
          return send({ body: ["Gagal mengirim catatan"] }, 400);
        const created = {
          ...notes[0],
          ...r.postDataJSON(),
          id: "created-note",
          sender_name: "Admin Pengirim",
          read_at: null,
        };
        notes.unshift(created);
        return send(envelope(created), 201);
      }
      const snapshot = claims.user_id === 22 ? [] : structuredClone(notes);
      if (state.delay && url.searchParams.get("page_size") !== "5")
        await new Promise((resolve) => setTimeout(resolve, state.delay));
      if (state.fail)
        return send({ detail: "Catatan tidak dapat dimuat" }, 503);
      const header = url.searchParams.get("page_size") === "5";
      const page = Number(url.searchParams.get("page") || 1);
      return send(
        paged(
          header
            ? snapshot.slice(0, 5)
            : snapshot.slice((page - 1) * 12, page * 12),
          snapshot.length,
          Math.max(1, Math.ceil(snapshot.length / 12)),
        ),
      );
    }
    return send(paged([]));
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => state.errors.push(e.message));
  await page.goto(
    `${base}/admin/reports?view=team&tab=tasks${task ? `&task=${task}` : ""}`,
    { waitUntil: "domcontentloaded", timeout: 60000 },
  );
  return { page, state };
}
const timeline = (p) => p.getByRole("region", { name: "Timeline catatan" });
const readRequests = (s) =>
  s.requests.filter((r) => r.method === "PATCH" && r.path.endsWith("/read/"));

test("wave cards stay decorative, static and inside the team workspace at supported widths", async (t) => {
  const { page } = await open(t, { role: "admin", count: 1 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByTestId("staff-note-card").waitFor();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const visual = await page.evaluate(() => {
      const hero = document.querySelector(".team-workspace-hero");
      const card = document.querySelector('[data-testid="staff-note-card"]');
      const workspace = document.querySelector(".team-workspace");
      const style = hero && getComputedStyle(hero);
      const rect = workspace?.getBoundingClientRect();
      return {
        hero: !!hero,
        heroBackground: style?.backgroundImage,
        cardBackground: getComputedStyle(card).backgroundImage,
        animation: style?.animationName,
        bounded: !!rect && rect.left >= 0 && rect.right <= innerWidth + 1,
      };
    });
    assert.equal(
      visual.hero,
      true,
      "shared team header has the approved wave treatment",
    );
    assert.match(visual.heroBackground, /url\(/);
    assert.match(visual.cardBackground, /url\(/);
    assert.equal(visual.animation, "none");
    assert.equal(visual.bounded, true, `workspace stays inside ${width}px`);
  }
  await page
    .getByRole("tab", { name: "Laporan Tim", exact: true })
    .press("Enter");
  await page
    .getByRole("heading", { name: "Laporan Tim", exact: true })
    .waitFor();
});

test("A body first rendered in a hidden tab is read only after the tab becomes visible", async (t) => {
  const { page, state } = await open(t, { count: 1, hidden: true });
  await timeline(page).waitFor();
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  assert.equal(readRequests(state).length, 0);
  await page.evaluate(() => {
    window.qaHidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page
    .getByTestId("staff-note-card")
    .getByText("Sudah dibaca", { exact: true })
    .waitFor();
  assert.equal(readRequests(state).length, 1);
});

test("Timeline behind the header modal does not mark messages read until the modal closes", async (t) => {
  const { page, state } = await open(t, { count: 2, initialDelay: 2000 });
  await page.getByTestId("staff-notes-navbar").click();
  await page.getByRole("menuitem", { name: /Instruksi 2/ }).click();
  await page.getByRole("dialog").waitFor();
  await page.getByTestId("staff-note-card").first().waitFor();
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  assert.equal(
    readRequests(state).some((r) => r.path.includes("/note-1/")),
    false,
  );
  await page.keyboard.press("Escape");
  await page
    .getByTestId("staff-note-card")
    .first()
    .getByText("Sudah dibaca", { exact: true })
    .waitFor();
});

test("Fresh deep-link read status wins over an older list entity", async (t) => {
  const { page, state } = await open(t, { role: "admin", count: 1 });
  await timeline(page).waitFor();
  await page
    .getByTestId("staff-note-card")
    .getByText("Belum dibaca", { exact: true })
    .waitFor();
  state.notes[0].read_at = "2026-10-16T04:00:00Z";
  await page.evaluate(() => {
    history.pushState(null, "", "?view=team&tab=tasks&task=note-1");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await page
    .getByRole("region", { name: "Catatan dari tautan" })
    .getByText("Sudah dibaca", { exact: true })
    .waitFor();
});

test("A successful refresh confirming read_at clears a previous read-failure message", async (t) => {
  const { page, state } = await open(t, { count: 1 });
  state.failRead = true;
  const card = page.getByTestId("staff-note-card");
  await card.getByRole("alert").waitFor();
  state.notes[0].read_at = "2026-10-16T04:00:00Z";
  await page.getByRole("button", { name: "Segarkan Catatan" }).click();
  await card.getByText("Sudah dibaca", { exact: true }).waitFor();
  assert.equal(await card.getByRole("alert").count(), 0);
  await page.getByTestId("staff-notes-navbar").click();
  await page.getByRole("menuitem", { name: /Instruksi 1/ }).click();
  await page
    .getByRole("dialog")
    .getByText("Sudah dibaca", { exact: true })
    .waitFor();
  assert.equal(await page.getByRole("dialog").getByRole("alert").count(), 0);
});

test("Staff sees complete inline messages and only actually visible bodies are marked read", async (t) => {
  const { page, state } = await open(t);
  await timeline(page).waitFor();
  const first = page.getByTestId("staff-note-card").first();
  assert.match(
    await first.innerText(),
    /Siapkan air minum\.\s+Periksa jumlah sebelum berangkat/,
  );
  assert.match(await first.innerText(), /Admin Pengirim[\s\S]*Staff Penerima/);
  assert.equal(await page.getByRole("dialog").count(), 0);
  assert.equal(
    await page
      .getByRole("button", { name: "Kirim Catatan", exact: true })
      .count(),
    0,
  );
  await first.getByText("Sudah dibaca", { exact: true }).waitFor();
  assert.equal(
    readRequests(state).some((r) => r.path.includes("/note-12/")),
    false,
  );
  await page.getByTestId("staff-note-card").last().scrollIntoViewIfNeeded();
  await page
    .getByTestId("staff-note-card")
    .last()
    .getByText("Sudah dibaca", { exact: true })
    .waitFor();
  assert.equal(
    readRequests(state).filter((r) => r.path.includes("/note-12/")).length,
    1,
  );
  assert.deepEqual(state.errors, []);
});

test("Admin navigation focuses inline message with keyboard and never calls read/count; mobile is one panel", async (t) => {
  const { page, state } = await open(t, { role: "admin", count: 3 });
  await timeline(page).waitFor();
  const nav = page.getByRole("navigation", {
    name: "Daftar catatan halaman ini",
  });
  const link = nav.getByRole("link", { name: /Instruksi 3/ });
  await link.focus();
  await page.keyboard.press("Enter");
  const target = page.getByTestId("staff-note-card").last();
  assert.equal(
    await target.evaluate(
      (e) => e.contains(document.activeElement) || e === document.activeElement,
    ),
    true,
  );
  assert.equal(await page.getByRole("dialog").count(), 0);
  assert.equal(readRequests(state).length, 0);
  assert.equal(
    state.requests.some((r) => r.path.endsWith("/unread-count/")),
    false,
  );
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await timeline(page).evaluate(
      (e) =>
        e.scrollWidth > e.clientWidth + 1 ||
        [...e.querySelectorAll("*")].some(
          (n) =>
            ["auto", "scroll"].includes(getComputedStyle(n).overflowY) &&
            n.scrollHeight > n.clientHeight + 1,
        ),
    );
    assert.equal(overflow, false, `timeline overflow at ${width}`);
    if (width === 375) assert.equal(await nav.isVisible(), false);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `.qa_runtime/staff-notes-timeline/notes-${width}.png`,
      fullPage: true,
    });
  }
});

test("Refresh error/loading retains loaded messages and pagination; initial error is not successful empty", async (t) => {
  const { page, state } = await open(t, { role: "admin", count: 13 });
  await timeline(page).waitFor();
  state.fail = true;
  state.delay = 500;
  await page.getByRole("button", { name: "Segarkan Catatan" }).click();
  assert.equal(await page.getByTestId("staff-note-card").count(), 12);
  await page
    .getByRole("alert")
    .filter({ hasText: "Catatan tidak dapat dimuat" })
    .waitFor();
  assert.equal(await page.getByTestId("staff-note-card").count(), 12);
  assert.equal(
    await page
      .getByRole("button", { name: "Berikutnya", exact: true })
      .isEnabled(),
    true,
  );
  state.fail = false;
  await page.getByRole("button", { name: "Coba Lagi", exact: true }).click();
  await page.getByRole("button", { name: "Berikutnya", exact: true }).click();
  await page
    .getByTestId("staff-note-card")
    .filter({ hasText: "Instruksi 13" })
    .waitFor();
  const initial = await open(t, { initialFail: true, count: 0 });
  await initial.page
    .getByRole("alert")
    .filter({ hasText: "Catatan tidak dapat dimuat" })
    .waitFor();
  assert.equal(
    await initial.page
      .getByText("Belum ada catatan untuk Anda.", { exact: true })
      .count(),
    0,
  );
  initial.state.fail = false;
  await initial.page
    .getByRole("button", { name: "Coba Lagi", exact: true })
    .click();
  await initial.page
    .getByText("Belum ada catatan untuk Anda.", { exact: true })
    .waitFor();
});

test("Failed read does not invent read_at; explicit retry updates response status without opening a modal", async (t) => {
  const { page, state } = await open(t, { count: 1 });
  state.failRead = true;
  await timeline(page).waitFor();
  const card = page.getByTestId("staff-note-card").first();
  await card.getByRole("alert").waitFor();
  assert.equal(
    await card.getByText("Sudah dibaca", { exact: true }).count(),
    0,
  );
  state.failRead = false;
  await card.getByRole("button", { name: "Coba tandai dibaca lagi" }).click();
  await card.getByText("Sudah dibaca", { exact: true }).waitFor();
  assert.equal(readRequests(state).length, 2);
});

test("Deep link denied remains inline with back/retry and cannot expose cached messages", async (t) => {
  const { page, state } = await open(t, {
    count: 1,
    task: "another-admin-note",
  });
  await page
    .getByRole("alert")
    .filter({ hasText: "Catatan tidak ditemukan atau tidak diizinkan" })
    .waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0);
  await page
    .getByRole("button", { name: "Kembali ke riwayat catatan" })
    .click();
  await timeline(page).waitFor();
  assert.equal(new URL(page.url()).searchParams.has("task"), false);
  assert.equal(
    state.requests.some((r) => r.query.sender_id || r.query.recipient_id),
    false,
  );
});

test("Admin composer preserves failed input, cancellation sends nothing, success shows the sent note inline", async (t) => {
  const { page, state } = await open(t, { role: "admin", count: 1 });
  await timeline(page).waitFor();
  const launch = page.getByRole("button", {
    name: "Kirim Catatan",
    exact: true,
  });
  await launch.click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Batal", exact: true })
    .click();
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
  await launch.click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Staff Penerima", exact: true })
    .click();
  await dialog
    .getByLabel("Judul catatan *", { exact: true })
    .fill("Periksa air minum");
  await dialog
    .getByLabel("Isi catatan *", { exact: true })
    .fill("Siapkan 12 botol.\nCatatan tanpa balasan.");
  state.failSend = true;
  await dialog
    .getByRole("button", { name: "Kirim Catatan", exact: true })
    .click();
  await dialog.getByRole("alert").waitFor();
  assert.equal(
    await dialog.getByLabel("Isi catatan *", { exact: true }).inputValue(),
    "Siapkan 12 botol.\nCatatan tanpa balasan.",
  );
  state.failSend = false;
  await dialog
    .getByRole("button", { name: "Kirim Catatan", exact: true })
    .click();
  await dialog.waitFor({ state: "hidden" });
  const created = page
    .getByTestId("staff-note-card")
    .filter({ hasText: "Periksa air minum" });
  await created.waitFor();
  assert.match(
    await created.innerText(),
    /Siapkan 12 botol\.[\s\S]*Catatan tanpa balasan/,
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 2);
  assert.deepEqual(
    state.requests.filter((r) => r.method === "POST").at(-1).body,
    {
      title: "Periksa air minum",
      body: "Siapkan 12 botol.\nCatatan tanpa balasan.",
      recipient: 2,
    },
  );
  assert.equal(readRequests(state).length, 0);
});

test("Logout aborts old list lifecycle and cannot paint a delayed old response", async (t) => {
  const { page, state } = await open(t, { role: "admin", count: 1 });
  await timeline(page).waitFor();
  state.delay = 700;
  await page.getByRole("button", { name: "Segarkan Catatan" }).click();
  await page.evaluate(async () => {
    const { useAuthStore } = await import("/src/stores/authStore.ts");
    useAuthStore.getState().logout();
  });
  await page.waitForURL(/login/);
  await new Promise((resolve) => setTimeout(resolve, 850));
  assert.equal(
    await page.getByText("Siapkan air minum.", { exact: false }).count(),
    0,
  );
  assert.deepEqual(state.errors, []);
});

test("Switching Admin to another Staff account clears history and ignores the old in-flight list", async (t) => {
  const { page, state } = await open(t, { role: "admin", count: 1 });
  await timeline(page).waitFor();
  state.delay = 800;
  const pending = page.waitForRequest((r) =>
    r.url().includes("staff-notes/?page=1&page_size=12"),
  );
  await page.getByRole("button", { name: "Segarkan Catatan" }).click();
  await pending;
  await page.evaluate(
    async (token) => {
      const { useAuthStore } = await import("/src/stores/authStore.ts");
      localStorage.setItem("accessToken", token);
      localStorage.setItem(
        "adminSession",
        JSON.stringify({ accessToken: token, role: "staff" }),
      );
      useAuthStore.setState({
        accessToken: token,
        role: "staff",
        userId: 22,
        isError: false,
        isLoading: false,
      });
    },
    tokenFor("staff", 22),
  );
  await page
    .getByText("Belum ada catatan untuk Anda.", { exact: true })
    .waitFor();
  assert.equal(await page.getByTestId("staff-note-card").count(), 0);
  assert.equal(readRequests(state).length, 0);
  assert.deepEqual(state.errors, []);
});
