"use client";

import { CommandPaletteProvider } from "./command-palette";
import { KeyboardShortcutsProvider } from "./keyboard-provider";

export function AppUxProviders({ children }: { children: React.ReactNode }) {
  return (
    <CommandPaletteProvider>
      <KeyboardShortcutsProvider />
      {children}
    </CommandPaletteProvider>
  );
}

export { CommandPaletteTrigger } from "./command-palette";
