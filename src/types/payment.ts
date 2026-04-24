export interface PaymentStore {
  isLoading: boolean;
  isError: boolean;
  payments: Payment[];
  getAllData: () => Promise<void>;
  // createData disesuaikan dengan field input pembayaran
  createData: (data: {
    invoice: number;
    amount: string | number;
    payment_type: "dp" | "pelunasan";
    note?: string | null;
  }) => Promise<void>;
  // updateData disesuaikan dengan field yang bisa diubah
  updateData: (data: {
    id: string | number | null;
    status: string;
    note?: string | null;
  }) => Promise<void>;
  deleteData: (id: string | number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;
}

export interface Payment {
  id: number;
  invoice: number; // ID Relasi ke invoice
  invoice_number: string; // Format: INV-20260315-AB12CD
  jamaah_name: string;
  amount: string; // Di JSON berupa string "7000000.00"
  payment_type: "dp" | "full" | "refund" | string;
  payment_method: "xendit_qris" | "bank_transfer" | "refund" | string;
  status: "pending" | "success" | "failed" | "expired" | "refunded" | string;
  reference: string;
  note: string | null;
  xendit_invoice_id: string | null;
  xendit_qr_string: string | null;
  transfer_proof: string | null;
  verified_at: string | null;
  created_at: string; // ISO Date string
}
