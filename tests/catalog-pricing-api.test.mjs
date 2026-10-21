import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const runtime = { token: "operator-one", role: "admin", calls: [], successes: [], post: async () => ({ data: { id: 42 } }), patch: async () => ({ data: { id: 42 } }) };
globalThis.__catalogPricingApi = runtime;
const bundle = await build({
  entryPoints: ["src/stores/serviceStore.ts"], bundle: true, write: false, platform: "node", format: "esm",
  plugins: [{ name: "http-boundary", setup(builder) {
    builder.onResolve({ filter: /services\/axios|stores\/authStore|\.\/authStore|utils\/handleError|react-toastify/ }, args => ({ path: args.path, namespace: "boundary" }));
    builder.onLoad({ filter: /.*/, namespace: "boundary" }, args => ({ contents: args.path.includes("axios")
      ? 'const api = Object.fromEntries(["get", "post", "patch"].map(method => [method, (...args) => { const rt = globalThis.__catalogPricingApi; rt.calls.push({method, url: args[0], payload: args[1], config: args[2]}); return method === "get" ? Promise.resolve({data: []}) : rt[method](...args); }])); export default api;'
      : args.path.includes("authStore") ? 'export const useAuthStore = { getState: () => ({ accessToken: globalThis.__catalogPricingApi.token, role: globalThis.__catalogPricingApi.role }) };'
      : args.path.includes("handleError") ? 'export const handleApiError = () => {};'
      : 'export const toast = {success: message => globalThis.__catalogPricingApi.successes.push(message)};', loader: "js" }));
  } }],
});
const { default: store } = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
beforeEach(() => { runtime.calls = []; runtime.successes = []; runtime.token = "operator-one"; runtime.role = "admin"; runtime.post = runtime.patch = async () => ({ data: { id: 42 } }); });

test("failed package saves preserve the server field errors for the form and never report success", async () => {
  const failure = { response: { status: 400, data: { price_sar: ["Tarif ditolak"] } } };
  runtime.post = runtime.patch = async () => { throw failure; };
  await assert.rejects(store.getState().createData({ price_sar: "1500.25" }), error => error === failure);
  await assert.rejects(store.getState().updateData({ id: 42, price_sar: "1500.25" }), error => error === failure);
  assert.deepEqual(runtime.successes, []);
  assert.equal(store.getState().isLoading, false);
});

test("package PATCH preserves decimal strings and captures the submitting account", async () => {
  await store.getState().updateData({ id: 42, price_sar: "1550.25", dp_sar: null });
  const request = runtime.calls.find(call => call.method === "patch");
  assert.equal(request.url, "/v1/paket/42/");
  assert.equal(request.payload.price_sar, "1550.25");
  assert.equal(request.payload.dp_sar, null);
  assert.equal("id" in request.payload, false);
  assert.equal(request.config?.headers?.Authorization, "Bearer operator-one");
});

test("late package save from an old account cannot show success or refresh its data", async () => {
  let finish;
  runtime.patch = () => new Promise(resolve => { finish = resolve; });
  const save = store.getState().updateData({ id: 42, price_sar: "1550.25" });
  runtime.token = "operator-two";
  runtime.role = "staff";
  finish({ data: { id: 42 } });
  assert.equal(await save, undefined);
  assert.deepEqual(runtime.successes, []);
  assert.equal(runtime.calls.filter(call => call.method === "get").length, 0);
});
