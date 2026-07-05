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
  service_type?: string;
  full_name: string;
  phone?: string;
  ktp_number?: string;
  domicile?: string;
  profession_saudi?: string;
  email?: string;

  // — Gender
  gender?: string;

  // — Birth Info
  place_of_birth?: string;
  date_of_birth?: string;

  // — Passport Info
  passport_number?: string;
  passport_issue_date?: string;
  passport_expiry_date?: string;
  place_of_issue?: string;

  // — Address & Contact
  indonesia_address?: string;
  saudi_address?: string;
  emergency_contact_saudi?: string;
  emergency_contact_indonesia?: string;

  // — Status
  status?: string;
  passport_status?: string;
  visa_status?: string;

  // — Approval tracking
  approved_at?: string;
  approved_by?: number;
  approved_by_name?: string;
  rejection_reason?: string;

  // — Seat
  seat_number?: string | number;
  is_checked_in?: boolean;
  check_in_time?: string;

  // — Departure & Visa Tracking
  departure_date?: string;
  visa_expiry_date?: string;
  visa_days_remaining?: number;

  // — Invoice (flat fields for backward compat)
  invoice_number?: string;
  invoice_status?: string | Date | undefined;

  // — Photos
  passport_photo?: string;
  ktp_photo?: string;

  // — Meta
  created_at?: string | Date | undefined;
}
