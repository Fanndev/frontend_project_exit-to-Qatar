import api from "./api";
import type { QRISCreateResponse, BankTransferUploadPayload, QRISStatusResponse } from "../types/payment";

export const paymentService = {
  createQRIS: async (invoiceId: number, type: "dp" | "full") => {
    const response = await api.post<QRISCreateResponse>("/api/v1/payment/qris/create/", {
      invoice_id: invoiceId,
      payment_type: type,
    });
    return response.data;
  },

  getQRISStatus: async (phId: number) => {
    const response = await api.get<QRISStatusResponse>(`/api/v1/payment/qris/status/${phId}/`);
    return response.data;
  },

  uploadBankTransfer: async (payload: BankTransferUploadPayload) => {
    const formData = new FormData();
    formData.append("invoice_id", payload.invoice_id.toString());
    formData.append("payment_type", payload.payment_type);
    formData.append("transfer_proof", payload.transfer_proof);
    if (payload.note) {
      formData.append("note", payload.note);
    }

    const response = await api.post("/api/v1/payment/bank-transfer/upload/", formData);
    return response.data;
  },
};
