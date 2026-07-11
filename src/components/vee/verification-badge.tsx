import { Badge } from "@/components/ui/badge";
import type { VerificationBadgeStatus } from "@/generated/prisma/client";
import { BADGE_LABELS } from "@/lib/vee";
import { ShieldCheck, ShieldAlert, ShieldQuestion, Archive, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const BADGE_STYLES: Record<VerificationBadgeStatus, { variant: "default" | "secondary" | "outline" | "danger"; icon: typeof ShieldCheck }> = {
  OFFICIAL_SOURCE_VERIFIED: { variant: "default", icon: ShieldCheck },
  MULTI_SOURCE_VERIFIED: { variant: "default", icon: ShieldCheck },
  COMMUNITY_VERIFIED: { variant: "secondary", icon: ShieldCheck },
  RECENTLY_VERIFIED: { variant: "secondary", icon: Clock },
  PARTIALLY_VERIFIED: { variant: "outline", icon: ShieldQuestion },
  VERIFICATION_PENDING: { variant: "outline", icon: ShieldQuestion },
  ARCHIVED_INFORMATION: { variant: "outline", icon: Archive },
  UNABLE_TO_VERIFY: { variant: "danger", icon: ShieldAlert },
};

export function VerificationBadge({
  status,
  className,
  showIcon = true,
}: {
  status: VerificationBadgeStatus;
  className?: string;
  showIcon?: boolean;
}) {
  const style = BADGE_STYLES[status];
  const Icon = style.icon;

  return (
    <Badge variant={style.variant} className={cn("gap-1", className)}>
      {showIcon && <Icon className="h-3 w-3" />}
      {BADGE_LABELS[status]}
    </Badge>
  );
}
