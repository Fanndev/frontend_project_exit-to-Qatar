import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const runtime = { body: [], calls: [], failure: null, get: null };
globalThis.destinationTest = runtime;
const bundle = await build({
  entryPoints: ["src/stores/destinationStore.ts"], bundle: true, write: false, platform: "node", format: "esm",
  plugins: [{ name: "http-boundary", setup(builder) {
    builder.onResolve({ filter: /services\/axios|utils\/handleError|react-toastify/ }, args => ({ path: args.path, namespace: "boundary" }));
    builder.onLoad({ filter: /.*/, namespace: "boundary" }, args => ({ contents: args.path.includes("axios")
      ? 'export const publicApi = {get: async url => { const rt = globalThis.destinationTest; rt.calls.push(url); if (rt.get) return rt.get(url); if (rt.failure) throw rt.failure; return {data: rt.body}; }}; export default publicApi;'
      : args.path.includes("handleError") ? 'export const handleApiError = () => {};'
      : 'export const toast = {success: () => {}};', loader: "js" }));
  } }],
});
const { default: store } = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const record = { id: 2, title: "[DEMO] Informasi qatar", category: "qatar", image: null, location: null, place_name: "[DEMO] Lokasi contoh", is_active: true };
beforeEach(() => { runtime.body = []; runtime.calls = []; runtime.failure = null; runtime.get = null; store.setState({ destinations: [], selectedDestination: null, isLoading: false, isError: false }); });

test("public listing keeps exact server IDs, titles and absent photos without substituting static cards", async () => {
  runtime.body = [record];
  await store.getState().getAllData();
  assert.deepEqual(runtime.calls, ["/v1/informasi-terkini/"]);
  assert.deepEqual(store.getState().destinations, [record]);
  assert.equal(store.getState().isError, false);
});

test("listing supports the backend pagination envelope as well as DRF results", async () => {
  for (const body of [{status: true, data: [record], pagination: {count: 1}}, {results: [record], count: 1}]) {
    runtime.body = body;
    await store.getState().getAllData();
    assert.deepEqual(store.getState().destinations, [record]);
    assert.equal(store.getState().isError, false);
  }
});

test("failed or malformed responses clear stale articles and remain errors rather than empty successes", async () => {
  for (const body of [{detail: "Invalid response"}, {status: false, data: []}]) {
    store.setState({destinations: [record]});
    runtime.body = body;
    await store.getState().getAllData();
    assert.deepEqual(store.getState().destinations, []);
    assert.equal(store.getState().isError, true);
  }
  runtime.failure = new Error("Offline");
  await store.getState().getAllData();
  assert.equal(store.getState().isLoading, false);
  assert.equal(store.getState().isError, true);
});


test("detail errors never invent a local article with the requested server ID", async () => {
  store.setState({selectedDestination: record});
  runtime.failure = new Error("Not found");
  await store.getState().getDetailData(101);
  assert.equal(store.getState().selectedDestination, null);
  assert.equal(store.getState().isError, true);
});

test("the latest detail request wins when an older response arrives late", async () => {
  let finishOld;
  runtime.get = url => url.endsWith("/2/") ? new Promise(resolve => {finishOld = resolve;}) : Promise.resolve({data: {...record, id: 3, title: "Latest server article"}});
  const old = store.getState().getDetailData(2);
  await store.getState().getDetailData(3);
  finishOld({data: record});
  await old;
  assert.equal(store.getState().selectedDestination.id, 3);
});
