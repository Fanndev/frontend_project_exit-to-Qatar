export interface Destination {
  id: number;
  name: string;
  image: string;
  text: string;
  gmaps_url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DestinationPayload {
  name: string;
  text: string;
  gmaps_url: string;
  image: File | string | null;
}

export interface DestinationStore {
  isLoading: boolean;
  isError: boolean;
  destinations: Destination[];
  selectedDestination: Destination | null;
  getAllData: () => Promise<void>;
  getDetailData: (id: number) => Promise<void>;
  createData: (data: DestinationPayload) => Promise<any>;
  updateData: (id: number, data: Partial<DestinationPayload>) => Promise<any>;
  deleteData: (id: number) => Promise<void>;
  setSelectedDestination: (destination: Destination | null) => void;
}
