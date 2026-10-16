import { useAuthStore } from "../../../stores/authStore";
import type { Draft, Format } from "./editorData";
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
let save: { owner: string; promise: Promise<TeamReport> } | undefined;
useAuthStore.subscribe(() => {
  if (retained && retained.owner !== identity()) retained = undefined;
  if (save && save.owner !== identity()) save = undefined;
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
export const pendingEditorSave = () =>
  save?.owner === identity() ? save.promise : undefined;
export function beginEditorSave(request: () => Promise<TeamReport>) {
  const existing = pendingEditorSave();
  if (existing) return existing;
  const promise = request();
  save = { owner: identity(), promise };
  return promise;
}
export function consumeEditorSave(promise: Promise<TeamReport>) {
  if (pendingEditorSave() !== promise) return false;
  save = undefined;
  return true;
}
