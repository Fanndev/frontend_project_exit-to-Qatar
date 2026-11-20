import { createContext, useContext } from "react";
import type { TeamApi } from "./teamApi";
import type { NoteInput, StaffNote, TeamRole } from "./teamData";
export type NoteList = {
  ids: string[];
  count: number;
  pages: number;
  loading: boolean;
  error: string;
  page?: number;
};
export type StaffNotesState = {
  api: TeamApi;
  role: TeamRole;
  entities: Record<string, StaffNote>;
  header: NoteList;
  history: NoteList;
  count: number | null;
  countError: string;
  countLoading: boolean;
  selected: string | null;
  detailReady: boolean;
  detailError: string;
  readError: string;
  reading: boolean;
  readStates: Record<string, { loading: boolean; error: string }>;
  refresh: () => Promise<void>;
  loadHistory: (page: number) => Promise<void>;
  open: (id: string) => Promise<void>;
  close: () => void;
  markRead: (id?: string) => Promise<void>;
  create: (input: NoteInput) => Promise<void>;
};
export const StaffNotesContext = createContext<StaffNotesState | null>(null);
export function useStaffNotes() {
  return useContext(StaffNotesContext);
}
