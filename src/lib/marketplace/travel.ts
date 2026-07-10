export interface TravelInput {
  distanceMiles: number;
  costPerMile?: number;
  hourlyRate?: number;
  drivingMinutes?: number;
}

export interface TravelResult {
  distanceMiles: number;
  fuelCost: number;
  timeCost: number;
  totalTravelCost: number;
  costPerMile: number;
  drivingMinutes: number;
  isEstimate: boolean;
}

const DEFAULT_COST_PER_MILE = 0.67;
const DEFAULT_HOURLY_RATE = 25;
const AVG_SPEED_MPH = 45;

export function calculateTravelCost(input: TravelInput): TravelResult {
  const costPerMile = input.costPerMile ?? DEFAULT_COST_PER_MILE;
  const roundTrip = input.distanceMiles * 2;
  const fuelCost = Math.round(roundTrip * costPerMile * 100) / 100;

  const drivingMinutes =
    input.drivingMinutes ?? Math.round((roundTrip / AVG_SPEED_MPH) * 60);
  const hourlyRate = input.hourlyRate ?? DEFAULT_HOURLY_RATE;
  const timeCost = Math.round((drivingMinutes / 60) * hourlyRate * 100) / 100;

  return {
    distanceMiles: input.distanceMiles,
    fuelCost,
    timeCost,
    totalTravelCost: Math.round((fuelCost + timeCost) * 100) / 100,
    costPerMile,
    drivingMinutes,
    isEstimate: true,
  };
}

export function isWorthDriving(
  estimatedSavings: number,
  travelCost: number,
  minSavingsRatio = 0.3
): { worthIt: boolean; reason: string } {
  if (estimatedSavings <= 0) {
    return { worthIt: false, reason: "No estimated savings to offset travel" };
  }
  if (travelCost <= 0) {
    return { worthIt: true, reason: "No travel cost estimated" };
  }
  const netSavings = estimatedSavings - travelCost;
  if (netSavings <= 0) {
    return { worthIt: false, reason: `Travel cost ($${travelCost}) exceeds estimated savings` };
  }
  if (netSavings / estimatedSavings < minSavingsRatio) {
    return {
      worthIt: false,
      reason: `Net savings ($${Math.round(netSavings)}) may not justify the trip`,
    };
  }
  return {
    worthIt: true,
    reason: `Net savings of ~$${Math.round(netSavings)} after travel`,
  };
}
