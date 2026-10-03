// ─── Status Types ────────────────────────────────────────────────────────────

/** Status lifecycle jamaah (berlaku untuk kedua tipe layanan) */
export type JamaahStatus =
  | "registered"
  | "active"
  | "departed"
  | "returned"
  | "cancelled"
  | "blacklist"
  | "switched"; // auto-only, jangan tampilkan di dropdown manual

/**
 * Progress status khusus untuk layanan Visa Only.
 * Sequential — hanya bisa maju ke tahap berikutnya.
 * Sesuai backend: form/v1/models.py VisaProgressStatus
 */
export type VisaProgressStatus =
  | "form_filled"       // Pengisian Formulir
  | "payment_confirmed" // Konfirmasi Pembayaran (auto saat invoice fully_paid)
  | "doc_verified"      // Verifikasi Dokumen (auto saat passport approved)
  | "data_inputted"     // Input Data ke Sistem
  | "visa_processing"   // Proses Pengajuan Visa
  | "visa_issued";      // Visa Telah Terbit

export interface CustomerStore {
  isLoading: boolean;
  isError: boolean;
  customers: Customer[];
  totalCount?: number;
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
    invoice_number?: string;
    status?: string;
    total_amount?: number;
    dp_amount?: number;
    remaining_amount?: number;
    payment_method?: string;
    pending_payment_method?: string;
    payment_histories?: any[];
  };
  payment_method?: string;
  pending_payment_method?: string;
  payment_histories?: any[];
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
  saudi_address?: string;
  emergency_contact_saudi?: string;
  emergency_contact_indonesia?: string;

  // — Status
  status?: JamaahStatus | string;
  passport_status?: "pending" | "submitted" | "approved" | "rejected" | string;
  /** Hanya terisi jika service_type === 'visa_only' */
  visa_status?: VisaProgressStatus | null;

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
  visa_number?: string;
  visa_status_display?: string;

  // — Invoice (flat fields for backward compat)
  invoice_number?: string;
  invoice_status?: string | Date | undefined;

  // — Photos
  passport_photo?: string;
  ktp_photo?: string;

  // — Meta
  created_at?: string | Date | undefined;
  
  // — Documents
  has_visa_document?: boolean;
  has_ticket_document?: boolean;
  visa_document?: string;
  ticket_document?: string;

  // — H-7 Departure Checklist (Fase Persiapan — tersedia kapan saja)
  checklist_ktp?: boolean;
  checklist_passport?: boolean;
  checklist_payment?: boolean;
  checklist_bus_seat?: boolean | null;        // null = N/A (visa_only)
  checklist_flight_ticket?: boolean | null;   // null = N/A (full_package)
  checklist_visa?: boolean | null;            // null = N/A (full_package)

  // — H-7 Konfirmasi Final (hanya aktif saat is_h7_window = true)
  departure_confirmation?: "pending" | "confirmed" | "unable";
  departure_confirmed_at?: string | null;

  // — Computed dari backend
  days_to_departure?: number | null;
  is_h7_window?: boolean;
  all_checklist_complete?: boolean;
}
