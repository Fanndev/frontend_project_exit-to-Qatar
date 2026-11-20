import type { Money } from "./currency";

export interface Paket {
  id: number;
  name: string;
  group: string;
  description: string;
  price: number;
  dp: number;
  price_sar?: Money | null;
  price_idr?: Money | null;
  dp_sar?: Money | null;
  dp_idr?: Money | null;
  visa_price_sar?: Money | null;
  visa_price_idr?: Money | null;
  departure_date: string;
  quota: number;
  terms_and_conditions: string;
  whatsapp_group: string;
  is_active: boolean;
  variants?: any[];
  visa_price?: number;
  visa_dp?: number;
  package_type?: 'full_package' | 'visa_only';
  has_full_package?: boolean;
  has_visa_only?: boolean;
  package_stage?: string;
  is_registration_closed?: boolean;
  registration_closed_reason?: string;
  registration_start_date?: string;
  registration_end_date?: string;
  is_open?: boolean;
  current_count?: number; 
  buses?: BusInfo[];
}

export interface BusInfo {
  id: number;
  bus_number: number;
  capacity: number;
  whatsapp_group: string | null;
  status: string;
  current_count: number;
  sisa_capacity: number;
  is_full: boolean;
  jamaah: { 
    full_name: string; 
    seat_number: number | null;
    gender?: string;
    domicile?: string;
    payment_status?: string;
  }[];
}

export interface PaketResponse {
  status: boolean;
  message: string;
  data: Paket[];
  pagination: {
    next: string | null;
    previous: string | null;
    count: number;
    num_pages: number;
  };
}
