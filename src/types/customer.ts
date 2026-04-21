export interface CustomerStore {
  isLoading: boolean;
  isError: boolean;
  customers: Customer[];
  getAllData: () => Promise<void>;
  createData: (data: {
    package: number;
    full_name: number;
    ktp_number: number;
    domcile: string;
    profession_saudi: Date;
  }) => Promise<void>;
  updateData: (data: {
    id: string;
    package: number;
    full_name: number;
    ktp_number: number;
    domcile: string;
    profession_saudi: Date;
  }) => Promise<void>;
  deleteData: (id: string | number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;
}

export interface Customer {
  id: string | number;
  package: number;
  package_name: number;
  full_name: number;
  ktp_number: number;
  domcile: string;
  profession_saudi: Date;
  invoice_number: string;
  invoice_status: string | Date | undefined;
  created_at: string | Date | undefined;
}
