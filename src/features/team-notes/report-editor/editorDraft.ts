import { useAuthStore } from "../../../stores/authStore";
import type { Draft, Format, StructuredInput } from "./editorData";
import type { TeamReport } from "../teamData";
import { validDate } from "../teamData";
import decodeToken from "../../../utils/decodeToken";
import { readAccountSession } from "../../../utils/staffDirectory";

type UnsavedInput = {
  packageId: string;
  kind: Format | "";
  date: string;
  draft: Draft;
};
const identity = () => {
  const { accessToken, role, userId } = useAuthStore.getState();
  return JSON.stringify([accessToken, role, userId]);
};
// Unsaved drafts remain memory-only. Only an uncertain, validated field request
// survives reload in this tab; never persist credentials or source snapshots.
let retained: { owner: string; input: UnsavedInput } | undefined;
let fieldAttempt: { owner: string; input: StructuredInput } | undefined;
const fieldAttemptKey = "field-finance-pending:v1";
const uuid = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
function sessionBinding() {
  const { accessToken, role, userId } = useAuthStore.getState();
  if (!accessToken || (role !== "admin" && role !== "staff")) return undefined;
  const account = readAccountSession(accessToken);
  const claims = decodeToken(accessToken) as { jti?: unknown };
  if (account?.userId !== userId || typeof claims.jti !== "string" || !claims.jti || claims.jti.length > 128) return undefined;
  return JSON.stringify([userId, role, claims.jti]);
}
function removeStoredFieldAttempt() {
  if (typeof window === "undefined") return;
  try { sessionStorage.removeItem(fieldAttemptKey); } catch { /* Access still stays bound to the current session. */ }
}
function storedFieldInput(value: unknown): value is StructuredInput {
  if (!record(value) || value.input_version !== 2 || !uuid(value.request_id)
    || !Number.isSafeInteger(value.package) || Number(value.package) < 1
    || !["field_1", "field_2"].includes(String(value.report_type))
    || typeof value.report_date !== "string" || !validDate(value.report_date)
    || !record(value.report_data)
    || Object.keys(value).some(key => !["input_version", "request_id", "package", "report_type", "report_date", "report_data"].includes(key))) return false;
  const data = value.report_data;
  if (Object.keys(data).some(key => !["notes", "bus", "transactions", "opening_balances", "cash_checks"].includes(key))) return false;
  if (!Array.isArray(data.transactions) || data.transactions.length > 200
    || !Array.isArray(data.opening_balances) || data.opening_balances.length > 2
    || !Array.isArray(data.cash_checks) || data.cash_checks.length > 2) return false;
  return data.transactions.every(row => record(row) && uuid(row.transaction_id)
    && ["operational_expense", "operational_funding", "operational_return", "payment_link", "cash_payment"].includes(String(row.kind)));
}
function readStoredFieldAttempt(): StructuredInput | undefined {
  if (typeof window === "undefined") return;
  try {
    const raw = sessionStorage.getItem(fieldAttemptKey);
    if (!raw) return;
    const saved: unknown = JSON.parse(raw), owner = sessionBinding();
    if (record(saved) && saved.version === 1 && owner && saved.owner === owner && storedFieldInput(saved.input)) return saved.input;
  } catch { /* Malformed, foreign or unavailable storage never becomes a request. */ }
  removeStoredFieldAttempt();
}
export const pendingFieldAttempt = () => {
  if (fieldAttempt?.owner === identity()) return fieldAttempt.input;
  const input = readStoredFieldAttempt();
  fieldAttempt = input ? { owner: identity(), input } : undefined;
  return input;
};
export const rememberFieldAttempt = (input: StructuredInput) => {
  const frozen: StructuredInput = {
    input_version: input.input_version, request_id: input.request_id, package: input.package,
    report_type: input.report_type, report_date: input.report_date, report_data: structuredClone(input.report_data),
  };
  if (typeof window !== "undefined") {
    try {
      const owner = sessionBinding();
      if (!owner || !storedFieldInput(frozen)) throw new Error("Invalid recovery request");
      const saved = JSON.stringify({ version: 1, owner, input: frozen });
      sessionStorage.setItem(fieldAttemptKey, saved);
      if (sessionStorage.getItem(fieldAttemptKey) !== saved) throw new Error("Recovery was not retained");
    } catch {
      throw new Error("Penyimpanan pemulihan tidak tersedia. Izinkan penyimpanan sesi browser lalu coba simpan lagi. Laporan belum dikirim.");
    }
  }
  fieldAttempt = { owner: identity(), input: frozen };
};
export const clearFieldAttempt = () => { fieldAttempt = undefined; removeStoredFieldAttempt(); };
type Workflow = "standard" | "hotel";
const saves: Partial<
  Record<Workflow, { owner: string; promise: Promise<TeamReport> }>
> = {};
useAuthStore.subscribe(() => {
  if (retained && retained.owner !== identity()) retained = undefined;
  if (fieldAttempt && fieldAttempt.owner !== identity()) clearFieldAttempt();
  else if (!fieldAttempt) readStoredFieldAttempt();
  for (const kind of Object.keys(saves) as Workflow[])
    if (saves[kind]?.owner !== identity()) delete saves[kind];
});
export const readEditorDraft = () =>
  retained?.owner === identity() ? retained.input : undefined;
export const rememberEditorDraft = (input: UnsavedInput) => {
  retained = { owner: identity(), input };
};
export const discardEditorDraft = () => {
  retained = undefined;
};
// Keep one operation (including its result) until a mounted editor consumes it.
// Leaving/reopening cannot start a second write or lose a completed response.
export const pendingEditorSave = (workflow: Workflow = "standard") =>
  saves[workflow]?.owner === identity() ? saves[workflow].promise : undefined;
export function beginEditorSave(
  request: () => Promise<TeamReport>,
  workflow: Workflow = "standard",
) {
  const existing = pendingEditorSave(workflow);
  if (existing) return existing;
  const promise = request();
  saves[workflow] = { owner: identity(), promise };
  return promise;
}
export function consumeEditorSave(
  promise: Promise<TeamReport>,
  workflow: Workflow = "standard",
) {
  if (pendingEditorSave(workflow) !== promise) return false;
  delete saves[workflow];
  return true;
}
