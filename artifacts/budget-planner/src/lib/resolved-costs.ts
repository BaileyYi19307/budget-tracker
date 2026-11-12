type MonthlyItem = { monthlyAmounts: Record<number, number | ""> };

export function monthTotal(items: MonthlyItem[], month: number) {
  return items.reduce((sum, item) => sum + (Number(item.monthlyAmounts[month]) || 0), 0);
}

export function hasEnteredAmount(items: MonthlyItem[], month: number) {
  return items.some((item) => {
    const value = item.monthlyAmounts[month];
    return value !== undefined && value !== "";
  });
}

/** Actual amounts replace the plan for a month once any actual has been entered. */
export function resolvedMonthCost(plan: MonthlyItem[], actual: MonthlyItem[], month: number) {
  if (hasEnteredAmount(actual, month)) {
    return { amount: monthTotal(actual, month), fromActual: true };
  }
  return { amount: monthTotal(plan, month), fromActual: false };
}

export type ResearcherCostRow = {
  rate: number;
  monthHours: number[];
  actualHours: number[];
};

/** Plan or actual totals for one project month. Does not change either set of amounts. */
export function sourceMonthTotal(plan: MonthlyItem[], actual: MonthlyItem[], month: number, useActual: boolean) {
  return monthTotal(useActual ? actual : plan, month);
}

/** Plan or actual labour for one project month, using each researcher's own rate. */
export function sourceLaborMonth(rows: ResearcherCostRow[], monthIndex: number, useActual: boolean) {
  return rows.reduce((sum, row) => {
    const hours = useActual ? row.actualHours?.[monthIndex] || 0 : row.monthHours?.[monthIndex] || 0;
    return sum + hours * (Number(row.rate) || 0);
  }, 0);
}

/** Actual hours replace planned hours for a month once any researcher has actual hours. */
export function resolvedLaborMonth(rows: ResearcherCostRow[], monthIndex: number) {
  const fromActual = rows.some((row) => (row.actualHours[monthIndex] || 0) > 0);
  const amount = rows.reduce((sum, row) => {
    const hours = fromActual ? row.actualHours[monthIndex] || 0 : row.monthHours[monthIndex] || 0;
    return sum + hours * (Number(row.rate) || 0);
  }, 0);
  return { amount, fromActual };
}
