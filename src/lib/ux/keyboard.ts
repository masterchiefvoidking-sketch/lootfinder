/** Keyboard shortcut helpers. */

export const SHORTCUTS = {
  commandPalette: { key: "k", meta: true, label: "⌘K" },
  focusSearch: { key: "/", meta: false, label: "/" },
  escape: { key: "Escape", meta: false, label: "Esc" },
  goHome: { key: "h", meta: true, shift: true, label: "⌘⇧H" },
  goDiscover: { key: "d", meta: true, shift: true, label: "⌘⇧D" },
  goNotifications: { key: "n", meta: true, shift: true, label: "⌘⇧N" },
} as const;

export function matchesShortcut(
  event: KeyboardEvent,
  shortcut: { key: string; meta?: boolean; shift?: boolean },
): boolean {
  const meta = shortcut.meta ? event.metaKey || event.ctrlKey : !(event.metaKey || event.ctrlKey);
  const shift = shortcut.shift ? event.shiftKey : !event.shiftKey;
  return meta && shift && event.key.toLowerCase() === shortcut.key.toLowerCase();
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object" || !("tagName" in target)) return false;
  const tag = String((target as { tagName: string }).tagName);
  const editable = "isContentEditable" in target && Boolean((target as { isContentEditable: boolean }).isContentEditable);
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || editable;
}
