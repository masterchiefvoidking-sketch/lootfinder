"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { matchesShortcut, isTypingTarget, SHORTCUTS } from "@/lib/ux/keyboard";
import { announceToScreenReader } from "@/lib/ux/a11y";

export function KeyboardShortcutsProvider() {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (isTypingTarget(e.target)) return;

      if (matchesShortcut(e, SHORTCUTS.goHome)) {
        e.preventDefault();
        router.push("/");
        announceToScreenReader("Command Center");
      }
      if (matchesShortcut(e, SHORTCUTS.goDiscover)) {
        e.preventDefault();
        router.push("/discover");
        announceToScreenReader("Discover");
      }
      if (matchesShortcut(e, SHORTCUTS.goNotifications)) {
        e.preventDefault();
        router.push("/notifications");
        announceToScreenReader("Notifications");
      }
      if (matchesShortcut(e, SHORTCUTS.focusSearch)) {
        const search = document.querySelector<HTMLInputElement>(
          'input[type="search"], input[name="q"], input[placeholder*="Search" i]',
        );
        if (search) {
          e.preventDefault();
          search.focus();
          announceToScreenReader("Search focused");
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return null;
}
