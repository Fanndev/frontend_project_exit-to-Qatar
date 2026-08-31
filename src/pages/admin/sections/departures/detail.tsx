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
  Download
} from "lucide-react";
import { MyTable } from "../../../../components/MyTable";
import type { ColumnConfig } from "../../../../types/table";
import { formatDate } from "../../../../utils/formatDate";
import { toast } from "react-toastify";
import { CustomSelect } from "../../../../components/ui/custom-select";

const PAYMENT_STATUS_OPTIONS = [
  { value: "pending", label: "⏳ BELUM LUNAS", dotColor: "bg-amber-500" },
  { value: "dp_paid", label: "💰 DP LUNAS", dotColor: "bg-blue-500" },
  { value: "fully_paid", label: "✅ LUNAS (FULLY PAID)", dotColor: "bg-emerald-500" },
  { value: "cancelled", label: "❌ DIBATALKAN", dotColor: "bg-red-500" },
];

export default function DepartureDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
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
  const [selectedBusId, setSelectedBusId] = useState("");
  const [updatingStatusIds, setUpdatingStatusIds] = useState<Record<number, boolean>>({});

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
      const res = await api.get(url);
      const jData = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setJamaahList(Array.isArray(jData) ? jData : []);
      
      const pagination = res.data?.pagination || {};
      setTotalJamaah(pagination.count || jData.length);
    } catch (err) {
      console.error("Error fetching jamaah:", err);
      setJamaahList([]);
    }
  }, [id, currentPage, pageSize, debouncedSearch, selectedBusId]);

  const handleInvoiceStatusChange = async (item: any, newStatus: string) => {
    const invoiceId = item.invoice?.id || item.invoice_id || item.invoice;
    if (!invoiceId || typeof invoiceId === 'object') {
      toast.error("Data invoice tidak ditemukan untuk jamaah ini.");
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
      if (selectedBusId) {
        const targetBus = buses.find(b => b.id.toString() === selectedBusId.toString());
        const busNum = targetBus ? targetBus.bus_number : selectedBusId;
        filename = `data-jamaah-paket-${id}-bus-${busNum}.pdf`;
      }

      const a = Object.assign(document.createElement("a"), { href, download: filename });
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success("PDF berhasil didownload!");
    } catch (err) {
      console.error("Gagal mengekspor PDF:", err);
      toast.error("Gagal mengekspor PDF");
    } finally {
      setExporting(false);
    }
  };

  // Handle Search Debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 500);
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
            <div className="text-xs text-gray-500 font-medium mt-0.5">{variantName}</div>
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
              <span className="text-xs shrink-0">💳</span>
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
        const isConfirmed = item.departure_confirmation === "confirmed" || Boolean(item.departure_confirmed_at);
        const isUnable = item.departure_confirmation === "unable";
        if (isConfirmed) {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Siap Berangkat
            </span>
          );
        } else if (isUnable) {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-300 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              Batal Berangkat
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Belum Siap
          </span>
        );
      },
    },
    {
      key: "is_checked_in",
      label: "Status Absensi",
      render: (item) => (
        item.is_checked_in ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Checked-in
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Belum
          </span>
        )
      ),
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

  return (
    <AdminLayout>
      <div className="container mx-auto py-8 max-w-5xl">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate("/admin/departures")}
            className="flex items-center gap-1.5 text-sm text-white hover:text-[#7a1f1f] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Jadwal Keberangkatan
          </button>
        </div>

        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#7a1f1f] to-[#9b2c2c] px-6 py-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="text-white/60 text-xs font-semibold uppercase tracking-widest mb-1">
                  Paket Keberangkatan
                </div>
                <h1 className="text-2xl font-bold text-white">{packageData.name}</h1>
                <div className="flex items-center gap-2 mt-2 opacity-90 text-sm">
                  <CalendarDays className="w-4 h-4" />
                  {formatDate(packageData.departure_date)}
                  {isPastDeparture && <span className="ml-2 bg-red-500/20 px-2 py-0.5 rounded text-xs">Sudah Berlalu</span>}
                </div>
              </div>
              <div className="flex gap-4 items-center bg-black/20 p-4 rounded-xl">
                <div className="text-center px-4 border-r border-white/20">
                  <div className="text-3xl font-bold">{displayTotal}</div>
                  <div className="text-xs uppercase tracking-wider opacity-80 mt-1">Total Jamaah</div>
                </div>
                <div className="text-center px-4 border-r border-white/20">
                  <div className="text-3xl font-bold text-emerald-300">{confirmedCount}</div>
                  <div className="text-xs uppercase tracking-wider opacity-80 mt-1">Siap Berangkat</div>
                </div>
                <div className="text-center px-4">
                  <div className="text-3xl font-bold">{checkedInCount}</div>
                  <div className="text-xs uppercase tracking-wider opacity-80 mt-1">Checked-in</div>
                </div>
              </div>
            </div>
          </div>

          {/* List of Buses Cards */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
              <Bus className="w-5 h-5 text-[#7a1f1f]" /> Armada Bus ({buses.length})
            </h3>
            {buses.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-xl p-6 text-center text-gray-500">
                Belum ada bus yang ditugaskan untuk paket ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {buses.map(bus => {
                  // Using stats from backend directly
                  const busCheckedIn = bus.checked_in_count || 0;
                  const busTotal = bus.current_count || 0;
                  // Backend bus uses `status: "active"` not `is_active: true`
                  const isActive = bus.status === "active" || bus.is_active === true;
                  return (
                    <div key={bus.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-lg text-gray-900">Bus {bus.bus_number}</span>
                        {isActive ? (
                          <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-medium">Aktif</span>
                        ) : (
                          <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-medium">Batal</span>
                        )}
                      </div>
                      <div className="text-sm text-gray-600 space-y-1 mb-3">
                        <div className="flex justify-between"><span>Kapasitas:</span> <span>{bus.capacity} kursi</span></div>
                        <div className="flex justify-between"><span>Terisi:</span> <span>{busTotal} jamaah</span></div>
                        <div className="flex justify-between font-medium"><span>Absensi:</span> <span className="text-emerald-600">{busCheckedIn} hadir</span></div>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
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

          {/* Jamaah Table */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden p-5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-[#7a1f1f]" /> Data Jamaah ({totalJamaah})
              </h3>
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto items-stretch sm:items-center">
                
                {/* Filter Armada Bus Dropdown */}
                <select
                  value={selectedBusId}
                  onChange={(e) => {
                    setSelectedBusId(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-10 px-3 border border-slate-300 rounded-lg text-sm bg-white text-gray-800 font-bold focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 cursor-pointer"
                >
                  <option value="">Semua Bus (Armada)</option>
                  {buses.map((bus) => (
                    <option key={bus.id} value={bus.id.toString()}>
                      Bus {bus.bus_number} ({bus.current_count || 0} Terisi)
                    </option>
                  ))}
                </select>

                <Button
                  onClick={handleExportPDF}
                  disabled={exporting}
                  className="flex items-center justify-center gap-2 bg-[#7a1f1f] hover:bg-[#5f1717] text-white text-sm h-10 px-4 rounded-lg transition-all font-bold"
                >
                  <Download className="w-4 h-4" />
                  {exporting ? "Mengunduh..." : "Export PDF"}
                </Button>

                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    className="w-full pl-9 pr-3 py-2 h-10 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#7a1f1f]"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama jamaah..."
                  />
                </div>
              </div>
            </div>

            <MyTable
              columns={jamaahColumns}
              data={jamaahList}
              bulkActions={[]}
              detailURL=""
              selectedIds={checkedJamaahIds}
              onSelectionChange={handleSelectionChange}
              disableBulkActionBar={true}
            />

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-2 py-4 mt-2">
                <span className="text-sm text-gray-500">
                  Menampilkan {(currentPage - 1) * pageSize + 1} hingga {Math.min(currentPage * pageSize, totalJamaah)} dari {totalJamaah} jamaah
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200"
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200"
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
      </div>
    </AdminLayout>
  );
}
