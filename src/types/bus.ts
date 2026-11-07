export interface BusStore {
  isLoading: boolean;
  isError: boolean;
  buses: Bus[];
  getAllData: () => Promise<void>;
  createData: (data: any) => Promise<void>;
  updateData: (data: any) => Promise<void>;
  deleteData: (id: string | number) => Promise<void>;
  deactivateBus: (id: string | number, reason?: string) => Promise<void>;
  reactivateBus: (id: string | number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;
}

export interface Bus {
  id: number;
  package: number;
  package_name: string;
  bus_number: number;
  capacity: number;
  whatsapp_group: string;
  coordinator_name?: string;
  current_count: number;
  is_full: boolean;
  is_active: boolean;
}
