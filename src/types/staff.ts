export interface StaffStore {
  isLoading: boolean;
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
  createData: (data: {
    username: string;
    email: string;
    password: string;
  }) => Promise<void>;
  updateData: (data: {
    id: string | null;
    username: string;
    email: string;
    password: string;
    is_active: boolean;
  }) => Promise<void>;
  deleteData: (id: string | number) => Promise<void>;
  bulkUpdateData: (payload: Pick<Staff, "id" | "is_active">[]) => Promise<void>;
}

export interface Staff {
  id: number;
  username: string;
  email: string;
  role: string;
  is_active: boolean;
}

export type AccountRole = "admin" | "staff";

export interface StaffQuery {
  search: string;
  role: "all" | AccountRole;
  status: "all" | "active" | "inactive";
  page: number;
}
