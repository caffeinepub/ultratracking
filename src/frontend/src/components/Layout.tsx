import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Cpu,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  RefreshCw,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../hooks/useBackend";

interface NavItemDef {
  label: string;
  href: string;
  icon: React.ReactNode;
  adminOnly: boolean;
}

const NAV_ITEMS: NavItemDef[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard size={16} />,
    adminOnly: false,
  },
  {
    label: "Devices",
    href: "/devices",
    icon: <Cpu size={16} />,
    adminOnly: false,
  },
  {
    label: "Fuel Calibration",
    href: "/calibration",
    icon: <Gauge size={16} />,
    adminOnly: true,
  },
  {
    label: "Customers",
    href: "/customers",
    icon: <Users size={16} />,
    adminOnly: true,
  },
];

interface LayoutProps {
  children: React.ReactNode;
  lastRefreshed?: Date | null;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function Layout({
  children,
  lastRefreshed,
  onRefresh,
  isRefreshing,
}: LayoutProps) {
  const { isAdmin, logout, principal } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const shortPrincipal = principal
    ? `${principal.slice(0, 5)}…${principal.slice(-5)}`
    : "—";
  const refreshLabel = lastRefreshed
    ? `Refreshed ${lastRefreshed.toLocaleTimeString()}`
    : "Not yet refreshed";

  const closeSidebar = () => setSidebarOpen(false);
  const openSidebar = () => setSidebarOpen(true);

  return (
    <div className="flex h-screen overflow-hidden bg-background dark">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-background/80 backdrop-blur-sm lg:hidden"
          role="button"
          tabIndex={0}
          onClick={closeSidebar}
          onKeyDown={(e) => e.key === "Escape" && closeSidebar()}
          aria-label="Close sidebar overlay"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex flex-col w-56 bg-[oklch(var(--sidebar))] border-r border-[oklch(var(--sidebar-border))]",
          "transition-smooth lg:relative lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
        data-ocid="sidebar-nav"
      >
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-[oklch(var(--sidebar-border))]">
          <div className="flex items-center justify-center w-7 h-7 rounded-sm bg-primary/20 border border-primary/40">
            <Radio size={14} className="text-primary" />
          </div>
          <span className="font-display text-sm font-semibold tracking-tight text-[oklch(var(--sidebar-foreground))]">
            UltraTracking
          </span>
          <button
            type="button"
            className="ml-auto lg:hidden text-muted-foreground hover:text-foreground"
            onClick={closeSidebar}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
          {visibleItems.map((item) => {
            const isActive =
              location.pathname === item.href ||
              location.pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={closeSidebar}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs font-medium transition-smooth",
                  isActive
                    ? "bg-[oklch(var(--sidebar-primary)/0.15)] text-[oklch(var(--sidebar-primary))] border border-[oklch(var(--sidebar-primary)/0.3)]"
                    : "text-[oklch(var(--sidebar-foreground)/0.7)] hover:bg-[oklch(var(--sidebar-accent))] hover:text-[oklch(var(--sidebar-accent-foreground))]",
                )}
                data-ocid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-[oklch(var(--sidebar-border))] space-y-2">
          <p
            className="text-[10px] font-mono text-muted-foreground truncate"
            title={principal ?? ""}
          >
            {shortPrincipal}
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-7"
            onClick={logout}
            data-ocid="btn-logout"
          >
            <LogOut size={12} />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <header
          className="flex items-center gap-3 px-4 py-2.5 bg-card border-b border-border shadow-sm shrink-0"
          data-ocid="header-bar"
        >
          <button
            type="button"
            className="lg:hidden text-muted-foreground hover:text-foreground transition-smooth"
            onClick={openSidebar}
            aria-label="Open sidebar"
          >
            <Menu size={18} />
          </button>

          <Separator orientation="vertical" className="h-4 lg:hidden" />

          <div className="flex items-center gap-1.5 ml-auto">
            <span className="text-[10px] font-mono text-muted-foreground hidden sm:block">
              {refreshLabel}
            </span>
            {onRefresh && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-primary transition-smooth"
                onClick={onRefresh}
                disabled={isRefreshing}
                aria-label="Refresh data"
                data-ocid="btn-refresh"
              >
                <RefreshCw
                  size={13}
                  className={cn(isRefreshing && "animate-spin")}
                />
              </Button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-background p-4 lg:p-6">
          {children}
        </main>

        <footer className="shrink-0 px-6 py-2 bg-muted/40 border-t border-border">
          <p className="text-[10px] text-muted-foreground text-center">
            © {new Date().getFullYear()}. Built with love using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
              className="underline hover:text-foreground transition-colors"
              target="_blank"
              rel="noopener noreferrer"
            >
              caffeine.ai
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
