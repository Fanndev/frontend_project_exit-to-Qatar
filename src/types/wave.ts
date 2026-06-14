export interface Wave {
  id: number;
  package: number;
  package_name?: string; // Sometimes APIs return related names
  wave_name: string;
  departure_date: string; // YYYY-MM-DD
  departure_time: string; // HH:MM:SS
  destination: string;
  quota: number;
  price: number;
  dp_amount: number;
  visa_price: number;
  visa_dp: number;
  terms_and_conditions: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WaveRequest {
  package: number;
  wave_name: string;
  departure_date: string;
  departure_time: string;
  destination: string;
  quota: number;
  price: number;
  dp_amount: number;
  visa_price: number;
  visa_dp: number;
  terms_and_conditions?: string;
  is_active: boolean;
}
