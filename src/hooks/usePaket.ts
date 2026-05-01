import { useState, useEffect } from "react";
import usePaketStore from "../stores/usePaketStore";
import type { Paket } from "../types/paket";

/**
 * Hook ringan untuk komponen guest yang hanya butuh daftar paket.
 * Menggunakan usePaketStore sebagai single source of truth.
 */
export const usePaket = () => {
  const { pakets, isLoading, isError, getAllData } = usePaketStore();

  useEffect(() => {
    getAllData();
  }, []);

  return {
    pakets,
    loading: isLoading,
    error: isError ? "Gagal memuat data paket." : null,
    refetch: getAllData,
  };
};
