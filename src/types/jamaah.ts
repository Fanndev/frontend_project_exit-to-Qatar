import type { Paket } from "./paket";
import type { Invoice } from "./invoice";

export type JamaahStatus = "pending_approval" | "registered" | "active" | "departed" | "returned" | "cancelled" | "blacklist" | "switched" | "rejected";
export type DocStatus = "pending" | "approved";

export interface Jamaah {
  id: number;
  package: Paket;
  package_id?: number;
  bus?: {
    id: number;
    bus_number: number;
    capacity: number;
  };
  full_name: string;
  ktp_number: string;
  phone: string;
  email: string;
  domicile: string;
  profession_saudi: string;
  passport_photo: string;
  passport_photo_endorse?: string;
  ktp_photo?: string;
  flight_ticket?: string;
  social_media_link?: string;

  // Gender
  gender?: string;

  // Birth Info
  place_of_birth?: string;
  date_of_birth?: string;

  // Passport & Visa
  passport_number?: string;
  passport_issue_date?: string;
  passport_expiry_date?: string;
  place_of_issue?: string;

  // Address & Contact
  saudi_address?: string;
  emergency_contact_saudi?: string;
  emergency_contact_indonesia?: string;

  // Status
  status: JamaahStatus;
  passport_status: DocStatus;
  visa_status: DocStatus;

  // Seat & Check-in
  seat_number?: number;
  qr_token?: string;
  is_checked_in: boolean;
  check_in_time?: string;

  // Departure & Visa Tracking
  departure_date?: string;
  visa_expiry_date?: string;
  visa_days_remaining?: number;

  invoice?: Invoice;
  created_at?: string;
}

export interface JamaahRegistrationPayload {
  package_id: number;
  variant_id?: number;
  full_name: string;
  ktp_number: string;
  phone: string;
  email: string;
  domicile: string;
  profession_saudi: string;
  passport_photo: File;
  passport_photo_endorse?: File;
  ktp_photo?: File;
  flight_ticket?: File;
  payment_type: "dp" | "full";
  gender?: string;
  passport_number?: string;
  emergency_contact_indonesia?: string;
  place_of_birth?: string;
  date_of_birth?: string;
  social_media_link?: string;
  service_type?: "full_package" | "visa_only";
  payment_method?: string;

  lat?: number | null;
  lng?: number | null;
  emergency_relation?: string;
  emergency_contact_saudi?: string;
  saudi_address?: string;
  passport_issue_date?: string;
  passport_expiry_date?: string;
  place_of_issue?: string;
  bus_number_input?: number | null;
  seat_number_input?: number | null;
}

export interface JamaahFilterParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  passport_status?: string;
  visa_status?: string;
  package?: string | number;
}

export interface JamaahPagination {
  next: string | null;
  previous: string | null;
  count: number;
  num_pages: number;
}

export interface JamaahListResponse {
  status: boolean;
  message: string;
  data: Jamaah[];
  pagination: JamaahPagination;
}

export interface JamaahDetailResponse {
  status: boolean;
  message: string;
  data: Jamaah;
}
