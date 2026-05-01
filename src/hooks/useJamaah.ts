import { useCallback } from "react";
import { useJamaahStore } from "../stores/useJamaahStore";
import type { Jamaah, JamaahFilterParams } from "../types/jamaah";

/**
 * Hook untuk operasi detail & update jamaah individual.
 * Didelegasikan ke useJamaahStore.
 */
export const useJamaah = () => {
  const {
    currentJamaah,
    isLoading: loading,
    getDetailData,
    updateData,
    exportCSV,
    exportExcel,
    pindahPaket,
  } = useJamaahStore();

  const getDetail = useCallback(
    async (id: number | string) => {
      await getDetailData(id);
    },
    [getDetailData],
  );

  const updateJamaah = async (id: number | string, data: Partial<Jamaah>) => {
    return await updateData(id, data);
  };

  const exportData = async (
    type: "csv" | "excel",
    params: JamaahFilterParams,
  ) => {
    if (type === "csv") {
      await exportCSV(params);
    } else {
      await exportExcel(params);
    }
  };

  return {
    loading,
    currentJamaah,
    getDetail,
    updateJamaah,
    exportData,
    pindahPaket,
  };
};
