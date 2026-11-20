import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import axios from "axios";
import AdminLayout from "../../../../layouts/AdminLayout";
import { DemoJamaahPage } from "../../../../features/admin-dashboard/DemoJamaahPage";
import { getDashboardPreview } from "../../../../features/admin-dashboard/dashboardPreview";
import { CustomSelect } from "../../../../components/ui/custom-select";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../../components/ui/dropdown-menu";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { toast } from "react-toastify";
import MyPagination from "../../../../components/MyPagination";
import { MyTable } from "../../../../components/MyTable";
import PackageSearchCombobox from "../../../../components/PackageSearchCombobox";
import { Button } from "../../../../components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import type { Customer, CustomerServiceType } from "../../../../types/customer";
export type { CustomerServiceType };
import debounce from "../../../../utils/debounce";
import api, { publicApi } from "../../../../services/axios";
import Swal from "sweetalert2";
import { getMediaUrl } from "../../../../config/env";
import {
  Eye,
  RotateCw,
  Layers,
  RefreshCw,
  Pencil,
  MoreVertical,
  CreditCard,
  Send,
  Ban,
  Bus,
  Search,
  ChevronDown,
  X,
  FileText,
  FileSpreadsheet,
  Check,
  ArrowRightLeft,
  ShieldCheck,
  Luggage,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Plus,
  Calendar,
  CalendarDays,
  Timer,
  Loader2,
  Download,
  MessageSquare,
  Trash2,
  ArrowUpDown,
  Filter,
  SlidersHorizontal,
  Banknote,
  QrCode,
} from "lucide-react";

import {
  PaymentBadge,
  getCustomerPaymentMethod,
  isCashPaymentMethod,
  renderPaymentMethodBadge,
} from "./components/CustomerBadges";
import {
  FilterDropdown,
  PaketFilterDropdown,
  type FilterOption,
  STATUS_OPTIONS,
  CAN_EDIT_OPTIONS,
  GENDER_OPTIONS,
  PASSPORT_OPTIONS,
  PAYMENT_OPTIONS,
  CHECKIN_OPTIONS,
  VISA_OPTIONS,
  VISA_PAYMENT_OPTIONS,
  ORDERING_OPTIONS,
} from "./components/CustomerFilters";
import { ActionCell } from "./components/ActionCell";
import { ActionReasonModal } from "./modals/ActionReasonModal";
import { BroadcastWAModal } from "./modals/BroadcastWAModal";
import { BulkVisaUpdateModal } from "./modals/BulkVisaUpdateModal";
import { UpdateVisaStatusModal } from "./modals/UpdateVisaStatusModal";
import { VisaUpdateDialog } from "./modals/VisaUpdateDialog";
import { JamaahDetailModal } from "./modals/JamaahDetailModal";
import { isBusPackage, extractBatchNumber, sortBusPackages, formatPaketDate } from "./utils/packageHelpers";

export default function AdminCustomerPage() {
  return getDashboardPreview() ? <DemoJamaahPage /> : <ExistingAdminCustomerPage />;
}

