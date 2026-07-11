/**
 * Server-only execution context for future background/system jobs.
 * Must never be constructible from user input or server actions.
 */
export type SystemExecutionContext = {
  kind: "system";
  jobName: string;
};

const SYSTEM_CONTEXT_KEY = Symbol("SystemExecutionContext");

export function createSystemExecutionContext(jobName: string): SystemExecutionContext & {
  [SYSTEM_CONTEXT_KEY]: true;
} {
  return { kind: "system", jobName, [SYSTEM_CONTEXT_KEY]: true };
}

export function isSystemExecutionContext(
  value: unknown,
): value is SystemExecutionContext {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as SystemExecutionContext).kind === "system" &&
    typeof (value as SystemExecutionContext).jobName === "string" &&
    SYSTEM_CONTEXT_KEY in value
  );
}
