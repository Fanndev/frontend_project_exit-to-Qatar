import { useState } from "react";
import { jamaahService } from "../services/jamaah.service";
import { useJamaahStore } from "../stores/useJamaahStore";
import { toast } from "react-toastify";

export const useBulkJamaah = () => {
  const [loading, setLoading] = useState(false);
  const fetchJamaah = useJamaahStore((state) => state.fetchJamaah);

  const bulkUpdate = async (payload: any[]) => {
    setLoading(true);
    try {
      const response = await jamaahService.bulkUpdate(payload);
      if (response.status) {
        toast.success(response.message || "Berhasil memperbarui data massal");
        fetchJamaah();
      } else {
        toast.error(response.message);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal memperbarui data");
    } finally {
      setLoading(false);
    }
  };

  const bulkUpdateStatus = async (payload: any[]) => {
    setLoading(true);
    try {
      const response = await jamaahService.bulkUpdateStatus(payload);
      if (response.status) {
        toast.success(response.message || "Status berhasil diperbarui");
        fetchJamaah();
      } else {
        toast.error(response.message);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal memperbarui status");
    } finally {
      setLoading(false);
    }
  };

  const broadcastWhatsApp = async (payload: { jamaah_ids: number[]; message: string }) => {
    setLoading(true);
    try {
      const response = await jamaahService.broadcastWhatsApp(payload);
      if (response.status) {
        toast.success(response.message || "WhatsApp broadcast berhasil dikirim");
      } else {
        toast.error(response.message);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal mengirim WhatsApp");
    } finally {
      setLoading(false);
    }
  };

  return {
    bulkUpdate,
    bulkUpdateStatus,
    broadcastWhatsApp,
    loading
  };
};
