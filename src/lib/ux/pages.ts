import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bell,
  Bookmark,
  Bot,
  Calendar,
  Compass,
  FolderKanban,
  Home,
  Layers,
  LayoutDashboard,
  Plug,
  Plus,
  Search,
  Settings,
  Shield,
  Store,
  Target,
  HardHat,
  Smartphone,
} from "lucide-react";

export interface AppPageEntry {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  keywords: string[];
  group: string;
}

/** Canonical page registry for command palette, audits, and navigation. */
export const APP_PAGES: AppPageEntry[] = [
  { href: "/copilot", label: "LootLord", description: "AI executive intelligence copilot", icon: Bot, keywords: ["ai", "copilot", "assistant", "brief"], group: "Core" },
  { href: "/", label: "Command Center", description: "Dashboard and priorities", icon: LayoutDashboard, keywords: ["home", "dashboard", "ecc"], group: "Core" },
  { href: "/discover", label: "Discover", description: "Search opportunities", icon: Compass, keywords: ["search", "grants", "deals"], group: "Core" },
  { href: "/timeline", label: "Activity Timeline", description: "All activity in one place", icon: Activity, keywords: ["history", "events"], group: "Core" },
  { href: "/notifications", label: "Notifications", description: "Alerts and updates", icon: Bell, keywords: ["alerts"], group: "Core" },
  { href: "/searches", label: "Saved Searches", description: "Manage saved searches", icon: Bookmark, keywords: ["filters"], group: "Search" },
  { href: "/pipeline", label: "Pipeline", description: "Kanban pipeline board", icon: Target, keywords: ["stages"], group: "Opportunities" },
  { href: "/watchlist", label: "Watchlist", description: "Reviewed opportunities", icon: Target, keywords: [], group: "Opportunities" },
  { href: "/opportunities/new", label: "Add Opportunity", description: "Create new loot manually", icon: Plus, keywords: ["create"], group: "Opportunities" },
  { href: "/projects", label: "Projects", description: "Project planner", icon: FolderKanban, keywords: ["tasks"], group: "Projects" },
  { href: "/funding", label: "Funding", description: "Funding stack planner", icon: Layers, keywords: ["grants", "finance"], group: "Projects" },
  { href: "/wealth", label: "Wealth Dashboard", description: "Financial value and ROI tracking", icon: Target, keywords: ["money", "roi", "savings"], group: "Finance" },
  { href: "/field", label: "Field Operations", description: "Mobile field dashboard, capture, and offline sync", icon: Smartphone, keywords: ["mobile", "offline", "capture", "field"], group: "Core" },
  { href: "/business", label: "Business Wealth", description: "Contractor and construction opportunity OS", icon: HardHat, keywords: ["contractor", "construction", "rebates", "bids", "grants"], group: "Finance" },
  { href: "/marketplace", label: "Marketplace", description: "Deals and purchases", icon: Store, keywords: ["deals"], group: "Marketplace" },
  { href: "/verification", label: "Verification", description: "Trust and evidence", icon: Shield, keywords: ["trust"], group: "Trust" },
  { href: "/connectors", label: "Connectors", description: "Integration registry", icon: Plug, keywords: ["integrations"], group: "Integrations" },
  { href: "/integrations", label: "Integration Hub", description: "Manage connectors", icon: Plug, keywords: [], group: "Integrations" },
  { href: "/automations", label: "Automations", description: "Rules and reminders", icon: Bot, keywords: ["rules"], group: "Automation" },
  { href: "/calendar", label: "Calendar", description: "Deadlines and reminders", icon: Calendar, keywords: [], group: "Core" },
  { href: "/profile", label: "Settings", description: "Profile and preferences", icon: Settings, keywords: ["account"], group: "Settings" },
];

export const COMMAND_ACTIONS = [
  { id: "open-lootlord", label: "Ask LootLord", href: "/copilot", icon: Bot },
  { id: "search-discover", label: "Search opportunities", href: "/discover", icon: Search },
  { id: "create-opportunity", label: "Create opportunity", href: "/opportunities/new", icon: Plus },
  { id: "create-search", label: "Create saved search", href: "/searches", icon: Bookmark },
  { id: "open-connectors", label: "Open connectors", href: "/connectors", icon: Plug },
  { id: "run-automation", label: "View automations", href: "/automations", icon: Bot },
  { id: "open-field", label: "Field operations", href: "/field", icon: Smartphone },
  { id: "open-business", label: "Business wealth dashboard", href: "/business", icon: HardHat },
  { id: "go-home", label: "Go to Command Center", href: "/", icon: Home },
];

export function searchPages(query: string): AppPageEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return APP_PAGES;
  return APP_PAGES.filter(
    (p) =>
      p.label.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.keywords.some((k) => k.includes(q)),
  );
}
