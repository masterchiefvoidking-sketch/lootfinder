import { Badge } from "@/components/ui/badge";
import { formatStatusLabel, STATUS_BADGE_VARIANT, type StandardStatus } from "@/lib/ux/status";

export function StatusChip({ status, label }: { status: StandardStatus; label?: string }) {
  return (
    <Badge variant={STATUS_BADGE_VARIANT[status]}>{label ?? formatStatusLabel(status)}</Badge>
  );
}
