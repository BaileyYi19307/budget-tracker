import { useEffect, useState, useMemo } from "react";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ProjectLayout } from "@/components/project-layout";
import { Project } from "@/lib/types";
import { usePlanning } from "@/contexts/planning-context";
import { buildMonthList } from "@/lib/project-months";
import { CheckCircle2, Clock, AlertCircle } from "lucide-react";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL_MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type InvoiceType = "quarterly" | "deliverable" | "end";

// Calendar month (1-12) → quarter label
function calMonthToQuarter(calMonth: number, year: number): string {
  if (calMonth <= 3) return `Q1 ${year}`;
  if (calMonth <= 6) return `Q2 ${year}`;
  if (calMonth <= 9) return `Q3 ${year}`;
  return `Q4 ${year}`;
}

const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

const fmtDec = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(val);

interface MonthRow {
  projectMonth: number;      // 1-based
  calMonth: number;          // 1-12
  calYear: number;
  quarter: string;
  equipment: number;
  travel: number;
  shipping: number;
  labor: number;
  plannedTotal: number;
}

interface QuarterRow {
  quarter: string;
  monthLabels: string[];
  plannedTotal: number;
  actualInvoice: number | "";
  isLocked: boolean;
}

export default function InvoicePlanningPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const { equipmentItems, travelItems, shippingItems, initializeForProject } = usePlanning();

  // Config state
  const [startMonthIndex, setStartMonthIndex] = useState(9); // 0-based; default October
  const [startYear, setStartYear] = useState(2025);
  const [invoiceType, setInvoiceType] = useState<InvoiceType>("quarterly");
  // Labor cost per project month (index 0 = month 1)
  const [laborPerMonth, setLaborPerMonth] = useState<(number | "")[]>([]);
  // Actual invoices per quarter (keyed by quarter label)
  const [quarterActuals, setQuarterActuals] = useState<Record<string, number | "">>({});

  useEffect(() => {
    if (project_id) initializeForProject(project_id);
  }, [project_id]);

  useEffect(() => {
    if (!project_id) return;
    fetch(`/api/projects/${project_id}`)
      .then((r) => r.json())
      .then(setProject)
      .catch(() => {});
  }, [project_id]);

  const months = useMemo(() => buildMonthList(project), [project]);
  const totalFunding = Number(project?.total_funding) || 0;

  // Keep laborPerMonth in sync with project duration
  useEffect(() => {
    setLaborPerMonth((prev) => {
      const next = Array(months.length).fill("") as (number | "")[];
      for (let i = 0; i < Math.min(prev.length, months.length); i++) next[i] = prev[i];
      return next;
    });
  }, [months.length]);

  // Build per-month rows
  const monthRows: MonthRow[] = useMemo(() => {
    return months.map((m, i) => {
      const calMonthIdx = (startMonthIndex + i) % 12; // 0-based
      const calMonth = calMonthIdx + 1;
      const yearsElapsed = Math.floor((startMonthIndex + i) / 12);
      const calYear = startYear + yearsElapsed;
      const quarter = calMonthToQuarter(calMonth, calYear);

      const equipment = equipmentItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0);
      const travel = travelItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0);
      const shipping = shippingItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0);
      const labor = Number(laborPerMonth[i]) || 0;
      const plannedTotal = equipment + travel + shipping + labor;

      return { projectMonth: m, calMonth, calYear, quarter, equipment, travel, shipping, labor, plannedTotal };
    });
  }, [months, startMonthIndex, startYear, equipmentItems, travelItems, shippingItems, laborPerMonth]);

  // Build quarter rows (in order of appearance)
  const quarterRows: QuarterRow[] = useMemo(() => {
    const seen = new Map<string, QuarterRow>();
    for (const mr of monthRows) {
      if (!seen.has(mr.quarter)) {
        seen.set(mr.quarter, {
          quarter: mr.quarter,
          monthLabels: [],
          plannedTotal: 0,
          actualInvoice: quarterActuals[mr.quarter] ?? "",
          isLocked: false,
        });
      }
      const qr = seen.get(mr.quarter)!;
      qr.monthLabels.push(`${MONTH_NAMES[mr.calMonth - 1]} ${mr.calYear}`);
      qr.plannedTotal += mr.plannedTotal;
      qr.actualInvoice = quarterActuals[mr.quarter] ?? "";
      qr.isLocked = typeof quarterActuals[mr.quarter] === "number";
    }
    return Array.from(seen.values());
  }, [monthRows, quarterActuals]);

  // Compute proposed invoices: after actuals, redistribute remaining evenly
  const proposedInvoices = useMemo(() => {
    const totalActual = quarterRows.reduce((s, qr) => s + (Number(qr.actualInvoice) || 0), 0);
    const remaining = totalFunding - totalActual;
    const unlockedRows = quarterRows.filter((qr) => !qr.isLocked);
    const perQuarter = unlockedRows.length > 0 ? remaining / unlockedRows.length : 0;
    return quarterRows.map((qr) => ({
      ...qr,
      proposed: qr.isLocked ? Number(qr.actualInvoice) : Math.max(0, perQuarter),
    }));
  }, [quarterRows, totalFunding]);

  const totalActual = quarterRows.reduce((s, qr) => s + (Number(qr.actualInvoice) || 0), 0);
  const totalProposed = proposedInvoices.reduce((s, qr) => s + qr.proposed, 0);
  const totalPlanned = monthRows.reduce((s, mr) => s + mr.plannedTotal, 0);

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Invoice Planning</h2>
          <p className="text-sm text-slate-500 mt-1">
            Prototype — plan and track invoicing against project budget.
          </p>
        </div>

        {/* Config */}
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold">Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-6 items-end">
              <div className="space-y-1.5">
                <Label>Invoice Type</Label>
                <Select value={invoiceType} onValueChange={(v) => setInvoiceType(v as InvoiceType)}>
                  <SelectTrigger className="w-52">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="quarterly">Quarterly (time-based)</SelectItem>
                    <SelectItem value="deliverable">Deliverable-based</SelectItem>
                    <SelectItem value="end">Total at end of project</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Project Start Month</Label>
                <Select
                  value={String(startMonthIndex)}
                  onValueChange={(v) => setStartMonthIndex(Number(v))}
                >
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FULL_MONTH_NAMES.map((name, i) => (
                      <SelectItem key={i} value={String(i)}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Start Year</Label>
                <Select value={String(startYear)} onValueChange={(v) => setStartYear(Number(v))}>
                  <SelectTrigger className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[2024, 2025, 2026, 2027, 2028].map((y) => (
                      <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-md text-sm">
                <span className="text-slate-500">Total Funding: </span>
                <span className="font-semibold font-mono">{fmt(totalFunding)}</span>
              </div>
              <div className="bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-md text-sm">
                <span className="text-slate-500">Duration: </span>
                <span className="font-semibold font-mono">{months.length} months</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {invoiceType !== "quarterly" && (
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-8 text-center text-slate-400 text-sm">
              {invoiceType === "end"
                ? `Single invoice of ${fmt(totalFunding)} at project completion.`
                : "Deliverable-based invoicing — enter milestone amounts manually."}
            </CardContent>
          </Card>
        )}

        {invoiceType === "quarterly" && (
          <>
            {/* Monthly planned breakdown */}
            <Card className="shadow-sm border-slate-200">
              <CardHeader className="pb-4 flex flex-row items-center justify-between">
                <CardTitle className="text-base font-semibold">Monthly Planned Costs</CardTitle>
                <span className="text-xs text-slate-400">Enter labor cost below; equipment/travel/shipping pull from planning tabs</span>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-y border-slate-200">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Month</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Calendar</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Quarter</th>
                        <th className="px-3 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Equipment</th>
                        <th className="px-3 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Travel</th>
                        <th className="px-3 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Shipping</th>
                        <th className="px-3 py-3 text-center text-xs font-semibold text-primary uppercase tracking-wider bg-primary/5">Labor ($)</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">Planned Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {monthRows.map((mr, i) => (
                        <tr key={mr.projectMonth} className="hover:bg-slate-50/50">
                          <td className="px-4 py-2 font-medium text-slate-700">Month {mr.projectMonth}</td>
                          <td className="px-3 py-2 text-slate-500">{MONTH_NAMES[mr.calMonth - 1]} {mr.calYear}</td>
                          <td className="px-3 py-2">
                            <span className="text-xs font-semibold text-violet-700 bg-violet-50 border border-violet-200 px-1.5 py-0.5 rounded">
                              {mr.quarter}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-slate-600">
                            {mr.equipment > 0 ? fmt(mr.equipment) : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-slate-600">
                            {mr.travel > 0 ? fmt(mr.travel) : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-slate-600">
                            {mr.shipping > 0 ? fmt(mr.shipping) : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="px-2 py-1.5 bg-primary/[0.02]">
                            <Input
                              type="number"
                              min="0"
                              value={laborPerMonth[i] === "" || laborPerMonth[i] === undefined ? "" : laborPerMonth[i]}
                              onChange={(e) => {
                                const next = [...laborPerMonth];
                                next[i] = e.target.value === "" ? "" : Number(e.target.value);
                                setLaborPerMonth(next);
                              }}
                              className="h-7 text-center font-mono border-slate-200 text-sm w-28 mx-auto focus:border-primary"
                              placeholder="0"
                            />
                          </td>
                          <td className="px-4 py-2 text-right font-mono font-semibold text-slate-900">
                            {mr.plannedTotal > 0 ? fmt(mr.plannedTotal) : <span className="text-slate-300">—</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-slate-300 bg-slate-50">
                        <td colSpan={7} className="px-4 py-3 font-semibold text-slate-700 text-sm">Total Planned Cost</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">{fmt(totalPlanned)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Quarterly Invoice Table */}
            <Card className="shadow-sm border-slate-200">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-semibold">Quarterly Invoice Schedule</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-y border-slate-200">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Quarter</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Months</th>
                        <th className="px-3 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Planned Cost</th>
                        <th className="px-3 py-3 text-right text-xs font-semibold text-primary uppercase tracking-wider bg-primary/5">Proposed Invoice</th>
                        <th className="px-3 py-3 text-center text-xs font-semibold text-amber-700 uppercase tracking-wider bg-amber-50">Actual Invoice</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {proposedInvoices.map((qr) => {
                        const hasActual = qr.isLocked;
                        const diff = hasActual
                          ? Number(qr.actualInvoice) - qr.plannedTotal
                          : qr.proposed - qr.plannedTotal;
                        return (
                          <tr key={qr.quarter} className={`hover:bg-slate-50/50 ${hasActual ? "bg-emerald-50/30" : ""}`}>
                            <td className="px-4 py-3 font-semibold text-violet-700">{qr.quarter}</td>
                            <td className="px-3 py-3 text-slate-500 text-xs">{qr.monthLabels.join(", ")}</td>
                            <td className="px-3 py-3 text-right font-mono text-slate-700">{fmt(qr.plannedTotal)}</td>
                            <td className="px-3 py-3 text-right font-mono font-semibold text-primary bg-primary/[0.02]">
                              {hasActual ? (
                                <span className="text-slate-400 line-through text-xs">{fmt(qr.proposed)}</span>
                              ) : (
                                fmt(qr.proposed)
                              )}
                            </td>
                            <td className="px-3 py-3 bg-amber-50/40">
                              <div className="flex justify-center">
                                <Input
                                  type="number"
                                  min="0"
                                  value={qr.actualInvoice === "" ? "" : qr.actualInvoice}
                                  onChange={(e) => {
                                    setQuarterActuals((prev) => ({
                                      ...prev,
                                      [qr.quarter]: e.target.value === "" ? "" : Number(e.target.value),
                                    }));
                                  }}
                                  className="h-8 text-center font-mono border-amber-200 text-sm w-36 focus:border-amber-400"
                                  placeholder="Enter actual"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {hasActual ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  <span className="text-xs font-medium text-emerald-700">Invoiced</span>
                                </div>
                              ) : (
                                <div className="flex items-center justify-center gap-1.5">
                                  <Clock className="w-4 h-4 text-slate-400" />
                                  <span className="text-xs text-slate-400">Pending</span>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-slate-300 bg-slate-50">
                        <td colSpan={2} className="px-4 py-3 font-semibold text-slate-700 text-sm">Totals</td>
                        <td className="px-3 py-3 text-right font-mono font-semibold text-slate-700">{fmt(totalPlanned)}</td>
                        <td className="px-3 py-3 text-right font-mono font-semibold text-primary">{fmt(totalProposed)}</td>
                        <td className="px-3 py-3 text-center font-mono font-semibold text-amber-700">
                          {totalActual > 0 ? fmt(totalActual) : "—"}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="shadow-sm border-slate-200">
                <CardContent className="p-5">
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Total Funding</p>
                  <p className="text-2xl font-bold font-mono text-slate-900">{fmt(totalFunding)}</p>
                </CardContent>
              </Card>
              <Card className="shadow-sm border-emerald-200 bg-emerald-50/30">
                <CardContent className="p-5">
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Invoiced to Date</p>
                  <p className="text-2xl font-bold font-mono text-emerald-700">{fmt(totalActual)}</p>
                </CardContent>
              </Card>
              <Card className={`shadow-sm ${totalFunding - totalActual < 0 ? "border-rose-200 bg-rose-50/30" : "border-slate-200"}`}>
                <CardContent className="p-5">
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Remaining to Invoice</p>
                  <p className={`text-2xl font-bold font-mono ${totalFunding - totalActual < 0 ? "text-rose-600" : "text-slate-900"}`}>
                    {fmt(totalFunding - totalActual)}
                  </p>
                  {proposedInvoices.filter((q) => !q.isLocked).length > 0 && (
                    <p className="text-xs text-slate-400 mt-1">
                      ÷ {proposedInvoices.filter((q) => !q.isLocked).length} remaining quarters ={" "}
                      {fmtDec((totalFunding - totalActual) / proposedInvoices.filter((q) => !q.isLocked).length)}/qtr
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {totalFunding > 0 && Math.abs(totalProposed - totalFunding) > 1 && (
              <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
                <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
                <p className="text-sm text-amber-800">
                  Proposed invoices total <strong>{fmt(totalProposed)}</strong> vs. total funding of <strong>{fmt(totalFunding)}</strong>.
                  {" "}Enter actuals as quarters close to keep projections aligned.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </ProjectLayout>
  );
}
