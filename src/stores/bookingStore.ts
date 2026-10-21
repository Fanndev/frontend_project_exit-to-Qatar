import { create } from "zustand";
import type { Paket } from "../types/paket";
import type { Jamaah } from "../types/jamaah";
import type { Invoice } from "../types/invoice";

interface BookingState {
  selectedPaket: Paket | null;
  currentJamaah: Jamaah | null;
  currentInvoice: Invoice | null;
  registrationToken: string | null;
  bookingVersion: number;
  setRegistration: (response: any) => void;
  
  setSelectedPaket: (paket: Paket) => void;
  setCurrentJamaah: (jamaah: Jamaah) => void;
  setCurrentInvoice: (invoice: Invoice) => void;
  resetBooking: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  selectedPaket: null,
  currentJamaah: null,
  currentInvoice: null,
  registrationToken: null,
  bookingVersion: 0,

  setRegistration: (response) => set((state) => ({
    currentJamaah: response.data,
    currentInvoice: response.data?.invoice ?? null,
    registrationToken: response.data?.id && response.data?.invoice?.id &&
      response.data?.invoice?.invoice_number && typeof response.registration_token === 'string'
      ? response.registration_token : null,
    bookingVersion: state.bookingVersion + 1,
  })),

  setSelectedPaket: (paket) => set((state) => ({ selectedPaket: paket, currentJamaah: null, currentInvoice: null, registrationToken: null, bookingVersion: state.bookingVersion + 1 })),
  setCurrentJamaah: (jamaah) => set((state) => state.currentJamaah?.id === jamaah.id
    ? { currentJamaah: jamaah }
    : { currentJamaah: jamaah, currentInvoice: null, registrationToken: null, bookingVersion: state.bookingVersion + 1 }),
  setCurrentInvoice: (invoice) => set((state) => state.currentInvoice?.id === invoice.id && state.currentInvoice.invoice_number === invoice.invoice_number && state.currentInvoice.currency === invoice.currency
    ? { currentInvoice: invoice }
    : { currentInvoice: invoice, registrationToken: null, bookingVersion: state.bookingVersion + 1 }),
  resetBooking: () => set((state) => ({ selectedPaket: null, currentJamaah: null, currentInvoice: null, registrationToken: null, bookingVersion: state.bookingVersion + 1 })),
}));
