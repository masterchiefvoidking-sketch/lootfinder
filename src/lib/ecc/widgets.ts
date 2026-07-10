import type { WidgetConfig } from "./types";
import { DEFAULT_WIDGETS } from "./types";

export function mergeWidgetLayout(
  saved: WidgetConfig[] | null | undefined,
): WidgetConfig[] {
  if (!saved?.length) return DEFAULT_WIDGETS;
  const savedTypes = new Set(saved.map((w) => w.widgetType));
  const merged = [...saved];
  for (const def of DEFAULT_WIDGETS) {
    if (!savedTypes.has(def.widgetType)) merged.push({ ...def, isVisible: false });
  }
  return merged.sort((a, b) => a.sortOrder - b.sortOrder);
}

export function updateWidgetVisibility(
  widgets: WidgetConfig[],
  widgetType: WidgetConfig["widgetType"],
  isVisible: boolean,
): WidgetConfig[] {
  return widgets.map((w) => (w.widgetType === widgetType ? { ...w, isVisible } : w));
}

export function reorderWidgets(
  widgets: WidgetConfig[],
  fromIndex: number,
  toIndex: number,
): WidgetConfig[] {
  const result = [...widgets];
  const [moved] = result.splice(fromIndex, 1);
  if (!moved) return widgets;
  result.splice(toIndex, 0, moved);
  return result.map((w, i) => ({ ...w, sortOrder: i }));
}
