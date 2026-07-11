"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Briefcase,
  Calendar,
  DollarSign,
  HardHat,
  Package,
  Store,
  Target,
  Truck,
  Wrench,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils";
import { createFieldCaptureAction, createBundleAction, createVendorAction } from "@/app/business/actions";
import type { getBusinessWealthDashboard } from "@/lib/business/dashboard";

type DashboardData = Awaited<ReturnType<typeof getBusinessWealthDashboard>>;

export function BusinessDashboard({ data }: { data: DashboardData }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={DollarSign}
          title="Money Available"
          value={formatCurrency(data.moneyAvailable.estimatedPotential)}
          sub={`${formatCurrency(data.moneyAvailable.confirmedNetBenefit)} confirmed`}
          accent
        />
        <MetricCard
          icon={Target}
          title="Active Applications"
          value={String(data.moneyAvailable.activeApplications)}
          sub="In pipeline"
        />
        <MetricCard
          icon={Briefcase}
          title="Contracts Closing"
          value={String(data.contractsClosingSoon.length)}
          sub="Next 30 days"
        />
        <MetricCard
          icon={Store}
          title="Supplier Promotions"
          value={String(data.supplierPromotions.length)}
          sub={`${data.vendors.preferredCount} preferred vendors`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <OpportunityList
            title="Top Business Opportunities"
            icon={HardHat}
            items={data.topOpportunities}
            empty="No ranked business opportunities yet. Add grants, rebates, or bids to your pipeline."
          />
          <OpportunityList
            title="Rebates & Incentives"
            icon={DollarSign}
            items={data.rebatesAndIncentives}
            empty="No rebates or incentives ranked for your profile."
          />
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Wrench className="h-4 w-4" />
                Equipment Deals
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {data.equipmentDeals.length === 0 ? (
                <p className="text-muted-foreground">No equipment deals tracked.</p>
              ) : (
                data.equipmentDeals.map((o) => (
                  <Link key={o.id} href={`/opportunities/${o.id}`} className="flex justify-between hover:text-primary">
                    <span className="truncate">{o.title}</span>
                    <span className="font-medium shrink-0">{formatCurrency(o.estimatedValue)}</span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Upcoming Deadlines
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {data.upcomingDeadlines.length === 0 ? (
                <p className="text-muted-foreground">No calendar entries yet.</p>
              ) : (
                data.upcomingDeadlines.map((e) => (
                  <div key={e.id} className="flex justify-between gap-2">
                    <span className="truncate">{e.title}</span>
                    <span className="text-muted-foreground shrink-0">{e.dueAt.toLocaleDateString()}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="h-4 w-4" />
                Opportunity Bundles
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {data.bundles.length === 0 ? (
                <p className="text-muted-foreground">Stack rebates, grants, and discounts into bundles.</p>
              ) : (
                data.bundles.map((b) => (
                  <div key={b.id} className="rounded border border-border p-2">
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {b.items.length} items · {formatCurrency(b.totalSavingsEstimate)} est. savings
                    </p>
                  </div>
                ))
              )}
              <QuickBundleForm />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Playbooks</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {data.playbooks.slice(0, 5).map((pb) => (
                <div key={pb.id} className="rounded border border-border p-2">
                  <p className="font-medium">{pb.name}</p>
                  <p className="text-xs text-muted-foreground">{pb.description}</p>
                  <p className="text-xs mt-1">Est. savings: {formatCurrency(pb.estimatedSavings)}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <FieldCaptureForm />
          <VendorQuickForm />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Opportunity Domains</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          {data.domains.map((d) => (
            <div key={d.domain} className="rounded border border-border p-3">
              <p className="font-medium">{d.label}</p>
              <p className="text-xs text-muted-foreground mt-1">{d.description}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
  sub,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Icon className={`h-3.5 w-3.5 ${accent ? "text-primary" : ""}`} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className={`text-2xl font-bold ${accent ? "text-primary" : ""}`}>{value}</div>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
}

function OpportunityList({
  title,
  icon: Icon,
  items,
  empty,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: DashboardData["topOpportunities"];
  empty: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Icon className="h-4 w-4" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {items.length === 0 ? (
          <p className="text-muted-foreground">{empty}</p>
        ) : (
          items.map((o) => (
            <Link
              key={o.opportunityId}
              href={`/opportunities/${o.opportunityId}`}
              className="block rounded border border-border p-2 hover:border-primary/50"
            >
              <div className="flex justify-between gap-2">
                <span className="font-medium truncate">{o.title}</span>
                <span className="shrink-0">{formatCurrency(o.estimatedValue)}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Rank {o.rankScore} · {o.reason}
              </p>
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function FieldCaptureForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const result = await createFieldCaptureAction(new FormData(e.currentTarget));
    setMessage(result.error ?? "Field capture saved and synced.");
    setLoading(false);
    if (!result.error) e.currentTarget.reset();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Truck className="h-4 w-4" />
          Field Capture
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          <div className="space-y-1">
            <Label htmlFor="fc-type">Type</Label>
            <select id="fc-type" name="captureType" className="w-full rounded border border-border bg-background px-2 py-1.5 text-sm">
              <option value="REBATE_FLYER">Rebate flyer</option>
              <option value="EQUIPMENT_LISTING">Equipment listing</option>
              <option value="SUPPLIER_PROMOTION">Supplier promotion</option>
              <option value="BID_NOTICE">Bid notice</option>
              <option value="VOICE_NOTE">Voice note</option>
              <option value="RECEIPT">Receipt</option>
              <option value="PHOTO">Photo</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="fc-title">Title</Label>
            <Input id="fc-title" name="title" required placeholder="Utility rebate flyer" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="fc-notes">Notes</Label>
            <Textarea id="fc-notes" name="notes" rows={2} placeholder="Details from the field" />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" name="createOpportunity" value="true" defaultChecked />
            Create opportunity from capture
          </label>
          {message && <p className="text-xs text-primary">{message}</p>}
          <Button type="submit" size="sm" disabled={loading}>
            {loading ? "Saving…" : "Save capture"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function QuickBundleForm() {
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = await createBundleAction(new FormData(e.currentTarget));
    setMessage(result.error ?? "Bundle created.");
    if (!result.error) e.currentTarget.reset();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 pt-2 border-t border-border">
      <Input name="name" placeholder="Bundle name (e.g. Window replacement)" required />
      <Button type="submit" size="sm" variant="outline" className="w-full">
        Create bundle
      </Button>
      {message && <p className="text-xs text-primary">{message}</p>}
    </form>
  );
}

function VendorQuickForm() {
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = await createVendorAction(new FormData(e.currentTarget));
    setMessage(result.error ?? "Vendor added.");
    if (!result.error) e.currentTarget.reset();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Add Vendor</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-2 text-sm">
          <Input name="name" placeholder="Vendor name" required />
          <Input name="reliabilityEvidence" placeholder="Evidence note (required for ratings)" />
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" name="isPreferred" value="true" />
            Preferred vendor
          </label>
          <Button type="submit" size="sm" variant="outline" className="w-full">
            Add vendor
          </Button>
          {message && <p className="text-xs text-primary">{message}</p>}
        </form>
      </CardContent>
    </Card>
  );
}
