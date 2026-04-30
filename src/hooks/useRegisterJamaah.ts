import { useJamaahStore } from "../stores/useJamaahStore";
import type { JamaahRegistrationPayload } from "../types/jamaah";

/**
 * Hook untuk registrasi jamaah oleh guest.
 * Didelegasikan ke useJamaahStore.createData.
 */
export const useRegisterJamaah = () => {
  const { createData, isLoading: loading, isError } = useJamaahStore();

  const register = async (payload: JamaahRegistrationPayload) => {
    return await createData(payload);
  };

  return {
    register,
    loading,
    error: isError ? "Pendaftaran gagal. Silakan coba lagi." : null,
  };
};
