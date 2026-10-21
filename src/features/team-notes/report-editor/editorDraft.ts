import { useAuthStore } from "../../../stores/authStore";
import type { Draft, Format, StructuredInput } from "./editorData";
import type { TeamReport } from "../teamData";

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
// Memory only: protects SPA navigation, not a server draft or browser storage.
// Never retain source tokens/snapshots, and discard immediately on account change.
let retained: { owner: string; input: UnsavedInput } | undefined;
let fieldAttempt: { owner: string; input: StructuredInput } | undefined;
export const pendingFieldAttempt = () => fieldAttempt?.owner === identity() ? fieldAttempt.input : undefined;
export const rememberFieldAttempt = (input: StructuredInput) => {
  const frozen = structuredClone(input);
  delete frozen.preview_token;
  fieldAttempt = { owner: identity(), input: frozen };
};
export const clearFieldAttempt = () => { fieldAttempt = undefined; };
type Workflow = "standard" | "hotel";
const saves: Partial<
  Record<Workflow, { owner: string; promise: Promise<TeamReport> }>
> = {};
useAuthStore.subscribe(() => {
  if (retained && retained.owner !== identity()) retained = undefined;
  if (fieldAttempt && fieldAttempt.owner !== identity()) fieldAttempt = undefined;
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
