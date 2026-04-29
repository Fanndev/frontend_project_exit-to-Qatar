import { useState, useEffect } from "react";
import { paketService } from "../services/paket.service";
import type { Paket } from "../types/paket";

export const usePaket = () => {
  const [pakets, setPakets] = useState<Paket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPakets = async () => {
    try {
      setLoading(true);
      const response = await paketService.getPaket();
      setPakets(response.results || []);
    } catch (err: any) {
      setError(err.message || "Failed to fetch packages");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPakets();
  }, []);

  return { pakets, loading, error, refetch: fetchPakets };
};
