import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  BanknoteArrowDown,
  Bus,
  ChevronDown,
  HandCoins,
  Home,
  IdCardLanyard,
  Luggage,
  PersonStanding,
  PlaneTakeoff,
  RotateCcw,
  BarChart3,
  Newspaper,
  ShieldAlert,
  Link2,
  Settings,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
} from "../components/ui/sidebar";
import { Button } from "../components/ui/button";
import { useAuthStore } from "../stores/authStore";

// ─── Types ────────────────────────────────────────────────────────────────────

type NavItem = {
  title: string;
  icon: React.ElementType;
  path: string;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

// ─── Data ─────────────────────────────────────────────────────────────────────

const navGroups: NavGroup[] = [
  {
    label: "Area Staff",
    items: [
      { title: "Dashboard", icon: Home, path: "/admin/dashboard" },
      { title: "Staf", icon: IdCardLanyard, path: "/admin/staffs" },
      { title: "Pihak Ketiga", icon: Link2, path: "/admin/third-party" },
      { title: "Pengaturan", icon: Settings, path: "/admin/settings" },
    ],
  },
  {
    label: "Operasional",
    items: [
      { title: "Paket", icon: Luggage, path: "/admin/services" },
      { title: "Info Terkini", icon: Newspaper, path: "/admin/infoterkini" },
      { title: "Jamaah", icon: PersonStanding, path: "/admin/customers" },
      { title: "Bus", icon: Bus, path: "/admin/buses" },
      { title: "Jadwal Keberangkatan", icon: PlaneTakeoff, path: "/admin/departures" },
      { title: "Blacklist", icon: ShieldAlert, path: "/admin/blacklist" },
    ],
  },
  {
    label: "Keuangan",
    items: [
      { title: "Tagihan", icon: HandCoins, path: "/admin/invoices" },
      { title: "Pembayaran", icon: BanknoteArrowDown, path: "/admin/payments" },
      { title: "Rekening Bank", icon: HandCoins, path: "/admin/bank-accounts" },
      { title: "Refund", icon: RotateCcw, path: "/admin/refunds" },
      { title: "Laporan", icon: BarChart3, path: "/admin/reports" },
    ],
  },
];

// ─── CollapsibleGroup ─────────────────────────────────────────────────────────

function CollapsibleGroup({
  group,
  navigate,
}: {
  group: NavGroup;
  navigate: (path: string) => void;
}) {
  const [open, setOpen] = useState(true);

  return (
    <div className="px-2 py-1">
      {/* Group header */}
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
      >
        <span>{group.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${
            open ? "rotate-0" : "-rotate-90"
          }`}
        />
      </button>

      {/* Items */}
      <div
        className={`overflow-hidden transition-all duration-200 ease-in-out ${
          open ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="mt-0.5 flex flex-col gap-0.5">
          {group.items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                onClick={() => navigate(item.path)}
                className="flex items-center justify-start gap-2 px-3 py-2  text-left rounded-md text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors w-full "
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── AdminSidebar ─────────────────────────────────────────────────────────────

export function AdminSidebar() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login");
  };

  return (
    <Sidebar>
      <SidebarHeader>
        <h1 className="text-white">Admin</h1>
      </SidebarHeader>

      <SidebarContent className="py-2">
        {navGroups.map((group) => (
          <CollapsibleGroup
            key={group.label}
            group={group}
            navigate={navigate}
          />
        ))}
      </SidebarContent>

      <SidebarFooter>
        <Button onClick={handleLogout}>Logout</Button>
      </SidebarFooter>
    </Sidebar>
  );
}
