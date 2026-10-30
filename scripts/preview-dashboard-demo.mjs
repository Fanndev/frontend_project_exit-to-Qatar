import { createServer } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { demoJsonStore, demoTaskStore, handleDemoTasks } from "./dashboard-demo-tasks.mjs";
import { handleDemoNotes } from "./team-notes-demo.mjs";
import { createFeedbackDemo, feedbackFixtures } from "./feedback-demo.mjs";

export async function startDashboardDemo({ role = "admin", port = 5198, guestPort = 5200, seedPath = ".qa_runtime/dashboard-demo/seed.json" } = {}) {
  if (!["admin", "staff", "guest"].includes(role)) throw new Error("Role demo harus admin, staff atau guest.");
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || [5173, 8000].includes(port)) throw new Error("Gunakan port preview terpisah.");
  if (!Number.isInteger(guestPort) || guestPort < 1024 || guestPort > 65535 || [5173, 8000].includes(guestPort)) throw new Error("Port preview guest tidak valid.");
  const seed = JSON.parse(await readFile(seedPath, "utf8"));
  if (seed.source !== "synthetic-dashboard-preview") throw new Error("Hanya seed sintetis dashboard yang diterima.");
  const id = role === "admin" ? 900001 : 900002;
  const token = "preview." + Buffer.from(JSON.stringify({ user_id: id, role, username: role === "admin" ? "Admin Demo" : "Staff Demo", exp: Math.floor(Date.now() / 1000) + 86400 })).toString("base64url") + ".not-a-real-signature";
  const extras = { actorRole: role, cancelledCount: seed.cancelledCount, monitoring: seed.monitoring, tasks: seed.tasks, residents: seed.residents, departed: seed.departed };
  const tasks = demoTaskStore(path.resolve(seedPath), seed.tasks);
  const notes = demoJsonStore(path.resolve(seedPath) + ".notes.json", "synthetic-team-notes", "notes", seed.notes || []);
  const feedbackStore = demoJsonStore(path.resolve(seedPath) + ".feedback.json", "synthetic-jamaah-feedback", "feedback", feedbackFixtures());
  const feedbackHandler = createFeedbackDemo({ role, port, store: feedbackStore });
  const initialization = `window.__FEEDBACK_PREVIEW__=true;window.__FEEDBACK_FORM_URL__=${JSON.stringify(`http://127.0.0.1:${guestPort}/pesan-dan-kesan`)};` + (role === "guest" ? "localStorage.removeItem('accessToken');localStorage.removeItem('adminSession');" : `window.__DASHBOARD_PREVIEW__=${JSON.stringify(extras).replaceAll("<", "\\u003c")};localStorage.setItem('accessToken',${JSON.stringify(token)});localStorage.setItem('adminSession',${JSON.stringify(JSON.stringify({ accessToken: token, role }))});`);
  let sequence = 0;
  const server = await createServer({
    configFile: false,
    cacheDir: path.resolve(`node_modules/.vite-dashboard-demo-${port}`),
    plugins: [react(), tailwindcss(), {
      name: "isolated-dashboard-demo",
      transformIndexHtml: () => [{ tag: "script", children: initialization, injectTo: "head-prepend" }],
      configureServer(vite) {
        // No upstream proxy, DB, real login or real API mutations. Demo tasks use their own local namespace.
        vite.middlewares.use((request, response, next) => {
          const url = new URL(request.url, "http://127.0.0.1");
          if (url.pathname.startsWith("/__feedback_demo/")) { void feedbackHandler(request, response); return; }
          if (role === "guest" && (url.pathname.startsWith("/__dashboard_demo/") || url.pathname.startsWith("/api/"))) { response.statusCode = 403; response.setHeader("Content-Type", "application/json"); response.end(JSON.stringify({ detail: "Preview guest tidak memiliki akses internal." })); return; }
          if (url.pathname === "/__dashboard_demo/notes") { void handleDemoNotes(request, response, { role, port, store: notes }); return; }
          if (url.pathname.startsWith("/__dashboard_demo/")) { void handleDemoTasks(request, response, { role, port, store: tasks, date: seed.date }); return; }
          if (!url.pathname.startsWith("/api/")) return next();
          response.setHeader("Content-Type", "application/json");
          const send = (data, status = 200) => { response.statusCode = status; response.end(JSON.stringify(data)); };
          if (request.method !== "GET") return send({ detail: "Preview read-only: perubahan database tidak tersedia." }, 405);
          if (url.pathname === "/api/v1/accounts/me/") return send({ id, username: role === "admin" ? "Admin Demo" : "Staff Demo", role, is_active: true });
          if (url.pathname.replace(/\/$/, "") === "/api/v1/admin/reports/dashboard") {
            const data = structuredClone(seed.operational);
            data.last_updated = new Date(Date.parse(seed.date + "T02:00:00Z") + sequence++ * 60000).toISOString();
            if (role === "admin") { Object.assign(data.kpi, seed.financial.kpi); data.payment_distribution = seed.financial.payment_distribution; }
            return send({ status: "success", data });
          }
          if (/reports\/(revenue|packages\/performance)/.test(url.pathname)) {
            if (role !== "admin") return send({ detail: "Laporan keuangan khusus Super Admin." }, 403);
            if (url.pathname.includes("/revenue")) return send({ status: "success", data: seed.revenue[url.searchParams.get("period") || "monthly"] || seed.revenue.monthly });
            const service = url.searchParams.get("service_type");
            return send({ status: "success", data: seed.performance.filter(item => !service || item.service_type === service) });
          }
          return send({ detail: "Endpoint halaman tujuan tidak disimulasikan dalam preview dashboard." }, 404);
        });
      },
    }],
    define: { "import.meta.env.VITE_DASHBOARD_PREVIEW": JSON.stringify("true"), "import.meta.env.VITE_FEEDBACK_PREVIEW": JSON.stringify("true") },
    resolve: { alias: { "@": path.resolve("src") } },
    server: { host: "127.0.0.1", port, strictPort: true },
  });
  await server.listen();
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { values } = parseArgs({ options: { role: { type: "string", default: "admin" }, port: { type: "string", default: "5198" }, 'guest-port': { type: "string", default: "5200" }, seed: { type: "string", default: ".qa_runtime/dashboard-demo/seed.json" } } });
  await startDashboardDemo({ role: values.role, port: Number(values.port), guestPort: Number(values['guest-port']), seedPath: values.seed });
  console.log(`Preview DATA DEMO (${values.role}): http://127.0.0.1:${values.port}/admin/dashboard — database tidak disentuh.`);
}
