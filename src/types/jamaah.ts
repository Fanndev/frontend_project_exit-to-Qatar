import type { Paket } from "./paket";
import type { Invoice } from "./invoice";

export type JamaahStatus = "registered" | "active" | "departed" | "returned" | "cancelled" | "blacklist" | "switched";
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
  ktp_photo?: string;
  status: JamaahStatus;
  passport_status: DocStatus;
  visa_status: DocStatus;
  seat_number?: number;
  qr_token?: string;
  is_checked_in: boolean;
  check_in_time?: string;
  invoice?: Invoice;
  created_at?: string;
}

export interface JamaahRegistrationPayload {
  package_id: number;
  full_name: string;
  ktp_number: string;
  phone: string;
  email: string;
  domicile: string;
  profession_saudi: string;
  passport_photo: File;
  ktp_photo?: File;
  payment_type: "dp" | "full";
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
