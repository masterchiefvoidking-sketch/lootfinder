"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Command } from "lucide-react";
import { APP_PAGES, COMMAND_ACTIONS, searchPages } from "@/lib/ux/pages";
import { matchesShortcut, isTypingTarget, SHORTCUTS } from "@/lib/ux/keyboard";
import { announceToScreenReader } from "@/lib/ux/a11y";
import { cn } from "@/lib/utils";

interface CommandPaletteContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(null);

export function CommandPaletteProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, setOpen }), [open]);
  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
      <CommandPaletteDialog />
    </CommandPaletteContext.Provider>
  );
}

function useCommandPalette() {
  const ctx = useContext(CommandPaletteContext);
  if (!ctx) throw new Error("CommandPaletteProvider required");
  return ctx;
}

export function CommandPaletteTrigger({ className }: { className?: string }) {
  const { setOpen } = useCommandPalette();
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={cn(
        "flex items-center gap-2 rounded-md border border-border bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors",
        className,
      )}
      aria-label="Open command palette"
    >
      <Command className="h-3.5 w-3.5 shrink-0" />
      <span className="hidden sm:inline">Search or jump to…</span>
      <kbd className="ml-auto rounded bg-background px-1.5 py-0.5 text-[10px] font-mono hidden sm:inline">⌘K</kbd>
    </button>
  );
}

function CommandPaletteDialog() {
  const router = useRouter();
  const { open, setOpen } = useCommandPalette();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const pages = searchPages(query);
    const actions = query.trim()
      ? COMMAND_ACTIONS.filter((a) => a.label.toLowerCase().includes(query.toLowerCase()))
      : COMMAND_ACTIONS;
    return { pages, actions };
  }, [query]);

  const navigate = useCallback(
    (href: string, label: string) => {
      setOpen(false);
      setQuery("");
      announceToScreenReader(`Navigating to ${label}`);
      router.push(href);
    },
    [router, setOpen],
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (matchesShortcut(e, SHORTCUTS.commandPalette) && !isTypingTarget(e.target)) {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === "Escape" && open) {
        setOpen(false);
        setQuery("");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-background/80 backdrop-blur-sm p-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-border bg-card shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages and actions…"
            className="flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground"
            aria-label="Command palette search"
          />
          <kbd className="rounded bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">Esc</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {results.actions.length > 0 && (
            <section className="mb-2">
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Actions
              </p>
              {results.actions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-secondary text-left min-h-[44px]"
                    onClick={() => navigate(action.href, action.label)}
                  >
                    <Icon className="h-4 w-4 text-primary shrink-0" />
                    {action.label}
                  </button>
                );
              })}
            </section>
          )}
          {results.pages.length > 0 ? (
            Object.entries(
              results.pages.reduce<Record<string, typeof APP_PAGES>>((acc, page) => {
                (acc[page.group] ??= []).push(page);
                return acc;
              }, {}),
            ).map(([group, pages]) => (
              <section key={group} className="mb-2">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group}
                </p>
                {pages.map((page) => {
                  const Icon = page.icon;
                  return (
                    <button
                      key={page.href}
                      type="button"
                      className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-secondary text-left min-h-[44px]"
                      onClick={() => navigate(page.href, page.label)}
                    >
                      <Icon className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0">
                        <div className="font-medium">{page.label}</div>
                        <div className="text-xs text-muted-foreground truncate">{page.description}</div>
                      </div>
                    </button>
                  );
                })}
              </section>
            ))
          ) : (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">No results found.</p>
          )}
        </div>
      </div>
    </div>
  );
}
