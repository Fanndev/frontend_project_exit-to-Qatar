export interface StaffStore {
  isLoading: boolean;
  isError: boolean;
  staffs: Staff[];
  getAllData: () => Promise<void>;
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
  bulkUpdateData: (payload: any[]) => Promise<void>;
}

export interface Staff {
  id: number;
  username: string;
  email: string;
  role: string;
  is_active: boolean;
}
