export interface StaffContact {
  id: number;
  name: string;
  title: string;
  phone: string;
  photo: string | null;
  is_urgent: boolean;
  saudi_shift: string;
  egypt_shift: string;
  wib_shift: string;
  description?: string;
  is_complaint_recipient: boolean;
  order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StaffContactStore {
  isLoading: boolean;
  isError: boolean;
  contacts: StaffContact[];
  getAllContacts: () => Promise<void>;
  createContact: (data: FormData) => Promise<void>;
  updateContact: (id: number, data: FormData) => Promise<void>;
  deleteContact: (id: number) => Promise<void>;
}
