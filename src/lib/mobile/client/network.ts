import type { SyncEngineState } from "../types";

export function getNetworkState(): Pick<SyncEngineState, "online" | "connectionType" | "batteryLow"> {
  if (typeof navigator === "undefined") {
    return { online: true, connectionType: "unknown", batteryLow: false };
  }

  const nav = navigator as Navigator & {
    connection?: { effectiveType?: string; saveData?: boolean };
    getBattery?: () => Promise<{ level: number; charging: boolean }>;
  };

  return {
    online: navigator.onLine,
    connectionType: nav.connection?.effectiveType ?? "unknown",
    batteryLow: false,
  };
}

export async function getBatteryLow(): Promise<boolean> {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & {
    getBattery?: () => Promise<{ level: number; charging: boolean }>;
  };
  if (!nav.getBattery) return false;
  try {
    const battery = await nav.getBattery();
    return !battery.charging && battery.level < 0.2;
  } catch {
    return false;
  }
}

export function shouldDeferSync(state: SyncEngineState): boolean {
  if (!state.online) return true;
  if (state.batteryLow && state.connectionType === "slow-2g") return true;
  return false;
}

export function attachNetworkListeners(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}
