import { Fragment, useId, useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
  useSidebar,
} from "../../components/ui/sidebar";
import { useAuthStore } from "../../stores/authStore";
import decodeToken from "../../utils/decodeToken";
import { navigationIcons } from "./navigation-icons";
import {
  getNavigationGroups,
  isNavigationItemActive,
  resolveAdminRole,
  type AdminRole,
  type NavigationGroup,
  type NavigationItem,
} from "./navigation";

const menuButtonClass = "relative !h-9 !min-h-9 rounded-lg px-3 !text-sidebar-foreground hover:!bg-white/10 hover:!text-white hover:!no-underline active:!bg-white/15 data-[active=true]:!bg-white/15 data-[active=true]:!text-white data-[active=true]:font-semibold data-[active=true]:before:absolute data-[active=true]:before:inset-y-2 data-[active=true]:before:left-0 data-[active=true]:before:w-1 data-[active=true]:before:rounded-full data-[active=true]:before:bg-sidebar-primary";
const subMenuButtonClass = "!h-8 !min-h-8 !text-sidebar-foreground/80 hover:!bg-white/10 hover:!text-white hover:!no-underline data-[active=true]:!bg-white/10 data-[active=true]:!text-white";

function SidebarCollapseControl() {
  const { state, isMobile, toggleSidebar } = useSidebar();
  const isCollapsed = !isMobile && state === "collapsed";

  return (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label={isCollapsed ? "Buka sidebar" : "Tutup sidebar"}
      title={isCollapsed ? "Buka sidebar" : "Tutup sidebar"}
      className="flex size-9 shrink-0 items-center justify-center rounded-full !border !border-white/15 !bg-white/10 !p-0 !text-sidebar-foreground transition-colors hover:!bg-white/20 hover:!text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring group-data-[collapsible=icon]:mx-auto"
    >
      {isCollapsed ? <ChevronRight aria-hidden="true" className="size-4" /> : <ChevronLeft aria-hidden="true" className="size-4" />}
    </button>
  );
}

