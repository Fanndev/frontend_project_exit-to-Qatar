import { create } from "zustand";
import { toast } from "react-toastify";

interface LoadingStore {
  isGlobalLoading: boolean;
  setGlobalLoading: (isLoading: boolean) => void;
  execute: <T>(
    operation: () => Promise<T>,
    options?: {
      successMessage?: string;
      errorMessage?: string;
      onSuccess?: (data: T) => void;
      onError?: (error: any) => void;
      showSuccessToast?: boolean;
    },
  ) => Promise<T | undefined>;
}

export const useLoadingStore = create<LoadingStore>((set) => ({
  isGlobalLoading: false,
  setGlobalLoading: (isLoading: boolean) => set({ isGlobalLoading: isLoading }),

  execute: async (operation, options = {}) => {
    const { 
      successMessage, 
      errorMessage, 
      onSuccess, 
      onError,
      showSuccessToast = true 
    } = options;

    try {
      set({ isGlobalLoading: true });
      const result = await operation();

      if (showSuccessToast && successMessage) {
        toast.success(successMessage);
      }

      if (onSuccess) onSuccess(result);
      return result;
    } catch (e: any) {
      console.error("Operation Error:", e);

      // Handle Backend Message Mapping
      const errorData = e.response?.data;
      console.log("Error response data:", errorData);

      if (typeof errorData === "object" && errorData !== null && Object.keys(errorData).length > 0) {
        Object.entries(errorData).forEach(([key, value]) => {
          const prefix = key !== "detail" && key !== "non_field_errors" && key !== "message" 
            ? `${key}: ` 
            : "";
            
          if (Array.isArray(value)) {
            value.forEach((msg) => toast.error(`${prefix}${msg}`));
          } else if (typeof value === "string") {
            toast.error(`${prefix}${value}`);
          } else {
            toast.error(errorMessage || "Data input tidak valid");
          }
        });
      } else {
        // Fallback for empty strings, non-objects, or empty objects
        toast.error(errorMessage || "Terjadi kesalahan jaringan atau server");
      }

      if (onError) onError(e);
      return undefined;
    } finally {
      set({ isGlobalLoading: false });
    }
  },
}));
