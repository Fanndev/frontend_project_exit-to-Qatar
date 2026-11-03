import { create } from "zustand";
import api, { publicApi, guestApi } from "../services/axios";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";
import type {
  PaymentHistory,
  QRISCreateResponse,
  QRISStatusResponse,
  BankTransferUploadPayload,
  GenericPaymentProofPayload,
} from "../types/payment";

interface PaymentStore {
  isLoading: boolean;
  isError: boolean;
  payments: PaymentHistory[];

  // Admin CRUD
  getAllData: () => Promise<void>;
  createData: (data: any) => Promise<void>;
  updateData: (data: { id: number;[key: string]: any }) => Promise<void>;
  deleteData: (id: number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;

  // Guest — QRIS & Bank Transfer
  createQRIS: (invoiceId: number, type: "dp" | "full" | "installment", amount?: number) => Promise<QRISCreateResponse["data"] | null>;
  getQRISStatus: (phId: number) => Promise<QRISStatusResponse["data"] | null>;
  uploadBankTransfer: (payload: BankTransferUploadPayload) => Promise<any>;
  uploadGenericProof: (payload: GenericPaymentProofPayload) => Promise<any>;

  // Admin — Verify
  verifyBankTransfer: (phId: number, action: "approve" | "reject", note?: string) => Promise<any>;
}

const usePaymentStore = create<PaymentStore>((set, get) => ({
  isLoading: false,
  isError: false,
  payments: [],

  // ── Admin CRUD ────────────────────────────────────────────────────────────────
  getAllData: async () => {
    try {
      set({ isLoading: true, isError: false });
      const response = await api.get("/v1/payment/");

      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);
      set({
        isLoading: false,
        payments: Array.isArray(payload) ? payload : [],
      });
    } catch {
      set({ isError: true, isLoading: false });
    }
  },

  createData: async (data) => {
    try {
      set({ isLoading: true });
      await api.post("/v1/payment/", data);
      toast.success("Pembayaran berhasil dicatat.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal mencatat pembayaran");
    } finally {
      set({ isLoading: false });
    }
  },

  updateData: async (data) => {
    try {
      set({ isLoading: true });
      await api.patch(`/v1/payment/${data.id}/`, data);
      toast.success("Data pembayaran berhasil diperbarui.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui pembayaran");
    } finally {
      set({ isLoading: false });
    }
  },

  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/payment/${id}/`);
      toast.success("Catatan pembayaran berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus pembayaran");
    } finally {
      set({ isLoading: false });
    }
  },

  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      await api.patch("/v1/payment/bulk-update/", payload);
      toast.success("Berhasil memperbarui data massal.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui data massal");
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Guest — QRIS ──────────────────────────────────────────────────────────────
  createQRIS: async (invoiceId, type, amount) => {
    try {
      set({ isLoading: true, isError: false });
      const body: any = {
        invoice_id: invoiceId,
        payment_type: type,
      };
      if (amount !== undefined) body.amount = amount;

      const response = await guestApi.post<QRISCreateResponse>("/v1/payment/qris/create/", body);
      return response.data.data;
    } catch (e) {
      handleApiError(e, "Gagal membuat QRIS");
      set({ isError: true });
      return null;
    } finally {
      set({ isLoading: false });
    }
  },

  getQRISStatus: async (phId) => {
    try {
      const response = await guestApi.get<QRISStatusResponse>(
        `/v1/payment/qris/status/${phId}/`,
      );
      return response.data.data;
    } catch {
      return null;
    }
  },

  // ── Guest — Bank Transfer ─────────────────────────────────────────────────────
  uploadBankTransfer: async (payload) => {
    try {
      set({ isLoading: true, isError: false });
      const formData = new FormData();
      formData.append("invoice_id", payload.invoice_id.toString());
      if (payload.invoice_number) {
        formData.append("invoice_number", payload.invoice_number);
      }
      if (payload.payment_history_id) {
        formData.append("payment_history_id", payload.payment_history_id.toString());
      }
      formData.append("payment_type", payload.payment_type);
      formData.append("transfer_proof", payload.transfer_proof);
      if (payload.note) formData.append("note", payload.note);
      if (payload.amount) formData.append("amount", payload.amount.toString());

      const response = await guestApi.post("/v1/payment/bank-transfer/upload/", formData);
      toast.success("Bukti transfer berhasil diunggah.");
      return response.data;
    } catch (e: any) {
      const code = e.response?.data?.code;
      if (code === "PROOF_PENDING_LOCKED") {
        toast.info("Bukti transfer sedang diproses. Tunggu verifikasi petugas sebelum mengajukan ulang.");
      } else if (code === "PAYMENT_TERMS_MISMATCH") {
        toast.error("Pilihan pembayaran tidak sesuai dengan transaksi yang dipilih.");
      } else if (code === "PAYMENT_NOT_EDITABLE") {
        toast.error("Transaksi ini sudah selesai atau tidak dapat menerima bukti pembayaran.");
      } else {
        handleApiError(e, "Gagal mengunggah bukti transfer");
      }
      set({ isError: true });
      return null;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Guest — Generic Payment Proof Upload (QRIS + Bank Transfer) ────────────
  uploadGenericProof: async (payload) => {
    try {
      set({ isLoading: true, isError: false });
      const formData = new FormData();
      formData.append("invoice_number", payload.invoice_number);
      formData.append("payment_type", payload.payment_type);
      let method: string = payload.payment_method;
      formData.append("payment_method", method);
      formData.append("photo", payload.photo);
      if (payload.payment_history_id) {
        formData.append("payment_history_id", payload.payment_history_id.toString());
      }
      if (payload.amount) formData.append("amount", payload.amount.toString());
      if (payload.nama) formData.append("nama", payload.nama);
      if (payload.bank_name) formData.append("bank_name", payload.bank_name);

      const response = await guestApi.post("/v1/payment/upload-proof/", formData);
      toast.success("Bukti pembayaran berhasil diunggah.");
      return response.data;
    } catch (e: any) {
      const code = e.response?.data?.code;
      if (code === "PROOF_PENDING_LOCKED") {
        toast.info("Bukti pembayaran sedang diproses. Tunggu verifikasi petugas sebelum mengajukan ulang.");
      } else if (code === "PAYMENT_TERMS_MISMATCH") {
        toast.error("Pilihan pembayaran tidak sesuai dengan transaksi yang dipilih.");
      } else if (code === "PAYMENT_NOT_EDITABLE") {
        toast.error("Transaksi ini sudah selesai atau tidak dapat menerima bukti pembayaran.");
      } else {
        handleApiError(e, "Gagal mengunggah bukti pembayaran");
      }
      set({ isError: true });
      return null;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Admin — Verify Bank Transfer ───────────────────────────────────────────
  verifyBankTransfer: async (phId, action, note) => {
    try {
      set({ isLoading: true, isError: false });
      const response = await api.post(`/v1/payment/bank-transfer/${phId}/verify/`, {
        action,
        note: note || "",
      });
      toast.success(action === "approve" ? "Pembayaran berhasil diverifikasi." : "Pembayaran ditolak.");
      get().getAllData();
      return response.data;
    } catch (e) {
      handleApiError(e, "Gagal memverifikasi pembayaran");
      set({ isError: true });
      return null;
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default usePaymentStore;
