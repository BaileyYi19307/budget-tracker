import { Project } from "@/lib/types";
import { emptyPlan, ProjectPlan } from "@/contexts/planning-context";
import { sourceLaborMonth, sourceMonthTotal } from "@/lib/resolved-costs";

/** How a figure was built: plan only, actuals only, or a mix of both. */
export type CostSource = "plan" | "actual" | "mixed" | "empty";

export type Figure = {
  invoice: number;
  incremental: number;
  net: number;
  source: CostSource;
};

const ZERO: Figure = { invoice: 0, incremental: 0, net: 0, source: "empty" };

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function currentFiscalYear(today = new Date()) {
  return today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
}

/** Fiscal year start (April) for a calendar year + 0-based month index. */
export function fiscalYearOf(year: number, monthIndex: number) {
  return monthIndex >= 3 ? year : year - 1;
}

/** April of the fiscal-year start through March of the next calendar year. */
export function fiscalMonths(fyStartYear: number) {
  const months: { year: number; monthIndex: number; label: string }[] = [];
  for (let monthIndex = 3; monthIndex < 12; monthIndex++) {
    months.push({ year: fyStartYear, monthIndex, label: `${MONTH_NAMES[monthIndex]} ${fyStartYear}` });
  }
  for (let monthIndex = 0; monthIndex < 3; monthIndex++) {
    months.push({ year: fyStartYear + 1, monthIndex, label: `${MONTH_NAMES[monthIndex]} ${fyStartYear + 1}` });
  }
  return months;
}

export const FISCAL_QUARTERS = [
  { label: "Q1", range: "Apr–Jun" },
  { label: "Q2", range: "Jul–Sep" },
  { label: "Q3", range: "Oct–Dec" },
  { label: "Q4", range: "Jan–Mar" },
];

function figure(invoice: number, incremental: number, source: CostSource): Figure {
  return { invoice, incremental, net: invoice - incremental, source };
}

function mergeSource(a: CostSource, b: CostSource): CostSource {
  if (a === "empty") return b;
  if (b === "empty") return a;
  if (a === b) return a;
  return "mixed";
}

function add(a: Figure, b: Figure): Figure {
  return figure(a.invoice + b.invoice, a.incremental + b.incremental, mergeSource(a.source, b.source));
}

function sum(figures: Figure[]): Figure {
  return figures.reduce(add, ZERO);
}

function calendarQuarter(monthIndex: number, year: number) {
  const month = monthIndex + 1;
  if (month <= 3) return `Q1 ${year}`;
  if (month <= 6) return `Q2 ${year}`;
  if (month <= 9) return `Q3 ${year}`;
  return `Q4 ${year}`;
}

type PlacedMonth = {
  year: number;
  monthIndex: number;
  invoice: number;
  incremental: number;
  fromActual: boolean;
};

function projectMonths(plan: ProjectPlan, duration: number): PlacedMonth[] {
  const placed: PlacedMonth[] = [];
  for (let i = 0; i < duration; i++) {
    const monthNumber = i + 1;
    const monthIndex = (plan.startMonthIndex + i) % 12;
    const year = plan.startYear + Math.floor((plan.startMonthIndex + i) / 12);
    const useActual = plan.invoicingTime[calendarQuarter(monthIndex, year)] === true;
    const incremental =
      sourceMonthTotal(plan.equipmentItems, plan.equipmentActualItems, monthNumber, useActual) +
      sourceMonthTotal(plan.travelItems, plan.travelActualItems, monthNumber, useActual) +
      sourceMonthTotal(plan.shippingItems, plan.shippingActualItems, monthNumber, useActual);
    const labor = sourceLaborMonth(plan.researcherRows, i, useActual);
    placed.push({
      year,
      monthIndex,
      invoice: labor + incremental,
      incremental,
      fromActual: useActual,
    });
  }

  return placed;
}

export type ProjectReportRow = {
  id: number;
  name: string;
  department: string;
  fundingSource: string;
  status: string;
  months: Figure[];
  quarters: Figure[];
  firstHalf: Figure;
  secondHalf: Figure;
  fy: Figure;
};

export function buildInvoiceReport(
  projects: Project[],
  plans: Record<string, ProjectPlan>,
  fyStartYear: number
) {
  const months = fiscalMonths(fyStartYear);
  const rows: ProjectReportRow[] = projects.map((project) => {
    const plan = plans[String(project.id)] ?? emptyPlan();
    const duration = Math.min(12, Math.max(1, project.project_duration ?? 2));
    const placed = projectMonths(plan, duration);
    const monthFigures = months.map((slot) => {
      const match = placed.find((month) => month.year === slot.year && month.monthIndex === slot.monthIndex);
      if (!match) return ZERO;
      return figure(match.invoice, match.incremental, match.fromActual ? "actual" : "plan");
    });
    const quarters = [0, 1, 2, 3].map((q) => sum(monthFigures.slice(q * 3, q * 3 + 3)));
    const firstHalf = add(quarters[0], quarters[1]);
    const secondHalf = add(quarters[2], quarters[3]);
    return {
      id: project.id,
      name: project.name,
      department: project.department_name ?? "",
      fundingSource: project.end_customer || project.contracted_customer,
      status: project.project_status,
      months: monthFigures,
      quarters,
      firstHalf,
      secondHalf,
      fy: add(firstHalf, secondHalf),
    };
  });

  const totals = {
    months: months.map((_, index) => sum(rows.map((row) => row.months[index]))),
    quarters: [0, 1, 2, 3].map((q) => sum(rows.map((row) => row.quarters[q]))),
    firstHalf: sum(rows.map((row) => row.firstHalf)),
    secondHalf: sum(rows.map((row) => row.secondHalf)),
    fy: sum(rows.map((row) => row.fy)),
  };

  return { months, rows, totals };
}

/** Projects whose invoicing-time months fall outside the selected fiscal year. */
export function invoicingActualsOutsideFy(
  projects: Project[],
  plans: Record<string, ProjectPlan>,
  fyStartYear: number
) {
  const hints: { name: string; fiscalYears: number[]; labels: string[] }[] = [];
  for (const project of projects) {
    const plan = plans[String(project.id)] ?? emptyPlan();
    const duration = Math.min(12, Math.max(1, project.project_duration ?? 2));
    const byFy = new Map<number, string[]>();
    for (let i = 0; i < duration; i++) {
      const monthIndex = (plan.startMonthIndex + i) % 12;
      const year = plan.startYear + Math.floor((plan.startMonthIndex + i) / 12);
      if (plan.invoicingTime[calendarQuarter(monthIndex, year)] !== true) continue;
      const fy = fiscalYearOf(year, monthIndex);
      if (fy === fyStartYear) continue;
      const labels = byFy.get(fy) ?? [];
      labels.push(`${MONTH_NAMES[monthIndex]} ${year}`);
      byFy.set(fy, labels);
    }
    if (byFy.size === 0) continue;
    hints.push({
      name: project.name,
      fiscalYears: [...byFy.keys()].sort((a, b) => a - b),
      labels: [...byFy.values()].flat(),
    });
  }
  return hints;
}
