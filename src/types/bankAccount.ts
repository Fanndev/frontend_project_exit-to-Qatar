export interface BankAccountStore {
  isLoading: boolean;
  isError: boolean;
  bankAccounts: BankAccount[];
  getAllData: () => Promise<void>;
  createData: (data: any) => Promise<void>;
  updateData: (data: any) => Promise<void>;
  deleteData: (id: string | number) => Promise<void>;
}

export interface BankAccount {
  id: number;
  bank_name: string;
  custom_bank_name?: string;
  display_bank_name?: string;
  account_number: string;
  account_holder_name: string;
  is_active: boolean;
  is_default: boolean;
  notes: string;
}
