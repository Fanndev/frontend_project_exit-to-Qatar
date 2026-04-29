export interface Invoice {
  id: number;
  invoice_number: string;
  total_amount: number;
  dp_amount: number;
  remaining_amount: number;
  status: "pending" | "dp_paid" | "fully_paid" | "cancelled" | "refunded";
  due_date: string;
  jamaah_id?: number;
}

export interface PaymentHistory {
  id: number;
  invoice: number;
  amount: number;
  payment_type: "dp" | "full" | "refund";
  payment_method: "xendit_qris" | "bank_transfer" | "refund";
  status: "pending" | "success" | "failed" | "expired" | "refunded";
  reference?: string;
  note?: string;
  xendit_qr_string?: string;
  transfer_proof?: string;
}
