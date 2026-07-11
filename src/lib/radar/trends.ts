import type { TrendObservation, TrendDirection, TrendObservationType } from "./types";

export interface DataPoint {
  date: Date;
  value: number;
}

export function calculateTrend(
  points: DataPoint[],
  metric: string,
  category: string,
): TrendObservation | null {
  if (points.length < 2) return null;

  const sorted = [...points].sort((a, b) => a.date.getTime() - b.date.getTime());
  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;
  const changePercent = first.value > 0 ? ((last.value - first.value) / first.value) * 100 : 0;

  let direction: TrendDirection = "STABLE";
  if (changePercent > 10) direction = "INCREASING";
  else if (changePercent < -10) direction = "DECREASING";

  const titles: Record<string, string> = {
    funding: direction === "INCREASING" ? "Funding increasing" : direction === "DECREASING" ? "Funding decreasing" : "Funding stable",
    frequency: "Program frequency changing",
    price: direction === "DECREASING" ? "Marketplace prices trending down" : "Marketplace prices trending up",
    reliability: "Source reliability changing",
  };

  return {
    category,
    metric,
    direction,
    observationType: "HISTORICAL" as TrendObservationType,
    title: titles[metric] ?? `${metric} trend`,
    description: `Observed ${changePercent >= 0 ? "+" : ""}${changePercent.toFixed(1)}% over ${sorted.length} data points (historical observation)`,
    value: last.value,
    changePercent: Math.round(changePercent * 10) / 10,
  };
}

export function detectSeasonalPattern(
  points: DataPoint[],
  category: string,
): TrendObservation | null {
  if (points.length < 12) return null;

  const monthlyAvg = new Map<number, number[]>();
  for (const p of points) {
    const month = p.date.getMonth();
    const list = monthlyAvg.get(month) ?? [];
    list.push(p.value);
    monthlyAvg.set(month, list);
  }

  let peakMonth = 0;
  let peakAvg = 0;
  for (const [month, values] of monthlyAvg) {
    const avg = values.reduce((s, v) => s + v, 0) / values.length;
    if (avg > peakAvg) {
      peakAvg = avg;
      peakMonth = month;
    }
  }

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return {
    category,
    metric: "seasonal",
    direction: "SEASONAL",
    observationType: "HISTORICAL",
    title: `Seasonal pattern detected in ${category}`,
    description: `Peak activity historically in ${monthNames[peakMonth]} (historical observation, not a forecast)`,
    value: peakAvg,
    changePercent: 0,
  };
}

export function forecastTrend(
  historical: TrendObservation,
): TrendObservation {
  return {
    ...historical,
    observationType: "FORECAST",
    title: `[Forecast] ${historical.title}`,
    description: `Based on historical trend (${historical.changePercent}% change). This is a projection, not confirmed data.`,
  };
}
