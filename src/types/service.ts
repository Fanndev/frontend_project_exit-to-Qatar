export interface ServiceStore {
  isLoading: boolean;
  isError: boolean;
  services: Service[];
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
  bulkUpdateData: (payload: any[]) => Promise<void>;
}

export interface Service {
  id: string | number;
  name: string;
  group: string;
  description: string;
  price: number;
  dp: number;
  departure_date: string | Date;
  quota: string | number;
  max_bus: string | number;
  terms_and_conditions: string;
  whatsapp_group: string;
  is_active: string | boolean;
  created_at: string | Date | undefined;
  updated_at: string | Date | undefined;
}
