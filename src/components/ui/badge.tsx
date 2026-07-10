import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "outline" | "success" | "warning" | "danger";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
        {
          default: "border-transparent bg-primary text-primary-foreground",
          secondary: "border-transparent bg-secondary text-secondary-foreground",
          outline: "text-foreground",
          success: "border-transparent bg-emerald-500/20 text-emerald-400",
          warning: "border-transparent bg-amber-500/20 text-amber-400",
          danger: "border-transparent bg-red-500/20 text-red-400",
        }[variant],
        className
      )}
      {...props}
    />
  );
}

export { Badge };
