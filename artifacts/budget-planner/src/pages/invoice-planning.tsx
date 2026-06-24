import { useEffect, useState, useMemo } from "react";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProjectLayout } from "@/components/project-layout";
import { Project } from "@/lib/types";
import { usePlanning } from "@/contexts/planning-context";
import { buildMonthList } from "@/lib/project-months";
import { CheckCircle2, Clock, AlertCircle } from "lucide-react";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL_MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type InvoiceType = "quarterly" | "deliverable" | "end";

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
  projectMonth: number;
  calMonth: number;
  calYear: number;
  quarter: string;
  equipment: number;
  travel: number;
  shipping: number;
  labor: number;
  plannedTotal: number;
}

export default function InvoicePlanningPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const { equipmentItems, travelItems, shippingItems, initializeForProject } = usePlanning();

  const [startMonthIndex, setStartMonthIndex] = useState(9);
  const [startYear, setStartYear] = useState(2025);
  const [invoiceType, setInvoiceType] = useState<InvoiceType>("quarterly");
  const [laborPerMonth, setLaborPerMonth] = useState<(number | "")[]>([]);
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

  useEffect(() => {
    setLaborPerMonth((prev) => {
      const next = Array(months.length).fill("") as (number | "")[];
      for (let i = 0; i < Math.min(prev.length, months.length); i++) next[i] = prev[i];
      return next;
    });
  }, [months.length]);

  const monthRows: MonthRow[] = useMemo(() => {
    return months.map((m, i) => {
      const calMonthIdx = (startMonthIndex + i) % 12;
      const calMonth = calMonthIdx + 1;
      const yearsElapsed = Math.floor((startMonthIndex + i) / 12);
      const calYear = startYear + yearsElapsed;
      const quarter = calMonthToQuarter(calMonth, calYear);
      const equipment = equipmentItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0);
      const travel = travelItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0);
      const shipping = shippingItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0);
      const labor = Number(laborPerMonth[i]) || 0;
      return { projectMonth: m, calMonth, calYear, quarter, equipment, travel, shipping, labor, plannedTotal: equipment + travel + shipping + labor };
    });
  }, [months, startMonthIndex, startYear, equipmentItems, travelItems, shippingItems, laborPerMonth]);

  // Group months by quarter (preserving order)
  const quarterGroups = useMemo(() => {
    const map = new Map<string, MonthRow[]>();
    for (const mr of monthRows) {
      if (!map.has(mr.quarter)) map.set(mr.quarter, []);
      map.get(mr.quarter)!.push(mr);
    }
    return Array.from(map.entries()).map(([quarter, rows]) => ({
      quarter,
      rows,
      plannedTotal: rows.reduce((s, r) => s + r.plannedTotal, 0),
      isLocked: typeof quarterActuals[quarter] === "number",
      actualInvoice: quarterActuals[quarter] ?? ("" as number | ""),
    }));
  }, [monthRows, quarterActuals]);

  // Proposed invoice per quarter:
  // - Before any actuals: proposed = planned cost for that quarter
  // - After some actuals: remaining funding / remaining quarters (evenly)
  const proposedInvoices = useMemo(() => {
    const lockedTotal = quarterGroups.reduce(
      (s, qg) => s + (qg.isLocked ? Number(qg.actualInvoice) : 0),
      0
    );
    const remaining = totalFunding - lockedTotal;
    const unlockedCount = quarterGroups.filter((qg) => !qg.isLocked).length;
    const evenSplit = unlockedCount > 0 ? remaining / unlockedCount : 0;

    const anyLocked = quarterGroups.some((qg) => qg.isLocked);

    return quarterGroups.map((qg) => ({
      ...qg,
      proposed: qg.isLocked
        ? Number(qg.actualInvoice)
        : anyLocked
        ? Math.max(0, evenSplit)
        : qg.plannedTotal,
    }));
  }, [quarterGroups, totalFunding]);

  const totalActual = quarterGroups.reduce((s, qg) => s + (qg.isLocked ? Number(qg.actualInvoice) : 0), 0);
  const totalPlanned = monthRows.reduce((s, mr) => s + mr.plannedTotal, 0);
  const totalProposed = proposedInvoices.reduce((s, qg) => s + qg.proposed, 0);
  const remaining = totalFunding - totalActual;
  const unlockedCount = proposedInvoices.filter((q) => !q.isLocked).length;

  function updateLabor(monthIndex: number, raw: string) {
    const next = [...laborPerMonth];
    next[monthIndex] = raw === "" ? "" : Number(raw);
    setLaborPerMonth(next);
  }

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Invoice Planning</h2>
          <p className="text-sm text-slate-500 mt-1">Prototype — plan and track invoicing against project budget.</p>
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
                  <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="quarterly">Quarterly (time-based)</SelectItem>
                    <SelectItem value="deliverable">Deliverable-based</SelectItem>
                    <SelectItem value="end">Total at end of project</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Project Start Month</Label>
                <Select value={String(startMonthIndex)} onValueChange={(v) => setStartMonthIndex(Number(v))}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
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
                  <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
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
            {/* One card per quarter */}
            {proposedInvoices.map((qg) => (
              <Card
                key={qg.quarter}
                className={`shadow-sm ${qg.isLocked ? "border-emerald-200" : "border-violet-200"}`}
              >
                {/* Quarter header */}
                <CardHeader className={`py-3 px-5 rounded-t-xl flex flex-row items-center justify-between ${qg.isLocked ? "bg-emerald-50" : "bg-violet-50"}`}>
                  <CardTitle className={`text-base font-bold tracking-wide ${qg.isLocked ? "text-emerald-800" : "text-violet-800"}`}>
                    {qg.quarter}
                  </CardTitle>
                  {qg.isLocked ? (
                    <div className="flex items-center gap-1.5 text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span className="text-xs font-semibold">Invoiced</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Clock className="w-4 h-4" />
                      <span className="text-xs">Pending</span>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="p-0">
                  {/* Month breakdown */}
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60">
                        <th className="px-5 py-2 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Month</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Calendar</th>
                        <th className="px-3 py-2 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">Equipment</th>
                        <th className="px-3 py-2 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">Travel</th>
                        <th className="px-3 py-2 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">Shipping</th>
                        <th className="px-3 py-2 text-center text-xs font-semibold text-primary uppercase tracking-wider">Labor ($)</th>
                        <th className="px-5 py-2 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">Planned</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {qg.rows.map((mr, ri) => {
                        const globalIndex = monthRows.findIndex((r) => r.projectMonth === mr.projectMonth);
                        return (
                          <tr key={mr.projectMonth} className="hover:bg-slate-50/40">
                            <td className="px-5 py-2 font-medium text-slate-700">Month {mr.projectMonth}</td>
                            <td className="px-3 py-2 text-slate-500">{MONTH_NAMES[mr.calMonth - 1]} {mr.calYear}</td>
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
                                value={laborPerMonth[globalIndex] === "" || laborPerMonth[globalIndex] === undefined ? "" : laborPerMonth[globalIndex]}
                                onChange={(e) => updateLabor(globalIndex, e.target.value)}
                                className="h-7 text-center font-mono border-slate-200 text-sm w-28 mx-auto focus:border-primary"
                                placeholder="0"
                              />
                            </td>
                            <td className="px-5 py-2 text-right font-mono font-semibold text-slate-900">
                              {mr.plannedTotal > 0 ? fmt(mr.plannedTotal) : <span className="text-slate-300">—</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Quarter summary bar */}
                  <div className={`flex items-center gap-6 px-5 py-4 border-t border-slate-200 ${qg.isLocked ? "bg-emerald-50/40" : "bg-slate-50/60"}`}>
                    {/* Quarter planned total */}
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-slate-500 font-medium">Quarter Planned:</span>
                      <span className="font-mono font-semibold text-slate-800">{fmt(qg.plannedTotal)}</span>
                    </div>

                    <div className="w-px h-5 bg-slate-200" />

                    {/* Proposed invoice */}
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-slate-500 font-medium">Proposed Invoice:</span>
                      <span className={`font-mono font-bold text-base ${qg.isLocked ? "text-slate-400 line-through" : "text-primary"}`}>
                        {fmt(qg.proposed)}
                      </span>
                      {!qg.isLocked && quarterGroups.some((g) => g.isLocked) && (
                        <span className="text-xs text-slate-400 ml-1">(redistributed)</span>
                      )}
                    </div>

                    <div className="flex-1" />

                    {/* Actual invoice */}
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-amber-700">Actual Invoice:</span>
                      <Input
                        type="number"
                        min="0"
                        value={qg.actualInvoice === "" ? "" : qg.actualInvoice}
                        onChange={(e) =>
                          setQuarterActuals((prev) => ({
                            ...prev,
                            [qg.quarter]: e.target.value === "" ? "" : Number(e.target.value),
                          }))
                        }
                        className="h-8 text-center font-mono border-amber-200 text-sm w-40 focus:border-amber-400"
                        placeholder="Enter actual"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="shadow-sm border-slate-200">
                <CardContent className="p-5">
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Total Funding</p>
                  <p className="text-2xl font-bold font-mono text-slate-900">{fmt(totalFunding)}</p>
                  <p className="text-xs text-slate-400 mt-1">Total planned: {fmt(totalPlanned)}</p>
                </CardContent>
              </Card>
              <Card className="shadow-sm border-emerald-200 bg-emerald-50/30">
                <CardContent className="p-5">
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Invoiced to Date</p>
                  <p className="text-2xl font-bold font-mono text-emerald-700">{fmt(totalActual)}</p>
                </CardContent>
              </Card>
              <Card className={`shadow-sm ${remaining < 0 ? "border-rose-200 bg-rose-50/30" : "border-slate-200"}`}>
                <CardContent className="p-5">
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Remaining to Invoice</p>
                  <p className={`text-2xl font-bold font-mono ${remaining < 0 ? "text-rose-600" : "text-slate-900"}`}>
                    {fmt(remaining)}
                  </p>
                  {unlockedCount > 0 && (
                    <p className="text-xs text-slate-400 mt-1">
                      ÷ {unlockedCount} quarter{unlockedCount !== 1 ? "s" : ""} = {fmtDec(remaining / unlockedCount)}/qtr
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {totalFunding > 0 && Math.abs(totalProposed - totalFunding) > 1 && !proposedInvoices.some((q) => q.isLocked) && (
              <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
                <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
                <p className="text-sm text-amber-800">
                  Proposed invoices total <strong>{fmt(totalProposed)}</strong> vs. total funding of{" "}
                  <strong>{fmt(totalFunding)}</strong>. Update planned costs in the Plan tabs to align.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </ProjectLayout>
  );
}
