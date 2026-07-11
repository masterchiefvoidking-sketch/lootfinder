export type UrgencyState =
  | "NO_DEADLINE"
  | "UNKNOWN"
  | "PASSED"
  | "TODAY"
  | "SOON"
  | "LATER";

export interface UrgencyResult {
  score: number;
  state: UrgencyState;
  daysUntil: number | null;
  explanation: string;
}

export function calculateUrgency(deadline: Date | null, now = new Date()): UrgencyResult {
  if (!deadline) {
    return {
      score: 30,
      state: "NO_DEADLINE",
      daysUntil: null,
      explanation: "No deadline — lower urgency",
    };
  }

  const daysUntil = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (daysUntil < 0) {
    return {
      score: 0,
      state: "PASSED",
      daysUntil,
      explanation: "Deadline has passed",
    };
  }
  if (daysUntil === 0) {
    return {
      score: 100,
      state: "TODAY",
      daysUntil,
      explanation: "Deadline is today",
    };
  }
  if (daysUntil <= 3) {
    return {
      score: 95,
      state: "SOON",
      daysUntil,
      explanation: `Due in ${daysUntil} day(s)`,
    };
  }
  if (daysUntil <= 7) {
    return {
      score: 80,
      state: "SOON",
      daysUntil,
      explanation: `Due in ${daysUntil} days`,
    };
  }
  if (daysUntil <= 14) {
    return {
      score: 60,
      state: "SOON",
      daysUntil,
      explanation: `Due in ${daysUntil} days`,
    };
  }
  if (daysUntil <= 30) {
    return {
      score: 40,
      state: "LATER",
      daysUntil,
      explanation: `Due in ${daysUntil} days`,
    };
  }

  return {
    score: 20,
    state: "LATER",
    daysUntil,
    explanation: `Deadline in ${daysUntil} days`,
  };
}

export function isExpired(deadline: Date | null, now = new Date()): boolean {
  if (!deadline) return false;
  return deadline.getTime() < now.getTime();
}
