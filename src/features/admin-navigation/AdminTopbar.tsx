import { type FormEvent, useMemo, useState } from "react";
import { Bell, ChevronDown, LogOut, Search, Settings, UserRoundCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback } from "../../components/ui/avatar";
import { Button } from "../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { Input } from "../../components/ui/input";
import { SidebarTrigger } from "../../components/ui/sidebar";
import { useAuthStore } from "../../stores/authStore";
import decodeToken from "../../utils/decodeToken";
import { resolveAdminRole } from "./navigation";
import { getDashboardPreview } from "../admin-dashboard/dashboardPreview";
import { useDemoTasks } from "../admin-dashboard/demoTaskContext";

export function AdminTopbar() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((state) => state.accessToken);
  const accountRole = useAuthStore((state) => state.role);
  const logout = useAuthStore((state) => state.logout);
  const claims = useMemo(() => decodeToken(accessToken), [accessToken]);
  const username = String(claims.username || claims.name || "Admin");
  const role = resolveAdminRole(accountRole) === "super_admin" ? "Super Admin" : "Staff";
  const [searchQuery, setSearchQuery] = useState("");
  const preview = getDashboardPreview(accountRole);
  const demoTasks = useDemoTasks();
  const [selectedTask, setSelectedTask] = useState<string | null>(null);
  const unreadTasks = accountRole === "staff" ? demoTasks?.tasks.filter(task => !task.readAt && !task.completedAt).length ?? 0 : 0;

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login");
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    navigate(`/admin/customers?search=${encodeURIComponent(query)}`);
  };

  return (
    <header className="admin-topbar flex h-16 shrink-0 items-center gap-3 px-4 sm:px-6 lg:px-7">
      <SidebarTrigger className="size-10 border border-[#b58a96] !bg-white !text-[#5C0F26] hover:!bg-[#5C0F26] hover:!text-white focus-visible:border-[#5C0F26] focus-visible:ring-[#8D1B3D]/30 md:hidden" />
      <div className="flex-1" />
      <form className="relative hidden items-center md:flex" onSubmit={handleSearchSubmit}>
        <Input
          type="search"
          aria-label="Cari di workspace admin"
          placeholder="Cari jamaah, paket, atau nomor transaksi..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="h-10 min-h-10 w-[17rem] rounded-lg border-border bg-white py-2 pl-11 pr-3 text-sm text-foreground shadow-none transition-colors duration-150 placeholder:text-muted-foreground hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 lg:w-[21rem]"
        />
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          className="absolute left-0 size-10 min-h-10 rounded-lg !border-0 !bg-transparent !p-0 !text-muted-foreground !shadow-none !transform-none hover:!text-primary focus-visible:ring-2 focus-visible:ring-primary/30"
          aria-label="Jalankan pencarian"
          title="Cari"
        >
          <Search aria-hidden="true" className="size-4" />
        </Button>
      </form>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="relative size-11 min-h-11 rounded-lg !border-0 !bg-transparent !p-0 !text-foreground !shadow-none !transform-none hover:!text-primary data-[state=open]:!text-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            aria-label="Notifikasi"
            title="Notifikasi"
          >
            <Bell aria-hidden="true" className="size-[1.15rem]" />
            {unreadTasks > 0 && <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[0.6rem] font-bold text-white" aria-label={`${unreadTasks} tugas demo belum dibaca`}>{unreadTasks}</span>}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="admin-theme w-80 max-w-[calc(100vw-2rem)] border border-border p-0 shadow-lg" sideOffset={8}>
          <div className="flex items-center justify-between px-3 py-2.5">
            <DropdownMenuLabel className="p-0 text-sm font-semibold text-foreground">Tugas & Notifikasi</DropdownMenuLabel>
            <span className="text-xs font-medium text-muted-foreground">Workspace</span>
          </div>
          <DropdownMenuSeparator className="m-0" />
          {preview ? <div className="max-h-80 overflow-y-auto px-2 py-2">
            <p className="px-2 py-1 text-[0.65rem] font-medium text-muted-foreground">Tugas contoh — tidak mengubah harga atau data nyata</p>
            {demoTasks?.loading && <p className="px-3 py-3 text-xs text-muted-foreground" role="status">Memuat tugas demo…</p>}
            {demoTasks?.error && <p role="alert" className="px-3 py-3 text-xs text-destructive">{demoTasks.error}</p>}
            {demoTasks?.tasks.map(task => <DropdownMenuItem key={task.id} className="my-1 cursor-pointer items-start rounded-lg px-3 py-3" onSelect={event => { event.preventDefault(); if (accountRole === "staff") void demoTasks.markRead(task.id).then(() => setSelectedTask(task.id)).catch(() => {}); else setSelectedTask(task.id); }}>
              <div className="min-w-0 whitespace-normal"><p className="text-xs font-semibold">{task.title}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{task.message}</p><p className="mt-2 text-[0.65rem] text-muted-foreground">Dari {task.assignedBy}{task.readAt ? " · Dibaca (demo tersimpan)" : " · Belum dibaca"}{selectedTask === task.id && accountRole === "admin" ? " · Preview instruksi" : ""}</p></div>
            </DropdownMenuItem>)}
          </div> : <div className="flex min-h-28 flex-col items-center justify-center gap-2 px-5 py-5 text-center" role="status">
            <span className="flex size-9 items-center justify-center rounded-full bg-[#F7EEF1] text-[#5C0F26]">
              <Bell aria-hidden="true" className="size-4" />
            </span>
            <div>
              <p className="!mb-0 text-sm font-medium text-foreground">Tugas Staff belum terhubung</p>
              <p className="!mb-0 mt-0.5 text-xs leading-5 text-muted-foreground">Penugasan dan notifikasi akan tampil setelah layanan tugas backend tersedia.</p>
            </div>
          </div>}
          <DropdownMenuSeparator className="m-0" />
          <DropdownMenuItem
            className="cursor-pointer px-3 py-2.5 text-sm font-semibold text-[#5C0F26] focus:bg-[#F7EEF1] focus:text-[#5C0F26]"
            onSelect={() => navigate(preview ? "/admin/reports?view=team&tab=tasks" : "/admin/customers?status=pending_approval")}
          >
            <UserRoundCheck aria-hidden="true" />
            {preview ? "Tugas & Laporan Tim" : "Buka antrean persetujuan"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="group h-11 min-h-11 gap-2 rounded-lg !border-0 !bg-transparent !px-1 !text-foreground !shadow-none !transform-none hover:!text-primary data-[state=open]:!text-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            aria-label="Buka menu akun"
          >
            <Avatar size="sm">
              <AvatarFallback className="bg-[#F7EEF1] font-semibold text-[#5C0F26]">{username.slice(0, 1).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="hidden max-w-24 truncate text-sm font-semibold sm:inline">{username}</span>
            <ChevronDown aria-hidden="true" className="hidden size-3.5 text-muted-foreground transition-colors group-hover:text-primary sm:block" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="admin-theme w-48">
          <DropdownMenuLabel>
            <span className="block truncate text-foreground">{username}</span>
            <span className="font-normal text-muted-foreground">{role}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate("/admin/settings")}>
            <Settings aria-hidden="true" />
            Pengaturan akun
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
            <LogOut aria-hidden="true" />
            Keluar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
