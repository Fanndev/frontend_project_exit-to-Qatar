import type { AccountReportFormat } from "../utils/reportFormats";

export interface StaffStore {
  isLoading: boolean;
  isSaving: boolean;
  isError: boolean;
  staffs: Staff[];
  directoryStaffs: Staff[];
  count: number | null;
  totalPages: number;
  currentPage: number;
  nextUrl: string | null;
  prevUrl: string | null;
  errorStatus: number | null;
  errorMessage: string;
  query: StaffQuery;
  sessionToken: string;
  viewerRole: AccountRole | null;
  getAllData: (query?: Partial<StaffQuery>, signal?: AbortSignal) => Promise<void>;
  resetDirectory: () => void;
  getDataById: (id: number, signal?: AbortSignal) => Promise<StaffResult>;
  createData: (data: StaffInput) => Promise<StaffResult>;
  updateData: (data: StaffInput & { id: number }) => Promise<StaffResult>;
  deleteData: (id: string | number) => Promise<void>;
  bulkUpdateData: (payload: Pick<Staff, "id" | "is_active">[]) => Promise<void>;
}

export interface Staff {
  id: number;
  username: string;
  email: string;
  role: string;
  is_active: boolean;
  report_format?: AccountReportFormat | null;
}

export type AccountRole = "admin" | "staff";

export interface StaffInput {
  username: string;
  email: string;
  password?: string;
  is_active: boolean;
  role?: AccountRole;
  report_format?: AccountReportFormat | null;
}

export interface StaffFailure {
  ok: false;
  status: number | null;
  message: string;
  fieldErrors: Partial<Record<keyof StaffInput, string>>;
  sessionChanged?: boolean;
}

export type StaffResult = StaffFailure | { ok: true; account: Staff; sessionUpdated: boolean };

export interface StaffQuery {
  search: string;
  role: "all" | AccountRole;
  status: "all" | "active" | "inactive";
  page: number;
}
