import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { resolveUserId } from "@/lib/auth/scoping";
import { getImportQueueStats } from "@/lib/services/import-queue";
import { SOURCE_CONNECTORS, getEnabledConnectors } from "@/lib/sources/connectors/registry";
import {
  FileSpreadsheet,
  Link2,
  Mail,
  PenLine,
  Search,
  ClipboardCheck,
  Plug,
  ArrowRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

const INTAKE_METHODS = [
  {
    href: "/sources/manual",
    title: "Manual Add",
    description: "Paste title, URL, description, value, deadline, and eligibility.",
    icon: PenLine,
    legal: "User-entered data",
  },
  {
    href: "/sources/url",
    title: "URL Capture",
    description: "Save a URL now, add summary later before approving.",
    icon: Link2,
    legal: "Browser paste only",
  },
  {
    href: "/sources/csv",
    title: "CSV Import",
    description: "Bulk import from downloadable CSV files or spreadsheets.",
    icon: FileSpreadsheet,
    legal: "Official CSV / exports",
  },
  {
    href: "/sources/newsletter",
    title: "Newsletter Paste",
    description: "Paste deal or grant newsletter text — extracts draft cards.",
    icon: Mail,
    legal: "Email paste only",
  },
  {
    href: "/sources/saved-searches",
    title: "Saved Search Tracker",
    description: "Store auction, portal, or deal page URLs to check manually.",
    icon: Search,
    legal: "Manual check reminders",
  },
  {
    href: "/sources/json",
    title: "JSON Import",
    description: "Bulk import structured opportunity data from exports or scripts.",
    icon: FileSpreadsheet,
    legal: "Manual / export data",
  },
];

export default async function SourcesPage() {
  const userId = await resolveUserId();
  const [stats, enabledConnectors] = await Promise.all([
    getImportQueueStats(userId),
    Promise.resolve(getEnabledConnectors()),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Source Engine</h1>
        <p className="text-sm text-muted-foreground">
          Legally feed LootFinder — manual imports, CSV, newsletters, and saved searches. No scraping.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Review Queue" value={stats.needsReview + stats.imported} href="/sources/review" />
        <StatCard label="Duplicates" value={stats.duplicate} href="/sources/review?status=DUPLICATE" />
        <StatCard label="Approved" value={stats.approved} />
        <StatCard label="Connectors" value={enabledConnectors.length} href="/sources/connectors" />
      </div>

      <Card className="border-primary/30">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-primary" />
              Source Intelligence
            </CardTitle>
            <Link href="/sources/intelligence" className="text-sm text-primary hover:underline flex items-center gap-1">
              View dashboard <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <CardDescription>
            Rank sources by value, trust, and performance. Discover and review new sources.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link href="/sources/discover" className="text-xs px-2 py-1 rounded border border-border hover:bg-secondary">Discover Sources</Link>
          <Link href="/sources/source-review" className="text-xs px-2 py-1 rounded border border-border hover:bg-secondary">Source Review</Link>
        </CardContent>
      </Card>

      <Card className="border-primary/30">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-primary" />
              Import Review Queue
            </CardTitle>
            <Link href="/sources/review" className="text-sm text-primary hover:underline flex items-center gap-1">
              Review all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <CardDescription>
            Imported loot goes to review first — not straight to the dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Badge variant="warning">{stats.needsReview} needs review</Badge>
          <Badge variant="secondary">{stats.imported} imported</Badge>
          <Badge variant="outline">{stats.duplicate} duplicates</Badge>
          <Badge variant="danger">{stats.scam} flagged scam</Badge>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-lg font-semibold mb-3">Legal Intake Methods</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {INTAKE_METHODS.map(({ href, title, description, icon: Icon, legal }) => (
            <Link key={href} href={href}>
              <Card className="h-full hover:border-primary/40 transition-colors">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" />
                    {title}
                  </CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Badge variant="success" className="text-[10px]">{legal}</Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Plug className="h-4 w-4" />
            Connector Registry
          </h2>
          <Link href="/sources/connectors" className="text-sm text-primary hover:underline">
            View all {SOURCE_CONNECTORS.length} connectors →
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {enabledConnectors.slice(0, 4).map((c) => (
            <Card key={c.id}>
              <CardContent className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.collectionMethod.replace(/_/g, " ")}</p>
                </div>
                <Badge variant="success">Enabled</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, href }: { label: string; value: number; href?: string }) {
  const content = (
    <Card className={href ? "hover:border-primary/40 transition-colors" : ""}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-primary">{value}</div>
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}
