import usePaymentStore from "../stores/paymentStore";

/**
 * Hook ringan untuk operasi pembayaran guest.
 * Semua operasi didelegasikan ke usePaymentStore.
 */
export const usePayment = () => {
  const { isLoading: loading, isError: error, createQRIS, uploadBankTransfer } =
    usePaymentStore();

  return { createQRIS, uploadProof: uploadBankTransfer, loading, error };
};
