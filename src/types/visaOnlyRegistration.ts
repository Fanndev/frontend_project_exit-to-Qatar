import type { Currency, Money } from "./currency";
import type { Invoice } from "./invoice";
import type { Jamaah } from "./jamaah";

export interface VisaOnlyVariant {
  id: number;
  package?: number;
  name: string;
  variant_type: string;
  is_active: boolean;
  duration_days?: number | null;
  benefits?: string[];
  price_sar?: Money | null;
  price_idr?: Money | null;
  hotel_aziziyyah_price_sar?: Money | null;
  hotel_aziziyyah_price_idr?: Money | null;
}

export interface VisaOnlyRegistrationRequest {
  package: number;
  variant: number;
  full_name: string;
  gender: "male" | "female";
  phone: string;
  email: string;
  ktp_number: string;
  currency: Currency;
  passport_number: string;
  place_of_birth: string;
  date_of_birth: string;
  passport_expiry_date: string;
  passport_photo: File;
  flight_ticket: File;
  visa_application_date: string;
  visa_flight_departure_at: string;
  flight_timezone: string;
  flight_number: string;
  flight_origin: string;
  flight_destination: string;
  payment_type: "full";
  include_hotel_aziziyyah: boolean;
}

export type VisaOnlyDraft = Omit<
  VisaOnlyRegistrationRequest,
  | "gender"
  | "currency"
  | "passport_photo"
  | "flight_ticket"
  | "visa_flight_departure_at"
  | "payment_type"
> & {
  gender: string;
  currency: Currency | "";
  passport_photo: File | null;
  flight_ticket: File | null;
  flight_local_departure: string;
};

export interface VisaOnlyRegistrationResponse {
  message: string;
  registration_token: string;
  data: Omit<Jamaah, "package" | "invoice" | "service_type"> & {
    package: number;
    variant: number;
    service_type: "visa_only";
    invoice: Invoice;
  };
}
