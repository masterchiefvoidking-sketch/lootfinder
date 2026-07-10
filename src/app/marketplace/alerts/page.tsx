import Link from "next/link";
import { getPriceAlerts } from "@/lib/services/marketplace";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkAlertReadButton } from "@/components/marketplace/mark-alert-read";
import { ArrowLeft, Bell } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AlertsPage() {
  const alerts = await getPriceAlerts();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <Link href="/marketplace" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Bell className="h-6 w-6 text-primary" />
          Price Alerts
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Notifications for price drops, new matches, rare deals, and expiring listings.
        </p>
      </div>

      {alerts.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No alerts yet. Create wishlists or save listings to receive notifications.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <Card key={alert.id} className={alert.isRead ? "opacity-60" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{alert.title}</CardTitle>
                  {!alert.isRead && <MarkAlertReadButton alertId={alert.id} />}
                </div>
              </CardHeader>
              <CardContent className="text-sm">
                <p className="text-muted-foreground">{alert.message}</p>
                <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                  <span>{alert.alertType.replace(/_/g, " ")}</span>
                  <span>{alert.createdAt.toLocaleDateString()}</span>
                  {alert.listingId && (
                    <Link href={`/marketplace/${alert.listingId}`} className="text-primary hover:underline">
                      View listing
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
