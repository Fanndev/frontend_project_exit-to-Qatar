import { type FormEvent, useMemo, useState } from "react";
import { Bell, ChevronDown, LogOut, Search, Settings } from "lucide-react";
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

import { StaffNotesMenu } from "../team-notes/StaffNotesMenu";

export function AdminTopbar() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((state) => state.accessToken);
  const accountRole = useAuthStore((state) => state.role);
  const logout = useAuthStore((state) => state.logout);
  const claims = useMemo(() => decodeToken(accessToken), [accessToken]);
  const username = String(claims.username || claims.name || "Admin");
  const role = resolveAdminRole(accountRole) === "super_admin" ? "Super Admin" : "Staff";
  const [searchQuery, setSearchQuery] = useState("");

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
      <StaffNotesMenu />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon"
            className="relative size-11 min-h-11 rounded-lg !border-0 !bg-transparent !p-0 !text-foreground !shadow-none !transform-none hover:!text-primary data-[state=open]:!text-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            aria-label="Notifikasi pendaftaran" title="Notifikasi pendaftaran">
            <Bell aria-hidden="true" className="size-[1.15rem]" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="admin-theme w-72 max-w-[calc(100vw-2rem)]">
          <DropdownMenuLabel>Pendaftaran Jamaah</DropdownMenuLabel>
          <p className="px-2 pb-2 text-xs text-muted-foreground">Tinjau pendaftaran dan persetujuan jamaah.</p>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="min-h-11 cursor-pointer" onSelect={() => navigate("/admin/customers?status=pending_approval")}>Antrean persetujuan jamaah</DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 cursor-pointer" onSelect={() => navigate("/admin/customers")}>Lihat daftar jamaah</DropdownMenuItem>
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
