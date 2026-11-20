import api, { publicApi } from "../axios";

export const paymentApi = {
  /**
   * List company bank accounts for transfer destination
   */
  getBankAccounts: async () => {
    const response = await publicApi.get("/v1/payment/bank-accounts/");
    return response.data?.data ?? response.data?.results ?? response.data ?? [];
  },

  /**
   * Select payment method during registration
   */
  selectPaymentMethod: async (payload: {
    invoice_number: string;
    payment_method: string;
    payment_type: string;
    amount?: string | number;
  }) => {
    const response = await publicApi.post("/v1/payment/select/", payload);
    return response.data;
  },

  /**
   * Upload bank transfer proof
   */
  uploadProof: async (payload: FormData) => {
    const response = await publicApi.post("/v1/payment/upload-proof/", payload);
    return response.data;
  },

  /**
   * Admin verify bank transfer
   */
  verifyTransfer: async (paymentHistoryId: number | string, action: "approve" | "reject", rejectionReason?: string) => {
    const response = await api.post(`/v1/payment/verify/${paymentHistoryId}/`, {
      action,
      rejection_reason: rejectionReason,
    });
    return response.data;
  },

  /**
   * Get payment status polling
   */
  getStatus: async (invoiceNumber: string) => {
    const response = await publicApi.get(`/v1/payment/status/${invoiceNumber}/`);
    return response.data?.data ?? response.data;
  },
};
