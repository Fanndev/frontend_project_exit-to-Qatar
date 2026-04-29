import { useState, useCallback } from "react";
import { jamaahService } from "../services/jamaah.service";
import type { Jamaah, JamaahFilterParams } from "../types/jamaah";
import { toast } from "react-toastify";

export const useJamaah = () => {
  const [loading, setLoading] = useState(false);
  const [currentJamaah, setCurrentJamaah] = useState<Jamaah | null>(null);

  const getDetail = useCallback(async (id: number | string) => {
    setLoading(true);
    try {
      const response = await jamaahService.getJamaahById(id);
      if (response.status) {
        setCurrentJamaah(response.data);
      } else {
        toast.error(response.message);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal mengambil detail jamaah");
    } finally {
      setLoading(false);
    }
  }, []);

  const updateJamaah = async (id: number | string, data: Partial<Jamaah>) => {
    setLoading(true);
    try {
      const response = await jamaahService.updateJamaah(id, data);
      if (response.status) {
        toast.success("Data berhasil diperbarui");
        return response.data;
      } else {
        toast.error(response.message);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal memperbarui data");
    } finally {
      setLoading(false);
    }
  };

  const exportData = async (type: 'csv' | 'excel', params: JamaahFilterParams) => {
    setLoading(true);
    try {
      const data = type === 'csv' 
        ? await jamaahService.exportCSV(params)
        : await jamaahService.exportExcel(params);
      
      const blob = new Blob([data], { type: type === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `data_jamaah_${new Date().getTime()}.${type === 'csv' ? 'csv' : 'xlsx'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Berhasil mengekspor ${type.toUpperCase()}`);
    } catch (err: any) {
      toast.error("Gagal mengekspor data");
    } finally {
      setLoading(false);
    }
  };

  const pindahPaket = async (id: number | string, packageId: number) => {
    setLoading(true);
    try {
      const response = await jamaahService.pindahPaket(id, packageId);
      if (response.status) {
        toast.success(response.message || "Berhasil pindah paket");
        return true;
      } else {
        toast.error(response.message);
        return false;
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal pindah paket");
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    currentJamaah,
    getDetail,
    updateJamaah,
    exportData,
    pindahPaket
  };
};
