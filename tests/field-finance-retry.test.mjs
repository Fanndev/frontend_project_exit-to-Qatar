import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const listeners = [];
globalThis.fieldRetry = { auth: { accessToken: "owner", role: "staff", userId: 2 }, listeners };
const output = await build({
  stdin: { contents: `export * from './src/features/team-notes/teamApi';
    export * from './src/features/team-notes/report-editor/editorDraft';
    export {newDraft, fieldErrors} from './src/features/team-notes/report-editor/editorData';
    export {copyReportText} from './src/features/team-notes/reportClipboard';`, resolveDir: process.cwd() },
  bundle: true, platform: "node", format: "esm", write: false,
  plugins: [{ name: "http-session-boundary", setup(b) {
    b.onResolve({ filter: /services\/axios$|stores\/authStore$/ }, args => ({ path: args.path, namespace: "boundary" }));
    b.onLoad({ filter: /.*/, namespace: "boundary" }, args => ({ contents: args.path.includes("axios")
      ? "export default {request: config => globalThis.fieldRetry.http(config)}"
      : "export const useAuthStore={getState:()=>globalThis.fieldRetry.auth,subscribe:fn=>globalThis.fieldRetry.listeners.push(fn)}" }));
  } }],
});
const model = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString("base64")}`);
const newApi = () => model.createTeamApi("owner", "staff", new AbortController().signal);
const requestId = "680c184b-f872-4f56-92ea-e463cd86bdbc";
const entryId = "1d8c61ab-b151-4365-93f2-3ff7497d6601";
const draft = () => ({ ...model.newDraft("field_2"), finance: { request_id: requestId,
  transactions: [{ transaction_id: entryId, kind: "operational_funding", occurred_on: "2026-10-20",
    currency: "SAR", description: "Dana penugasan", amount: "100.10" }], opening_balances: [], cash_checks: [] } });
const report = { id: "saved-field", title: "Laporan server", body: "", package_label: "Paket QA", package: 12,
  report_type: "field_2", schema_version: 2, report_date: "2026-10-21", author: 2, author_name: "Staff QA",
  created_at: "2026-10-21T00:00:00Z", report_data: {}, source_snapshot: {}, context_snapshot: {},
  result: { finance: { transactions: [], by_currency: {}, cash_balances: {} } } };
const response = () => ({ data: { status: true, data: structuredClone(report), replayed: true } });
const save = (api, input, token = "preview") => api.editor.save(12, "field_2", "2026-10-21", input, token);

test("uncertain finance attempts freeze the validated payload across navigation and clear with session or success", () => {
  const input = { input_version: 2, request_id: requestId, package: 12, report_type: "field_2", report_date: "2026-10-21",
    preview_token: "do-not-retain", report_data: { transactions: [{ transaction_id: entryId, amount: "100.10" }] } };
  model.rememberFieldAttempt(input);
  input.report_data.transactions[0].amount = "999.00";
  assert.equal(model.pendingFieldAttempt().report_data.transactions[0].amount, "100.10");
  assert.equal(model.pendingFieldAttempt().preview_token, undefined);
  model.discardEditorDraft();
  assert.equal(model.pendingFieldAttempt().request_id, requestId);
  model.clearFieldAttempt();
  assert.equal(model.pendingFieldAttempt(), undefined);
  model.rememberFieldAttempt(input);
  globalThis.fieldRetry.auth = { accessToken: "other", role: "staff", userId: 3 };
  listeners.forEach(notify => notify());
  assert.equal(model.pendingFieldAttempt(), undefined);
  globalThis.fieldRetry.auth = { accessToken: "owner", role: "staff", userId: 2 };
  listeners.forEach(notify => notify());
});

test("timeout and navigation retry reuse the original request and transaction identities with refreshed preview only", async () => {
  const calls = [];
  globalThis.fieldRetry.http = async config => {
    calls.push(config);
    if (calls.length === 1) throw new Error("Timeout after server commit");
    return response();
  };
  const input = draft();
  model.rememberEditorDraft({ packageId: "12", kind: "field_2", date: "2026-10-21", draft: input });
  const operation = model.beginEditorSave(() => save(newApi(), input));
  await assert.rejects(operation, /Timeout/);
  assert.equal(model.consumeEditorSave(operation), true);
  const restored = model.readEditorDraft();
  const result = await save(newApi(), restored.draft, "refreshed-preview");
  assert.equal(result.id, report.id);
  assert.equal(calls.length, 2);
  for (const config of calls) {
    assert.equal(config.method, "post");
    assert.equal(config.url, "/v1/admin/reports/team-reports/");
    assert.equal(config.headers.Authorization, "Bearer owner");
    assert.equal(config.data.input_version, 2);
    assert.equal(config.data.request_id, requestId);
    assert.equal(config.data.report_data.transactions[0].transaction_id, entryId);
    assert.equal(config.data.report_data.transactions[0].amount, "100.10");
  }
  assert.deepEqual(calls[1].data, { ...calls[0].data, preview_token: "refreshed-preview" });
  model.discardEditorDraft();
});

test("pending navigation shares one save; copying or failed refresh never posts a second financial report", async () => {
  let release;
  const calls = [];
  globalThis.fieldRetry.http = config => {
    calls.push(config);
    if (config.method === "get") return Promise.reject(new Error("Refresh unavailable"));
    return new Promise(resolve => { release = resolve; });
  };
  const api = newApi(), input = draft();
  const operation = model.beginEditorSave(() => save(api, input));
  const resumed = model.beginEditorSave(() => save(newApi(), input));
  assert.equal(resumed, operation);
  assert.equal(calls.length, 1);
  release(response());
  const saved = await operation;
  assert.equal(model.consumeEditorSave(operation), true);
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {
    clipboard: { writeText: async () => { throw new Error("Clipboard denied"); } },
  } });
  try {
    assert.equal(await model.copyReportText(saved.title), false);
    await assert.rejects(api.report(saved.id), /Refresh unavailable/);
    assert.equal(calls.filter(config => config.method === "post").length, 1);
    assert.equal(model.pendingEditorSave(), undefined);
  } finally { delete globalThis.navigator; }
});

test("account switches clear financial drafts and reject the old session's late save response", async () => {
  let release;
  const calls = [];
  globalThis.fieldRetry.http = config => { calls.push(config); return new Promise(resolve => { release = resolve; }); };
  const api = newApi(), input = draft();
  model.rememberEditorDraft({ packageId: "12", kind: "field_2", date: "2026-10-21", draft: input });
  const operation = model.beginEditorSave(() => save(api, input));
  globalThis.fieldRetry.auth = { accessToken: "other", role: "staff", userId: 3 };
  listeners.forEach(notify => notify());
  assert.equal(model.readEditorDraft(), undefined);
  assert.equal(model.pendingEditorSave(), undefined);
  release(response());
  await assert.rejects(operation, /Sesi berubah/);
  await assert.rejects(save(api, input), /Sesi berubah/);
  assert.equal(calls.length, 1);
  globalThis.fieldRetry.auth = { accessToken: "owner", role: "staff", userId: 2 };
  listeners.forEach(notify => notify());
});
