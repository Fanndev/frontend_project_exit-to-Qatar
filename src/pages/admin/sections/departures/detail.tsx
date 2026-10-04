import AdminLayout from "../../../../layouts/AdminLayout";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import api from "../../../../services/axios";
import { Button } from "../../../../components/ui/button";
import {
  ArrowLeft,
  Bus,
  Users,
  CalendarDays,
  Search,
  Download,
  IdCard,
  FileText,
  ExternalLink,
  CreditCard,
  Banknote,
  Coins,
  UserCheck,
  QrCode,
  SlidersHorizontal,
  RotateCcw,
  X
} from "lucide-react";
import { MyTable } from "../../../../components/MyTable";
import type { ColumnConfig } from "../../../../types/table";
import { formatDate } from "../../../../utils/formatDate";
import { formatRupiah } from "../../../../utils/formatRupiah";
import { toast } from "react-toastify";
import { CustomSelect } from "../../../../components/ui/custom-select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "../../../../components/ui/dialog";
import EditDpModal from "../../../../components/admin/EditDpModal";
import { Pencil } from "lucide-react";

import {
  getSarRate,
  convertIdrToSar,
  formatSar,
  detectPaymentCurrency,
  getExactDpSar,
  getStoredDpInfo,
} from "../../../../utils/currency";
import { useSettingsStore } from "../../../../stores/settingsStore";

const PAYMENT_STATUS_OPTIONS = [
  { value: "pending", label: "⏳ BELUM LUNAS", dotColor: "bg-amber-500" },
  { value: "dp_paid", label: "💰 DP LUNAS", dotColor: "bg-blue-500" },
  { value: "fully_paid", label: "✅ LUNAS (FULLY PAID)", dotColor: "bg-emerald-500" },
  { value: "cancelled", label: "❌ DIBATALKAN", dotColor: "bg-red-500" },
];

const READINESS_STATUS_OPTIONS = [
  { value: "pending", label: "⏳ Belum Siap", dotColor: "bg-amber-500" },
  { value: "confirmed", label: "✅ Siap Berangkat", dotColor: "bg-emerald-500" },
  { value: "unable", label: "❌ Batal Berangkat", dotColor: "bg-red-500" },
];

const CHECKIN_STATUS_OPTIONS = [
  { value: "pending", label: "⏳ Belum", dotColor: "bg-amber-500" },
  { value: "checked_in", label: "✅ Checked-in", dotColor: "bg-emerald-500" },
];

export const resolveUrl = (src: string) => {
  if (!src) return "";
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("blob:") || src.startsWith("data:")) {
    return src;
  }
  const apiBase = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/api\/?$/, "");
  return `${apiBase}${src.startsWith("/") ? "" : "/"}${src}`;
};

