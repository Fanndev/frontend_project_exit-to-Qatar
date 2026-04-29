import { create } from "zustand";
import type { Paket } from "../types/paket";
import type { Jamaah } from "../types/jamaah";
import type { Invoice } from "../types/invoice";

interface BookingState {
  selectedPaket: Paket | null;
  currentJamaah: Jamaah | null;
  currentInvoice: Invoice | null;
  
  setSelectedPaket: (paket: Paket) => void;
  setCurrentJamaah: (jamaah: Jamaah) => void;
  setCurrentInvoice: (invoice: Invoice) => void;
  resetBooking: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  selectedPaket: null,
  currentJamaah: null,
  currentInvoice: null,

  setSelectedPaket: (paket) => set({ selectedPaket: paket }),
  setCurrentJamaah: (jamaah) => set({ currentJamaah: jamaah }),
  setCurrentInvoice: (invoice) => set({ currentInvoice: invoice }),
  resetBooking: () => set({ selectedPaket: null, currentJamaah: null, currentInvoice: null }),
}));
