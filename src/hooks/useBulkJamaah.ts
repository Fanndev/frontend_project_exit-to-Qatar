import { useJamaahStore } from "../stores/useJamaahStore";

/**
 * Hook untuk operasi bulk jamaah.
 * Didelegasikan ke useJamaahStore.
 */
export const useBulkJamaah = () => {
  const { isLoading: loading, bulkUpdate, bulkUpdateStatus, broadcastWhatsApp } =
    useJamaahStore();

  return {
    bulkUpdate,
    bulkUpdateStatus,
    broadcastWhatsApp,
    loading,
  };
};
