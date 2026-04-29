export interface CustomerStore {
  isLoading: boolean;
  isError: boolean;
  customers: Customer[];
  getAllData: () => Promise<void>;
  createData: (data: any) => Promise<void>;
  updateData: (data: any) => Promise<void>;
  deleteData: (id: string | number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;
  checkInByQR: (qrToken: string) => Promise<any>;
}

export interface Customer {
  id: string | number;
  // — Relations
  package?: {
    id: number;
    name: string;
    group?: string;
    departure_date?: string;
  };
  package_id?: number;
  package_name?: string;
  bus?: {
    id: number;
    bus_number?: string;
    plate_number?: string;
  };
  invoice?: {
    id: number;
    status?: string;
    total_amount?: number;
  };
  // — Identity
  full_name: string;
  phone?: string;
  ktp_number?: string;
  domcile?: string;
  profession_saudi?: string;
  // — Status
  status?: string;
  passport_status?: string;
  visa_status?: string;
  // — Seat
  seat_number?: string | number;
  is_checked_in?: boolean;
  check_in_time?: string;
  // — Invoice (flat fields for backward compat)
  invoice_number?: string;
  invoice_status?: string | Date | undefined;
  // — Meta
  created_at?: string | Date | undefined;
}
