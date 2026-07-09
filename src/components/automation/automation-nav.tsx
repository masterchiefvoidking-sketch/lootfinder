"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/automations", label: "Dashboard" },
  { href: "/automations/rules", label: "Rules" },
  { href: "/automations/checks", label: "Scheduled Checks" },
  { href: "/automations/notifications", label: "Notifications" },
  { href: "/automations/logs", label: "Logs" },
  { href: "/automations/approvals", label: "Approvals" },
  { href: "/automations/reminders", label: "Reminder Settings" },
];

export function AutomationNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-border pb-px">
      {tabs.map(({ href, label }) => {
        const active = href === "/automations" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "px-3 py-2 text-sm whitespace-nowrap rounded-t-md transition-colors",
              active
                ? "bg-primary/10 text-primary font-medium border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
