"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Archive,
  BarChart3,
  Calendar,
  Bell,
  Activity,
  Compass,
  Database,
  Flag,
  FolderOpen,
  LayoutDashboard,
  Plus,
  Settings,
  Target,
  Trophy,
  Eye,
  GitCompare,
  ClipboardList,
  Brain,
  Bot,
  Wallet,
  Store,
  Layers,
  FolderLock,
  FolderKanban,
  Network,
  Plug,
  Radar,
  Shield,
  Smartphone,
  HardHat,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { UserSessionIndicator } from "@/components/auth/user-session-indicator";
import { CommandPaletteTrigger } from "@/components/ux/app-providers";
import { MobileNavSheet } from "@/components/ux/mobile-nav-sheet";

const sidebarLinks = [
  { href: "/", label: "Command Center", icon: LayoutDashboard },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/field", label: "Field", icon: Smartphone },
  { href: "/business", label: "Business", icon: HardHat },
  { href: "/timeline", label: "Activity", icon: Activity },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/network", label: "Network", icon: Network },
  { href: "/opportunities/new", label: "New Opportunities", icon: Plus },
  { href: "/watchlist", label: "Watchlist", icon: Eye },
  { href: "/saved", label: "Saved Loot", icon: FolderOpen },
  { href: "/applications", label: "Applications", icon: ClipboardList },
  { href: "/missions", label: "Active Missions", icon: Target },
  { href: "/pipeline", label: "Pipeline", icon: Flag },
  { href: "/won", label: "Won Loot", icon: Trophy },
  { href: "/archived", label: "Archived", icon: Archive },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/intelligence", label: "Intelligence", icon: Brain },
  { href: "/wealth", label: "Wealth", icon: Wallet },
  { href: "/marketplace", label: "Marketplace", icon: Store },
  { href: "/funding", label: "Funding", icon: Layers },
  { href: "/vault", label: "Vault", icon: FolderLock },
  { href: "/automations", label: "Automations", icon: Bot },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/radar", label: "Radar", icon: Radar },
  { href: "/verification", label: "Verification", icon: Shield },
  { href: "/integrations", label: "Integrations", icon: Plug },
  { href: "/sources", label: "Sources", icon: Database },
  { href: "/profile", label: "Settings", icon: Settings },
];

export function CommandCenterShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/sign-in") {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-[calc(100vh-0px)]">
      <aside className="hidden lg:flex w-56 shrink-0 flex-col border-r border-border bg-card/30">
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-primary">
            <Compass className="h-5 w-5" />
            <span>LootFinder</span>
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto p-2 space-y-0.5" aria-label="Main navigation">
          {sidebarLinks.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/"
                ? pathname === "/"
                : pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors min-h-[40px]",
                  active
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <UserSessionIndicator />
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex h-14 items-center border-b border-border px-4 gap-2 shrink-0">
          <MobileNavSheet />
          <Link href="/" className="font-bold text-primary shrink-0 flex items-center gap-1 lg:hidden">
            <Compass className="h-4 w-4" />
            LootFinder
          </Link>
          <div className="flex-1 hidden sm:flex justify-center max-w-md mx-auto">
            <CommandPaletteTrigger className="w-full max-w-sm" />
          </div>
          <div className="flex items-center gap-1 ml-auto">
            <Link
              href="/notifications"
              className="rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <Link
              href="/timeline"
              className="rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center hidden sm:flex"
              aria-label="Activity timeline"
            >
              <Activity className="h-4 w-4" />
            </Link>
          </div>
        </header>
        <main id="main-content" className="flex-1 overflow-auto" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
