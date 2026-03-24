export interface StaffStore {
  isLoading: boolean;
  isError: boolean;
  staff: Staff[];
  getAllData: () => Promise<void>;
}

export interface Staff {
  id: number;
  username: string;
  email: string;
  role: string;
  is_active: boolean;
}

export interface StaffForm {
  id: string;
  name: string; // Pastikan ini ada dan ejaannya sama (case-sensitive)
  role: string;
}
