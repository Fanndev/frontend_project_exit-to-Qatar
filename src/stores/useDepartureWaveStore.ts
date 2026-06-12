import { create } from "zustand";
import { publicApi } from "../services/axios";

export interface DepartureWaveSimple {
  id: number;
  wave_name: string;
  package_name: string;
  departure_date: string;
  visa_price: string;
  visa_dp: string;
}

interface DepartureWaveState {
  simpleWaves: DepartureWaveSimple[];
  isLoading: boolean;
  getSimpleWaves: () => Promise<void>;
}

const useDepartureWaveStore = create<DepartureWaveState>((set) => ({
  simpleWaves: [],
  isLoading: false,

  getSimpleWaves: async () => {
    try {
      set({ isLoading: true });
      const response = await publicApi.get("/v1/departure/waves/simple/");
      const res = response.data;
      const data = res.data ?? res;
      set({ simpleWaves: Array.isArray(data) ? data : [] });
    } catch (e) {
      console.error("Failed to load departure waves", e);
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useDepartureWaveStore;
