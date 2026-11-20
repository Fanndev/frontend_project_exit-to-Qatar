/**
 * Domain Standardization: Customer is an alias for Jamaah.
 * Follows AGENTS.md rule: "Always use jamaah (with 'h' at the end)"
 */
import type { Jamaah, JamaahStatus as JamaahLifecycleStatus } from "./jamaah";

export type {
  Jamaah,
  JamaahStatus,
  JamaahRegistrationPayload,
  JamaahFilterParams,
  JamaahPagination,
  JamaahListResponse,
  JamaahDetailResponse,
} from "./jamaah";

export type Customer = Jamaah & {
  // Backward compatibility convenience properties
  payment_method?: string;
  pending_payment_method?: string;
  payment_histories?: any[];
  approved_at?: string;
  approved_by?: number;
  approved_by_name?: string;
  rejection_reason?: string;
  visa_number?: string;
  visa_status_display?: string;
  invoice_number?: string;
  invoice_status?: any;
  has_visa_document?: boolean;
  has_ticket_document?: boolean;
  visa_document?: string;
  ticket_document?: string;
  checklist_ktp?: boolean;
  checklist_passport?: boolean;
  checklist_payment?: boolean;
  checklist_bus_seat?: boolean | null;
  checklist_flight_ticket?: boolean | null;
  checklist_visa?: boolean | null;
  departure_confirmation?: "pending" | "confirmed" | "unable";
  departure_confirmed_at?: string | null;
  days_to_departure?: number | null;
  is_h7_window?: boolean;
  all_checklist_complete?: boolean;
};

export type VisaProgressStatus =
  | "form_filled"
  | "payment_confirmed"
  | "doc_verified"
  | "data_inputted"
  | "visa_processing"
  | "visa_issued";

export type CustomerServiceType = 'paket' | 'visa-only' | 'reactivation' | 'paket-la';

