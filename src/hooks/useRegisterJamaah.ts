import { useState } from "react";
import { jamaahService } from "../services/jamaah.service";
import type { JamaahRegistrationPayload } from "../types/jamaah";

export const useRegisterJamaah = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const register = async (payload: JamaahRegistrationPayload) => {
    try {
      setLoading(true);
      setError(null);
      const response = await jamaahService.register(payload);
      if (response.status) {
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data || "Registration failed");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { register, loading, error };
};
