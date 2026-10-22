import type { Money } from "./currency";

export interface ServiceStore {
  isLoading: boolean;
  isError: boolean;
  services: Service[];
  getAllData: () => Promise<void>;
  createData: (data: any) => Promise<any>;
  updateData: (data: any) => Promise<any>;
  deleteData: (id: string | number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;
  bulkDeleteData: (ids: (string | number)[]) => Promise<void>;
}

export interface Service {
  id: string | number;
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
  departure_date: string | Date;
  quota: string | number;
  terms_and_conditions: string;
  whatsapp_group: string;
  is_active: string | boolean;
  is_archived?: boolean;
  archived_at?: string | null;
  archived_by?: number | null;
  visa_price?: number;
  visa_dp?: number;
  package_type?: 'full_package' | 'visa_only' | 'reactivation_visa' | 'land_arrangement';
  has_visa_only?: boolean;
  has_full_package?: boolean;
  package_stage?: string;
  is_registration_closed?: boolean;
  registration_closed_reason?: string;
  is_open?: boolean;
  created_at: string | Date | undefined;
  updated_at: string | Date | undefined;
  bus_count?: number;
  total_jamaah?: number;
  checked_in_count?: number;
  sisa_quota?: number;
}
