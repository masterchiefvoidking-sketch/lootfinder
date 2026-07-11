"use client";

import Link from "next/link";
import {
  Bot,
  Camera,
  ClipboardList,
  FileText,
  Mic,
  Plus,
  QrCode,
  Search,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ACTIONS = [
  { href: "/opportunities/new", label: "New opportunity", icon: Plus },
  { href: "/field/capture?mode=scan", label: "Scan document", icon: FileText },
  { href: "/field/capture?mode=photo", label: "Take photo", icon: Camera },
  { href: "/field/capture?mode=voice", label: "Voice note", icon: Mic },
  { href: "/field/search", label: "Search", icon: Search },
  { href: "/projects", label: "Open project", icon: Target },
  { href: "/field/capture?mode=receipt", label: "Upload receipt", icon: ClipboardList },
  { href: "/field/capture?mode=qr", label: "Scan QR", icon: QrCode },
  { href: "/copilot", label: "Open AI", icon: Bot },
] as const;

export function QuickActionsGrid({ className }: { className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 sm:grid-cols-3 gap-2", className)}>
      {ACTIONS.map((action) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.href}
            href={action.href}
            className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-card p-3 text-center text-xs font-medium hover:border-primary/50 min-h-[72px] touch-manipulation"
          >
            <Icon className="h-5 w-5 text-primary" aria-hidden />
            <span>{action.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
