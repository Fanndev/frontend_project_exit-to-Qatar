import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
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
  SidebarGroupAction,
  SidebarGroupLabel,
} from "../components/ui/sidebar";

import { Home, Plus, ShoppingCart, User } from "lucide-react";

const items = [
  { title: "Dashboard", icon: Home },
  { title: "Customers", icon: ShoppingCart },
  { title: "Services", icon: ShoppingCart },
  { title: "Buses", icon: ShoppingCart },
  { title: "Transactions", icon: ShoppingCart },
  { title: "Payments", icon: ShoppingCart },
  { title: "Payments", icon: ShoppingCart },
];

const projects = [
  { name: "name", url: "url", icon: Plus },
  { name: "name", url: "url", icon: Plus },
  { name: "name", url: "url", icon: Plus },
];

export function AdminSidebar() {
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
                    <SidebarMenuButton className="flex justify-start">
                      <Icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Area Admin</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const Icon = item.icon;

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton className="flex justify-start">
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
