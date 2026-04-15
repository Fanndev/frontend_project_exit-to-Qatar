export interface BusStore {
  isLoading: boolean;
  isError: boolean;
  buses: Bus[];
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
  cancelBus: (id: string | number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;
}

export interface Bus {
  id: number;
  package: number;
  package_name: string;
  bus_number: number;
  capacity: number;
  whatsapp_group: string;
  current_count: number;
  is_full: boolean;
  is_active: boolean;
}
