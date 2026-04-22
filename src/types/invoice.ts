export interface InvoiceStore {
  isLoading: boolean;
  isError: boolean;
  invoices: Invoice[];
  getAllData: () => Promise<void>;
  createData: (data: {
    username: string;
    email: string;
    password: string;
  }) => Promise<void>;
  updateData: (data: {
    id: string | null;
    username: string;
    email: string;
    is_active: boolean;
  }) => Promise<void>;
  deleteData: (id: string | number) => Promise<void>;
  cancelInvoice: (id: string | number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;
  downloadInvoice: (id: string | number) => Promise<void>;
}

export interface Invoice {
  id: string | number;
  invoice_number: number;
  jamaah_name: string;
  package_name: string;
  total_amount: number;
  dp_amount: number;
  remaining_amount: number;
  status: string;
  due_date: Date;
  qr_code: string;
  created_at: string | Date | undefined;
  updated_at: string | Date | undefined;
}