export default function DepartureDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { settings, fetchSettings } = useSettingsStore();
  const [packageData, setPackageData] = useState<any>(null);
  const [buses, setBuses] = useState<any[]>([]);
  const [jamaahList, setJamaahList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  const [totalJamaah, setTotalJamaah] = useState(0);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [exporting, setExporting] = useState(false);
  const [passportExportOpen, setPassportExportOpen] = useState(false);
  const [passportVariantId, setPassportVariantId] = useState("");
  const [exportingPassports, setExportingPassports] = useState(false);
  const [selectedBusId, setSelectedBusId] = useState("");
  const [selectedReadiness, setSelectedReadiness] = useState("");
  const [selectedCheckInStatus, setSelectedCheckInStatus] = useState("");
  const [updatingStatusIds, setUpdatingStatusIds] = useState<Record<number, boolean>>({});
  const [updatingReadinessIds, setUpdatingReadinessIds] = useState<Record<number, boolean>>({});
  const [updatingCheckInIds, setUpdatingCheckInIds] = useState<Record<number, boolean>>({});
  const [selectedPassportJamaah, setSelectedPassportJamaah] = useState<any>(null);
  const [isPassportModalOpen, setIsPassportModalOpen] = useState(false);
  const [loadingPassportDetail, setLoadingPassportDetail] = useState(false);
  const [dpModalOpen, setDpModalOpen] = useState(false);
  const [selectedDpItem, setSelectedDpItem] = useState<any>(null);

  // Active SAR rate from settings
  const sarRate = getSarRate(settings);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // Persistent checklist state (stored in localStorage per package)
  const storageKey = `departure_${id}_checked_jamaah`;
  const [checkedJamaahIds, setCheckedJamaahIds] = useState<(string | number)[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const handleSelectionChange = (newIds: (string | number)[]) => {
    setCheckedJamaahIds(newIds);
    try {
      localStorage.setItem(storageKey, JSON.stringify(newIds));
    } catch (e) {
      console.error("Failed to save checked jamaah to localStorage:", e);
    }
  };

  const handleOpenPassportModal = async (item: any) => {
    setSelectedPassportJamaah(item);
    setIsPassportModalOpen(true);
    setLoadingPassportDetail(true);

    try {
      let detailData: any = null;
      try {
        const res = await api.get(`/v1/jamaah/${item.id}/`);
        detailData = res.data?.data ?? res.data;
      } catch (err1) {
        try {
          const res2 = await api.get(`/v1/customer/${item.id}/`);
          detailData = res2.data?.data ?? res2.data;
        } catch (err2) {
          console.warn("Could not fetch extra jamaah detail:", err2);
        }
      }

      if (detailData && typeof detailData === "object") {
        setSelectedPassportJamaah((prev: any) => ({
          ...prev,
          ...detailData,
          passport_photo: detailData.passport_photo || detailData.passport_image || detailData.photo_passport || detailData.passport_file || detailData.passport_scan || prev?.passport_photo,
          passport_photo_endorse: detailData.passport_photo_endorse || detailData.passport_endorse || detailData.endorse_passport_photo || prev?.passport_photo_endorse,
          passport_number: detailData.passport_number || detailData.passport_no || detailData.nomor_paspor || prev?.passport_number,
          place_of_issue: detailData.place_of_issue || detailData.passport_place_of_issue || detailData.tempat_terbit || prev?.place_of_issue,
          passport_issue_date: detailData.passport_issue_date || detailData.passport_issued_date || detailData.issue_date || prev?.passport_issue_date,
          passport_expiry_date: detailData.passport_expiry_date || detailData.passport_expiry || detailData.expiry_date || prev?.passport_expiry_date,
        }));
      }
    } finally {
      setLoadingPassportDetail(false);
    }
  };

  const handleOpenDpModal = (item: any) => {
    const invoiceId = item.invoice?.id || item.invoice_id || (typeof item.invoice === "number" || typeof item.invoice === "string" ? item.invoice : null);
    if (!invoiceId) {
      toast.error("Data invoice tidak ditemukan untuk jamaah ini.");
      return;
    }
    setSelectedDpItem(item);
    setDpModalOpen(true);
  };

  const fetchJamaah = useCallback(async () => {
    if (!id) return;
    try {
      let url = `/v1/jamaah/by-paket/?package_id=${id}&verified=true&page=${currentPage}&page_size=${pageSize}`;
      if (debouncedSearch) {
        url += `&search=${encodeURIComponent(debouncedSearch)}`;
      }
      if (selectedBusId) {
        url += `&bus=${selectedBusId}`;
      }
      if (selectedReadiness) {
        url += `&departure_confirmation=${encodeURIComponent(selectedReadiness)}`;
      }
      if (selectedCheckInStatus === "checked_in") {
        url += `&is_checked_in=true`;
      } else if (selectedCheckInStatus === "not_checked_in") {
        url += `&is_checked_in=false`;
      }
      const res = await api.get(url);
      let jData = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      let arr = Array.isArray(jData) ? jData : [];

      // Client-side fallback filter if backend does not filter them directly
      if (selectedReadiness) {
        arr = arr.filter((j: any) => (j.departure_confirmation || "pending") === selectedReadiness);
      }
      if (selectedCheckInStatus === "checked_in") {
        arr = arr.filter((j: any) => Boolean(j.is_checked_in));
      } else if (selectedCheckInStatus === "not_checked_in") {
        arr = arr.filter((j: any) => !j.is_checked_in);
      }

      setJamaahList(arr);
      
      const pagination = res.data?.pagination || {};
      setTotalJamaah(pagination.count || arr.length);
    } catch (err) {
      console.error("Error fetching jamaah:", err);
      setJamaahList([]);
    }
  }, [id, currentPage, pageSize, debouncedSearch, selectedBusId, selectedReadiness, selectedCheckInStatus]);

  const handleInvoiceStatusChange = async (item: any, newStatus: string) => {
    const invoiceId = item.invoice?.id || item.invoice_id || item.invoice;
    if (!invoiceId || typeof invoiceId === 'object') {
      toast.error("Data invoice tidak ditemukan untuk jamaah ini.");
      return;
    }
    if (newStatus === "dp_paid") {
      handleOpenDpModal(item);
      return;
    }
    const targetId = Number(item.id);
    setUpdatingStatusIds(prev => ({ ...prev, [targetId]: true }));
    try {
      await api.patch(`/v1/invoice/${invoiceId}/`, { status: newStatus });
      toast.success(`Status pembayaran berhasil diubah.`);
      await fetchJamaah();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Gagal mengubah status pembayaran.");
    } finally {
      setUpdatingStatusIds(prev => ({ ...prev, [targetId]: false }));
    }
  };

  const handleReadinessStatusChange = async (item: any, newStatus: string) => {
    const targetId = Number(item.id);
    setUpdatingReadinessIds(prev => ({ ...prev, [targetId]: true }));
    try {
      await api.patch(`/v1/jamaah/${targetId}/`, {
        departure_confirmation: newStatus,
        departure_confirmed_at: newStatus === "confirmed" ? (item.departure_confirmed_at || new Date().toISOString()) : null
      });
      toast.success(`Status kesiapan ${item.full_name || "jamaah"} berhasil diubah.`);
      await fetchJamaah();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Gagal mengubah status kesiapan.");
    } finally {
      setUpdatingReadinessIds(prev => ({ ...prev, [targetId]: false }));
    }
  };

  const handleCheckInStatusChange = async (item: any, newStatus: string) => {
    const targetId = Number(item.id);
    const isCheckedIn = newStatus === "checked_in";
    setUpdatingCheckInIds(prev => ({ ...prev, [targetId]: true }));
    try {
      await api.patch(`/v1/jamaah/${targetId}/`, {
        is_checked_in: isCheckedIn,
        check_in_time: isCheckedIn ? (item.check_in_time || new Date().toISOString()) : null
      });
      toast.success(`Status absensi ${item.full_name || "jamaah"} berhasil diubah.`);
      await fetchJamaah();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Gagal mengubah status absensi.");
    } finally {
      setUpdatingCheckInIds(prev => ({ ...prev, [targetId]: false }));
    }
  };

  const handleExportPDF = async () => {
    try {
      setExporting(true);
      toast.info("Sedang menyiapkan PDF...");
      let url = `/v1/jamaah/export-pdf/?package_id=${id}&verified=true`;
      if (selectedBusId) {
        url += `&bus=${selectedBusId}`;
      }
      const res = await api.get(url, { responseType: "blob" });
      const href = window.URL.createObjectURL(new Blob([res.data]));
      
      let filename = `data-jamaah-paket-${id}.pdf`;
      const response = await api.get(url, { responseType: "blob" });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `Manifest_Keberangkatan_${packageData?.name || id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("PDF berhasil diunduh.");
    } catch (error) {
      toast.error("Gagal mengekspor PDF.");
    } finally {
      setExporting(false);
    }
  };

  const handleExportPassports = async () => {
    if (!id || !passportVariantId || exportingPassports) return;
    const variant = packageData?.variants?.find((item: any) => String(item.id) === passportVariantId);
    if (!variant) {
      toast.error("Pilih variant paket yang tersedia terlebih dahulu.");
      return;
    }
    setExportingPassports(true);
    try {
      const response = await api.get("/v1/jamaah/export-passports-pdf/", {
        params: { package_id: id, variant_id: passportVariantId },
        responseType: "blob",
        timeout: 300000,
      });
      const downloadUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `Paspor_${packageData.name}_${variant.name}.pdf`.replace(/[\\/:*?"<>|]/g, "_");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
      const missingCount = Number(response.headers["x-passport-missing-count"] || 0);
      if (missingCount > 0) {
        toast.warn(`PDF diunduh. ${missingCount} scan paspor tidak tersedia atau rusak; keterangannya dicantumkan dalam PDF.`);
      } else {
        toast.success(`PDF paspor variant ${variant.name} berhasil diunduh.`);
      }
      setPassportExportOpen(false);
    } catch (error: any) {
      let message = "Gagal mengunduh PDF paspor. Silakan coba lagi.";
      const status = error.response?.status;
      if (status >= 500) {
        message = `Server gagal menyiapkan PDF paspor (HTTP ${status}). Hubungi pengelola backend dengan kode ini.`;
      } else if (error.code === "ECONNABORTED") {
        message = "Waktu menunggu PDF paspor habis. Hubungi pengelola backend untuk memeriksa proses ekspor.";
      }
      if (error.response?.data instanceof Blob) {
        try {
          const body = JSON.parse(await error.response.data.text());
          message = body.detail || body.message || message;
        } catch {
          // Keep the HTTP status message for non-JSON error responses.
        }
      }
      toast.error(message);
    } finally {
      setExportingPassports(false);
    }
  };

  // Handle Search Debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Initial Fetch (Package & Buses)
  useEffect(() => {
    const fetchPackageData = async () => {
      try {
        setLoading(true);
        const [pkgRes, busRes] = await Promise.all([
          api.get(`/v1/paket/${id}/`),
          api.get(`/v1/bus/?package=${id}`)
        ]);
        const pkg = pkgRes.data?.data ?? pkgRes.data;
        setPackageData(pkg);
        const busData = busRes.data?.results ?? busRes.data?.data ?? (Array.isArray(busRes.data) ? busRes.data : []);
        setBuses(Array.isArray(busData) ? busData : []);
      } catch (err) {
        console.error("Error fetching departure detail:", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchPackageData();
  }, [id]);

  // Fetch Jamaah list with server pagination
  useEffect(() => {
    fetchJamaah();
  }, [fetchJamaah]);

  const jamaahColumns: ColumnConfig<any>[] = [
    {
      key: "full_name",
      label: "Nama Jamaah",
      render: (item) => {
        const variantName =
          item.variant_name ||
          (typeof item.variant === "object" ? item.variant?.name : item.variant) ||
          item.package_variant_name ||
          item.variant_title ||
          (item.service_type === "visa_only"
            ? "Visa Only"
            : item.service_type === "full_package"
            ? "Full Package"
            : "-");

        return (
          <div>
            <div className="font-semibold text-gray-900 text-sm">{item.full_name}</div>
            <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200 max-w-full" title={String(variantName)}>
              📦 {variantName}
            </span>
          </div>
        );
      },
    },
    {
      key: "bus",
      label: "Bus & Kursi",
      render: (item) => (
        <div>
          <div className="text-sm font-semibold text-gray-800">
            Bus {item.bus_number || (typeof item.bus === 'object' ? item.bus?.bus_number : item.bus) || "-"}
          </div>
          <div className="text-xs text-gray-400">
            Kursi {item.seat_number || "-"}
          </div>
        </div>
      ),
    },
    {
      key: "nominal_payment",
      label: "Nominal Tagihan",
      render: (item) => {
        const totalAmount = Number(
          item.invoice?.total_amount ||
          item.total_amount ||
          item.variant_price ||
          item.variant?.price ||
          packageData?.price ||
          0
        );

        // Ambil data DP tersimpan (dari localStorage jika ada penyesuaian admin atau invoice)
        const stored = getStoredDpInfo(item);
        const dpAmount =
          stored?.dpAmount !== undefined && stored.dpAmount !== null
            ? stored.dpAmount
            : item.invoice?.dp_amount !== undefined && item.invoice?.dp_amount !== null
            ? Number(item.invoice.dp_amount)
            : null;

        const remainingAmount =
          stored?.remainingAmount !== undefined && stored.remainingAmount !== null
            ? stored.remainingAmount
            : item.invoice?.remaining_amount !== undefined && item.invoice?.remaining_amount !== null
            ? Number(item.invoice.remaining_amount)
            : dpAmount !== null && totalAmount > dpAmount
            ? totalAmount - dpAmount
            : null;

        const currentStatus = item.invoice?.status || item.payment_status || "pending";
        const isDpPaid = currentStatus === "dp_paid";

        // Kurs konversi dinamis dari Settings
        const sarTotal = convertIdrToSar(totalAmount, sarRate);

        // Deteksi mata uang yang dipilih jamaah / admin
        const paymentCurrency = detectPaymentCurrency(item);
        const isSarPaid = paymentCurrency === "SAR";
        const isIdrPaid =
          paymentCurrency === "IDR" ||
          (currentStatus === "fully_paid" && !isSarPaid) ||
          (currentStatus === "dp_paid" && !isSarPaid);

        const exactDpSar = getExactDpSar(item, dpAmount || 0, sarRate);
        const exactRemainingSar = Math.max(0, sarTotal - exactDpSar);

        return (
          <div className="flex flex-col gap-1 min-w-[160px]">
            {/* Baris Nominal IDR (Rupiah) */}
            <div
              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl transition-all ${
                isIdrPaid
                  ? "bg-emerald-50 border-2 border-emerald-500/80 shadow-xs ring-1 ring-emerald-500/20"
                  : isSarPaid
                  ? "opacity-35 grayscale"
                  : "bg-slate-50 border border-slate-200"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[10px] font-black tracking-tight ${
                    isIdrPaid
                      ? "bg-emerald-600 text-white shadow-xs"
                      : isSarPaid
                      ? "bg-gray-200 text-gray-400"
                      : "bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold"
                  }`}
                >
                  RP
                </span>
                <span
                  className={`text-xs ${
                    isIdrPaid
                      ? "font-black text-emerald-950 text-[13px]"
                      : isSarPaid
                      ? "font-normal text-gray-400 line-through"
                      : "font-bold text-gray-800"
                  }`}
                >
                  {formatRupiah(totalAmount)}
                </span>
              </div>
              {isIdrPaid && (
                <span className="text-[9px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-200/80 px-1.5 py-0.5 rounded-md">
                  Bayar
                </span>
              )}
            </div>

            {/* Baris Nominal SAR (Saudi Riyal) */}
            <div
              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl transition-all ${
                isSarPaid
                  ? "bg-amber-50 border-2 border-amber-500/80 shadow-xs ring-1 ring-amber-500/20"
                  : isIdrPaid
                  ? "opacity-40 grayscale-[30%]"
                  : "bg-slate-50 border border-slate-200"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[10px] font-black tracking-tight ${
                    isSarPaid
                      ? "bg-amber-500 text-white shadow-xs"
                      : isIdrPaid
                      ? "bg-gray-200 text-gray-500"
                      : "bg-amber-100 text-amber-800 border border-amber-300 font-bold"
                  }`}
                >
                  SAR
                </span>
                <span
                  className={`text-xs ${
                    isSarPaid
                      ? "font-black text-amber-950 text-[13px]"
                      : isIdrPaid
                      ? "font-medium text-gray-500"
                      : "font-bold text-amber-800"
                  }`}
                >
                  🇸🇦 {sarTotal.toLocaleString("id-ID")} Real
                </span>
              </div>
              {isSarPaid && (
                <span className="text-[9px] font-black uppercase tracking-wider text-amber-800 bg-amber-200/80 px-1.5 py-0.5 rounded-md">
                  Bayar
                </span>
              )}
            </div>

            {/* Sub-info rincian jika status DP / Ada sisa */}
            {isDpPaid && dpAmount !== null && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenDpModal(item);
                }}
                title="Klik untuk ubah nominal DP & mata uang"
                className={`group/dp text-[10px] text-left font-medium px-2.5 py-1.5 rounded-xl border mt-0.5 transition-all flex items-center justify-between gap-1 shadow-2xs hover:shadow-xs w-full cursor-pointer ${
                  isSarPaid
                    ? "bg-amber-50/90 hover:bg-amber-100 border-amber-300 text-amber-950"
                    : "bg-blue-50/90 hover:bg-blue-100 border-blue-200 text-blue-900"
                }`}
              >
                <div>
                  <div className="font-bold flex items-center gap-1">
                    {isSarPaid ? (
                      <>
                        <span className="text-amber-950 font-black">
                          DP: 🇸🇦 {exactDpSar.toLocaleString("id-ID")} Real
                        </span>
                        <span className="text-amber-800/80 font-semibold text-[9px]">
                          ({formatRupiah(dpAmount)})
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-blue-950 font-black">
                          DP: {formatRupiah(dpAmount)}
                        </span>
                        <span className="text-amber-800 font-semibold text-[9px]">
                          (🇸🇦 {exactDpSar.toLocaleString("id-ID")} Real)
                        </span>
                      </>
                    )}
                  </div>
                  {remainingAmount !== null && remainingAmount > 0 && (
                    <div
                      className={`font-medium text-[9px] ${
                        isSarPaid ? "text-amber-900/80" : "text-blue-700/80"
                      }`}
                    >
                      {isSarPaid ? (
                        <>
                          Sisa: 🇸🇦 {exactRemainingSar.toLocaleString("id-ID")} Real ({formatRupiah(remainingAmount)})
                        </>
                      ) : (
                        <>
                          Sisa: {formatRupiah(remainingAmount)} ({exactRemainingSar.toLocaleString("id-ID")} Real)
                        </>
                      )}
                    </div>
                  )}
                </div>
                <span
                  className={`opacity-70 group-hover/dp:opacity-100 transition-opacity shrink-0 ml-1 ${
                    isSarPaid ? "text-amber-700 group-hover/dp:text-amber-900" : "text-blue-600 group-hover/dp:text-blue-800"
                  }`}
                >
                  <Pencil size={12} />
                </span>
              </button>
            )}
          </div>
        );
      },
    },
    {
      key: "payment_status",
      label: "Status Pembayaran",
      render: (item) => {
        const currentStatus = item.invoice?.status || item.payment_status || "pending";
        const isLoading = !!updatingStatusIds[Number(item.id)];
        const invoiceId = item.invoice?.id || item.invoice_id || (typeof item.invoice === "number" || typeof item.invoice === "string" ? item.invoice : null);

        const getPaymentBadgeClass = (val: string) => {
          if (val === "fully_paid") return "bg-emerald-50 text-emerald-700 border-emerald-200";
          if (val === "dp_paid") return "bg-blue-50 text-blue-700 border-blue-200";
          if (val === "pending") return "bg-amber-50 text-amber-700 border-amber-200";
          if (val === "cancelled") return "bg-red-50 text-red-700 border-red-200";
          return "bg-slate-50 text-slate-700 border-slate-200";
        };

        return (
          <div className="flex items-center gap-1.5 min-w-[180px]" onClick={(e) => e.stopPropagation()}>
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
            ) : (
              <CreditCard className="w-3.5 h-3.5 text-[#7a1f1f] shrink-0" />
            )}
            <CustomSelect
              value={currentStatus}
              options={PAYMENT_STATUS_OPTIONS}
              disabled={isLoading || !invoiceId}
              onChange={(val) => handleInvoiceStatusChange(item, val)}
              getBadgeClass={getPaymentBadgeClass}
            />
          </div>
        );
      },
    },
    {
      key: "departure_confirmation",
      label: "Status Kesiapan",
      render: (item) => {
        const currentStatus =
          item.departure_confirmation === "confirmed" || Boolean(item.departure_confirmed_at)
            ? "confirmed"
            : item.departure_confirmation === "unable"
            ? "unable"
            : "pending";

        const isLoading = !!updatingReadinessIds[Number(item.id)];

        const getReadinessBadgeClass = (val: string) => {
          if (val === "confirmed") return "bg-emerald-50 text-emerald-700 border-emerald-200";
          if (val === "unable") return "bg-red-50 text-red-700 border-red-200";
          return "bg-amber-50 text-amber-700 border-amber-200";
        };

        return (
          <div className="flex items-center gap-1.5 min-w-[175px]" onClick={(e) => e.stopPropagation()}>
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
            ) : (
              <UserCheck className="w-3.5 h-3.5 text-[#7a1f1f] shrink-0" />
            )}
            <CustomSelect
              value={currentStatus}
              options={READINESS_STATUS_OPTIONS}
              disabled={isLoading}
              onChange={(val) => handleReadinessStatusChange(item, val)}
              getBadgeClass={getReadinessBadgeClass}
            />
          </div>
        );
      },
    },
    {
      key: "is_checked_in",
      label: "Status Absensi",
      render: (item) => {
        const currentCheckIn = item.is_checked_in ? "checked_in" : "pending";
        const isLoading = !!updatingCheckInIds[Number(item.id)];

        const getCheckInBadgeClass = (val: string) => {
          if (val === "checked_in") return "bg-emerald-50 text-emerald-700 border-emerald-200";
          return "bg-amber-50 text-amber-700 border-amber-200";
        };

        return (
          <div className="flex items-center gap-1.5 min-w-[155px]" onClick={(e) => e.stopPropagation()}>
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
            ) : (
              <QrCode className="w-3.5 h-3.5 text-[#7a1f1f] shrink-0" />
            )}
            <CustomSelect
              value={currentCheckIn}
              options={CHECKIN_STATUS_OPTIONS}
              disabled={isLoading}
              onChange={(val) => handleCheckInStatusChange(item, val)}
              getBadgeClass={getCheckInBadgeClass}
            />
          </div>
        );
      },
    },
    {
      key: "passport_action",
      label: "Paspor",
      render: (item) => {
        const hasPassport = Boolean(
          item.passport_photo ||
          item.passport_image ||
          item.photo_passport ||
          item.passport_number ||
          item.no_passport
        );
        const passportPhotoUrl =
          item.passport_photo ||
          item.passport_image ||
          item.photo_passport ||
          item.passport_file ||
          null;

        return (
          <div className="flex items-center justify-center">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenPassportModal(item);
              }}
              title="Lihat Detail & Foto Paspor"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                hasPassport
                  ? "bg-rose-50 text-[#7a1f1f] hover:bg-[#7a1f1f] hover:text-white border border-rose-200 hover:border-[#7a1f1f]"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              <IdCard className="w-4 h-4 shrink-0" />
              <span>Lihat Paspor</span>
            </button>
          </div>
        );
      },
    }
  ];

  if (loading) {
    return (
      <AdminLayout>
        <div className="container mx-auto py-10 flex items-center justify-center">
          <div className="text-gray-500 animate-pulse">Memuat data detail keberangkatan...</div>
        </div>
      </AdminLayout>
    );
  }

  if (!packageData) {
    return (
      <AdminLayout>
        <div className="container mx-auto py-10 flex flex-col items-center justify-center">
          <div className="text-red-500 mb-4">Data tidak ditemukan.</div>
          <Button onClick={() => navigate("/admin/departures")}>Kembali</Button>
        </div>
      </AdminLayout>
    );
  }

  const isPastDeparture = new Date(packageData.departure_date) < new Date();
  
  // Extract summary stats from backend
  const checkedInCount = packageData.checked_in_count || 0;
  const confirmedCount = jamaahList.filter(j => j.departure_confirmation === "confirmed" || Boolean(j.departure_confirmed_at)).length;
  // If no search, show total Jamaah in package, otherwise show matched count
  const displayTotal = debouncedSearch ? totalJamaah : (packageData.quota ? packageData.quota - (packageData.sisa_quota || 0) : totalJamaah);

  const totalPages = Math.ceil(totalJamaah / pageSize);

  const isAnyFilterActive = Boolean(
    searchQuery || selectedBusId || selectedReadiness || selectedCheckInStatus
  );

  const handleResetFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setSelectedBusId("");
    setSelectedReadiness("");
    setSelectedCheckInStatus("");
    setCurrentPage(1);
  };

  return (
    <AdminLayout>
      <div className="w-full space-y-6 pb-12">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate("/admin/departures")}
            className="flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#7a1f1f] bg-white hover:bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl transition-all shadow-xs"
          >
            <ArrowLeft className="w-4 h-4 text-[#7a1f1f]" />
            <span>Kembali ke Jadwal Keberangkatan</span>
          </button>
        </div>

        {/* ── 1. Hero Summary Card ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden w-full">
          <div className="bg-gradient-to-r from-[#7a1f1f] to-[#9b2c2c] px-6 py-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">
                Paket Keberangkatan
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">{packageData.name}</h1>
              <div className="flex items-center gap-2 mt-2 opacity-90 text-sm font-medium">
                <CalendarDays className="w-4 h-4" />
                <span>{formatDate(packageData.departure_date)}</span>
                {isPastDeparture && <span className="ml-2 bg-red-500/20 text-red-100 border border-red-400/30 px-2 py-0.5 rounded-full text-xs font-bold">Sudah Berlalu</span>}
              </div>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap gap-3 items-center bg-black/20 backdrop-blur-xs p-3.5 rounded-2xl border border-white/10">
              <div className="text-center px-4 border-r border-white/20">
                <div className="text-2xl md:text-3xl font-extrabold">{displayTotal}</div>
                <div className="text-[11px] uppercase tracking-wider opacity-80 mt-0.5">Total Jamaah</div>
              </div>
              <div className="text-center px-4 border-r border-white/20">
                <div className="text-2xl md:text-3xl font-extrabold text-emerald-300">{confirmedCount}</div>
                <div className="text-[11px] uppercase tracking-wider opacity-80 mt-0.5">Siap Berangkat</div>
              </div>
              <div className="text-center px-4">
                <div className="text-2xl md:text-3xl font-extrabold text-sky-300">{checkedInCount}</div>
                <div className="text-[11px] uppercase tracking-wider opacity-80 mt-0.5">Checked-in</div>
              </div>
            </div>
          </div>
        </div>

        {/* ── 2. List of Buses Cards ── */}
        <div className="w-full">
          <h3 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
            <Bus className="w-5 h-5 text-[#7a1f1f]" /> Armada Bus Keberangkatan ({buses.length})
          </h3>
          {buses.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-6 text-center text-gray-500 text-sm">
              Belum ada bus yang ditugaskan untuk paket ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {buses.map(bus => {
                const busCheckedIn = bus.checked_in_count || 0;
                const busTotal = bus.current_count || 0;
                const isActive = bus.status === "active" || bus.is_active === true;
                return (
                  <div key={bus.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs hover:border-slate-300 transition-all">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-bold text-base text-gray-900">Bus {bus.bus_number}</span>
                      {isActive ? (
                        <span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Aktif</span>
                      ) : (
                        <span className="text-[11px] bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full font-bold">Batal</span>
                      )}
                    </div>
                    <div className="text-xs text-gray-600 space-y-1.5 mb-3">
                      <div className="flex justify-between"><span>Kapasitas:</span> <span className="font-semibold">{bus.capacity} kursi</span></div>
                      <div className="flex justify-between"><span>Terisi:</span> <span className="font-semibold">{busTotal} jamaah</span></div>
                      <div className="flex justify-between font-medium"><span>Absensi:</span> <span className="text-emerald-700 font-bold">{busCheckedIn} hadir</span></div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-emerald-500 h-full rounded-full transition-all" 
                        style={{ width: `${busTotal > 0 ? (busCheckedIn / busTotal) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── 3. Panel Kontrol Filter Terpisah ── */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs w-full space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#7a1f1f]">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Filter &amp; Pencarian Data Jamaah</h4>
                <p className="text-xs text-slate-500 font-normal">Saring dan temukan data jamaah secara cepat dan akurat</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
              {isAnyFilterActive && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filter</span>
                </button>
              )}
              <Button
                onClick={() => {
                  const variants = packageData.variants || [];
                  setPassportVariantId(variants.length === 1 ? String(variants[0].id) : "");
                  setPassportExportOpen(true);
                }}
                disabled={exportingPassports}
                className="flex items-center justify-center gap-2 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs h-9 px-4 rounded-xl font-bold shadow-xs"
              >
                <Download className="w-4 h-4" />
                {exportingPassports ? "Menyiapkan Paspor..." : "Download Paspor PDF"}
              </Button>
              <Button
                onClick={handleExportPDF}
                disabled={exporting}
                className="flex items-center justify-center gap-2 bg-[#7a1f1f] hover:bg-[#5f1717] text-white text-xs h-9 px-4 rounded-xl transition-all font-bold shadow-xs"
              >
                <Download className="w-4 h-4" />
                {exporting ? "Menyiapkan PDF..." : "Export Manifest PDF"}
              </Button>
            </div>
          </div>

          {/* Grid Filter Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {/* 1. Search Box */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                className="w-full pl-10 pr-8 py-2 border border-slate-300 rounded-xl text-xs bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-2 focus:ring-[#7a1f1f]/20 font-medium transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama jamaah..."
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* 2. Filter Armada Bus */}
            <div>
              <select
                value={selectedBusId}
                onChange={(e) => {
                  setSelectedBusId(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs bg-white text-slate-900 font-bold focus:outline-none focus:border-[#7a1f1f] focus:ring-2 focus:ring-[#7a1f1f]/20 cursor-pointer shadow-xs"
              >
                <option value="">🚌 Semua Bus (Armada)</option>
                {buses.map((bus) => (
                  <option key={bus.id} value={bus.id.toString()}>
                    Bus {bus.bus_number} ({bus.current_count || 0}/{bus.capacity} Terisi)
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Filter Status Kesiapan */}
            <div>
              <select
                value={selectedReadiness}
                onChange={(e) => {
                  setSelectedReadiness(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs bg-white text-slate-900 font-bold focus:outline-none focus:border-[#7a1f1f] focus:ring-2 focus:ring-[#7a1f1f]/20 cursor-pointer shadow-xs"
              >
                <option value="">🎯 Semua Status Kesiapan</option>
                <option value="confirmed">✅ Siap Berangkat</option>
                <option value="pending">⏳ Belum Siap</option>
                <option value="unable">❌ Batal Berangkat</option>
              </select>
            </div>

            {/* 4. Filter Status Absensi */}
            <div>
              <select
                value={selectedCheckInStatus}
                onChange={(e) => {
                  setSelectedCheckInStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs bg-white text-slate-900 font-bold focus:outline-none focus:border-[#7a1f1f] focus:ring-2 focus:ring-[#7a1f1f]/20 cursor-pointer shadow-xs"
              >
                <option value="">📋 Semua Status Absensi</option>
                <option value="checked_in">🟢 Sudah Hadir (Checked-in)</option>
                <option value="not_checked_in">⚪ Belum Hadir</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── 4. Card Tabel Data Jamaah (Melebar Full-Width) ── */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden p-6 w-full">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#7a1f1f]/10 border border-[#7a1f1f]/20 flex items-center justify-center text-[#7a1f1f]">
                <Users className="w-5 h-5 text-[#7a1f1f]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Daftar Manifest Jamaah Keberangkatan
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Menampilkan {jamaahList.length} dari total {totalJamaah} jamaah terdaftar
                </p>
              </div>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <MyTable
              columns={jamaahColumns}
              data={jamaahList}
              bulkActions={[]}
              detailURL=""
              selectedIds={checkedJamaahIds}
              onSelectionChange={handleSelectionChange}
              disableBulkActionBar={true}
            />
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-2 py-4 mt-4 border-t border-slate-100">
              <span className="text-xs font-semibold text-slate-500">
                Menampilkan {(currentPage - 1) * pageSize + 1} hingga {Math.min(currentPage * pageSize, totalJamaah)} dari {totalJamaah} jamaah
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200 rounded-xl text-xs font-bold"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200 rounded-xl text-xs font-bold"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Selanjutnya
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Modal Preview Paspor Jamaah ── */}
      <Dialog open={passportExportOpen} onOpenChange={(open) => { if (!exportingPassports) setPassportExportOpen(open); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Download Paspor per Variant Paket</DialogTitle>
            <DialogDescription>
              Semua paspor jamaah terverifikasi pada variant pilihan akan digabungkan menjadi satu PDF, termasuk halaman endorsement jika tersedia.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <label htmlFor="passport-export-variant" className="text-sm font-semibold text-slate-700">Variant paket</label>
            <select
              id="passport-export-variant"
              value={passportVariantId}
              onChange={(event) => setPassportVariantId(event.target.value)}
              disabled={exportingPassports}
              className="w-full rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-sm text-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-300"
            >
              <option value="">Pilih variant paket...</option>
              {(packageData.variants || []).map((variant: any) => (
                <option key={variant.id} value={String(variant.id)}>{variant.name}</option>
              ))}
            </select>
            {!(packageData.variants?.length) && (
              <p className="text-sm text-amber-700">Paket ini belum memiliki variant yang dapat dipilih.</p>
            )}
            <p className="text-xs text-slate-500">Download mencakup seluruh jamaah pada variant ini, tanpa mengikuti filter atau halaman tabel yang sedang dibuka.</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={exportingPassports} onClick={() => setPassportExportOpen(false)}>Batal</Button>
            <Button onClick={handleExportPassports} disabled={!passportVariantId || exportingPassports} className="bg-violet-700 hover:bg-violet-800 text-white">
              <Download className="mr-2 h-4 w-4" />
              {exportingPassports ? "Menyiapkan PDF..." : "Download PDF Paspor"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isPassportModalOpen} onOpenChange={setIsPassportModalOpen}>
        <DialogContent className="max-w-md md:max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-6 border border-slate-100 shadow-2xl">
          <DialogHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-[#7a1f1f]">
              <IdCard className="w-6 h-6" />
              <DialogTitle className="text-lg font-bold text-gray-900">
                Dokumen Paspor Jamaah
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-gray-500 font-medium">
              Informasi data paspor dan berkas lampiran resmi jamaah
            </DialogDescription>
          </DialogHeader>

          {selectedPassportJamaah && (
            <div className="space-y-4 py-2">
              {loadingPassportDetail && (
                <div className="flex items-center justify-center gap-2 py-2 px-3 bg-amber-50 text-amber-800 rounded-xl text-xs font-semibold animate-pulse border border-amber-200">
                  <span className="w-3.5 h-3.5 border-2 border-amber-600/30 border-t-amber-600 rounded-full animate-spin" />
                  <span>Memuat berkas dokumen paspor terbaru...</span>
                </div>
              )}

              {/* Detail Identitas Ringkas */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-400 font-semibold block text-[10px] uppercase">Nama Lengkap</span>
                  <span className="font-bold text-gray-900 text-sm">{selectedPassportJamaah.full_name}</span>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold block text-[10px] uppercase">Nomor Paspor</span>
                  <span className="font-bold text-[#7a1f1f] text-sm">
                    {selectedPassportJamaah.passport_number || selectedPassportJamaah.no_passport || selectedPassportJamaah.nomor_paspor || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold block text-[10px] uppercase">Tempat / Tgl Terbit</span>
                  <span className="font-semibold text-gray-800">
                    {selectedPassportJamaah.place_of_issue || selectedPassportJamaah.tempat_terbit || "-"} / {selectedPassportJamaah.passport_issue_date ? formatDate(selectedPassportJamaah.passport_issue_date) : selectedPassportJamaah.tgl_terbit ? formatDate(selectedPassportJamaah.tgl_terbit) : "-"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold block text-[10px] uppercase">Masa Berlaku (Expiry)</span>
                  <span className="font-semibold text-gray-800">
                    {selectedPassportJamaah.passport_expiry_date ? formatDate(selectedPassportJamaah.passport_expiry_date) : selectedPassportJamaah.passport_expiry ? formatDate(selectedPassportJamaah.passport_expiry) : "-"}
                  </span>
                </div>
              </div>

              {/* Foto Paspor Utama */}
              {(() => {
                const rawPhoto =
                  selectedPassportJamaah.passport_photo ||
                  selectedPassportJamaah.passport_image ||
                  selectedPassportJamaah.photo_passport ||
                  selectedPassportJamaah.passport_file ||
                  selectedPassportJamaah.passport_scan ||
                  selectedPassportJamaah.passport ||
                  selectedPassportJamaah.customer?.passport_photo;
                const photoUrl = resolveUrl(rawPhoto);

                return (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-[#7a1f1f]" /> Foto Halaman Utama Paspor
                      </span>
                      {photoUrl && (
                        <a
                          href={photoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-[#7a1f1f] hover:underline inline-flex items-center gap-1"
                        >
                          Buka Gambar Penuh <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {photoUrl ? (
                      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 group shadow-inner">
                        <img
                          src={photoUrl}
                          alt={`Paspor ${selectedPassportJamaah.full_name}`}
                          className="w-full max-h-80 object-contain mx-auto transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            // Fallback jika url gagal dimuat
                            console.warn("Passport image failed to load:", photoUrl);
                          }}
                        />
                      </div>
                    ) : (
                      <div className="border border-dashed border-slate-300 rounded-2xl p-8 text-center text-gray-400 text-xs bg-slate-50">
                        <IdCard className="w-8 h-8 mx-auto mb-2 opacity-30 text-gray-500" />
                        Foto paspor belum diunggah untuk jamaah ini.
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Foto Endorse Paspor jika ada */}
              {(() => {
                const rawEndorse =
                  selectedPassportJamaah.passport_photo_endorse ||
                  selectedPassportJamaah.passport_endorse ||
                  selectedPassportJamaah.endorse_passport_photo ||
                  selectedPassportJamaah.endorse_photo ||
                  selectedPassportJamaah.customer?.passport_photo_endorse;
                const endorseUrl = resolveUrl(rawEndorse);

                if (!endorseUrl) return null;

                return (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-[#7a1f1f]" /> Foto Halaman Endorse Paspor
                      </span>
                      <a
                        href={endorseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-[#7a1f1f] hover:underline inline-flex items-center gap-1"
                      >
                        Buka Gambar Penuh <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 group shadow-inner">
                      <img
                        src={endorseUrl}
                        alt={`Endorse Paspor ${selectedPassportJamaah.full_name}`}
                        className="w-full max-h-64 object-contain mx-auto transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Edit Nominal DP & Status Pembayaran */}
      {selectedDpItem && (
        <EditDpModal
          open={dpModalOpen}
          onOpenChange={(open) => {
            setDpModalOpen(open);
            if (!open) setSelectedDpItem(null);
          }}
          invoiceId={
            selectedDpItem.invoice?.id ||
            selectedDpItem.invoice_id ||
            (typeof selectedDpItem.invoice === "number" || typeof selectedDpItem.invoice === "string"
              ? selectedDpItem.invoice
              : null)
          }
          jamaahId={selectedDpItem.id}
          jamaahName={selectedDpItem.full_name || "Jamaah"}
          variantName={
            selectedDpItem.variant_name ||
            (typeof selectedDpItem.variant === "object" ? selectedDpItem.variant?.name : selectedDpItem.variant) ||
            selectedDpItem.package_variant_name ||
            packageData?.name ||
            ""
          }
          busSeatInfo={`Bus ${selectedDpItem.bus_number || (typeof selectedDpItem.bus === "object" ? selectedDpItem.bus?.bus_number : selectedDpItem.bus) || "-"} • Kursi ${selectedDpItem.seat_number || "-"}`}
          totalAmount={Number(
            selectedDpItem.invoice?.total_amount ||
            selectedDpItem.total_amount ||
            selectedDpItem.variant_price ||
            selectedDpItem.variant?.price ||
            packageData?.price ||
            0
          )}
          initialDpAmount={
            getStoredDpInfo(selectedDpItem)?.dpAmount ??
            (selectedDpItem.invoice?.dp_amount !== undefined && selectedDpItem.invoice?.dp_amount !== null
              ? Number(selectedDpItem.invoice.dp_amount)
              : null)
          }
          initialDpSar={
            getStoredDpInfo(selectedDpItem)?.dpSar ??
            getExactDpSar(
              selectedDpItem,
              Number(selectedDpItem.invoice?.dp_amount || 0),
              sarRate
            )
          }
          initialCurrency={detectPaymentCurrency(selectedDpItem) === "SAR" ? "SAR" : "IDR"}
          currentStatus={selectedDpItem.invoice?.status || selectedDpItem.payment_status || "pending"}
          sarRate={sarRate}
          onSuccess={async () => {
            await fetchJamaah();
          }}
        />
      )}
    </AdminLayout>
  );
}