function NavigationItem({ item }: { item: NavigationItem }) {
  const location = useLocation();
  const { setOpenMobile } = useSidebar();
  const active = isNavigationItemActive(item, location);
  const [isOpen, setIsOpen] = useState(false);
  const [toggledAtPath, setToggledAtPath] = useState("");
  const Icon = navigationIcons[item.icon];
  const isExpanded = active
    ? toggledAtPath === location.pathname ? isOpen : true
    : isOpen;

  const closeMobileDrawer = () => setOpenMobile(false);
  const toggleSubmenu = () => {
    setToggledAtPath(location.pathname);
    setIsOpen(!isExpanded);
  };

  return (
    <SidebarMenuItem>
      {item.href ? (
        <SidebarMenuButton asChild className={menuButtonClass} isActive={active} tooltip={item.label}>
          <Link to={item.href} onClick={closeMobileDrawer} aria-current={active ? "page" : undefined}>
            <Icon aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        </SidebarMenuButton>
      ) : (
        <SidebarMenuButton className={menuButtonClass} isActive={active} tooltip={item.label} onClick={toggleSubmenu}>
          <Icon aria-hidden="true" />
          <span>{item.label}</span>
        </SidebarMenuButton>
      )}

      {item.children?.length ? (
        <>
          <SidebarGroupAction
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? "Tutup" : "Buka"} submenu ${item.label}`}
            onClick={toggleSubmenu}
            className="!text-sidebar-foreground hover:!bg-white/10 hover:!text-white"
          >
            <ChevronDown className={isExpanded ? "rotate-0 transition-transform" : "-rotate-90 transition-transform"} />
          </SidebarGroupAction>
          {isExpanded ? (
            <SidebarMenuSub className="border-sidebar-border/80">
              {item.children.map((child) => {
                const ChildIcon = navigationIcons[child.icon];
                const childActive = isNavigationItemActive(child, location);
                return (
                  <SidebarMenuSubItem key={child.label}>
                    <SidebarMenuSubButton asChild className={subMenuButtonClass} isActive={childActive}>
                      <Link to={child.href ?? "#"} onClick={closeMobileDrawer} aria-current={childActive ? "page" : undefined}>
                        <ChildIcon aria-hidden="true" />
                        <span>{child.label}</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                );
              })}
            </SidebarMenuSub>
          ) : null}
        </>
      ) : null}
    </SidebarMenuItem>
  );
}

function NavigationGroup({ group, role }: { group: NavigationGroup; role: AdminRole }) {
  const location = useLocation();
  const { state, isMobile } = useSidebar();
  const [open, setOpen] = useState(true);
  const contentId = useId();
  const collapsible = group.collapsibleRoles?.includes(role) ?? false;
  const containsActive = group.items.some((item) => isNavigationItemActive(item, location));
  // The icon rail has no group headings, so its destination links must stay reachable.
  const expanded = !collapsible || open || (!isMobile && state === "collapsed");

  return (
    <SidebarGroup className="shrink-0 px-3 py-1.5 group-data-[collapsible=icon]:px-2">
      {collapsible ? (
        <SidebarGroupLabel asChild className="group-data-[collapsible=icon]:hidden">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={contentId}
            data-contains-active={containsActive}
            onClick={() => setOpen((value) => !value)}
            className="flex !h-8 !min-h-8 w-full cursor-pointer items-center justify-between rounded-md !border-0 !bg-transparent !px-2 !text-[0.65rem] font-bold tracking-[0.14em] !text-sidebar-foreground/80 !shadow-none !transform-none transition-colors hover:!text-white data-[contains-active=true]:!text-sidebar-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring motion-reduce:transition-none"
          >
            <span>{group.label}</span>
            <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform motion-reduce:transition-none ${expanded ? "" : "-rotate-90"}`} />
          </button>
        </SidebarGroupLabel>
      ) : (
        <SidebarGroupLabel className="h-6 px-2 text-[0.65rem] font-bold tracking-[0.14em] text-sidebar-foreground/65">
          {group.label}
        </SidebarGroupLabel>
      )}
      <SidebarGroupContent id={contentId} hidden={!expanded}>
        <SidebarMenu className="m-0 !p-0 gap-0.5">
          {group.items.map((item) => <NavigationItem item={item} key={item.label} />)}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function AdminSidebar() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((state) => state.accessToken);
  const accountRole = useAuthStore((state) => state.role);
  const logout = useAuthStore((state) => state.logout);
  const claims = useMemo(() => decodeToken(accessToken), [accessToken]);
  const role = resolveAdminRole(accountRole);
  const groups = useMemo(() => getNavigationGroups(role), [role]);
  const username = String(claims.username || claims.name || "Admin");
  const roleLabel = role === "super_admin" ? "Super Admin" : "Staff";

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login");
  };

  return (
    <Sidebar collapsible="icon" className="admin-theme admin-sidebar border-r-0 md:!fixed md:inset-y-0 md:left-0">
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4 group-data-[collapsible=icon]:px-2">
        <div className="flex items-center justify-between gap-2 overflow-hidden">
          <div className="flex min-w-0 items-center gap-2 group-data-[collapsible=icon]:hidden">
            <img src="/images/logo_exit_by_misykat.png" alt="Exit By Misykat" className="size-8 shrink-0 object-contain" />
            <div className="min-w-0 group-data-[collapsible=icon]:hidden">
              <p className="!mb-0 truncate font-serif text-base leading-tight font-bold !text-sidebar-foreground">Exit By Misykat</p>
              <p className="!mb-0 mt-0.5 text-xs leading-tight text-sidebar-foreground/65">Admin Workspace</p>
            </div>
          </div>
          <SidebarCollapseControl />
        </div>
      </SidebarHeader>

      <SidebarContent className="overflow-x-hidden overflow-y-auto overscroll-contain py-1 group-data-[collapsible=icon]:overflow-y-auto">
        {groups.map((group, index) => (
          <Fragment key={group.label}>
            <NavigationGroup group={group} role={role} />
            {index < groups.length - 1 ? <SidebarSeparator className="mx-5 !w-auto group-data-[collapsible=icon]:mx-2" /> : null}
          </Fragment>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-3 py-2 group-data-[collapsible=icon]:px-2">
        <div className="flex items-center justify-between gap-2 px-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <div className="flex min-w-0 items-center gap-2 group-data-[collapsible=icon]:hidden">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-primary font-semibold text-sidebar-primary-foreground" aria-hidden="true">
              {username.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="!mb-0 truncate text-sm font-semibold !text-sidebar-foreground">{username}</p>
              <p className="!mb-0 text-xs text-sidebar-foreground/65">{roleLabel}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="h-9 shrink-0 gap-1.5 rounded-lg !bg-transparent !px-1.5 !text-sidebar-foreground hover:!bg-white/10 hover:!text-white group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:px-0"
            onClick={handleLogout}
            aria-label={`Keluar dari akun ${username}`}
          >
            <LogOut aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">Keluar</span>
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
