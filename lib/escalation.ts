export interface EscalationRuleSpec {
  position: number;
  delayMinutes: number;
  targetName: string;
}

export interface EscalationStep {
  level: number;
  attempt: number;
  cycle: number;
  rulePosition: number;
  targetName: string;
  notifyOffsetMinutes: number;
}

/**
 * Ordered notification plan for a policy. The first rule is always immediate;
 * each rule's delay is the timeout before the next rule starts.
 * Acknowledgement at minute N admits steps up to and including N.
 */
export function planEscalation(
  rules: EscalationRuleSpec[],
  repeatCount: number,
  options: { acknowledgedAfterMinutes?: number } = {},
): EscalationStep[] {
  const ordered = [...rules].sort((a, b) => a.position - b.position);
  const steps: EscalationStep[] = [];
  let offset = 0;
  let attempt = 0;

  for (let cycle = 0; cycle <= repeatCount; cycle += 1) {
    for (let index = 0; index < ordered.length; index += 1) {
      if (
        options.acknowledgedAfterMinutes !== undefined &&
        offset > options.acknowledgedAfterMinutes
      ) {
        return steps;
      }

      attempt += 1;
      steps.push({
        level: index + 1,
        attempt,
        cycle,
        rulePosition: ordered[index].position,
        targetName: ordered[index].targetName,
        notifyOffsetMinutes: offset,
      });
      offset += ordered[index].delayMinutes;
    }
  }

  return steps;
}

/** Next notification strictly after the given minute offset, or null when exhausted. */
export function nextEscalation(
  steps: EscalationStep[],
  atOffsetMinutes: number,
): EscalationStep | null {
  return steps.find((step) => step.notifyOffsetMinutes > atOffsetMinutes) ?? null;
}

export function totalAttempts(levelCount: number, repeatCount: number): number {
  return levelCount * (repeatCount + 1);
}

export function formatOffset(minutes: number): string {
  if (minutes === 0) return "Immediately";
  if (minutes < 60) return `+${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `+${hours}h${rest ? ` ${rest}m` : ""}`;
}
