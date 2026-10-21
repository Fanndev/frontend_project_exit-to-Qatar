import type { Money, StoredCurrency } from "./currency";

export interface PaymentHistory {
  id: number;
  invoice: number;
  currency: StoredCurrency;
  amount: Money;
  payment_type: "dp" | "full" | "installment" | "refund";
  payment_method: "xendit_qris" | "midtrans_qris" | "midtrans_va" | "manual_qris" | "manual_transfer" | "bank_transfer" | "cash" | "bayar_di_tempat" | "refund";
  status: "pending" | "success" | "failed" | "expired" | "refunded";
  reference?: string;
  note?: string;
  xendit_qr_string?: string;
  transfer_proof?: string;
  verified_at?: string;
}

export interface QRISCreateResponse {
  status: boolean;
  message: string;
  data: {
    ph_id: number;
    qr_string: string;
    amount: number;
    payment_type: string;
  };
}

export interface BankTransferUploadPayload {
  invoice_id: number;
  invoice_number?: string;
  payment_type: "dp" | "full" | "installment";
  transfer_proof: File;
  note?: string;
  amount?: string;
}

export interface GenericPaymentProofPayload {
  invoice_number: string;
  payment_type: "dp" | "full" | "installment";
  payment_method: "manual_qris" | "manual_transfer" | "bank_transfer";
  photo: File;
  amount?: string;
  nama?: string;
  bank_name?: string;
}

export interface QRISStatusResponse {
  status: boolean;
  message: string;
  data: {
    ph_id: number;
    status: "pending" | "success" | "failed" | "expired";
    invoice_status: string;
  };
}
