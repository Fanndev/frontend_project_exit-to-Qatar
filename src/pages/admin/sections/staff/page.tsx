import AdminLayout from "../../../../layouts/AdminLayout";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./../../../../components/ui/dialog";
import useStaffStore from "../../../../stores/staffStore";
import useStaffContactStore from "../../../../stores/staffContactStore";
import { useShallow } from "zustand/shallow";
import { useEffect, useState, useRef } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import type { Staff } from "../../../../types/staff";
import type { StaffContact } from "../../../../types/staffContact";
import { toast } from "react-toastify";
import { MyTable } from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import { useNavigate } from "react-router-dom";
import {
  MoreVertical,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash,
  UserCog,
  RefreshCw,
  User,
  X,
  ChevronDown,
  Eye,
  Pencil,
  Users,
  UserCheck,
  UserX,
  Phone,
  Clock,
  Mail,
  AlertTriangle,
  Upload,
  UserPlus
} from "lucide-react";
import Swal from "sweetalert2";

// ─── Active badge ─────────────────────────────────────────────────────────────

function ActiveBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
      Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-300 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
      Tidak Aktif
    </span>
  );
}

// ─── Role badge ───────────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: string }) {
  const isAdmin = role?.toLowerCase() === "admin";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
        isAdmin
          ? "bg-[#7a1f1f]/10 text-[#7a1f1f] border border-[#7a1f1f]/20"
          : "bg-indigo-50 text-indigo-700 border border-indigo-200"
      }`}
    >
      {isAdmin ? <ShieldCheck className="w-3 h-3" /> : <User className="w-3 h-3" />}
      {role ? role.charAt(0).toUpperCase() + role.slice(1) : "Staff"}
    </span>
  );
}

// ─── Status Filter Select ─────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "all",      label: "Semua Status" },
  { value: "active",   label: "Aktif" },
  { value: "inactive", label: "Tidak Aktif" },
];

function StatusFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isFiltered = value !== "all";
  const label = STATUS_OPTIONS.find((o) => o.value === value)?.label ?? "Semua Status";

  return (
    <div className="relative">
      <button
        id="staff-status-filter"
        onClick={() => setOpen((v) => !v)}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all whitespace-nowrap h-[38px]",
          isFiltered
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300",
        ].join(" ")}
      >
        <span>{label}</span>
        {isFiltered ? (
          <X
            className="w-3.5 h-3.5"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              onChange("all");
              setOpen(false);
            }}
          />
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[180px] rounded-xl shadow-xl py-1.5"
            style={{ background: "#fff", border: "1px solid #e2e8f0" }}
          >
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-left transition-colors"
                style={{
                  background: opt.value === value ? "#fff1f2" : "transparent",
                  color: opt.value === value ? "#7a1f1f" : "#374151",
                  fontWeight: opt.value === value ? 600 : 400,
                }}
              >
                {opt.value === "active" && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                )}
                {opt.value === "inactive" && (
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                )}
                {opt.value === "all" && (
                  <span className="w-2 h-2 rounded-full bg-slate-300" />
                )}
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Bulk helpers ─────────────────────────────────────────────────────────────

const handleBulkStatusUpdate = async (items: Staff[], newStatus: string) => {
  const payload = items.map((i) => ({ id: i.id, is_active: newStatus === "Active" }));
  try {
    await useStaffStore.getState().bulkUpdateData(payload);
    toast.success(`${items.length} staff berhasil diupdate ke ${newStatus}`);
  } catch {
    toast.error("Gagal update massal");
  }
};

const myBulkActions: BulkAction<Staff>[] = [
  { label: "Set Aktif",      onAction: (items: any) => handleBulkStatusUpdate(items, "Active") },
  { label: "Set Non-Aktif",  onAction: (items: any) => handleBulkStatusUpdate(items, "Inactive") },
  {
    label: "Hapus Permanen",
    onAction: async (items: any) => {
      const result = await Swal.fire({
        title: 'Hapus Staff?',
        text: `Anda yakin ingin menghapus ${items.length} staff secara permanen?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Ya, hapus!',
        cancelButtonText: 'Batal'
      });
      if (result.isConfirmed) {
        items.forEach((i: any) => useStaffStore.getState().deleteData(i.id));
      }
    },
  },
];

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className={`flex items-center gap-3 px-5 py-4 rounded-2xl border ${color} bg-white shadow-sm`}>
      <div className="shrink-0 opacity-80">{icon}</div>
      <div>
        <div className="text-2xl font-bold text-gray-900 leading-none">{value}</div>
        <div className="text-xs text-gray-500 mt-1 font-medium">{label}</div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const BACKEND_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/api\/?$/, "");

