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
  payment_type: "dp" | "full";
  transfer_proof: File;
  note?: string;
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
