import Link from "next/link";
import { cn } from "@/lib/utils";

export function FilterBar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-wrap gap-2", className)}
      role="toolbar"
      aria-label="Filters"
    >
      {children}
    </div>
  );
}

export function FilterChip({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-md px-3 py-1.5 text-xs font-medium transition-colors min-h-[32px] inline-flex items-center",
        active
          ? "bg-primary/10 text-primary"
          : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80",
      )}
      aria-current={active ? "page" : undefined}
    >
      {label}
    </Link>
  );
}
