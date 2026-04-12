import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
  SidebarGroupLabel,
} from "../components/ui/sidebar";

import {
  Bus,
  HandCoins,
  Home,
  IdCardLanyard,
  Luggage,
  PersonStanding,
} from "lucide-react";

const items = [
  { title: "Dashboard", icon: Home, path: "/admin/dashboard" },
  { title: "Staf", icon: IdCardLanyard, path: "/admin/staffs" },
  { title: "Paket", icon: Luggage, path: "/admin/services" },
  { title: "Jamaah", icon: PersonStanding, path: "/admin/customers" },
  { title: "Tagihan", icon: HandCoins, path: "/admin/invoices" },
  { title: "Bus", icon: Bus, path: "/admin/buses" },
];

export function AdminSidebar() {
  const navigate = useNavigate();
  return (
    <Sidebar>
      <SidebarHeader>
        <h1 className="text-white">Admin</h1>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Area Staff</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const Icon = item.icon;

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      className="flex justify-start"
                      onClick={() => navigate(item.path ?? "")}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Button>Logout</Button>
      </SidebarFooter>
    </Sidebar>
  );
}