function ExistingAdminCustomerPage() {
  const location = useLocation();
  const navigate = useNavigate();



  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const initialBusId = queryParams.get("bus") || "";
  const initialBusNumber = queryParams.get("busNumber") || "";
  const initialPackageId = queryParams.get("package") || "";
  const initialPackageName = queryParams.get("packageName") || "";
  const initialSearch = queryParams.get("search") || "";
  const initialVerified = (queryParams.get("verified") as "pending" | "verified" | "cancelled") || 
    (queryParams.get("bus") ? "verified" : (queryParams.get("status") === "cancelled" ? "cancelled" : (queryParams.get("status") === "verified" ? "verified" : "pending")));

  const [renderedData, setRenderedData] = useState<Customer[]>([]);
  const [activeService, setActiveService] = useState<CustomerServiceType>('paket');
  const [verificationStatus, setVerificationStatus] = useState<"pending" | "verified" | "cancelled">(initialVerified);
  const [recentlyApprovedIds, setRecentlyApprovedIds] = useState<(string | number)[]>([]);
  const [lastApprovedJamaah, setLastApprovedJamaah] = useState<{
    id: string | number;
    name: string;
    busNumber?: string;
    seatNumber?: string;
    timestamp: number;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPassport, setFilterPassport] = useState("");
  const [filterVisa, setFilterVisa] = useState("");
  const [filterPayment, setFilterPayment] = useState("");
  const [filterGender, setFilterGender] = useState("");
  const [filterPaketPayment, setFilterPaketPayment] = useState("");
  const [filterPaketCheckIn, setFilterPaketCheckIn] = useState("");
  const [filterPaketId, setFilterPaketId] = useState(initialPackageId);
  const [filterPaketName, setFilterPaketName] = useState(initialPackageName);
  const [filterBusId, setFilterBusId] = useState(initialBusId);
  const [filterBusNumber, setFilterBusNumber] = useState(initialBusNumber);
  const [filterCheckIn, setFilterCheckIn] = useState("");
  const [filterCanEdit, setFilterCanEdit] = useState("");
  const [filterOrdering, setFilterOrdering] = useState("");
  const [approvingId, setApprovingId] = useState<string | number | null>(null);

  const [bulkVisaUpdateOpen, setBulkVisaUpdateOpen] = useState(false);
  const [bulkVisaUpdateItems, setBulkVisaUpdateItems] = useState<Customer[]>([]);

  const [bulkTransferOpen, setBulkTransferOpen] = useState(false);
  const [bulkTransferItems, setBulkTransferItems] = useState<Customer[]>([]);
  const [bulkTransferTargetPackageId, setBulkTransferTargetPackageId] = useState("");
  const [isSubmittingBulkTransfer, setIsSubmittingBulkTransfer] = useState(false);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportType, setExportType] = useState<"excel" | "pdf">("excel");
  const [exportLimitType, setExportLimitType] = useState<"current_page" | "all" | "custom">("all");
  const [exportCustomLimit, setExportCustomLimit] = useState("");
  const [addJamaahModalOpen, setAddJamaahModalOpen] = useState(false);

  // ── Bulk Broadcast WA state ──
  const [bulkBroadcastOpen, setBulkBroadcastOpen] = useState(false);
  const [bulkBroadcastItems, setBulkBroadcastItems] = useState<Customer[]>([]);

  const [rowVisaUpdateOpen, setRowVisaUpdateOpen] = useState(false);
  const [rowVisaUpdateData, setRowVisaUpdateData] = useState<{ id: number, service_type?: string, defaultDate: string, newStatus: string } | null>(null);
  const [selectedVisaModalItem, setSelectedVisaModalItem] = useState<{ item: Customer; targetStatus?: string } | null>(null);
  const [updatingStatusIds, setUpdatingStatusIds] = useState<Record<number, boolean>>({});
  
  // --- Action Reason Modal State ---
  const [reasonModalOpen, setReasonModalOpen] = useState(false);
  const [reasonModalData, setReasonModalData] = useState<{ id: number, name: string, action: string } | null>(null);
  const [isSubmittingReason, setIsSubmittingReason] = useState(false);

  // --- Admin Manual Jamaah Registration Modal States ---
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<number>(1);
  const [visaEntryType, setVisaEntryType] = useState<"pengajuan_visa" | "visa_terbit">("pengajuan_visa");
  const [isFastTrack, setIsFastTrack] = useState(false);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [packagesList, setPackagesList] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [modalFormData, setModalFormData] = useState({
    packageId: "",
    serviceType: "" as string,
    nik: "",
    full_name: "",
    gender: "male",
    phone: "",
    email: "",
    domicile: "",
    profession_saudi: "",
    passport_number: "",
    emergency_contact_indonesia: "",
    place_of_birth: "",
    date_of_birth: "",
    bus_number_input: "",
    seat_number_input: "",
    payment_type: "full" as "dp" | "full",
    markAsPaid: false,
    visa_issue_date: "",
    visa_expiry_date: "",
    visa_number: "",
    passport_expiry_date: "",
    visa_flight_departure_at: "",
    flight_number: "GA123",
    flight_origin: "CGK",
    flight_destination: "JED",
    booked_duration_days: 30,
    include_hotel_aziziyyah: false,
  });

  const [ktpPhotoFile, setKtpPhotoFile] = useState<File | null>(null);
  const [passportPhotoFile, setPassportPhotoFile] = useState<File | null>(null);
  const [flightTicketFile, setFlightTicketFile] = useState<File | null>(null);

  const fetchPackagesForModal = useCallback(async () => {
    try {
      const res = await api.get("/v1/paket/?page_size=100");
      const data = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setPackagesList(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("Failed to load packages for modal:", err?.response?.status, err?.response?.data, err?.config?.url);
    }
  }, []);

  useEffect(() => {
    if (isAddModalOpen) {
      fetchPackagesForModal();
      setModalStep(1);
      setVisaEntryType("pengajuan_visa");
      setIsFastTrack(false);
      setShowOptionalDetails(false);
      setModalFormData({
        packageId: "",
        serviceType: activeService === "visa-only" ? "visa_only" : "",
        nik: "",
        full_name: "",
        gender: "male",
        phone: "",
        email: "",
        domicile: "",
        profession_saudi: "",
        passport_number: "",
        emergency_contact_indonesia: "",
        place_of_birth: "",
        date_of_birth: "",
        bus_number_input: "",
        seat_number_input: "",
        payment_type: "full",
        markAsPaid: false,
        visa_issue_date: "",
        visa_expiry_date: "",
        visa_number: "",
        passport_expiry_date: "",
        visa_flight_departure_at: "",
        flight_number: "GA123",
        flight_origin: "CGK",
        flight_destination: "JED",
        booked_duration_days: 30,
        include_hotel_aziziyyah: false,
      });
      setKtpPhotoFile(null);
      setPassportPhotoFile(null);
      setFlightTicketFile(null);
    }
  }, [isAddModalOpen, fetchPackagesForModal]);

  const createDummyFile = (filename: string): File => {
    const blob = new Blob(["dummy content"], { type: "image/jpeg" });
    return new File([blob], filename, { type: "image/jpeg" });
  };

  // Pagination state
  const [pagination, setPagination] = useState<{
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
    count: number;
  }>({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });

  const activeFilterCount = [filterStatus, filterPassport, filterVisa, filterPayment, filterGender, filterPaketPayment, filterPaketCheckIn, filterPaketId, filterPaketName, filterCheckIn, filterBusId, filterCanEdit].filter(Boolean).length;

  const fetchData = useCallback(
    async (opts: {
      service: CustomerServiceType;
      verified: "pending" | "verified" | "cancelled";
      status?: string; passport?: string; visa?: string; payment?: string;
      gender?: string; paketPayment?: string; paketCheckIn?: string;
      paketId?: string; packageName?: string; checkIn?: string;
      ordering?: string; search?: string; busId?: string; canEdit?: string;
    }) => {
      const { service, verified, status = "", passport = "", visa = "", payment = "",
        gender = "", paketPayment = "", paketCheckIn = "",
        paketId = "", checkIn = "", ordering = "", search = "", busId = "", canEdit = "" } = opts;

      const params = new URLSearchParams();
      // Translate the Tab state to the API's query parameter
      if (verified === "pending") params.append("verified", "false");
      else if (verified === "cancelled") params.append("verified", "cancelled");
      else params.append("verified", "true");
      if (search) params.append("search", search);
      if (status) params.append("status", status);
      if (passport) params.append("passport_status", passport);
      if (visa) params.append("visa_status", visa);
      if (payment) params.append("invoice__status", payment);
      if (gender) params.append("gender", gender);
      if (paketPayment) params.append("invoice__status", paketPayment);
      if (paketCheckIn) params.append("is_checked_in", paketCheckIn);
      if (checkIn) params.append("is_checked_in", checkIn);
      if (ordering) params.append("ordering", ordering);
      if (busId) params.append("bus", busId);
      if (canEdit) params.append("can_edit_data", canEdit);
      params.append("page_size", "25");
      if (opts.packageName) params.append("package_name", opts.packageName);
      else if (paketId) {
        params.append("package_id", paketId);
        params.append("package", paketId);
      }

      const url = `/v1/admin/jamaah/${service}/?${params.toString()}`;

      try {
        const res = await api.get(url);
        const payload = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
        setRenderedData(Array.isArray(payload) ? payload : []);
        const paginationData = res.data?.pagination ?? res.data;
        setPagination({
          nextUrl: paginationData?.next ?? null,
          prevUrl: paginationData?.previous ?? null,
          currentPage: paginationData?.current_page ?? 1,
          totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
          count: paginationData?.count ?? payload?.length ?? 0,
        });
      } catch (err: any) {
        console.error("Failed to fetch jamaah data in fetchData:", err?.response?.status, err?.response?.data, err?.config?.url);
        toast.error("Gagal mengambil data");
      }
    },
    []
  );

  const currentFilters = useCallback(() => ({
    status: filterStatus, passport: filterPassport, visa: filterVisa,
    payment: filterPayment, gender: filterGender,
    paketPayment: filterPaketPayment, paketCheckIn: filterPaketCheckIn,
    paketId: filterPaketId, packageName: filterPaketName, checkIn: filterCheckIn,
    ordering: filterOrdering, search: searchQuery, busId: filterBusId, canEdit: filterCanEdit,
  }), [filterStatus, filterPassport, filterVisa, filterPayment, filterGender, filterPaketPayment, filterPaketCheckIn, filterPaketId, filterPaketName, filterCheckIn, filterOrdering, searchQuery, filterBusId, filterCanEdit]);

  // Keep the mapped request options stable for navigation and primary tab changes.
  const currentFiltersRef = useRef(currentFilters());
  useEffect(() => {
    currentFiltersRef.current = currentFilters();
  }, [currentFilters]);

  // Re-fetch whenever primary tab states change
  useEffect(() => {
    fetchData({
      service: activeService,
      verified: verificationStatus,
      ...currentFiltersRef.current,
    });
  }, [activeService, verificationStatus, fetchData]);

  // Compatibility shim — used by secondary filter controls
  const applyFilters = useCallback(
    (opts: {
      status?: string; passport?: string; visa?: string; payment?: string;
      gender?: string; paketPayment?: string; paketCheckIn?: string;
      paketId?: string; packageName?: string; checkIn?: string;
      ordering?: string; search?: string; busId?: string; canEdit?: string;
    }) => {
      fetchData({ service: activeService, verified: verificationStatus, ...opts });
    },
    [activeService, verificationStatus, fetchData]
  );

  const debouncedApplyFilters = useMemo(
    () => debounce((opts: Parameters<typeof applyFilters>[0]) => applyFilters(opts), 500),
    [applyFilters]
  );

  // The workspace search routes here with a URL query so the result remains shareable.
  useEffect(() => {
    if (!queryParams.has("search")) return;

    setSearchQuery(initialSearch);
    fetchData({
      service: activeService,
      verified: verificationStatus,
      ...currentFiltersRef.current,
      search: initialSearch,
    });
  }, [activeService, fetchData, initialSearch, queryParams, verificationStatus]);

   const handleResetAll = () => {
    setFilterStatus(""); setFilterPassport(""); setFilterVisa(""); setFilterPayment("");
    setFilterGender(""); setFilterPaketPayment(""); setFilterPaketCheckIn("");
    setFilterPaketId(""); setFilterPaketName(""); setFilterCheckIn(""); setFilterOrdering("");
    setFilterBusId(""); setFilterBusNumber(""); setFilterCanEdit("");
    setSearchQuery("");
    fetchData({ service: activeService, verified: verificationStatus });
  };

  const handleTabSwitch = (service: CustomerServiceType) => {
    setFilterStatus("");
    setFilterPassport("");
    setFilterVisa("");
    setFilterPayment("");
    setFilterGender("");
    setFilterPaketPayment("");
    setFilterPaketCheckIn("");
    setFilterPaketId("");
    setFilterPaketName("");
    setFilterBusId("");
    setFilterBusNumber("");
    setFilterCheckIn("");
    setFilterCanEdit("");
    setFilterOrdering("");
    setSearchQuery("");
    setActiveService(service);
  };

  const handleRefresh = useCallback(async () => {
    await fetchData({ service: activeService, verified: verificationStatus, ...currentFilters() });
  }, [activeService, verificationStatus, fetchData, currentFilters]);

  const handleApproveJamaah = useCallback(async (jamaahId: number | string) => {
    setApprovingId(jamaahId);
    try {
      const res = await api.patch(`/v1/jamaah/${jamaahId}/approve/`);
      const allocatedBus = res.data?.data?.bus?.bus_number ?? res.data?.bus?.bus_number ?? res.data?.bus_number;
      const allocatedSeat = res.data?.data?.seat_number ?? res.data?.seat_number;
      const currentCustomer = renderedData.find(c => String(c.id) === String(jamaahId));
      const customerName = res.data?.data?.full_name ?? res.data?.full_name ?? currentCustomer?.full_name ?? "Jamaah";

      setLastApprovedJamaah({
        id: jamaahId,
        name: customerName,
        busNumber: allocatedBus,
        seatNumber: allocatedSeat,
        timestamp: Date.now(),
      });
      setRecentlyApprovedIds(prev => [jamaahId, ...prev.filter(id => String(id) !== String(jamaahId))]);

      if (allocatedBus && allocatedSeat) {
        toast.success(`Jamaah ${customerName} berhasil disetujui — Bus ${allocatedBus}, Kursi ${allocatedSeat}`);
      } else {
        toast.success(`Data jamaah ${customerName} berhasil diverifikasi dan disetujui!`);
      }
      setVerificationStatus("verified");
      await fetchData({ service: activeService, verified: "verified", ...currentFilters() });
    } catch (err: any) {
      console.error("Failed to approve jamaah:", err);
      const detail = err?.response?.data?.detail ?? err?.response?.data?.message;
      if (detail === "Kuota penuh saat approval") {
        toast.error("Kuota penuh saat approval. Silakan pindahkan jamaah ke paket atau bus lain.");
      } else {
        toast.error(detail ?? "Gagal melakukan verifikasi data jamaah.");
      }
    } finally {
      setApprovingId(null);
    }
  }, [renderedData, activeService, currentFilters, fetchData]);

  const handleConfirmReason = async (reason: string) => {
    if (!reasonModalData) return;
    const { id, action } = reasonModalData;
    
    setIsSubmittingReason(true);
    setUpdatingStatusIds(prev => ({ ...prev, [id]: true }));
    try {
      const endpointMap: Record<string, string> = {
        cancelled: "cancel",
        blacklist: "blacklist",
        rejected: "reject",
      };
      const endpoint = endpointMap[action] || action;
      
      const response = await api.patch(`/v1/jamaah/${id}/${endpoint}/`, { reason });
      const successMsg: Record<string, string> = {
        cancelled: "Jamaah berhasil dibatalkan.",
        blacklist: "Jamaah berhasil di-blacklist.",
        rejected: "Jamaah berhasil ditolak.",
      };
      toast.success(successMsg[action] || "Status berhasil diperbarui.");
      if (action === "cancelled" && response.data?.cancelled?.refund_required) {
        toast.warn("Jamaah sudah membayar. Proses pengembalian dana melalui menu Refund.");
      }
      await handleRefresh();
      setReasonModalOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || `Gagal memproses status ${action}.`);
    } finally {
      setIsSubmittingReason(false);
      setUpdatingStatusIds(prev => ({ ...prev, [id]: false }));
    }
  };

  const PAYMENT_STATUS_OPTIONS = [
    { value: "pending", label: "⏳ BELUM LUNAS", dotColor: "bg-amber-500" },
    { value: "dp_paid", label: "💰 DP LUNAS", dotColor: "bg-blue-500" },
    { value: "fully_paid", label: "✅ LUNAS (FULLY PAID)", dotColor: "bg-emerald-500" },
    { value: "cancelled", label: "❌ DIBATALKAN", dotColor: "bg-red-500" },
    { value: "refunded", label: "↩️ DIREFUND", dotColor: "bg-purple-500" },
  ];

  const handleInvoiceStatusChange = async (item: Customer, newStatus: string) => {
    if (!item.invoice?.id) {
      toast.error("Data invoice tidak ditemukan untuk jamaah ini.");
      return;
    }
    const currentStatus = item.invoice.status ?? "pending";
    if (newStatus === currentStatus) return;
    if (["fully_paid", "cancelled", "refunded"].includes(currentStatus)) {
      toast.info("Status invoice ini sudah final. Pembayaran lunas tidak dapat dikembalikan menjadi DP atau belum lunas; gunakan alur refund bila diperlukan.");
      return;
    }
    if (newStatus === "pending" || newStatus === "cancelled" || newStatus === "refunded") {
      toast.info("Perubahan ini memerlukan alur pembatalan atau refund pada detail invoice.");
      return;
    }
    if (newStatus === "dp_paid") {
      toast.info("Setujui bukti pembayaran DP melalui halaman detail jamaah.");
      navigate(`/admin/customers/${item.id}`);
      return;
    }
    if (newStatus === "fully_paid") {
      toast.info("Verifikasi transaksi atau catat pembayaran tunai di halaman detail jamaah. Status lunas akan diperbarui otomatis.");
      navigate(`/admin/customers/${item.id}`);
    }
  };

  const handleJamaahStatusChange = async (item: Customer, newStatus: string) => {
    if (newStatus === item.status) return;
    if (["cancelled", "rejected", "blacklist", "departed", "returned"].includes(item.status ?? "")) {
      toast.info("Status akhir jamaah tidak dapat dipulihkan dari tabel. Periksa detail dan riwayat pembayaran.");
      return;
    }
    if (newStatus === "pending_approval" || newStatus === "switched") {
      toast.info("Status ini tidak dapat dipilih langsung. Gunakan proses pendaftaran atau pindah paket.");
      return;
    }
    // Status yang butuh alasan
    if (newStatus === "cancelled" || newStatus === "blacklist" || newStatus === "rejected") {
      setReasonModalData({ id: Number(item.id), name: item.full_name || "Jamaah", action: newStatus });
      setReasonModalOpen(true);
      return;
    }

    // Status "registered" = Approve → gunakan endpoint /approve/ agar bus & kursi teralokasi
    if (newStatus === "registered") {
      setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: true }));
      try {
        const res = await api.patch(`/v1/jamaah/${item.id}/approve/`);
        const allocatedBus = res.data?.data?.bus?.bus_number ?? res.data?.bus?.bus_number ?? res.data?.bus_number;
        const allocatedSeat = res.data?.data?.seat_number ?? res.data?.seat_number;
        const customerName = res.data?.data?.full_name ?? res.data?.full_name ?? item.full_name ?? "Jamaah";

        setLastApprovedJamaah({
          id: item.id,
          name: customerName,
          busNumber: allocatedBus,
          seatNumber: allocatedSeat,
          timestamp: Date.now(),
        });
        setRecentlyApprovedIds(prev => [item.id, ...prev.filter(id => String(id) !== String(item.id))]);

        toast.success(`Jamaah ${customerName} berhasil disetujui!`);
        setVerificationStatus("verified");
        await fetchData({ service: activeService, verified: "verified", ...currentFilters() });
      } catch (err: any) {
        toast.error(err?.response?.data?.detail || "Gagal menyetujui jamaah. Pastikan pembayaran dan data sudah lengkap.");
      } finally {
        setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: false }));
      }
      return;
    }

    // Status "departed" → buka modal tanggal keberangkatan
    if (newStatus === "departed") {
      setRowVisaUpdateData({
        id: Number(item.id),
        service_type: item.service_type,
        defaultDate: item.package?.departure_date || new Date().toISOString().split('T')[0],
        newStatus: newStatus
      });
      setRowVisaUpdateOpen(true);
      return;
    }

    // Status lainnya (active/inactive untuk visa_only, dll.) → PATCH langsung
    setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: true }));
    try {
      const payload: any = { status: newStatus };
      if (item.service_type === "visa_only") {
        await api.patch(`/v1/jamaah/${item.id}/`, payload);
      } else {
        await api.patch("/v1/jamaah/bulk-update-status/", [{ id: Number(item.id), status: newStatus }]);
      }
      toast.success("Status berhasil diperbarui!");
      await handleRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal memperbarui status.");
    } finally {
      setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: false }));
    }
  };

  const handleJamaahVisaStatusChange = async (item: Customer, newVisaStatus: string) => {
    if (newVisaStatus === "visa_issued") {
      setSelectedVisaModalItem({ item, targetStatus: "visa_issued" });
    } else {
      setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: true }));
      try {
        await api.patch(`/v1/jamaah/${item.id}/`, {
          visa_status: newVisaStatus
        });
        toast.success("Tahapan visa berhasil diperbarui!");
        await handleRefresh();
      } catch {
        toast.error("Gagal memperbarui tahapan visa.");
      } finally {
        setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: false }));
      }
    }
  };

  const handleSubmitModal = async () => {
    // Validation for Visa Terbit (Quick Manual Entry)
    if (modalFormData.serviceType === "visa_only" && visaEntryType === "visa_terbit") {
      if (!modalFormData.passport_number) {
        toast.error("Nomor Paspor wajib diisi.");
        return;
      }
      if (!modalFormData.full_name) {
        toast.error("Nama lengkap wajib diisi.");
        return;
      }
      if (!modalFormData.phone) {
        toast.error("Nomor telepon wajib diisi.");
        return;
      }
      if (!modalFormData.visa_issue_date) {
        toast.error("Tanggal terbit visa wajib diisi.");
        return;
      }
      if (!modalFormData.visa_expiry_date) {
        toast.error("Tanggal expired visa wajib diisi.");
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await api.post("/v1/jamaah/manual-visa-entry/", {
          passport_number: modalFormData.passport_number,
          full_name: modalFormData.full_name,
          phone: modalFormData.phone,
          visa_issue_date: modalFormData.visa_issue_date,
          visa_expiry_date: modalFormData.visa_expiry_date,
          visa_number: modalFormData.visa_number,
          package_id: modalFormData.packageId || null,
        });

        toast.success(res.data?.message || "Visa manual berhasil didaftarkan langsung!");
        if (res.data?.warning) {
          toast.warn(res.data.warning, { autoClose: 7000 });
        }
        setIsAddModalOpen(false);
        handleRefresh();
      } catch (err: any) {
        console.error(err);
        toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal mendaftarkan visa manual.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Normal Registration Flow validations
    if (!modalFormData.packageId) {
      toast.error("Paket harus dipilih.");
      return;
    }
    if (!modalFormData.nik || modalFormData.nik.length !== 16) {
      toast.error("Nomor KTP (NIK) harus 16 digit.");
      return;
    }
    if (!modalFormData.full_name) {
      toast.error("Nama lengkap wajib diisi.");
      return;
    }
    if (!modalFormData.phone) {
      toast.error("Nomor telepon wajib diisi.");
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedPkgObj = packagesList.find(p => p.id.toString() === modalFormData.packageId);
      if (!selectedPkgObj) {
        toast.error("Paket tidak ditemukan.");
        setIsSubmitting(false);
        return;
      }

      const passPhoto = passportPhotoFile || createDummyFile("dummy_passport.jpg");
      const ktpPhoto = ktpPhotoFile || createDummyFile("dummy_ktp.jpg");

      if (modalFormData.serviceType === "full_package") {
        const payload = new FormData();
        payload.append("package", modalFormData.packageId);
        payload.append("service_type", "full_package");
        payload.append("ktp_number", modalFormData.nik);
        payload.append("full_name", modalFormData.full_name);
        payload.append("gender", modalFormData.gender);
        payload.append("phone", modalFormData.phone);
        payload.append("email", modalFormData.email);
        payload.append("domicile", modalFormData.domicile);
        payload.append("profession_saudi", modalFormData.profession_saudi);
        payload.append("passport_number", modalFormData.passport_number);
        payload.append("emergency_contact_indonesia", modalFormData.emergency_contact_indonesia);
        payload.append("place_of_birth", modalFormData.place_of_birth);
        payload.append("date_of_birth", modalFormData.date_of_birth);
        payload.append("payment_type", modalFormData.payment_type);
        payload.append("passport_photo", passPhoto);
        payload.append("ktp_photo", ktpPhoto);
        if (modalFormData.bus_number_input) payload.append("bus_number_input", modalFormData.bus_number_input);
        if (modalFormData.seat_number_input) payload.append("seat_number_input", modalFormData.seat_number_input);

        const res = await api.post("/v1/jamaah/", payload, {
          headers: { "Content-Type": "multipart/form-data" }
        });

        toast.success("Berhasil mendaftarkan jamaah (Full Package).");

        const invoiceNum = res.data?.payment_options?.invoice_number;
        if (modalFormData.markAsPaid && invoiceNum) {
          const invRes = await api.get(`/v1/invoice/by-number/?invoice_number=${invoiceNum}`);
          const invoiceId = invRes.data?.id ?? invRes.data?.data?.id;
          if (invoiceId) {
            const amount = modalFormData.payment_type === "dp" ? selectedPkgObj.dp : selectedPkgObj.price;
            await api.post("/v1/payment/cash/", {
              invoice_id: invoiceId,
              payment_type: modalFormData.payment_type,
              amount: amount,
              cash_payment_address: "Kantor Exit to Qatar",
              note: "Pembayaran cash manual via Admin Dashboard"
            });
            toast.success("Bukti pembayaran cash berhasil dicatat.");
          }
        }
      } else {
        const step1Payload = new FormData();
        step1Payload.append("package_id", modalFormData.packageId);
        step1Payload.append("ktp_number", modalFormData.nik);
        step1Payload.append("payment_type", "full");
        step1Payload.append("passport_photo", passPhoto);
        step1Payload.append("ktp_photo", ktpPhoto);

        const step1Res = await api.post("/v1/jamaah/register-step1/", step1Payload, {
          headers: { "Content-Type": "multipart/form-data" }
        });

        const invoiceNum = step1Res.data?.data?.invoice_number ?? step1Res.data?.invoice_number;
        if (!invoiceNum) {
          throw new Error("Gagal mendapatkan nomor invoice dari Step 1.");
        }

        const step2Payload = new FormData();
        step2Payload.append("invoice_number", invoiceNum);
        step2Payload.append("ktp_number", modalFormData.nik);
        step2Payload.append("full_name", modalFormData.full_name);
        step2Payload.append("gender", modalFormData.gender);
        step2Payload.append("phone", modalFormData.phone);
        step2Payload.append("email", modalFormData.email);
        step2Payload.append("domicile", modalFormData.domicile);
        step2Payload.append("profession_saudi", modalFormData.profession_saudi);
        step2Payload.append("passport_number", modalFormData.passport_number);
        step2Payload.append("emergency_contact_indonesia", modalFormData.emergency_contact_indonesia);
        step2Payload.append("place_of_birth", modalFormData.place_of_birth);
        step2Payload.append("date_of_birth", modalFormData.date_of_birth);
        step2Payload.append("transfer_proof", createDummyFile("dummy_proof.jpg"));

        await api.post("/v1/jamaah/register-step2/", step2Payload, {
          headers: { "Content-Type": "multipart/form-data" }
        });
        toast.success("Berhasil mendaftarkan jamaah (Visa Only).");

        if (modalFormData.markAsPaid) {
          const phRes = await api.get(`/v1/invoice/by-number/?invoice_number=${invoiceNum}`);
          const phId = phRes.data?.payment_histories?.find((h: any) => h.status === "pending")?.id ??
            phRes.data?.data?.payment_histories?.find((h: any) => h.status === "pending")?.id;
          if (phId) {
            await api.post(`/v1/payment/bank-transfer/${phId}/verify/`, {
              action: "approve",
              note: "Pembayaran cash langsung lunas di kantor (Verified by Admin)"
            });
            toast.success("Pembayaran cash berhasil disetujui.");
          }
        }
      }

      const jListRes = await api.get(`/v1/jamaah/?search=${modalFormData.nik || modalFormData.passport_number}`);
      const newJamaahId = jListRes.data?.results?.[0]?.id ?? jListRes.data?.data?.[0]?.id;
      if (newJamaahId) {
        if (modalFormData.serviceType === "visa_only") {
          const patchFd = new FormData();
          if (modalFormData.passport_expiry_date) patchFd.append("passport_expiry_date", modalFormData.passport_expiry_date);
          if (modalFormData.visa_flight_departure_at) patchFd.append("visa_flight_departure_at", modalFormData.visa_flight_departure_at);
          if (modalFormData.flight_number) patchFd.append("flight_number", modalFormData.flight_number);
          if (modalFormData.flight_origin) patchFd.append("flight_origin", modalFormData.flight_origin);
          if (modalFormData.flight_destination) patchFd.append("flight_destination", modalFormData.flight_destination);
          patchFd.append("booked_duration_days", String(modalFormData.booked_duration_days || 30));
          patchFd.append("include_hotel_aziziyyah", modalFormData.include_hotel_aziziyyah ? "true" : "false");
          if (flightTicketFile) {
            patchFd.append("ticket_document", flightTicketFile);
          }
          try {
            await api.patch(`/v1/jamaah/${newJamaahId}/`, patchFd);
          } catch (patchErr) {
            console.warn("Patch flight details warning:", patchErr);
          }
        }
        await api.patch(`/v1/jamaah/${newJamaahId}/approve/`);
        toast.success("Jamaah otomatis disetujui (Approved).");
      }

      setIsAddModalOpen(false);
      handleRefresh();
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.message || err?.response?.data?.detail || "Gagal melakukan registrasi manual.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedData = useMemo(() => {
    if (verificationStatus === "verified" && recentlyApprovedIds.length > 0) {
      const approvedItems: Customer[] = [];
      const otherItems: Customer[] = [];

      renderedData.forEach((item) => {
        if (recentlyApprovedIds.some(id => String(id) === String(item.id))) {
          approvedItems.push(item);
        } else {
          otherItems.push(item);
        }
      });

      // Sort approved items by recency (most recently approved first)
      approvedItems.sort((a, b) => {
        const idxA = recentlyApprovedIds.findIndex(id => String(id) === String(a.id));
        const idxB = recentlyApprovedIds.findIndex(id => String(id) === String(b.id));
        return idxA - idxB;
      });

      return [...approvedItems, ...otherItems];
    }
    return renderedData;
  }, [renderedData, verificationStatus, recentlyApprovedIds]);

  const getRowClassName = (item: Customer) => {
    if (recentlyApprovedIds.some(id => String(id) === String(item.id))) {
      return "bg-emerald-50/90 border-l-4 border-l-emerald-500 hover:bg-emerald-100/80 transition-all shadow-sm";
    }
    if (verificationStatus === "pending") {
      const isMissingPassport = !item.passport_number || item.passport_number.trim() === "";
      const isMissingKtp = !item.ktp_photo;
      if (isMissingPassport || isMissingKtp) {
        return "bg-amber-50/70 border-amber-200 hover:bg-amber-100/70";
      }
    }
    return "hover:bg-slate-50/80";
  };

  // ── Pagination navigation ──
  const handlePagination = async (direction: "prev" | "next" | number) => {
    let url = "";
    if (direction === "next") url = pagination.nextUrl || "";
    else if (direction === "prev") url = pagination.prevUrl || "";
    else {
      const base = pagination.nextUrl || pagination.prevUrl;
      if (!base) return;
      if (base.match(/[?&]page=\d+/)) {
        url = base.replace(/([?&])page=\d+/, `$1page=${direction}`);
      } else {
        const sep = base.includes("?") ? "&" : "?";
        url = `${base}${sep}page=${direction}`;
      }
    }
    if (!url) return;
    let relativeUrl = url;
    try {
      const urlObj = new URL(url, window.location.origin);
      relativeUrl = urlObj.pathname + urlObj.search;
      if (relativeUrl.startsWith("/api/v1/")) {
        relativeUrl = relativeUrl.replace("/api/v1/", "/v1/");
      } else if (relativeUrl.startsWith("/api/")) {
        relativeUrl = relativeUrl.replace("/api/", "/");
      }
    } catch (e) {
      // already relative
    }
    try {
      const res = await api.get(relativeUrl);
      const payload = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setRenderedData(Array.isArray(payload) ? payload : []);
      const paginationData = res.data?.pagination ?? res.data;
      setPagination({
        nextUrl: paginationData?.next ?? null,
        prevUrl: paginationData?.previous ?? null,
        currentPage: paginationData?.current_page ?? (direction === "next" ? pagination.currentPage + 1 : pagination.currentPage - 1),
        totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
        count: paginationData?.count ?? payload?.length ?? 0,
      });
    } catch { toast.error("Gagal memuat data halaman"); }
  };

  // ── export helpers ──
  const downloadFile = async (url: string, filename: string) => {
    try {
      const res = await api.get(url, { responseType: "blob" });
      const href = window.URL.createObjectURL(new Blob([res.data]));
      const a = Object.assign(document.createElement("a"), { href, download: filename });
      document.body.appendChild(a); a.click(); a.remove();
      toast.success(`${filename} berhasil didownload!`);
    } catch { toast.error("Gagal mengekspor file"); }
  };

  const handlePerformExport = () => {
    const params = new URLSearchParams();

    // Sertakan filter `verified` agar export mengikuti tab yang aktif
    // sehingga jamaah dibatalkan tidak ikut ter-export saat tab "Terverifikasi"
    if (verificationStatus === "pending") params.append("verified", "false");
    else if (verificationStatus === "cancelled") params.append("verified", "cancelled");
    else params.append("verified", "true");

    if (searchQuery) params.append("search", searchQuery);
    if (filterStatus) params.append("status", filterStatus);
    if (filterPassport) params.append("passport_status", filterPassport);
    if (filterVisa) params.append("visa_status", filterVisa);
    if (filterPayment) params.append("invoice__status", filterPayment);
    if (filterCheckIn) params.append("is_checked_in", filterCheckIn);
    if (filterOrdering) params.append("ordering", filterOrdering);
    const effectivePackage = filterPaketId;
    if (effectivePackage) params.append("package", effectivePackage);

    if (exportLimitType === "current_page") {
      params.append("limit", renderedData.length.toString());
    } else if (exportLimitType === "custom") {
      if (exportCustomLimit) {
        params.append("limit", exportCustomLimit);
      }
    }

    const qs = params.toString() ? `?${params.toString()}` : "";
    const endpoint = exportType === "excel" ? "export-excel" : "export-pdf";
    const extension = exportType === "excel" ? "xlsx" : "pdf";

    downloadFile(`/v1/jamaah/${endpoint}/${qs}`, `jamaah_export.${extension}`);
    setExportModalOpen(false);
  };

  // ── bulk actions ──
  const handleBulkAction = async (items: Customer[], action: string) => {
    if (action === "tandai_lunas") { toast.info("Fitur ini membutuhkan update API khusus."); return; }
    toast.success(`${items.length} jamaah diproses: ${action}`);
  };

  const myBulkActions = useMemo<BulkAction<Customer>[]>(() => {
    // Unverified queue: only spam cleanup
    if (verificationStatus === "pending") {
      return [
        {
          label: "🗑️ Bersihkan Spam Massal",
          onAction: async (items: Customer[]) => {
            try {
              const ids = items.map(item => item.id);
              await api.post("/v1/admin/jamaah/bulk-clear-spam/", { ids });
              toast.success(`Berhasil membersihkan ${items.length} pendaftaran spam.`);
              handleRefresh();
            } catch (err: any) {
              console.error("Failed to bulk clear spam:", err?.response?.status, err?.response?.data, err?.config?.url);
              toast.error("Gagal membersihkan spam.");
            }
          }
        }
      ];
    }
    // Verified real customers
    const baseActions: BulkAction<Customer>[] = [
      {
        label: "✅ Approve Semua",
        onAction: async (items: Customer[]) => {
          const pendingIds = items.filter(i => i.status === "pending_approval").map(i => i.id);
          if (pendingIds.length === 0) { toast.warn("Tidak ada jamaah dengan status Pending Approval."); return; }
          try {
            await api.patch("/v1/jamaah/bulk-approve/", { ids: pendingIds });
            toast.success(`${pendingIds.length} jamaah berhasil di-approve!`);
            setRecentlyApprovedIds(prev => [...pendingIds, ...prev.filter(id => !pendingIds.some(pid => String(pid) === String(id)))]);
            setVerificationStatus("verified");
            await fetchData({ service: activeService, verified: "verified", ...currentFilters() });
          } catch (err: any) {
            console.error("Failed to bulk approve:", err?.response?.status, err?.response?.data, err?.config?.url);
            toast.error("Gagal bulk approve.");
          }
        }
      },
      {
        label: "🚌 Assign Bus Otomatis",
        onAction: async (items: Customer[]) => {
          const fullPackageItems = items.filter(i => i.service_type === 'full_package' || (i.service_type as any) === 'plane_bus');
          if (fullPackageItems.length === 0) {
            toast.warn("Tidak ada jamaah Full Paket yang dipilih.");
            return;
          }
          try {
            const ids = fullPackageItems.map(i => i.id);
            const res = await api.patch("/v1/jamaah/bulk-auto-assign-bus/", { ids });
            toast.success(res.data.message || "Berhasil mengalokasikan bus secara otomatis.");
            handleRefresh();
          } catch (err: any) {
            toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal mengalokasikan bus secara otomatis.");
          }
        }
      },
      {
        label: "🔄 Pindah Paket Massal",
        onAction: async (items: Customer[]) => {
          setBulkTransferItems(items);
          setBulkTransferTargetPackageId("");
          fetchPackagesForModal();
          setBulkTransferOpen(true);
        }
      },
      {
        label: "📅 Set / Hitung Ulang Visa Massal",
        onAction: async (items: Customer[]) => {
          setBulkVisaUpdateItems(items);
          setBulkVisaUpdateOpen(true);
        }
      },
      {
        label: "🔓 Buka Akses Edit Massal",
        onAction: async (items: Customer[]) => {
          try {
            const ids = items.map(i => i.id);
            const res = await api.patch("/v1/jamaah/bulk-set-can-edit/", { ids, can_edit: true });
            toast.success(res.data.message || "Berhasil membuka akses edit.");
            handleRefresh();
          } catch (err: any) {
            toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal membuka akses edit.");
          }
        }
      },
      {
        label: "🔒 Tutup Akses Edit Massal",
        onAction: async (items: Customer[]) => {
          try {
            const ids = items.map(i => i.id);
            const res = await api.patch("/v1/jamaah/bulk-set-can-edit/", { ids, can_edit: false });
            toast.success(res.data.message || "Berhasil menutup akses edit.");
            handleRefresh();
          } catch (err: any) {
            toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal menutup akses edit.");
          }
        }
      },
      {
        label: "📢 Broadcast WA Massal",
        onAction: async (items: Customer[]) => {
          setBulkBroadcastItems(items);
          setBulkBroadcastOpen(true);
        }
      },
    ];
    return baseActions;
  }, [verificationStatus, activeService, handleRefresh]);

  // ── columns ──
  const rawColumns: ColumnConfig<any>[] = [
    {
      key: "full_name", label: "Nama Jamaah",
      render: (item) => {
        const isRecentlyApproved = recentlyApprovedIds.some(id => String(id) === String(item.id));
        return (
          <div className="flex min-w-[190px] items-center gap-3">
            <div className={`h-9 w-9 min-w-[36px] rounded-full flex items-center justify-center text-white text-sm font-bold uppercase shadow-sm ${
              isRecentlyApproved
                ? "bg-gradient-to-br from-emerald-600 to-teal-700 ring-2 ring-emerald-400"
                : "bg-gradient-to-br from-[#7a1f1f]/70 to-[#7a1f1f]"
            }`}>
              {item.full_name?.charAt(0) ?? "?"}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-gray-900 text-sm leading-tight max-w-[220px] break-words whitespace-normal">{item.full_name}</span>
                {isRecentlyApproved && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-sm">
                    ✨ Baru Disetujui
                  </span>
                )}
              </div>
              <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2">
                <span className="break-all text-xs text-gray-500">{item.phone || "-"}</span>
                {item.can_edit_data && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-black tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                    🔓 OPEN
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "package", label: "Paket",
      render: (item) => {
        const getStageLabel = (s: string) => {
          if (s === 'preparation') return "Persiapan";
          if (s === 'data_verification') return "Verifikasi Data";
          if (s === 'departure_preparation') return "Persiapan Keberangkatan";
          if (s === 'in_journey') return "Sedang Dalam Perjalanan";
          if (s === 'journey_completed') return "Perjalanan Telah Selesai";
          return s || "-";
        };
        const stage = item.package?.package_stage || item.package_stage;
        
        return (
          <div className="min-w-[190px] max-w-[250px] break-words whitespace-normal">
            <div className="text-sm font-semibold leading-snug text-gray-800">{item.package?.name ?? item.package_name ?? "-"}</div>
            <div className="mt-1 text-xs leading-snug text-gray-500">
              {activeService === 'paket'
                ? `Tahapan: ${getStageLabel(stage || 'preparation')}`
                : (item.package_group ?? item.package?.group ?? "Reguler")}
            </div>
            {item.variant_name && (
              <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200 truncate max-w-full" title={item.variant_name}>
                📦 {item.variant_name}
              </span>
            )}
          </div>
        );
      },
    },

    {
      key: "pembayaran", label: "Pembayaran",
      render: (item) => {
        const currentStatus = item.invoice?.status ?? "pending";
        const isLoading = !!updatingStatusIds[Number(item.id)];
        
        const getPaymentBadgeClass = (val: string) => {
          if (val === "fully_paid") return "bg-emerald-50 text-emerald-700 border-emerald-200";
          if (val === "dp_paid") return "bg-blue-50 text-blue-700 border-blue-200";
          if (val === "pending") return "bg-amber-50 text-amber-700 border-amber-200";
          if (val === "cancelled") return "bg-red-50 text-red-700 border-red-200";
          return "bg-slate-50 text-slate-700 border-slate-200";
        };

        const isFinalStatus = ["fully_paid", "cancelled", "refunded"].includes(currentStatus);
        const options = PAYMENT_STATUS_OPTIONS.filter(o =>
          o.value === currentStatus || (!isFinalStatus && o.value === "fully_paid") ||
          (currentStatus === "pending" && activeService !== "visa-only" && o.value === "dp_paid")
        );

        const method = getCustomerPaymentMethod(item);

        return (
          <div className="flex min-w-[190px] flex-col items-start gap-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-1.5">
              {isLoading ? (
                <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
              ) : (
                <span className="text-xs shrink-0">💳</span>
              )}
              {isFinalStatus ? (
                <span className={`inline-flex min-h-9 items-center rounded-2xl border px-4 py-2 text-xs font-bold ${getPaymentBadgeClass(currentStatus)}`}>
                  {PAYMENT_STATUS_OPTIONS.find(option => option.value === currentStatus)?.label ?? currentStatus}
                </span>
              ) : (
                <CustomSelect
                  value={currentStatus}
                  options={options}
                  disabled={isLoading || !item.invoice?.id}
                  onChange={(val) => handleInvoiceStatusChange(item, val)}
                  getBadgeClass={getPaymentBadgeClass}
                />
              )}
            </div>
            <div className="flex items-center">
              {renderPaymentMethodBadge(method)}
            </div>
          </div>
        );
      },
    },
    {
      key: "bus_kursi", label: "Bus & Kursi",
      render: (item) => {
        const hasBus = item.bus?.id || item.bus?.bus_number || item.bus_number;
        const hasSeat = item.seat_number;
        const isFullPackage = item.service_type === "full_package" || item.service_type === "plane_bus";

        if (!isFullPackage) {
          return null;
        }

        return (
          <div className="flex min-w-[150px] items-center gap-1.5 text-xs">
            <Bus className="w-3.5 h-3.5 text-slate-400" />
            {!hasBus ? (
              <span className={`font-semibold ${item.status === "pending_approval" ? "text-amber-700" : "text-rose-600"}`}>
                {item.status === "pending_approval" ? "Menunggu penempatan bus" : "Belum masuk bus"}
              </span>
            ) : !hasSeat ? (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                ⚠️ Belum ada Kursi
              </span>
            ) : (
              <span className="text-slate-700 font-semibold">
                Bus {item.bus?.bus_number ?? item.bus_number ?? "-"}
                {hasSeat && <span className="text-gray-300 mx-1.5">·</span>}
                {hasSeat && <span>Kursi {hasSeat}</span>}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "visa_progress", label: "Tahapan Visa",
      render: (item) => {
        const currentVisaStatus = item.visa_status || "form_filled";
        const isLoading = !!updatingStatusIds[Number(item.id)];
        
        const getBadgeClass = (val: string) => {
          if (val === "form_filled" || val === "payment_confirmed" || val === "doc_verified" || val === "data_inputted") return "bg-blue-50 text-blue-700 border-blue-200";
          if (val === "visa_processing") return "bg-amber-50 text-amber-700 border-amber-200";
          if (val === "visa_issued") return "bg-emerald-50 text-emerald-700 border-emerald-200";
          return "bg-slate-50 text-slate-700 border-slate-200";
        };

        const visaOptions = [
          { value: "form_filled", label: "📄 Pengisian Formulir", dotColor: "bg-blue-400" },
          { value: "payment_confirmed", label: "💰 Konfirmasi Pembayaran", dotColor: "bg-blue-500" },
          { value: "doc_verified", label: "🔍 Verifikasi Dokumen", dotColor: "bg-blue-600" },
          { value: "data_inputted", label: "⌨️ Input Data ke Sistem", dotColor: "bg-indigo-500" },
          { value: "visa_processing", label: "⚡ Proses Pengajuan Visa", dotColor: "bg-amber-500" },
          { value: "visa_issued", label: "✅ Visa Telah Terbit", dotColor: "bg-emerald-500" },
        ];

        return (
          <div className="flex items-center gap-1.5 min-w-[160px]" onClick={(e) => e.stopPropagation()}>
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
            ) : (
              <span className="text-xs shrink-0">📄</span>
            )}
            <CustomSelect
              value={currentVisaStatus}
              options={visaOptions}
              disabled={isLoading}
              onChange={(val) => handleJamaahVisaStatusChange(item, val)}
              getBadgeClass={getBadgeClass}
            />
          </div>
        );
      }
    },
    {
      key: "dokumen", label: "Dokumen",
      render: (item) => {
        const hasVisa = !!item.visa_document;
        const hasTicket = !!item.ticket_document;
        
        return (
          <div className="flex flex-col gap-1.5 min-w-[85px] py-0.5">
            {/* Visa Status */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">Visa</span>
              {hasVisa ? (
                <span className="h-5 w-5 rounded-full bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600 shrink-0" title="Sudah diunggah">
                  <svg className="w-3 h-3 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
              ) : (
                <span className="h-5 w-5 rounded-full bg-rose-50 border border-rose-200/60 flex items-center justify-center text-rose-500 shrink-0" title="Belum diunggah">
                  <svg className="w-3 h-3 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </span>
              )}
            </div>

            {/* Ticket Status */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">Tiket</span>
              {hasTicket ? (
                <span className="h-5 w-5 rounded-full bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600 shrink-0" title="Sudah diunggah">
                  <svg className="w-3 h-3 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
              ) : (
                <span className="h-5 w-5 rounded-full bg-rose-50 border border-rose-200/60 flex items-center justify-center text-rose-500 shrink-0" title="Belum diunggah">
                  <svg className="w-3 h-3 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </span>
              )}
            </div>
          </div>
        );
      }
    },
    {
      key: "status", label: "Status",
      render: (item) => {
        const currentStatus = item.status || "registered";
        const isLoading = !!updatingStatusIds[Number(item.id)];
        
        const getBadgeClass = (val: string) => {
          if (val === "pending_approval") return "bg-amber-50 text-amber-700 border-amber-200 focus:ring-amber-100";
          if (val === "rejected") return "bg-rose-50 text-rose-700 border-rose-200 focus:ring-rose-100";
          if (val === "cancelled") return "bg-red-50 text-red-700 border-red-200 focus:ring-red-100";
          if (val === "registered") return "bg-blue-50 text-blue-700 border-blue-200 focus:ring-blue-100";
          if (val === "active") return "bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-emerald-100";
          if (val === "inactive") return "bg-slate-100 text-slate-600 border-slate-300 focus:ring-slate-100";
          return "bg-slate-50 text-slate-700 border-slate-200 focus:ring-slate-100";
        };

        // Opsi dropdown status
        let statusOptions: { value: string; label: string; dotColor: string; disabled?: boolean }[] = [];

        if (item.service_type === "visa_only") {
          // Visa Only: hanya aktif ↔ tidak aktif
          // Status terminal (pending/rejected/cancelled) tampil sebagai info saja
          if (currentStatus === "pending_approval") {
            statusOptions = [
              { value: "pending_approval", label: "⏳ Menunggu Persetujuan", dotColor: "bg-amber-500", disabled: true },
            ];
          } else if (currentStatus === "rejected") {
            statusOptions = [
              { value: "rejected", label: "🚫 Tidak Disetujui", dotColor: "bg-rose-500", disabled: true },
            ];
          } else if (currentStatus === "cancelled") {
            statusOptions = [
              { value: "cancelled", label: "❌ Dibatalkan", dotColor: "bg-red-500", disabled: true },
            ];
          } else {
            statusOptions = [
              { value: "active", label: "Aktif", dotColor: "bg-emerald-500" },
              { value: "inactive", label: "Tidak Aktif", dotColor: "bg-slate-400" },
            ];
          }
        } else {
          const isTerminal = ["cancelled", "rejected", "blacklist", "departed", "returned"].includes(currentStatus);
          statusOptions = [
            { value: currentStatus, label: item.status_display || currentStatus, dotColor: "bg-slate-400", disabled: isTerminal },
            ...(currentStatus === "pending_approval" ? [
              { value: "registered", label: "✅ Disetujui", dotColor: "bg-blue-500" },
              { value: "rejected", label: "🚫 Tidak Disetujui", dotColor: "bg-rose-500" },
            ] : []),
            ...(!isTerminal ? [{ value: "cancelled", label: "❌ Dibatalkan", dotColor: "bg-red-500" }] : []),
          ];
        }

        const flatStatusOptions = statusOptions.map(o => ({
          value: o.value,
          label: o.label,
          dotColor: o.dotColor,
          disabled: o.disabled,
        }));

        return (
          <div className="flex items-center gap-1.5 min-w-[160px]" onClick={(e) => e.stopPropagation()}>
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
            ) : (
              <span className="text-xs shrink-0">🟢</span>
            )}
            <CustomSelect
              value={currentStatus}
              options={flatStatusOptions}
              disabled={isLoading || flatStatusOptions.length === 1}
              onChange={(val) => handleJamaahStatusChange(item, val)}
              getBadgeClass={getBadgeClass}
            />
          </div>
        );
      },
    },
    {
      key: "actions", label: "Aksi",
      render: (item) => (
        <ActionCell
          item={item}
          onRefresh={handleRefresh}
          activeService={activeService}
          verificationStatus={verificationStatus}
          handleApproveJamaah={handleApproveJamaah}
          approvingId={approvingId}
        />
      ),
    },
  ];

  // ── Visa Only Dedicated Table Columns ──
  const visaOnlyColumns: ColumnConfig<any>[] = [
    {
      key: "no",
      label: "NO.",
      render: (_item, index) => {
        const page = pagination.currentPage || 1;
        const size = 25;
        const rowNo = (page - 1) * size + ((index ?? 0) + 1);
        return <span className="font-bold text-xs text-slate-500">{rowNo}</span>;
      },
    },
    {
      key: "full_name",
      label: "NAMA LENGKAP",
      render: (item) => {
        const isRecentlyApproved = recentlyApprovedIds.some(id => String(id) === String(item.id));
        return (
          <div className="flex items-center gap-2.5 min-w-[170px]">
            <div className={`h-8 w-8 min-w-[32px] rounded-full flex items-center justify-center text-white text-xs font-bold uppercase shadow-xs ${
              isRecentlyApproved
                ? "bg-gradient-to-br from-emerald-600 to-teal-700 ring-2 ring-emerald-400"
                : "bg-gradient-to-br from-[#7a1f1f]/80 to-[#7a1f1f]"
            }`}>
              {item.full_name?.charAt(0) ?? "?"}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-slate-900 text-xs sm:text-sm leading-tight truncate max-w-[180px]" title={item.full_name}>
                  {item.full_name}
                </span>
                {isRecentlyApproved && (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    Disetujui
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                <span>{item.passport_number || item.phone || "-"}</span>
                {item.booked_duration_days && (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    {item.booked_duration_days} Hari
                  </span>
                )}
                {item.include_hotel_aziziyyah && (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200" title="Termasuk Hotel Aziziyyah">
                    +Aziziyyah
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "flight_schedule",
      label: "TGL TERBANG & JAM",
      render: (item) => {
        const rawDate = item.visa_flight_departure_at || item.departure_date || item.package_departure_date;
        if (!rawDate) return <span className="text-xs text-slate-400">-</span>;
        try {
          const d = new Date(rawDate);
          if (isNaN(d.getTime())) return <span className="text-xs text-slate-500">{rawDate}</span>;
          const day = d.getDate();
          const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
          const monthStr = monthNames[d.getMonth()] || "";
          const hours = String(d.getHours()).padStart(2, "0");
          const mins = String(d.getMinutes()).padStart(2, "0");
          const hasTime = !!item.visa_flight_departure_at && String(rawDate).includes("T");
          const timeStr = hasTime ? ` · ${hours}.${mins}` : "";
          const flightNo = item.flight_number ? ` (${item.flight_number})` : "";
          return (
            <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
              {day} {monthStr}{timeStr}{flightNo}
            </span>
          );
        } catch {
          return <span className="text-xs text-slate-600">{rawDate}</span>;
        }
      },
    },
    {
      key: "flight_route",
      label: "RUTE",
      render: (item) => {
        const origin = item.flight_origin || "CGK";
        const dest = item.flight_destination || "JED";
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200/80 tracking-wide whitespace-nowrap">
            {origin}–{dest}
          </span>
        );
      },
    },
    {
      key: "flight_remaining",
      label: "TERSISA",
      render: (item) => {
        let days: number | null = item.flight_days_remaining ?? null;
        if (days === null && (item.visa_flight_departure_at || item.departure_date)) {
          const target = new Date(item.visa_flight_departure_at || item.departure_date).getTime();
          const now = new Date().getTime();
          days = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
        }
        if (days === null) return <span className="text-xs text-slate-400">-</span>;
        if (days > 3) {
          return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
              {days} Hari
            </span>
          );
        } else if (days >= 0) {
          return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
              {days === 0 ? "Hari Ini" : `${days} Hari`}
            </span>
          );
        } else {
          return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200 whitespace-nowrap">
              Lewat
            </span>
          );
        }
      },
    },
    {
      key: "is_issued",
      label: "TERBIT",
      render: (item) => {
        const isIssued = item.is_visa_issued || item.visa_status === "visa_issued";
        return isIssued ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
            Terbit
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
            Belum
          </span>
        );
      },
    },
    {
      key: "visa_stage",
      label: "TAHAPAN STATUS",
      render: (item) => {
        const currentVisaStatus = item.visa_status || "doc_verified";
        const mapVal = (s: string) => {
          if (s === "form_filled" || s === "payment_confirmed") return "doc_verified";
          return s;
        };
        const activeVal = mapVal(currentVisaStatus);
        const isLoading = !!updatingStatusIds[Number(item.id)];

        const getBadgeClass = (val: string) => {
          if (val === "doc_verified" || val === "form_filled" || val === "payment_confirmed") return "bg-blue-50 text-blue-700 border-blue-200";
          if (val === "data_inputted") return "bg-indigo-50 text-indigo-700 border-indigo-200";
          if (val === "visa_processing") return "bg-amber-50 text-amber-700 border-amber-200";
          if (val === "visa_issued") return "bg-emerald-50 text-emerald-700 border-emerald-200";
          return "bg-slate-50 text-slate-700 border-slate-200";
        };

        const visa4Stages = [
          { value: "doc_verified", label: "Pendaftaran & Verifikasi", dotColor: "bg-blue-500" },
          { value: "data_inputted", label: "Input Data ke Sistem", dotColor: "bg-indigo-500" },
          { value: "visa_processing", label: "Visa Diproses", dotColor: "bg-amber-500" },
          { value: "visa_issued", label: "Visa Terbit", dotColor: "bg-emerald-500" },
        ];

        return (
          <div className="flex items-center gap-1.5 min-w-[190px]" onClick={(e) => e.stopPropagation()}>
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
            ) : (
              <span className="text-xs shrink-0">📋</span>
            )}
            <CustomSelect
              value={activeVal}
              options={visa4Stages}
              disabled={isLoading}
              onChange={(val) => handleJamaahVisaStatusChange(item, val)}
              getBadgeClass={getBadgeClass}
            />
          </div>
        );
      },
    },
    {
      key: "actions",
      label: "AKSI",
      render: (item) => (
        <ActionCell
          item={item}
          onRefresh={handleRefresh}
          activeService={activeService}
          verificationStatus={verificationStatus}
          handleApproveJamaah={handleApproveJamaah}
          approvingId={approvingId}
        />
      ),
    },
  ];

  const CustomerColumn = activeService === 'visa-only'
    ? visaOnlyColumns
    : rawColumns.filter(col => {
        if (activeService === 'reactivation') {
          return col.key !== 'bus_kursi' && col.key !== 'status';
        } else if (activeService === 'paket-la') {
          return col.key !== 'bus_kursi' && col.key !== 'visa_progress' && col.key !== 'status';
        } else {
          return col.key !== 'visa_progress' && col.key !== 'status' && col.key !== 'dokumen';
        }
      });


  const [selectedPackageDetails, setSelectedPackageDetails] = useState<any>(null);

  useEffect(() => {
    if (filterPaketId) {
      api.get(`/v1/paket/${filterPaketId}/`)
        .then(res => {
          setSelectedPackageDetails(res.data);
        })
        .catch(err => {
          console.error("Failed to load selected package details:", err);
        });
    } else {
      setSelectedPackageDetails(null);
    }
  }, [filterPaketId]);

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-1">
          <header className="mb-5">
            <p className="mb-1 text-xs font-medium text-muted-foreground">Operasional / Jamaah</p>
            <h1 className="font-bold text-foreground">Data Jamaah</h1>
            <p className="mt-2 text-sm text-muted-foreground">Kelola pendaftaran, dokumen, dan kesiapan perjalanan jamaah.</p>
          </header>

          {/* ── Active Package Banner ── */}
          {selectedPackageDetails && (
            <div className="mt-4 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#7a1f1f]/5 flex items-center justify-center text-[#7a1f1f] shrink-0">
                  <Bus className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#7a1f1f] uppercase tracking-wider block">Paket Terpilih</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedPackageDetails.name}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 font-medium">Tahapan Saat Ini:</span>
                {(() => {
                  const stage = selectedPackageDetails.package_stage;
                  const getStageLabel = (s: string) => {
                    if (s === 'preparation') return "Persiapan";
                    if (s === 'data_verification') return "Verifikasi Data";
                    if (s === 'departure_preparation') return "Persiapan Keberangkatan";
                    if (s === 'in_journey') return "Sedang Dalam Perjalanan";
                    if (s === 'journey_completed') return "Perjalanan Telah Selesai";
                    return s || "Persiapan";
                  };
                  const getStageStyle = (s: string) => {
                    if (s === 'preparation') return "bg-slate-50 text-slate-700 border-slate-200";
                    if (s === 'data_verification') return "bg-amber-50 text-amber-700 border-amber-200";
                    if (s === 'departure_preparation') return "bg-indigo-50 text-indigo-700 border-indigo-200";
                    if (s === 'in_journey') return "bg-sky-50 text-sky-700 border-sky-200";
                    if (s === 'journey_completed') return "bg-emerald-50 text-emerald-700 border-emerald-200";
                    return "bg-slate-50 text-slate-700 border-slate-200";
                  };
                  return (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStageStyle(stage)}`}>
                      {getStageLabel(stage)}
                    </span>
                  );
                })()}
              </div>
            </div>
          )}

          {/* ── High-Level Service Tabs ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 mt-4">
            {/* Tab 1: Full Paket */}
            <button
              type="button"
              onClick={() => handleTabSwitch('paket')}
              className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all shadow-xs cursor-pointer ${
                activeService === 'paket'
                  ? "border-[#8A1538] bg-rose-50/70 ring-2 ring-[#8A1538]/15"
                  : "border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300"
              }`}
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                  activeService === 'paket'
                    ? "bg-[#8A1538] text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <Bus className="size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-4">
                <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                  Full Paket
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500 leading-tight truncate">
                  Manajemen jamaah full travel package
                </span>
              </div>
            </button>

            {/* Tab 2: Visa Only */}
            <button
              type="button"
              onClick={() => handleTabSwitch('visa-only')}
              className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all shadow-xs cursor-pointer ${
                activeService === 'visa-only'
                  ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20"
                  : "border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300"
              }`}
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                  activeService === 'visa-only'
                    ? "bg-amber-500 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <ShieldCheck className="size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-4">
                <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                  Visa Only
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500 leading-tight truncate">
                  Tracking progres pengajuan visa
                </span>
              </div>
            </button>

            {/* Tab 3: Reactivation Visa */}
            <button
              type="button"
              onClick={() => handleTabSwitch('reactivation')}
              className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all shadow-xs cursor-pointer ${
                activeService === 'reactivation'
                  ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20"
                  : "border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300"
              }`}
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                  activeService === 'reactivation'
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <RotateCw className="size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-4">
                <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                  Reactivation Visa
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500 leading-tight truncate">
                  Layanan reaktivasi visa
                </span>
              </div>
            </button>

            {/* Tab 4: Paket LA */}
            <button
              type="button"
              onClick={() => handleTabSwitch('paket-la')}
              className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all shadow-xs cursor-pointer ${
                activeService === 'paket-la'
                  ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-400/20"
                  : "border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300"
              }`}
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                  activeService === 'paket-la'
                    ? "bg-rose-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <Layers className="size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-14">
                <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                  Paket LA
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500 leading-tight truncate">
                  Ditunda s/d akhir tahun
                </span>
              </div>
              <span className="absolute top-2.5 right-2.5 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 shrink-0">
                Ditunda
              </span>
            </button>
          </div>

          {/* ─── Paket LA Postponed Alert ─── */}
          {activeService === 'paket-la' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 flex items-center justify-between gap-3 mb-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700 font-bold shrink-0">ℹ</span>
                <div>
                  <p className="font-bold text-sm text-amber-900">Layanan Paket LA Ditunda</p>
                  <p className="text-amber-800 mt-0.5">
                    Layanan Paket LA ditunda hingga akhir tahun sesuai revisi client 17 Oktober 2026. Riwayat jamaah lama tetap dapat ditinjau, namun pembuatan/pendaftaran jamaah baru dinonaktifkan.
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-amber-200/70 rounded-md font-bold uppercase text-[10px] tracking-wider shrink-0 text-amber-800">
                Ditunda s/d Akhir Tahun
              </span>
            </div>
          )}

          {/* ── Verification Sub-Tabs ── */}
          <div className="flex flex-col gap-1.5 mb-6">
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              <div className="flex gap-2">
                <button
                  onClick={() => setVerificationStatus("pending")}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${verificationStatus === "pending"
                      ? "bg-[#7a1f1f] text-white border-[#7a1f1f] shadow-md shadow-rose-950/10"
                      : "bg-white text-gray-500 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  Menunggu Antrean
                </button>
                <button
                  onClick={() => setVerificationStatus("verified")}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${verificationStatus === "verified"
                      ? "bg-[#7a1f1f] text-white border-[#7a1f1f] shadow-md shadow-rose-950/10"
                      : "bg-white text-gray-500 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  Jamaah Terverifikasi
                </button>
                <button
                  onClick={() => setVerificationStatus("cancelled")}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${verificationStatus === "cancelled"
                      ? "bg-[#7a1f1f] text-white border-[#7a1f1f] shadow-md shadow-rose-950/10"
                      : "bg-white text-gray-500 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  Jamaah Dibatalkan
                </button>
              </div>
            </div>
            <span className="text-[10px] text-gray-400 ml-1">
              {verificationStatus === "pending"
                ? "* Antrean pendaftaran unverified (spam filter aktif)"
                : verificationStatus === "verified"
                  ? "* Data jemaah resmi yang telah terverifikasi sistem"
                  : "* Data jemaah yang keberangkatannya dibatalkan"}
            </span>
          </div>

          {/* ─── Last Approved Jamaah Notification Banner ─── */}
          {lastApprovedJamaah && verificationStatus === "verified" && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 mb-3 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-emerald-900">
                    Data Berhasil Di-approve: <span className="font-extrabold text-emerald-950 underline decoration-emerald-400">{lastApprovedJamaah.name}</span>
                  </div>
                  <div className="text-xs text-emerald-700 mt-0.5">
                    {lastApprovedJamaah.busNumber && lastApprovedJamaah.seatNumber 
                      ? `Teralokasi ke Bus ${lastApprovedJamaah.busNumber}, Kursi ${lastApprovedJamaah.seatNumber}. Posisi data telah dipindahkan ke paling atas.`
                      : "Data telah dipindahkan ke tab Terverifikasi dan diposisikan paling atas."}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setVerificationStatus("pending")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 transition-colors shadow-xs"
                >
                  Lihat Antrean Lainnya
                </button>
                <button
                  onClick={() => setLastApprovedJamaah(null)}
                  className="p-1 rounded-lg hover:bg-emerald-200/60 text-emerald-700 transition-colors"
                  title="Tutup notifikasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ─── Pending Approval Banner ─── */}
          {(() => {
            const pendingCount = renderedData.filter(c => c.status === "pending_approval").length;
            if (pendingCount <= 0) return null;
            return (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 mb-2">
                <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-amber-100 shrink-0">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-amber-800">
                    {pendingCount} Jamaah Menunggu Approval
                  </div>
                  <div className="text-xs text-amber-600">
                    Review dan approve data jamaah sebelum notifikasi dikirim.
                  </div>
                </div>
                <button
                  onClick={() => {
                    setFilterStatus("pending_approval");
                    applyFilters({ ...currentFilters(), status: "pending_approval" });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Lihat Pending
                </button>
              </div>
            );
          })()}

          {/* ─── Toolbar row ─── */}
          <div className="flex flex-col md:flex-row justify-between gap-3 rounded-xl border border-border bg-white p-3">
            {/* Search */}
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors"
                value={searchQuery}
                onChange={(e) => {
                  const v = e.target.value;
                  setSearchQuery(v);
                  debouncedApplyFilters({ ...currentFilters(), search: v });
                }}
                placeholder="Cari nama, no. telp, invoice..."
              />
            </div>

            {/* Export + Add */}
            <div className="flex gap-2 items-center shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 bg-white text-gray-700 hover:bg-slate-50 hover:border-slate-400 transition-all cursor-pointer">
                    <Download className="w-4 h-4 text-gray-500" />
                    Export Data
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44 rounded-xl shadow-xl border-slate-200 p-1 bg-white z-50">
                  <DropdownMenuItem
                    className="cursor-pointer rounded-lg flex items-center gap-2 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                    onClick={() => {
                      setExportType("excel");
                      setExportLimitType("all");
                      setExportCustomLimit("");
                      setExportModalOpen(true);
                    }}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    <span className="text-gray-700">Export Excel</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer rounded-lg flex items-center gap-2 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                    onClick={() => {
                      setExportType("pdf");
                      setExportLimitType("all");
                      setExportCustomLimit("");
                      setExportModalOpen(true);
                    }}
                  >
                    <FileText className="w-4 h-4 text-red-600" />
                    <span className="text-gray-700">Export PDF</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {activeService !== 'paket-la' ? (
                <button
                  type="button"
                  onClick={() => setAddJamaahModalOpen(true)}
                  className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-bold bg-[#7a1f1f] text-white hover:bg-[#631818] transition-all shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Data
                </button>
              ) : (
                <div
                  title="Pendaftaran jamaah Paket LA ditunda hingga akhir tahun"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 text-xs font-semibold text-amber-700 cursor-not-allowed select-none"
                >
                  <span>Ditunda s/d Akhir Tahun</span>
                </div>
              )}
            </div>
          </div>

          {/* ─── Filter bar ─── */}
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100 mb-3">
            {activeService === 'paket' ? (
              <>
                <FilterDropdown
                  label="Status"
                  value={filterStatus}
                  options={STATUS_OPTIONS}
                  onChange={(v) => { setFilterStatus(v); applyFilters({ ...currentFilters(), status: v }); }}
                />
                <FilterDropdown
                  label="Paspor"
                  value={filterPassport}
                  options={PASSPORT_OPTIONS}
                  onChange={(v) => { setFilterPassport(v); applyFilters({ ...currentFilters(), passport: v }); }}
                />
                <FilterDropdown
                  label="Pembayaran"
                  value={filterPaketPayment}
                  options={PAYMENT_OPTIONS}
                  onChange={(v) => { setFilterPaketPayment(v); applyFilters({ ...currentFilters(), paketPayment: v }); }}
                />
                <FilterDropdown
                  label="Gender"
                  value={filterGender}
                  options={GENDER_OPTIONS}
                  onChange={(v) => { setFilterGender(v); applyFilters({ ...currentFilters(), gender: v }); }}
                />
                <FilterDropdown
                  label="Check-in"
                  value={filterPaketCheckIn}
                  options={CHECKIN_OPTIONS}
                  onChange={(v) => { setFilterPaketCheckIn(v); applyFilters({ ...currentFilters(), paketCheckIn: v }); }}
                />
                <FilterDropdown
                  label="Akses Edit"
                  value={filterCanEdit}
                  options={CAN_EDIT_OPTIONS}
                  onChange={(v) => { setFilterCanEdit(v); applyFilters({ ...currentFilters(), canEdit: v }); }}
                />
              </>
            ) : activeService === 'paket-la' ? (
              <>
                <FilterDropdown
                  label="Status"
                  value={filterStatus}
                  options={STATUS_OPTIONS}
                  onChange={(v) => { setFilterStatus(v); applyFilters({ ...currentFilters(), status: v }); }}
                />
                <FilterDropdown
                  label="Pembayaran"
                  value={filterPayment}
                  options={PAYMENT_OPTIONS}
                  onChange={(v) => { setFilterPayment(v); applyFilters({ ...currentFilters(), payment: v }); }}
                />
                <FilterDropdown
                  label="Gender"
                  value={filterGender}
                  options={GENDER_OPTIONS}
                  onChange={(v) => { setFilterGender(v); applyFilters({ ...currentFilters(), gender: v }); }}
                />
              </>
            ) : (
              <>
                <FilterDropdown
                  label="Status Visa"
                  value={filterVisa}
                  options={VISA_OPTIONS}
                  onChange={(v) => { setFilterVisa(v); applyFilters({ ...currentFilters(), visa: v }); }}
                />
                <FilterDropdown
                  label="Status Pembayaran"
                  value={filterPayment}
                  options={VISA_PAYMENT_OPTIONS}
                  onChange={(v) => { setFilterPayment(v); applyFilters({ ...currentFilters(), payment: v }); }}
                />
                <FilterDropdown
                  label="Gender"
                  value={filterGender}
                  options={GENDER_OPTIONS}
                  onChange={(v) => { setFilterGender(v); applyFilters({ ...currentFilters(), gender: v }); }}
                />
                <FilterDropdown
                  label="Akses Edit"
                  value={filterCanEdit}
                  options={CAN_EDIT_OPTIONS}
                  onChange={(v) => { setFilterCanEdit(v); applyFilters({ ...currentFilters(), canEdit: v }); }}
                />
              </>
            )}

             <PaketFilterDropdown
              value={filterPaketId}
              activeService={activeService}
              onChange={(id, name, paketObj) => {
                setFilterPaketId(id);
                setSelectedPackageDetails(paketObj);
                setFilterPaketName(""); // clear free-text name when selecting from dropdown
                applyFilters({ ...currentFilters(), paketId: id, packageName: "" });
              }}
              onNameChange={(name) => {
                setFilterPaketName(name);
                setFilterPaketId(""); // clear ID when typing free-text
                debouncedApplyFilters({ ...currentFilters(), paketId: "", packageName: name });
              }}
            />

            {/* Divider */}
            {activeFilterCount > 0 && <div className="w-px h-6 bg-slate-200 mx-1" />}

            <FilterDropdown
              label="Urutkan"
              value={filterOrdering}
              options={ORDERING_OPTIONS}
              onChange={(v) => { setFilterOrdering(v); applyFilters({ ...currentFilters(), ordering: v }); }}
            />

            {filterBusId && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold">
                <span>Bus: {filterBusNumber ? `Bus ${filterBusNumber}` : `ID ${filterBusId}`}</span>
                <button
                  onClick={() => {
                    setFilterBusId("");
                    setFilterBusNumber("");
                    applyFilters({ ...currentFilters(), busId: "" });
                  }}
                  className="hover:bg-indigo-100 p-0.5 rounded text-indigo-500 hover:text-[#7a1f1f] transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Reset indicator */}
            {activeFilterCount > 0 && (
              <div className="flex items-center gap-2 ml-1">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#7a1f1f] text-white text-[10px] font-bold shrink-0">
                  {activeFilterCount}
                </span>
                <button
                  onClick={handleResetAll}
                  className="flex items-center gap-1 text-sm text-[#7a1f1f] font-medium hover:underline"
                >
                  <X className="w-3.5 h-3.5" /> Reset semua
                </button>
              </div>
            )}
          </div>

          {/* ── Table ── */}
          <div className="min-w-0 [&_table]:min-w-[1120px] [&_thead_th]:px-4 [&_tbody_td]:px-4 [&_tbody_td]:py-4 [&_tbody_td]:align-top [&_tbody_td:last-child]:min-w-[300px] [&_thead_th:last-child]:min-w-[300px]">
            <MyTable
              columns={CustomerColumn}
              data={displayedData}
              bulkActions={myBulkActions}
              showAddButton={false}
              detailURL="/admin/customers"
              rowClassName={getRowClassName}
              onRowClick={(item) => navigate(`/admin/customers/${item.id}`)}
            />
          </div>
        </div>
        <MyPagination
          prevUrl={pagination.prevUrl}
          nextUrl={pagination.nextUrl}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          onNavigate={handlePagination}
        />
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 overflow-y-auto p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="px-6 py-5 bg-gradient-to-r from-[#7a1f1f] to-[#591414] text-white flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-lg font-bold">Registrasi Jamaah Manual</h3>
                  <p className="text-xs opacity-85">Lengkapi data pendaftaran jemaah (Layanan Offline/Lansia)</p>
                </div>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>

              {/* Content Area */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {modalFormData.serviceType === "visa_only" ? (
                  /* ─── DIRECT VISA ONLY FORM ─── */
                  <div className="space-y-6">
                    {/* Header Banner */}
                    <div className="flex items-center justify-between p-4 bg-amber-50/70 rounded-2xl border border-amber-200/80">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-lg shrink-0">
                          📄
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-amber-900">Formulir Pendaftaran Visa Only</h4>
                          <p className="text-xs text-amber-700/90">Input langsung pengurusan dokumen visa perjalanan tanpa alokasi bus/hotel</p>
                        </div>
                      </div>
                      {activeService !== "visa-only" && (
                        <button
                          type="button"
                          onClick={() => setModalFormData(p => ({ ...p, serviceType: "full_package" }))}
                          className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                        >
                          Ganti Layanan
                        </button>
                      )}
                    </div>

                    {/* 1. Upload Dokumen Asli */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-3.5 bg-[#7a1f1f] rounded-full inline-block" />
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Upload Dokumen Asli <span className="text-red-500">*</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Passport Upload */}
                        <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors text-center">
                          <label className="cursor-pointer block">
                            <span className="text-2xl mb-1 block">🛂</span>
                            <span className="text-xs font-bold text-slate-700 block mb-0.5">Upload Paspor Asli *</span>
                            <span className="text-[10px] text-slate-400 block mb-2">Format JPG / PNG, maksimal 5MB</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) setPassportPhotoFile(file);
                              }}
                            />
                            <span className="inline-block px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-100 truncate max-w-[200px]">
                              {passportPhotoFile ? passportPhotoFile.name : "Pilih File Paspor"}
                            </span>
                          </label>
                        </div>

                        {/* Flight Ticket Upload */}
                        <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors text-center">
                          <label className="cursor-pointer block">
                            <span className="text-2xl mb-1 block">✈️</span>
                            <span className="text-xs font-bold text-slate-700 block mb-0.5">Upload Tiket Pesawat Asli *</span>
                            <span className="text-[10px] text-slate-400 block mb-2">Format PDF / Gambar, maksimal 10MB</span>
                            <input
                              type="file"
                              accept=".pdf,image/jpeg,image/png"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) setFlightTicketFile(file);
                              }}
                            />
                            <span className="inline-block px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-100 truncate max-w-[200px]">
                              {flightTicketFile ? flightTicketFile.name : "Pilih File Tiket"}
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* 2. Data Pribadi Jamaah */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-3.5 bg-[#7a1f1f] rounded-full inline-block" />
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Data Pribadi Jamaah
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap (sesuai Paspor) *</label>
                          <input
                            type="text"
                            required
                            value={modalFormData.full_name}
                            onChange={(e) => setModalFormData(p => ({ ...p, full_name: e.target.value }))}
                            placeholder="Masukkan nama lengkap jamaah..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Paspor *</label>
                          <input
                            type="text"
                            required
                            value={modalFormData.passport_number}
                            onChange={(e) => setModalFormData(p => ({ ...p, passport_number: e.target.value.toUpperCase() }))}
                            placeholder="Contoh: A1234567"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Kadaluwarsa Paspor *</label>
                          <input
                            type="date"
                            required
                            value={modalFormData.passport_expiry_date}
                            onChange={(e) => setModalFormData(p => ({ ...p, passport_expiry_date: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Tempat Lahir *</label>
                          <input
                            type="text"
                            required
                            value={modalFormData.place_of_birth}
                            onChange={(e) => setModalFormData(p => ({ ...p, place_of_birth: e.target.value }))}
                            placeholder="Kota lahir..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Lahir (TTL) *</label>
                          <input
                            type="date"
                            required
                            value={modalFormData.date_of_birth}
                            onChange={(e) => setModalFormData(p => ({ ...p, date_of_birth: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp / HP *</label>
                          <input
                            type="tel"
                            required
                            value={modalFormData.phone}
                            onChange={(e) => setModalFormData(p => ({ ...p, phone: e.target.value }))}
                            placeholder="Contoh: 08123456789"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                          <select
                            value={modalFormData.gender}
                            onChange={(e) => setModalFormData(p => ({ ...p, gender: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#7a1f1f]"
                          >
                            <option value="male">Laki-laki</option>
                            <option value="female">Perempuan</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor NIK KTP (16 Digit)</label>
                          <input
                            type="text"
                            maxLength={16}
                            value={modalFormData.nik}
                            onChange={(e) => setModalFormData(p => ({ ...p, nik: e.target.value.replace(/\D/g, "") }))}
                            placeholder="16 digit NIK..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Opsional)</label>
                          <input
                            type="email"
                            value={modalFormData.email}
                            onChange={(e) => setModalFormData(p => ({ ...p, email: e.target.value }))}
                            placeholder="email@example.com"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 3. Jadwal & Rute Penerbangan */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-3.5 bg-[#7a1f1f] rounded-full inline-block" />
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Jadwal & Rute Penerbangan
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal & Jam Terbang *</label>
                          <input
                            type="datetime-local"
                            value={modalFormData.visa_flight_departure_at}
                            onChange={(e) => setModalFormData(p => ({ ...p, visa_flight_departure_at: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Penerbangan</label>
                          <input
                            type="text"
                            value={modalFormData.flight_number}
                            onChange={(e) => setModalFormData(p => ({ ...p, flight_number: e.target.value.toUpperCase() }))}
                            placeholder="e.g. GA123 / SV819"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Rute Pesawat</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={modalFormData.flight_origin}
                              onChange={(e) => setModalFormData(p => ({ ...p, flight_origin: e.target.value.toUpperCase() }))}
                              placeholder="CGK"
                              className="w-1/2 px-2.5 py-2 rounded-xl border border-slate-200 text-sm uppercase text-center font-bold focus:outline-none focus:border-[#7a1f1f]"
                            />
                            <span className="text-slate-400 font-bold">→</span>
                            <input
                              type="text"
                              value={modalFormData.flight_destination}
                              onChange={(e) => setModalFormData(p => ({ ...p, flight_destination: e.target.value.toUpperCase() }))}
                              placeholder="JED"
                              className="w-1/2 px-2.5 py-2 rounded-xl border border-slate-200 text-sm uppercase text-center font-bold focus:outline-none focus:border-[#7a1f1f]"
                            />
                          </div>
                          <span className="text-[10px] text-slate-400 mt-1 block">Default: Jakarta (CGK) - Saudi (JED)</span>
                        </div>
                      </div>
                    </div>

                    {/* 4. Pilihan Paket Varian Durasi (9, 12, 16, 30, 60, 90) */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-3.5 bg-[#7a1f1f] rounded-full inline-block" />
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Pilihan Paket Varian (Durasi Hari) *
                        </label>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {[9, 12, 16, 30, 60, 90].map((days) => (
                          <button
                            key={days}
                            type="button"
                            onClick={() => setModalFormData(p => ({ ...p, booked_duration_days: days }))}
                            className={`py-2.5 px-3 rounded-xl border-2 font-bold text-xs sm:text-sm text-center transition-all cursor-pointer ${
                              modalFormData.booked_duration_days === days
                                ? "border-[#7a1f1f] bg-rose-50 text-[#7a1f1f] shadow-xs ring-1 ring-[#7a1f1f]/20"
                                : "border-slate-200 hover:border-slate-300 bg-white text-slate-700"
                            }`}
                          >
                            {days} Hari
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 5. Fitur Include Hotel Aziziyyah */}
                    <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-2">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={modalFormData.include_hotel_aziziyyah}
                          onChange={(e) => setModalFormData(p => ({ ...p, include_hotel_aziziyyah: e.target.checked }))}
                          className="mt-0.5 w-4.5 h-4.5 text-[#7a1f1f] rounded border-slate-300 focus:ring-[#7a1f1f] accent-[#7a1f1f] cursor-pointer"
                        />
                        <div>
                          <span className="text-sm font-bold text-slate-800 block">
                            Include Hotel Aziziyyah
                          </span>
                          <span className="text-xs text-slate-500 block mt-0.5">
                            Tambahkan akomodasi hotel Aziziyyah untuk kebutuhan transit/manasik.
                          </span>
                        </div>
                      </label>
                      {modalFormData.include_hotel_aziziyyah && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/70 text-xs text-amber-800">
                          ℹ️ <strong>Catatan Tarif:</strong> Biaya Hotel Aziziyyah belum ada harga pasti dan bersifat dinamis mengikuti musim / event besar di Saudi Arabia (akan dikonfirmasi terpisah).
                        </div>
                      )}
                    </div>

                    {/* 6. Paket Terhubung & Pembayaran Cash */}
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                          Hubungkan ke Gelombang / Paket Visa (Opsional)
                        </label>
                        <PackageSearchCombobox
                          value={modalFormData.packageId}
                          onChange={(id) => setModalFormData(p => ({ ...p, packageId: id }))}
                          serviceType="visa_only"
                          placeholder="Pilih paket gelombang visa yang sedang aktif..."
                        />
                      </div>

                      <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/70">
                        <input
                          type="checkbox"
                          id="markAsPaidDirect"
                          checked={modalFormData.markAsPaid}
                          onChange={(e) => setModalFormData(p => ({ ...p, markAsPaid: e.target.checked }))}
                          className="w-4.5 h-4.5 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                        />
                        <label htmlFor="markAsPaidDirect" className="text-xs text-emerald-900 font-bold select-none cursor-pointer">
                          Tandai Pembayaran Lunas Cash di Kantor (Verified by Admin)
                        </label>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                {/* Step Indicator Breadcrumb */}
                {(() => {
                  const isQuickVisa = modalFormData.serviceType === "visa_only" && visaEntryType === "visa_terbit";
                  const totalSteps = isQuickVisa ? 2 : 3;
                  const displayStep = modalStep === 4 ? 2 : modalStep;
                  return (
                    <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs text-gray-400 font-bold shrink-0 select-none -mx-6 -mt-6 mb-6">
                      <div className="flex items-center gap-2">
                        <span className={displayStep === 1 ? "text-[#7a1f1f]" : ""}>1. Tipe Layanan</span>
                        <span>&gt;</span>
                        {!isQuickVisa && (
                          <>
                            <span className={displayStep === 2 ? "text-[#7a1f1f]" : ""}>2. Detail Paket</span>
                            <span>&gt;</span>
                          </>
                        )}
                        <span className={displayStep === 3 || displayStep === 2 && isQuickVisa ? "text-[#7a1f1f]" : ""}>
                          {isQuickVisa ? "2. Formulir Cepat" : "3. Formulir Data"}
                        </span>
                      </div>
                      <div>Langkah {displayStep} dari {totalSteps}</div>
                    </div>
                  );
                })()}

                {modalStep === 1 ? (
                  /* Step 1: Select Service Type & Fast-Track option */
                  <div className="space-y-6">
                    <div>
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-3">
                        Pilih Tipe Layanan
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Full Travel Package Card */}
                        <button
                          type="button"
                          onClick={() => {
                            setModalFormData(p => ({ ...p, serviceType: "full_package" }));
                          }}
                          className={`p-5 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-start min-h-[160px] w-full ${modalFormData.serviceType === "full_package"
                              ? "border-[#7a1f1f] bg-[#7a1f1f] text-white shadow-lg"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800"
                            }`}
                        >
                          {/* Checkmark icon in corner if selected */}
                          {modalFormData.serviceType === "full_package" && (
                            <div className="absolute top-4 right-4 bg-white/20 text-white rounded-full p-0.5">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${modalFormData.serviceType === "full_package" ? "bg-white text-[#7a1f1f]" : "bg-slate-100 text-slate-600"
                              }`}>
                              <Bus className="w-4.5 h-4.5" />
                            </div>
                            <span className={`font-bold text-sm ${modalFormData.serviceType === "full_package" ? "text-white" : "text-gray-900"}`}>Paket Keberangkatan</span>
                          </div>
                          <p className={`text-xs mt-3 leading-relaxed whitespace-normal break-words ${modalFormData.serviceType === "full_package" ? "text-white/90" : "text-gray-500"}`}>
                            Layanan all-inclusive: alokasi Bus, Kursi, Akomodasi, & Dokumen Visa.
                          </p>
                        </button>

                        {/* Visa Only Card */}
                        <button
                          type="button"
                          onClick={() => {
                            setModalFormData(p => ({ ...p, serviceType: "visa_only" }));
                          }}
                          className={`p-5 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-start min-h-[160px] w-full ${modalFormData.serviceType === "visa_only"
                              ? "border-[#7a1f1f] bg-[#7a1f1f] text-white shadow-lg animate-in fade-in duration-100"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800"
                            }`}
                        >
                          {/* Checkmark icon in corner if selected */}
                          {modalFormData.serviceType === "visa_only" && (
                            <div className="absolute top-4 right-4 bg-white/20 text-white rounded-full p-0.5">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${modalFormData.serviceType === "visa_only" ? "bg-white text-amber-600" : "bg-slate-100 text-slate-600"
                              }`}>
                              <ShieldCheck className="w-4.5 h-4.5" />
                            </div>
                            <span className={`font-bold text-sm ${modalFormData.serviceType === "visa_only" ? "text-white" : "text-gray-900"}`}>Visa Qatar Only</span>
                          </div>
                          <p className={`text-xs mt-3 leading-relaxed whitespace-normal break-words ${modalFormData.serviceType === "visa_only" ? "text-white/90" : "text-gray-500"}`}>
                            Hanya dokumen pengurusan visa untuk Qatar. Tanpa alokasi Bus/Kursi.
                          </p>
                        </button>
                      </div>
                    </div>

                    {/* Fast-Track switch directly in Step 1 */}
                    <label
                      onClick={() => setIsFastTrack(!isFastTrack)}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer hover:bg-slate-100/50 transition-colors select-none"
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="w-5 h-5 text-gray-400" />
                        <div>
                          <span className="text-xs font-bold text-gray-700 block">⚡ Mode Pendaftaran Cepat (Fast-Track / VIP)</span>
                          <span className="text-[10px] text-gray-400">Gunakan formulir ringkas dengan menyembunyikan data tambahan.</span>
                        </div>
                      </div>
                      <div
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isFastTrack ? "bg-[#7a1f1f]" : "bg-gray-200"
                          }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isFastTrack ? "translate-x-5" : "translate-x-0"
                            }`}
                        />
                      </div>
                    </label>

                    {/* Additional Options for Visa Only */}
                    {modalFormData.serviceType === "visa_only" && (
                      <div className="space-y-3 pt-2 border-t border-slate-100 animate-in slide-in-from-bottom-2 duration-200">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                          Opsi Dokumen Visa
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <button
                            type="button"
                            onClick={() => setVisaEntryType("pengajuan_visa")}
                            className={`p-5 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-start min-h-[140px] w-full ${visaEntryType === "pengajuan_visa"
                                ? "border-[#7a1f1f] bg-[#7a1f1f] text-white shadow-md"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800"
                              }`}
                          >
                            {visaEntryType === "pengajuan_visa" && (
                              <div className="absolute top-4 right-4 bg-white/20 text-white rounded-full p-0.5">
                                <Check className="w-3.5 h-3.5" />
                              </div>
                            )}
                            <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 mb-1.5">
                              📄 Visa Baru
                            </div>
                            <p className={`text-xs leading-relaxed whitespace-normal break-words ${visaEntryType === "pengajuan_visa" ? "text-white/90" : "text-gray-500"
                              }`}>
                              Visa diproses & dipantau dari tahap awal melalui 6 tahapan pendaftaran terverifikasi sistem.
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setVisaEntryType("visa_terbit")}
                            className={`p-5 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-start min-h-[140px] w-full ${visaEntryType === "visa_terbit"
                                ? "border-[#7a1f1f] bg-[#7a1f1f] text-white shadow-md"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800"
                              }`}
                          >
                            {visaEntryType === "visa_terbit" && (
                              <div className="absolute top-4 right-4 bg-white/20 text-white rounded-full p-0.5">
                                <Check className="w-3.5 h-3.5" />
                              </div>
                            )}
                            <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 mb-1.5">
                              🛂 Visa Sudah Terbit
                            </div>
                            <p className={`text-xs leading-relaxed whitespace-normal break-words ${visaEntryType === "visa_terbit" ? "text-white/90" : "text-gray-500"
                              }`}>
                              Paspor & masa aktif visa yang sudah terbit diinput langsung secara instan tanpa proses pengajuan awal.
                            </p>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : modalStep === 2 ? (
                  /* Step 2: Choose Package & Payment Type (normal path) */
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                        Pilih Paket Keberangkatan / Gelombang Dokumen
                      </label>
                      <PackageSearchCombobox
                        value={modalFormData.packageId}
                        onChange={(id) => {
                          setModalFormData(prev => ({
                            ...prev,
                            packageId: id,
                            payment_type: "full",
                          }));
                        }}
                        serviceType={modalFormData.serviceType as any}
                        placeholder="Cari paket atau gelombang keberangkatan..."
                      />
                    </div>

                    {(() => {
                      const selectedPkg = packagesList.find(p => p.id.toString() === modalFormData.packageId);
                      if (!selectedPkg) return null;

                      return (
                        <div className="space-y-4 pt-2">
                          {/* Price summary details */}
                          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                            <div className="text-xs font-semibold text-gray-500">Estimasi Tagihan:</div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Total Harga:</span>
                              <span className="font-bold text-gray-900">
                                {modalFormData.serviceType === "full_package"
                                  ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(selectedPkg.price)
                                  : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(selectedPkg.visa_price)
                                }
                              </span>
                            </div>
                            {modalFormData.serviceType === "full_package" && selectedPkg.dp && (
                              <div className="flex justify-between text-sm border-t border-slate-200/60 pt-1.5">
                                <span className="text-gray-600">Minimum DP:</span>
                                <span className="font-bold text-[#7a1f1f]">
                                  {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(selectedPkg.dp)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  /* Step 3 & Step 4 rendering */
                  <>
                    {modalStep === 3 && (
                      /* Step 3: Detailed Form (with Fast-Track accordion collapsing optional fields) */
                      <div className="space-y-5 animate-in fade-in duration-200">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Mandatory Fields */}
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor KTP (NIK) *</label>
                            <input
                              maxLength={16}
                              value={modalFormData.nik}
                              onChange={(e) => setModalFormData(p => ({ ...p, nik: e.target.value.replace(/\D/g, "") }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                              placeholder="320xxxxxxxxxxxxx"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nama Lengkap *</label>
                            <input
                              value={modalFormData.full_name}
                              onChange={(e) => setModalFormData(p => ({ ...p, full_name: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                              placeholder="Nama Sesuai KTP"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Jenis Kelamin</label>
                            <select
                              value={modalFormData.gender}
                              onChange={(e) => setModalFormData(p => ({ ...p, gender: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] bg-white text-sm"
                            >
                              <option value="male">Laki-laki</option>
                              <option value="female">Perempuan</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">No WhatsApp *</label>
                            <input
                              value={modalFormData.phone}
                              onChange={(e) => setModalFormData(p => ({ ...p, phone: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                              placeholder="Contoh: 628xxxxxxxx"
                            />
                          </div>
                        </div>

                        {/* Fast-Track Accordion Collapsible */}
                        {isFastTrack ? (
                          <div className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/50">
                            <button
                              type="button"
                              onClick={() => setShowOptionalDetails(!showOptionalDetails)}
                              className="w-full px-4 py-3 flex items-center justify-between text-left font-semibold text-xs text-gray-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50 hover:bg-slate-100/70 transition-all select-none"
                            >
                              <span className="flex items-center gap-2">
                                <Eye className="w-3.5 h-3.5 text-gray-400" />
                                Detail Tambahan (Optional)
                              </span>
                              <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${showOptionalDetails ? "rotate-180" : ""}`} />
                            </button>

                            {showOptionalDetails && (
                              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-200 bg-white">
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Email</label>
                                  <input
                                    value={modalFormData.email}
                                    onChange={(e) => setModalFormData(p => ({ ...p, email: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="email@domain.com"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kota Domisili</label>
                                  <input
                                    value={modalFormData.domicile}
                                    onChange={(e) => setModalFormData(p => ({ ...p, domicile: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="Contoh: Bandung"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tempat Lahir</label>
                                  <input
                                    value={modalFormData.place_of_birth}
                                    onChange={(e) => setModalFormData(p => ({ ...p, place_of_birth: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="Tempat Lahir"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tanggal Lahir</label>
                                  <input
                                    type="date"
                                    value={modalFormData.date_of_birth}
                                    onChange={(e) => setModalFormData(p => ({ ...p, date_of_birth: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Paspor</label>
                                  <input
                                    value={modalFormData.passport_number}
                                    onChange={(e) => setModalFormData(p => ({ ...p, passport_number: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="No. Paspor"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Pekerjaan di Saudi</label>
                                  <input
                                    value={modalFormData.profession_saudi}
                                    onChange={(e) => setModalFormData(p => ({ ...p, profession_saudi: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="Pekerjaan"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kontak Darurat Indonesia</label>
                                  <input
                                    value={modalFormData.emergency_contact_indonesia}
                                    onChange={(e) => setModalFormData(p => ({ ...p, emergency_contact_indonesia: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="No. HP Keluarga Terdekat"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Email</label>
                              <input
                                value={modalFormData.email}
                                onChange={(e) => setModalFormData(p => ({ ...p, email: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="email@domain.com"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kota Domisili</label>
                              <input
                                value={modalFormData.domicile}
                                onChange={(e) => setModalFormData(p => ({ ...p, domicile: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="Contoh: Bandung"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tempat Lahir</label>
                              <input
                                value={modalFormData.place_of_birth}
                                onChange={(e) => setModalFormData(p => ({ ...p, place_of_birth: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="Tempat Lahir"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tanggal Lahir</label>
                              <input
                                type="date"
                                value={modalFormData.date_of_birth}
                                onChange={(e) => setModalFormData(p => ({ ...p, date_of_birth: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Paspor</label>
                              <input
                                value={modalFormData.passport_number}
                                onChange={(e) => setModalFormData(p => ({ ...p, passport_number: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="No. Paspor"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Pekerjaan di Saudi</label>
                              <input
                                value={modalFormData.profession_saudi}
                                onChange={(e) => setModalFormData(p => ({ ...p, profession_saudi: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="Pekerjaan"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kontak Darurat Indonesia</label>
                              <input
                                value={modalFormData.emergency_contact_indonesia}
                                onChange={(e) => setModalFormData(p => ({ ...p, emergency_contact_indonesia: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="No. HP Keluarga Terdekat"
                              />
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                          {modalFormData.serviceType === "full_package" ? (
                            <>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Bus (Optional)</label>
                                <input
                                  value={modalFormData.bus_number_input}
                                  onChange={(e) => setModalFormData(p => ({ ...p, bus_number_input: e.target.value }))}
                                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                  placeholder="Nomor Bus"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Kursi (Optional)</label>
                                <input
                                  value={modalFormData.seat_number_input}
                                  onChange={(e) => setModalFormData(p => ({ ...p, seat_number_input: e.target.value }))}
                                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                  placeholder="Nomor Kursi"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Skema Pembayaran</label>
                                <select
                                  value={modalFormData.payment_type}
                                  onChange={(e) => setModalFormData(p => ({ ...p, payment_type: e.target.value as any }))}
                                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] bg-white text-sm"
                                >
                                  <option value="full">Lunas Langsung</option>
                                  <option value="dp">Bayar DP</option>
                                </select>
                              </div>
                            </>
                          ) : (
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Skema Pembayaran</label>
                              <select
                                disabled
                                value="full"
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-100 text-gray-500 text-sm focus:outline-none cursor-not-allowed"
                              >
                                <option value="full">Lunas Langsung (No-DP)</option>
                              </select>
                            </div>
                          )}

                          {!isFastTrack && (
                            <>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Foto Paspor (Optional)</label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => setPassportPhotoFile(e.target.files?.[0] ?? null)}
                                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200 cursor-pointer"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Foto KTP (Optional)</label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => setKtpPhotoFile(e.target.files?.[0] ?? null)}
                                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200 cursor-pointer"
                                />
                              </div>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-50/50 border border-emerald-100 mt-2">
                          <input
                            type="checkbox"
                            id="markAsPaid"
                            checked={modalFormData.markAsPaid}
                            onChange={(e) => setModalFormData(p => ({ ...p, markAsPaid: e.target.checked }))}
                            className="w-4.5 h-4.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <label htmlFor="markAsPaid" className="text-xs text-emerald-800 font-bold select-none cursor-pointer">
                            Mark as Cash Paid at Office (Tandai Pembayaran Lunas Cash di Kantor)
                          </label>
                        </div>
                      </div>
                    )}

                    {modalStep === 4 && (
                      /* Step 4: Visa Issued Quick Entry Form */
                      <div className="space-y-5 animate-in fade-in duration-200">
                        <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl flex gap-3 text-amber-800 text-xs">
                          <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                          <div>
                            <span className="font-bold block mb-0.5">Layanan Registrasi Instan (Visa Sudah Terbit)</span>
                            Metode ini langsung mendaftarkan jamaah dengan status visa <strong>Visa Issued</strong> dan menandai invoice lunas.
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Paspor *</label>
                            <input
                              value={modalFormData.passport_number}
                              onChange={(e) => setModalFormData(p => ({ ...p, passport_number: e.target.value.toUpperCase() }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                              placeholder="Contoh: A1234567"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nama Lengkap *</label>
                            <input
                              value={modalFormData.full_name}
                              onChange={(e) => setModalFormData(p => ({ ...p, full_name: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                              placeholder="Nama Sesuai Paspor"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">No WhatsApp *</label>
                            <input
                              value={modalFormData.phone}
                              onChange={(e) => setModalFormData(p => ({ ...p, phone: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                              placeholder="Contoh: 628xxxxxxxx"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Visa (Optional)</label>
                            <input
                              value={modalFormData.visa_number}
                              onChange={(e) => setModalFormData(p => ({ ...p, visa_number: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                              placeholder="No. Visa"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tanggal Terbit Visa *</label>
                            <input
                              type="date"
                              value={modalFormData.visa_issue_date}
                              onChange={(e) => {
                                const issueDate = e.target.value;
                                setModalFormData(p => {
                                  const updated = { ...p, visa_issue_date: issueDate };
                                  if (issueDate) {
                                    try {
                                      const d = new Date(issueDate);
                                      d.setDate(d.getDate() + 90);
                                      updated.visa_expiry_date = d.toISOString().split('T')[0];
                                    } catch (err) { }
                                  }
                                  return updated;
                                });
                              }}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tanggal Expired Visa (Auto +90 Hari) *</label>
                            <input
                              type="date"
                              value={modalFormData.visa_expiry_date}
                              onChange={(e) => setModalFormData(p => ({ ...p, visa_expiry_date: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm font-semibold text-amber-700 bg-amber-50/30"
                            />
                          </div>

                          <div className="space-y-1 md:col-span-2">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Hubungkan ke Paket / Gelombang Dokumen (Optional)</label>
                            <PackageSearchCombobox
                              value={modalFormData.packageId}
                              onChange={(id) => {
                                setModalFormData(prev => ({
                                  ...prev,
                                  packageId: id,
                                }));
                              }}
                              serviceType="visa_only"
                              placeholder="Cari paket atau gelombang dokumen visa..."
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-50/50 border border-emerald-100 mt-2">
                          <input
                            type="checkbox"
                            id="markAsPaidVisa"
                            checked={modalFormData.markAsPaid}
                            onChange={(e) => setModalFormData(p => ({ ...p, markAsPaid: e.target.checked }))}
                            className="w-4.5 h-4.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <label htmlFor="markAsPaidVisa" className="text-xs text-emerald-800 font-bold select-none cursor-pointer">
                            Mark as Cash Paid at Office (Tandai Pembayaran Lunas Cash di Kantor)
                          </label>
                        </div>
                      </div>
                    )}
                  </>
                )}
                </>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between shrink-0">
                {modalFormData.serviceType === "visa_only" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 uppercase"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting || !modalFormData.full_name || !modalFormData.passport_number || !modalFormData.phone}
                      onClick={handleSubmitModal}
                      className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-[#7a1f1f] text-white hover:bg-[#631818] rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Memproses...
                        </>
                      ) : (
                        "Simpan & Daftarkan Visa"
                      )}
                    </button>
                  </>
                ) : modalStep === 1 ? (
                  <>
                    <button
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 uppercase"
                    >
                      Batal
                    </button>
                    <button
                      disabled={!modalFormData.serviceType}
                      onClick={() => {
                        if (modalFormData.serviceType === "visa_only" && visaEntryType === "visa_terbit") {
                          setModalStep(4); // Langsung masuk quick form
                        } else {
                          setModalStep(2); // Pilih paket & detail
                        }
                      }}
                      className="px-6 py-2.5 text-xs font-black uppercase bg-[#7a1f1f] text-white hover:bg-[#631818] rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Selanjutnya
                    </button>
                  </>
                ) : modalStep === 2 ? (
                  <>
                    <button
                      onClick={() => setModalStep(1)}
                      className="px-4 py-2 text-xs font-bold text-[#7a1f1f] hover:underline uppercase"
                    >
                      Kembali
                    </button>
                    <button
                      disabled={!modalFormData.packageId}
                      onClick={() => setModalStep(3)}
                      className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-[#7a1f1f] text-white hover:bg-[#631818] rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Selanjutnya
                    </button>
                  </>
                ) : modalStep === 3 ? (
                  <>
                    <button
                      onClick={() => setModalStep(2)}
                      className="px-4 py-2 text-xs font-bold text-[#7a1f1f] hover:underline uppercase"
                    >
                      Kembali
                    </button>
                    <button
                      disabled={isSubmitting}
                      onClick={handleSubmitModal}
                      className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Memproses...
                        </>
                      ) : (
                        "Simpan & Daftarkan"
                      )}
                    </button>
                  </>
                ) : (
                  /* Footer for Step 4 (Visa Terbit Quick Entry) */
                  <>
                    <button
                      onClick={() => setModalStep(1)}
                      className="px-4 py-2 text-xs font-bold text-[#7a1f1f] hover:underline uppercase"
                    >
                      Kembali
                    </button>
                    <button
                      disabled={isSubmitting}
                      onClick={handleSubmitModal}
                      className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Memproses...
                        </>
                      ) : (
                        "Simpan & Input Manual"
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <BulkVisaUpdateModal
          open={bulkVisaUpdateOpen}
          onOpenChange={setBulkVisaUpdateOpen}
          items={bulkVisaUpdateItems}
          onDone={handleRefresh}
        />

        <VisaUpdateDialog
          open={rowVisaUpdateOpen}
          onOpenChange={setRowVisaUpdateOpen}
          defaultDate={rowVisaUpdateData?.defaultDate}
          onConfirm={async (visaDays: number, depDate: string) => {
            if (!rowVisaUpdateData) return;
            const { id, newStatus } = rowVisaUpdateData;
            try {
              if (newStatus === "visa_issued") {
                await api.patch(`/v1/jamaah/${id}/visa-issued/`, {
                  departure_date: depDate,
                  visa_days: visaDays,
                });
                toast.success("Status visa berhasil diperbarui ke Visa Terbit.");
              } else if (newStatus === "departed") {
                await api.patch(`/v1/jamaah/${id}/depart/`, {
                  departure_date: depDate,
                  visa_days: visaDays,
                });
                toast.success("Status keberangkatan berhasil diperbarui ke Departed.");
              }
              handleRefresh();
            } catch (err: any) {
              const errMsg = err.response?.data?.detail || err.response?.data?.visa_status?.[0] || `Gagal memperbarui status ke ${newStatus}.`;
              toast.error(errMsg);
            }
          }}
        />

        {selectedVisaModalItem && (
          <UpdateVisaStatusModal
            item={selectedVisaModalItem.item}
            initialVisaStatus={selectedVisaModalItem.targetStatus}
            open={!!selectedVisaModalItem}
            onOpenChange={(v) => { if (!v) setSelectedVisaModalItem(null); }}
            onDone={handleRefresh}
          />
        )}

        {/* Modal Pindah Paket Massal */}
        {bulkTransferOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-all duration-300">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md border border-slate-100 overflow-hidden scale-in-center">
              <div className="p-6 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
                    <span className="w-2.5 h-6 bg-[#7a1f1f] rounded-full inline-block"></span>
                    Pindah Paket Massal
                  </h3>
                  <button 
                    onClick={() => setBulkTransferOpen(false)}
                    className="p-1 rounded-full text-gray-400 hover:bg-slate-100 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <p className="text-xs text-gray-500 font-medium leading-relaxed mb-5">
                  Anda akan memindahkan <strong>{bulkTransferItems.length}</strong> jamaah yang dipilih ke paket lain secara massal. Sistem akan mengalokasikan bus dan kursi baru secara otomatis pada paket tujuan.
                </p>

                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Pilih Paket Tujuan</label>
                  <select
                    value={bulkTransferTargetPackageId}
                    onChange={(e) => setBulkTransferTargetPackageId(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f] text-sm font-semibold text-gray-800 bg-white"
                  >
                    <option value="">-- Pilih Paket Bus --</option>
                    {sortBusPackages(packagesList.filter(isBusPackage), "departure_asc").map((pkg) => {
                      const bNum = extractBatchNumber(pkg.name);
                      const bPrefix = bNum < 9999 ? `[#${bNum}] ` : "";
                      const dFormatted = pkg.departure_date ? new Date(pkg.departure_date).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'}) : '-';
                      return (
                        <option key={pkg.id} value={pkg.id}>
                          {bPrefix}{pkg.name} ({dFormatted})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  onClick={() => setBulkTransferOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold text-gray-500 hover:text-gray-700 uppercase transition-colors"
                >
                  Batal
                </button>
                <button
                  disabled={isSubmittingBulkTransfer || !bulkTransferTargetPackageId}
                  onClick={async () => {
                    setIsSubmittingBulkTransfer(true);
                    try {
                      const ids = bulkTransferItems.map(i => i.id);
                      const res = await api.patch("/v1/jamaah/bulk-pindah-paket/", {
                        ids,
                        package_id: bulkTransferTargetPackageId
                      });
                      toast.success(res.data.message || "Berhasil memindahkan jamaah.");
                      setBulkTransferOpen(false);
                      handleRefresh();
                    } catch (err: any) {
                      toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal memindahkan paket.");
                    } finally {
                      setIsSubmittingBulkTransfer(false);
                    }
                  }}
                  className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-[#7a1f1f] hover:bg-[#631818] text-white rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingBulkTransfer ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Memproses...
                    </>
                  ) : (
                    "Pindahkan Paket"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Ekspor Data */}
        {exportModalOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-all duration-300">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md border border-slate-100 overflow-hidden scale-in-center">
              <div className="p-6 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
                    <span className="w-2.5 h-6 bg-[#7a1f1f] rounded-full inline-block"></span>
                    Ekspor Data ({exportType === "excel" ? "Excel" : "PDF"})
                  </h3>
                  <button 
                    onClick={() => setExportModalOpen(false)}
                    className="p-1 rounded-full text-gray-400 hover:bg-slate-100 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <p className="text-xs text-gray-500 font-medium leading-relaxed mb-5">
                  Tentukan jumlah data yang ingin Anda ekspor dari sistem. Data akan disaring berdasarkan filter pencarian yang saat ini aktif.
                </p>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Opsi Jumlah Data</label>
                    <div className="grid grid-cols-1 gap-2.5">
                      <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-all">
                        <input 
                          type="radio" 
                          name="exportLimitType" 
                          checked={exportLimitType === "all"}
                          onChange={() => setExportLimitType("all")}
                          className="text-[#7a1f1f] focus:ring-[#7a1f1f]" 
                        />
                        <div>
                          <div className="text-xs font-bold text-gray-800">Ekspor Semua Data</div>
                          <div className="text-[10px] text-gray-400">Unduh seluruh {pagination.count} data jamaah yang terfilter</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-all">
                        <input 
                          type="radio" 
                          name="exportLimitType" 
                          checked={exportLimitType === "current_page"}
                          onChange={() => setExportLimitType("current_page")}
                          className="text-[#7a1f1f] focus:ring-[#7a1f1f]" 
                        />
                        <div>
                          <div className="text-xs font-bold text-gray-800">Ekspor Halaman Ini Saja</div>
                          <div className="text-[10px] text-gray-400">Unduh {renderedData.length} data yang tampil saat ini</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-all">
                        <input 
                          type="radio" 
                          name="exportLimitType" 
                          checked={exportLimitType === "custom"}
                          onChange={() => setExportLimitType("custom")}
                          className="text-[#7a1f1f] focus:ring-[#7a1f1f]" 
                        />
                        <div>
                          <div className="text-xs font-bold text-gray-800">Custom Jumlah Baris</div>
                          <div className="text-[10px] text-gray-400">Tentukan sendiri jumlah baris data yang ingin diekspor</div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {exportLimitType === "custom" && (
                    <div className="space-y-1.5 animate-in fade-in duration-200">
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Jumlah Baris</label>
                      <input 
                        type="number" 
                        min="1"
                        placeholder="Contoh: 100"
                        value={exportCustomLimit}
                        onChange={(e) => setExportCustomLimit(e.target.value.replace(/\D/g, ""))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f]"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  onClick={() => setExportModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold text-gray-500 hover:text-gray-700 uppercase transition-colors"
                >
                  Batal
                </button>
                <button
                  disabled={exportLimitType === "custom" && !exportCustomLimit}
                  onClick={handlePerformExport}
                  className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-[#7a1f1f] hover:bg-[#631818] text-white rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Unduh File
                </button>
              </div>
            </div>
          </div>
        )}

        <ActionReasonModal 
          open={reasonModalOpen}
          onOpenChange={setReasonModalOpen}
          data={reasonModalData}
          onConfirm={handleConfirmReason}
          isSubmitting={isSubmittingReason}
        />

        {/* Add Jamaah Selection Modal */}
        {addJamaahModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-300 whitespace-normal">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-[500px] w-full overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-800">Tambah Data Jamaah</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Pilih jalur penginputan data jamaah</p>
                </div>
                <button 
                  onClick={() => setAddJamaahModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {/* Jalur Jamaah Baru */}
                <button
                  onClick={() => {
                    setAddJamaahModalOpen(false);
                    navigate("/admin/customers/add?type=new");
                  }}
                  className="w-full flex items-start gap-4 p-4 rounded-2xl border border-slate-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/10 text-left transition-all group whitespace-normal"
                >
                  <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 shrink-0 group-hover:bg-emerald-100 transition-colors">
                    <Plus className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-800">Jamaah Baru</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed break-words">
                      Pendaftaran normal. Data berstatus <strong>Menunggu Persetujuan</strong>, invoice dibuat otomatis, dan memerlukan proses verifikasi/approval.
                    </p>
                  </div>
                </button>

                {/* Jalur Jamaah Lama */}
                <button
                  onClick={() => {
                    setAddJamaahModalOpen(false);
                    navigate("/admin/customers/add?type=historical");
                  }}
                  className="w-full flex items-start gap-4 p-4 rounded-2xl border border-slate-200 bg-white hover:border-amber-500 hover:bg-amber-50/10 text-left transition-all group whitespace-normal"
                >
                  <div className="p-3 rounded-xl bg-amber-50 text-amber-600 shrink-0 group-hover:bg-amber-100 transition-colors">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-800">Jamaah Lama (Data Historis)</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed break-words">
                      Input data lama/migrasi. Bebas isi semua field secara manual (Status, Visa, Kursi, Invoice). Data langsung bersifat final.
                    </p>
                  </div>
                </button>
              </div>

              <div className="px-6 py-4 bg-slate-50 flex items-center justify-end border-t border-slate-100">
                <button
                  onClick={() => setAddJamaahModalOpen(false)}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-700 bg-white border border-slate-200 hover:bg-slate-50 transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Bulk Broadcast WA Modal ── */}
        <BroadcastWAModal
          open={bulkBroadcastOpen}
          onOpenChange={setBulkBroadcastOpen}
          targetNames={bulkBroadcastItems.map(i => i.full_name ?? "")}
          jamaahIds={bulkBroadcastItems.map(i => i.id)}
          mode="bulk"
        />

      </AdminLayout>
    </>
  );
}
