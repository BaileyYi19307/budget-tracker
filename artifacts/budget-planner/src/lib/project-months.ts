export function getProjectMonthCount(startDate: string, endDate: string): number {
  const [sy, sm] = startDate.split("-").map(Number);
  const [ey, em] = endDate.split("-").map(Number);
  return (ey - sy) * 12 + (em - sm) + 1;
}

export function buildMonthList(project: { start_date?: string | null; end_date?: string | null } | null): number[] {
  if (!project?.start_date || !project?.end_date) return [1, 2];
  const total = Math.max(1, getProjectMonthCount(project.start_date, project.end_date));
  const visible = Math.min(total, 12);
  return Array.from({ length: visible }, (_, i) => i + 1);
}
