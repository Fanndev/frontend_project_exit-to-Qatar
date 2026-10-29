export interface Destination {
  id: number;
  title: string;
  image: string | null;
  content?: string;
  map_link: string | null;
  category: string;
  category_display: string;
  place_name: string | null;
  location: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DestinationPayload {
  title: string;
  content: string;
  map_link: string;
  category: string;
  place_name: string;
  location: string;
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