export default function AdminStaffPage() {
  const navigate = useNavigate();

  // Tab State
  const [activeTab, setActiveTab] = useState<"accounts" | "contacts">("accounts");

  // Tab 1: Login Accounts Store
  const { staffs, getAllData, deleteData } = useStaffStore(
    useShallow((state) => ({
      staffs:    state.staffs,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );

  // Tab 2: Contacts Store
  const { contacts, getAllContacts, createContact, updateContact, deleteContact, isLoading: contactsLoading } = useStaffContactStore();

  const [searchQuery,  setSearchQuery]  = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [renderedData, setRenderedData] = useState<Staff[]>([]);
  const [refreshing,   setRefreshing]   = useState(false);

  // Contacts filter/search
  const [contactSearch, setContactSearch] = useState("");
  const [filteredContacts, setFilteredContacts] = useState<StaffContact[]>([]);

  // Contacts Dialog/Form State
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<StaffContact | null>(null);
  
  const [contactName, setContactName] = useState("");
  const [contactTitle, setContactTitle] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [saudiShift, setSaudiShift] = useState("");
  const [egyptShift, setEgyptShift] = useState("");
  const [wibShift, setWibShift] = useState("");
  const [contactDesc, setContactDesc] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [isComplaint, setIsComplaint] = useState(false);
  const [contactActive, setContactActive] = useState(true);
  const [contactOrder, setContactOrder] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");

  // Pagination state for Tab 1
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;
  const totalPages = Math.ceil(renderedData.length / pageSize) || 1;
  const displayedData = renderedData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    let data = [...staffs];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      data = data.filter(
        (s) =>
          s.username?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q),
      );
    }
    if (filterStatus === "active")   data = data.filter((s) => s.is_active);
    if (filterStatus === "inactive") data = data.filter((s) => !s.is_active);
    setRenderedData(data);
    setCurrentPage(1);
  }, [staffs, searchQuery, filterStatus]);

  useEffect(() => {
    let list = [...contacts];
    if (contactSearch) {
      const q = contactSearch.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.phone.includes(q)
      );
    }
    setFilteredContacts(list);
  }, [contacts, contactSearch]);

  useEffect(() => {
    getAllData();
    getAllContacts();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    if (activeTab === "accounts") {
      await getAllData();
    } else {
      await getAllContacts();
    }
    setRefreshing(false);
  };

  const handleOpenAddContact = () => {
    setEditingContact(null);
    setContactName("");
    setContactTitle("");
    setContactPhone("");
    setSaudiShift("");
    setEgyptShift("");
    setWibShift("");
    setContactDesc("");
    setIsUrgent(false);
    setIsComplaint(false);
    setContactActive(true);
    setContactOrder(contacts.length);
    setPhotoFile(null);
    setPhotoPreview("");
    setIsContactDialogOpen(true);
  };

  const handleOpenEditContact = (contact: StaffContact) => {
    setEditingContact(contact);
    setContactName(contact.name);
    setContactTitle(contact.title);
    setContactPhone(contact.phone);
    setSaudiShift(contact.saudi_shift);
    setEgyptShift(contact.egypt_shift);
    setWibShift(contact.wib_shift);
    setContactDesc(contact.description || "");
    setIsUrgent(contact.is_urgent);
    setIsComplaint(contact.is_complaint_recipient);
    setContactActive(contact.is_active);
    setContactOrder(contact.order);
    setPhotoFile(null);
    if (contact.photo) {
      const url = contact.photo.startsWith("http") 
        ? contact.photo 
        : `${BACKEND_BASE}${contact.photo.startsWith("/") ? "" : "/"}${contact.photo}`;
      setPhotoPreview(url);
    } else {
      setPhotoPreview("");
    }
    setIsContactDialogOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName || !contactTitle || !contactPhone) {
      toast.error("Nama, Jabatan, dan Nomor Telepon wajib diisi.");
      return;
    }

    const formData = new FormData();
    formData.append("name", contactName);
    formData.append("title", contactTitle);
    formData.append("phone", contactPhone);
    formData.append("saudi_shift", saudiShift);
    formData.append("egypt_shift", egyptShift);
    formData.append("wib_shift", wibShift);
    formData.append("description", contactDesc);
    formData.append("is_urgent", isUrgent ? "true" : "false");
    formData.append("is_complaint_recipient", isComplaint ? "true" : "false");
    formData.append("is_active", contactActive ? "true" : "false");
    formData.append("order", String(contactOrder));
    if (photoFile) {
      formData.append("photo", photoFile);
    }

    if (editingContact) {
      await updateContact(editingContact.id, formData);
    } else {
      await createContact(formData);
    }
    setIsContactDialogOpen(false);
  };

  const handleDeleteContact = async (id: number) => {
    const result = await Swal.fire({
      title: 'Hapus Kontak?',
      text: 'Kontak ini akan dihapus dari tampilan website. Tindakan ini tidak bisa dibatalkan.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal'
    });
    if (result.isConfirmed) {
      await deleteContact(id);
    }
  };

  const activeCount   = staffs.filter((s) => s.is_active).length;
  const inactiveCount = staffs.filter((s) => !s.is_active).length;

  const staffColumns: ColumnConfig<any>[] = [
    {
      key: "username",
      label: "Staff",
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7a1f1f]/70 to-[#7a1f1f] flex items-center justify-center text-white text-sm font-bold uppercase shrink-0">
            {item.username?.charAt(0) ?? "?"}
          </div>
          <div>
            <div className="font-semibold text-gray-900 text-sm">{item.username}</div>
            <div className="text-xs text-gray-400">{item.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (item) => <RoleBadge role={item.role} />,
    },
    {
      key: "is_active",
      label: "Status",
      render: (item) => <ActiveBadge active={!!item.is_active} />,
    },
    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <div className="flex gap-1.5">
          <Button
            id={`staff-view-${item.id}`}
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Lihat Detail"
            onClick={() => navigate(`/admin/staffs/${item.id}`)}
          >
            <Eye className="w-4 h-4 text-emerald-600" />
          </Button>
          <Button
            id={`staff-edit-${item.id}`}
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Edit Staff"
            onClick={() => navigate(`/admin/staffs/form?id=${item.id}`)}
          >
            <Pencil className="w-4 h-4 text-blue-600" />
          </Button>

          <Dialog>
            <DialogTrigger asChild>
              <Button
                id={`staff-delete-${item.id}`}
                size="icon"
                variant="ghost"
                className="h-8 w-8 border border-red-200 bg-red-50 hover:bg-red-100"
                title="Hapus Staff"
              >
                <Trash className="w-4 h-4 text-red-500" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">Hapus Staff?</DialogTitle>
                <DialogDescription>
                  Akun staff{" "}
                  <span className="font-semibold text-gray-700">
                    "{item.username}"
                  </span>{" "}
                  akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="border-t pt-3">
                <DialogClose asChild>
                  <Button variant="outline" className="border border-slate-200 text-gray-700 hover:text-gray-900 hover:bg-slate-50 font-semibold">Batal</Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={async () => await deleteData(item.id)}
                >
                  Ya, Hapus
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">

          {/* ── Page header ── */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Manajemen Staf & Kontak</h1>
              <p className="text-sm text-gray-500 mt-1">
                Kelola akun login staf internal dan informasi kontak yang tampil pada website guest.
              </p>
            </div>
            <div
              role="button"
              onClick={handleRefresh}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold text-[#7a1f1f] hover:text-[#7a1f1f]/80 transition-colors cursor-pointer ${
                refreshing ? "opacity-50 cursor-not-allowed" : ""
              }`}
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </div>
          </div>

          {/* Tab buttons */}
          <div className="flex gap-2 border-b border-slate-200 mb-6">
            <div
              role="button"
              onClick={() => setActiveTab("accounts")}
              className={`px-5 py-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 cursor-pointer bg-transparent ${
                activeTab === "accounts"
                  ? "border-[#7a1f1f] text-[#7a1f1f]"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              <UserCog className="w-4 h-4" />
              Akun Login Staff ({staffs.length})
            </div>
            <div
              role="button"
              onClick={() => setActiveTab("contacts")}
              className={`px-5 py-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 cursor-pointer bg-transparent ${
                activeTab === "contacts"
                  ? "border-[#7a1f1f] text-[#7a1f1f]"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              <Phone className="w-4 h-4" />
              Kontak Tampilan Web ({contacts.length})
            </div>
          </div>

          {activeTab === "accounts" ? (
            <>
              {/* ── Stat cards (Accounts) ── */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <StatCard
                  icon={<Users className="w-6 h-6 text-slate-600" />}
                  label="Total Akun Staf"
                  value={staffs.length}
                  color="border-slate-200"
                />
                <StatCard
                  icon={<UserCheck className="w-6 h-6 text-emerald-600" />}
                  label="Akun Aktif"
                  value={activeCount}
                  color="border-emerald-200"
                />
                <StatCard
                  icon={<UserX className="w-6 h-6 text-red-500" />}
                  label="Akun Non-aktif"
                  value={inactiveCount}
                  color="border-red-200"
                />
              </div>

              {/* ── Unified toolbar: search + filter ── */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="staff-search-input"
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors h-[38px]"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari username atau email..."
                  />
                  {searchQuery && (
                    <button
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      onClick={() => setSearchQuery("")}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <StatusFilter
                  value={filterStatus}
                  onChange={(v) => setFilterStatus(v as any)}
                />

                <span className="text-xs text-gray-400 whitespace-nowrap self-center px-1">
                  {renderedData.length} ditampilkan
                </span>
              </div>

              {/* ── Table (Accounts) ── */}
              <MyTable
                columns={staffColumns}
                data={displayedData}
                bulkActions={myBulkActions}
                formURL="/admin/staffs/form"
                detailURL="/admin/staffs"
              />

              <MyPagination
                prevUrl={currentPage > 1 ? "prev" : null}
                nextUrl={currentPage < totalPages ? "next" : null}
                currentPage={currentPage}
                totalPages={totalPages}
                onNavigate={(dir) => {
                  if (dir === "next") setCurrentPage((p) => Math.min(p + 1, totalPages));
                  else if (dir === "prev") setCurrentPage((p) => Math.max(p - 1, 1));
                  else setCurrentPage(dir);
                }}
              />
            </>
          ) : (
            <>
              {/* ── Stat cards (Contacts) ── */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <StatCard
                  icon={<Users className="w-6 h-6 text-slate-600" />}
                  label="Total Kontak"
                  value={contacts.length}
                  color="border-slate-200"
                />
                <StatCard
                  icon={<UserCheck className="w-6 h-6 text-emerald-600" />}
                  label="Kontak Urgent"
                  value={contacts.filter(c => c.is_urgent).length}
                  color="border-amber-200"
                />
                <StatCard
                  icon={<Mail className="w-6 h-6 text-indigo-600" />}
                  label="Penerima Pengaduan WA"
                  value={contacts.filter(c => c.is_complaint_recipient).length}
                  color="border-indigo-200"
                />
              </div>

              {/* ── Unified toolbar: search + add contact ── */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 mb-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="contact-search-input"
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors h-[38px]"
                    value={contactSearch}
                    onChange={(e) => setContactSearch(e.target.value)}
                    placeholder="Cari nama atau jabatan..."
                  />
                  {contactSearch && (
                    <button
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      onClick={() => setContactSearch("")}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleOpenAddContact}
                    className="bg-[#7a1f1f] hover:bg-[#7a1f1f]/90 text-white font-semibold text-sm rounded-lg px-4 h-[38px] flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Kontak Tampilan
                  </Button>
                </div>
              </div>

              {/* ── Table (Contacts) ── */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="px-6 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Nama & Jabatan</th>
                        <th className="px-6 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Telepon (WhatsApp)</th>
                        <th className="px-6 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Shift Kerja (Saudi/Egypt/WIB)</th>
                        <th className="px-6 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Status & Tipe</th>
                        <th className="px-6 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Urutan</th>
                        <th className="px-6 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredContacts.length > 0 ? (
                        filteredContacts.map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                {c.photo ? (
                                  <img
                                    src={c.photo.startsWith("http") ? c.photo : `${BACKEND_BASE}${c.photo.startsWith("/") ? "" : "/"}${c.photo}`}
                                    alt={c.name}
                                    className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-xl bg-[#7a1f1f]/5 text-[#7a1f1f] flex items-center justify-center font-bold text-sm uppercase shrink-0">
                                    {c.name.charAt(0)}
                                  </div>
                                )}
                                <div>
                                  <div className="font-semibold text-gray-900 text-sm">{c.name}</div>
                                  <div className="text-xs text-gray-400">{c.title}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm font-mono text-gray-600">
                              {c.phone}
                            </td>
                            <td className="px-6 py-4 text-xs font-medium text-gray-500 space-y-1">
                              {c.saudi_shift && <div className="flex items-center gap-1">🇸🇦 {c.saudi_shift}</div>}
                              {c.egypt_shift && <div className="flex items-center gap-1">🇪🇬 {c.egypt_shift}</div>}
                              {c.wib_shift && <div className="flex items-center gap-1">🇮🇩 {c.wib_shift}</div>}
                              {!c.saudi_shift && !c.egypt_shift && !c.wib_shift && <span className="text-gray-300">-</span>}
                            </td>
                            <td className="px-6 py-4 space-y-1.5">
                              <div className="flex gap-1.5 flex-wrap">
                                <ActiveBadge active={c.is_active} />
                                {c.is_urgent && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap">
                                    Urgent
                                  </span>
                                )}
                                {c.is_complaint_recipient && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 border border-indigo-300 whitespace-nowrap">
                                    Kotak Saran WA
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-500">
                              {c.order}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="inline-flex gap-1.5">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
                                  title="Edit Kontak"
                                  onClick={() => handleOpenEditContact(c)}
                                >
                                  <Pencil className="w-4 h-4 text-blue-600" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8 border border-red-200 bg-red-50 hover:bg-red-100"
                                  title="Hapus Kontak"
                                  onClick={() => handleDeleteContact(c.id)}
                                >
                                  <Trash className="w-4 h-4 text-red-500" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-gray-400 text-sm font-medium">
                            {contactsLoading ? "Memuat data kontak..." : "Tidak ada data kontak tampilan."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </AdminLayout>

      {/* ─── ADD/EDIT CONTACT DIALOG ─────────────────────────────────────────────── */}
      <Dialog open={isContactDialogOpen} onOpenChange={setIsContactDialogOpen}>
        <DialogContent className="sm:max-w-[850px] w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {editingContact ? "Edit Kontak Tampilan" : "Tambah Kontak Tampilan Baru"}
            </DialogTitle>
            <DialogDescription>
              Isi data di bawah ini untuk mengelola informasi kontak yang tampil pada menu Kontak website public.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleContactSubmit} className="space-y-4 pt-3">
            {/* Foto Upload */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Foto Profil (Optional)</label>
              <div className="flex items-center gap-4">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center text-gray-400 shrink-0">
                    <User className="w-8 h-8" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border border-slate-200 text-gray-700 hover:text-gray-900 hover:bg-slate-50 font-semibold flex items-center gap-1.5"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Pilih File Foto
                  </Button>
                  <p className="text-[10px] text-gray-400 mt-1">Mendukung format PNG, JPG, JPEG.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nama */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f]"
                  placeholder="Misal: Alya Fathiah Lestari"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                />
              </div>

              {/* Jabatan */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Jabatan *</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f]"
                  placeholder="Misal: Admin Operasional"
                  value={contactTitle}
                  onChange={(e) => setContactTitle(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* No Telepon */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">No. Telepon / WA *</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f]"
                  placeholder="Misal: 6282148578305"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
                <p className="text-[10px] text-gray-400">Gunakan format angka tanpa spasi/simbol dimulai dari kode negara (cth: 628...)</p>
              </div>

              {/* Order */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Urutan Tampilan</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f]"
                  value={contactOrder}
                  onChange={(e) => setContactOrder(parseInt(e.target.value) || 0)}
                />
              </div>
            </div>

            {/* Shift Kerja */}
            <div className="space-y-2 border-t pt-3">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Shift Kerja (Hanya untuk tipe standard)</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] text-gray-400 font-semibold">🇸🇦 Arab Saudi</span>
                  <input
                    type="text"
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs bg-white focus:outline-none focus:border-[#7a1f1f]"
                    placeholder="Saudi : 08.00 – 16.00"
                    value={saudiShift}
                    onChange={(e) => setSaudiShift(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] text-gray-400 font-semibold">🇪🇬 Mesir</span>
                  <input
                    type="text"
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs bg-white focus:outline-none focus:border-[#7a1f1f]"
                    placeholder="Mesir : 08.00 – 16.00"
                    value={egyptShift}
                    onChange={(e) => setEgyptShift(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] text-gray-400 font-semibold">🇮🇩 Indonesia (WIB)</span>
                  <input
                    type="text"
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs bg-white focus:outline-none focus:border-[#7a1f1f]"
                    placeholder="WIB (Jakarta) : 12.00 – 20.00"
                    value={wibShift}
                    onChange={(e) => setWibShift(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Deskripsi (Urgent) */}
            <div className="space-y-1.5 border-t pt-3">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Deskripsi Khusus Urgent Card (Optional)</label>
              <textarea
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] h-16 resize-none"
                placeholder="Misal: Melayani kebutuhan yang bersifat urgent dan memerlukan keputusan cepat."
                value={contactDesc}
                onChange={(e) => setContactDesc(e.target.value)}
              />
            </div>

            {/* Toggle / Switches */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t pt-4">
              {/* Is Active */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-slate-300 text-[#7a1f1f] focus:ring-[#7a1f1f]"
                  checked={contactActive}
                  onChange={(e) => setContactActive(e.target.checked)}
                />
                <span className="text-xs font-semibold text-gray-700">Tampilkan Aktif</span>
              </label>

              {/* Is Urgent */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-slate-300 text-[#7a1f1f] focus:ring-[#7a1f1f]"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                />
                <span className="text-xs font-semibold text-amber-700">Kartu Urgent (Direktur)</span>
              </label>

              {/* Is Complaint Recipient */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-slate-300 text-[#7a1f1f] focus:ring-[#7a1f1f]"
                  checked={isComplaint}
                  onChange={(e) => setIsComplaint(e.target.checked)}
                />
                <span className="text-xs font-semibold text-indigo-700">Penerima Kotak Saran</span>
              </label>
            </div>

            <DialogFooter className="border-t pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline" className="border border-slate-200 text-gray-700 hover:text-gray-900 hover:bg-slate-50 font-semibold">Batal</Button>
              </DialogClose>
              <Button type="submit" className="bg-[#7a1f1f] hover:bg-[#7a1f1f]/90 text-white font-semibold">
                Simpan Kontak
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
