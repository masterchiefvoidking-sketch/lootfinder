import { Badge } from "@/components/ui/badge";
import { VALUE_STATUS_LABELS } from "@/lib/wealth";
import type { ValueStatus } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<ValueStatus, string> = {
  ESTIMATED: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  EXPECTED: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  CONFIRMED: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
};

export function ValueStatusBadge({ status }: { status: ValueStatus | string }) {
  const key = status as ValueStatus;
  return (
    <Badge variant="outline" className={cn("text-xs font-normal", STATUS_STYLES[key] ?? "")}>
      {VALUE_STATUS_LABELS[key] ?? status}
    </Badge>
  );
}
