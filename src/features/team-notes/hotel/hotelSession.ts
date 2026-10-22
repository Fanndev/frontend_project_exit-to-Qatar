import { useAuthStore } from "../../../stores/authStore";
import type { TeamReport } from "../teamData";
import { newHotelDraft, type HotelDraft } from "./hotelData";

const owner = () => {
  const s = useAuthStore.getState();
  return JSON.stringify([s.accessToken, s.userId, s.role]);
};
let retained:
  | {
      owner: string;
      draft: HotelDraft;
      last?: TeamReport;
      attempt?: { key: string; id: string };
    }
  | undefined;
useAuthStore.subscribe(() => {
  if (retained?.owner !== owner()) retained = undefined;
});
export function hotelSession() {
  if (!retained || retained.owner !== owner())
    retained = { owner: owner(), draft: newHotelDraft() };
  return retained;
}
export function rememberHotelDraft(draft: HotelDraft) {
  hotelSession().draft = draft;
}
export function hotelRequestId(draft: HotelDraft) {
  const session = hotelSession(),
    key = JSON.stringify(draft);
  if (session.attempt?.key !== key)
    session.attempt = { key, id: crypto.randomUUID() };
  return session.attempt.id;
}
export function rememberHotelSave(report: TeamReport) {
  const session = hotelSession();
  session.draft = newHotelDraft();
  session.last = report;
  session.attempt = undefined;
  return session.draft;
}
