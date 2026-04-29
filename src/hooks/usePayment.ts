import { useState } from "react";
import { paymentService } from "../services/payment.service";
import type { BankTransferUploadPayload } from "../types/payment";

export const usePayment = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const createQRIS = async (invoiceId: number, type: "dp" | "full") => {
    try {
      setLoading(true);
      setError(null);
      const response = await paymentService.createQRIS(invoiceId, type);
      return response;
    } catch (err: any) {
      setError(err.response?.data || "Failed to create QRIS");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const uploadProof = async (payload: BankTransferUploadPayload) => {
    try {
      setLoading(true);
      setError(null);
      const response = await paymentService.uploadBankTransfer(payload);
      return response;
    } catch (err: any) {
      setError(err.response?.data || "Upload failed");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { createQRIS, uploadProof, loading, error };
};
