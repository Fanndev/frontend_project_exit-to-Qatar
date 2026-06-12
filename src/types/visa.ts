export interface VisaApplyRequest {
  departure_wave_id: number;
  full_name: string;
  passport_number: string;
  contact_phone: string;
  emergency_phone: string;
  disclaimer: boolean;
  passport_photo?: File | null;
}

export interface VisaPackage {
  id: number;
  full_name: string;
  passport_number: string;
  contact_phone: string;
  emergency_phone: string;
  status: string;
  payment_status: string;
  amount_paid: string | number;
  visa_price: string | number;
  visa_dp: string | number;
  [key: string]: any;
}
