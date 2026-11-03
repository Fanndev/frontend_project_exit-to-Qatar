import { create } from "zustand";
import { publicApi, guestApi } from "../services/axios";

export interface GuestRegistrationItem {
  jamaah_id: number;
  package_name: string | null;
  service_type: string;
  departure_date: string | null;
  status: string;
}

export interface GuestSessionState {
  sessionToken: string | null;
  expiresAt: string | null;
  expiresIn: number | null;
  selectedJamaahId: number | null;
  registrations: GuestRegistrationItem[];
  isMatching: boolean;
  isSelecting: boolean;
  error: string | null;
  errorCode: string | null;

  // Actions
  matchNik: (rawNik: string) => Promise<{ success: boolean; data?: any; error?: string; errorCode?: string; registrations?: any[] }>;
  selectRegistration: (jamaahId: number) => Promise<boolean>;
  setSession: (token: string, jamaahId?: number | null, registrations?: GuestRegistrationItem[]) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
}

export const useGuestSessionStore = create<GuestSessionState>((set, get) => ({
  sessionToken: null,
  expiresAt: null,
  expiresIn: null,
  selectedJamaahId: null,
  registrations: [],
  isMatching: false,
  isSelecting: false,
  error: null,
  errorCode: null,

  matchNik: async (rawNik: string) => {
    // 1. Normalisasi NIK: string 16 digit ASCII, hanya trim spasi di tepi
    const nik = typeof rawNik === "string" ? rawNik.trim() : "";
    if (!/^\d{16}$/.test(nik)) {
      const errMessage = "NIK harus terdiri dari tepat 16 digit angka.";
      set({ error: errMessage, errorCode: "INVALID_NIK" });
      return { success: false, error: errMessage, errorCode: "INVALID_NIK" };
    }

    set({ isMatching: true, error: null, errorCode: null });
    try {
      const response = await publicApi.post("/v1/guest/session/", { ktp_number: nik });
      const resData = response.data?.data;
      if (!resData || !resData.guest_session) {
        throw new Error("Gagal memulai sesi guest.");
      }

      set({
        sessionToken: resData.guest_session,
        expiresAt: resData.expires_at || null,
        expiresIn: resData.expires_in ?? 1800,
        selectedJamaahId: resData.selected_jamaah_id || null,
        registrations: Array.isArray(resData.registrations) ? resData.registrations : [],
        isMatching: false,
        error: null,
        errorCode: null,
      });

      return { success: true, data: resData, registrations: resData.registrations || [] };
    } catch (err: any) {
      const status = err.response?.status;
      const respData = err.response?.data;
      const code = respData?.code || (status === 401 ? "GUEST_MATCH_FAILED" : status === 429 ? "GUEST_RATE_LIMITED" : "UNKNOWN_ERROR");
      
      let message = "Terjadi kesalahan saat memeriksa data NIK. Silakan coba lagi.";
      if (status === 401 || code === "GUEST_MATCH_FAILED") {
        message = "Data tidak cocok atau pendaftaran tidak ditemukan. Periksa kembali NIK Anda atau hubungi admin.";
      } else if (status === 429 || code === "GUEST_RATE_LIMITED") {
        message = "Terlalu banyak percobaan. Silakan tunggu beberapa saat sebelum mencoba kembali.";
      } else if (status === 503 || code === "GUEST_SERVICE_UNAVAILABLE") {
        message = "Layanan guest sementara tidak tersedia. Silakan hubungi admin agensi.";
      } else if (respData?.message) {
        message = respData.message;
      }

      // Bersihkan sesi jika gagal
      set({
        sessionToken: null,
        expiresAt: null,
        expiresIn: null,
        selectedJamaahId: null,
        registrations: [],
        isMatching: false,
        error: message,
        errorCode: code,
      });

      return { success: false, error: message, errorCode: code };
    }
  },

  selectRegistration: async (jamaahId: number) => {
    const currentToken = get().sessionToken;
    if (!currentToken) {
      set({ error: "Sesi guest belum aktif. Masukkan NIK terlebih dahulu.", errorCode: "NO_SESSION" });
      return false;
    }

    set({ isSelecting: true, error: null, errorCode: null });
    try {
      // POST guest/session/select/ dengan header X-Guest-Session
      const response = await guestApi.post("/v1/guest/session/select/", {
        jamaah_id: jamaahId,
      });

      const resData = response.data?.data;
      if (!resData || !resData.guest_session) {
        throw new Error("Gagal memilih pendaftaran.");
      }

      // Backend me-rotasi token! Token lama segera digantikan dengan token baru
      set({
        sessionToken: resData.guest_session,
        expiresAt: resData.expires_at || get().expiresAt,
        expiresIn: resData.expires_in ?? get().expiresIn,
        selectedJamaahId: resData.selected_jamaah_id || jamaahId,
        registrations: Array.isArray(resData.registrations) ? resData.registrations : get().registrations,
        isSelecting: false,
        error: null,
        errorCode: null,
      });

      return true;
    } catch (err: any) {
      const msg = err.response?.data?.message || "Gagal memilih pendaftaran.";
      set({ isSelecting: false, error: msg, errorCode: err.response?.data?.code || "SELECT_FAILED" });
      return false;
    }
  },

  setSession: (token: string, jamaahId?: number | null, registrations?: GuestRegistrationItem[]) => {
    set({
      sessionToken: token,
      selectedJamaahId: jamaahId ?? null,
      registrations: registrations ?? [],
      error: null,
      errorCode: null,
    });
  },

  clearSession: () => {
    set({
      sessionToken: null,
      expiresAt: null,
      expiresIn: null,
      selectedJamaahId: null,
      registrations: [],
      error: null,
      errorCode: null,
    });
  },

  logout: async () => {
    const currentToken = get().sessionToken;
    if (currentToken) {
      try {
        await guestApi.delete("/v1/guest/session/");
      } catch {
        // Abaikan error saat logout
      }
    }
    get().clearSession();
  },
}));
