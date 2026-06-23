export function buildMonthList(project: { project_duration?: number | null } | null): number[] {
  const duration = project?.project_duration ?? 2;
  const visible = Math.min(Math.max(1, duration), 12);
  return Array.from({ length: visible }, (_, i) => i + 1);
}
