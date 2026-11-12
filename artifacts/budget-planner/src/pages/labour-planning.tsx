import { useEffect, useState, useMemo } from "react";
import { useParams, useLocation } from "wouter";
import { SplitSquareHorizontal, CheckCircle2, AlertCircle, ArrowRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectLayout } from "@/components/project-layout";
import { Project } from "@/lib/types";
import { resizeResearchers, usePlanning } from "@/contexts/planning-context";
import { resolvedMonthCost } from "@/lib/resolved-costs";
import * as XLSX from "xlsx";


const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(val);

function HourGuide({
  remove,
  sharedRate,
  rows,
}: {
  remove: boolean;
  sharedRate: number;
  rows: { id: number; label: string; rate: number; hours: number }[];
}) {
  if (rows.length === 0) return null;
  if (sharedRate > 0) {
    const hours = rows[0]?.hours ?? 0;
    return (
      <p className="text-sm opacity-90">
        {remove
          ? `At ${fmt(sharedRate)}/hour, approximately ${hours} hours need to be removed.`
          : `At ${fmt(sharedRate)}/hour, this represents ~${hours} additional hours.`}
      </p>
    );
  }
  return (
    <div className="text-sm opacity-90 space-y-1">
      <p>
        {remove
          ? "Hours to remove if the cut comes from one researcher:"
          : "Additional hours at each researcher's rate:"}
      </p>
      <ul className="space-y-0.5">
        {rows.map((row) => (
          <li key={row.id}>
            {row.label} at {fmt(row.rate)}/hr: {row.hours} hours
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LabourPlanningPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [, setLocation] = useLocation();
  const [project, setProject] = useState<Project | null>(null);
  const [researcherCountDraft, setResearcherCountDraft] = useState<string | null>(null);
  const {
    equipmentItems, travelItems, shippingItems,
    equipmentActualItems, travelActualItems, shippingActualItems,
    researcherRows, setResearcherRows,
    initializeForProject,
  } = usePlanning();

  function handleDownload() {
    const months = Array.from({ length: projectDuration }, (_, i) => i + 1);

    // Helper: build a row with a label and per-month values
    const makeRow = (
      label: string,
      monthValues: Partial<Record<number, number | string>>
    ): Record<string, string | number> => {
      const row: Record<string, string | number> = { "Cost Item": label };
      months.forEach((m) => { row[`Month ${m}`] = monthValues[m] ?? ""; });
      return row;
    };

    const blank = (): Record<string, string | number> => ({ "Cost Item": "" });

    const rows: Record<string, string | number>[] = [];

    // ── Existing Labor ─────────────────────────────────────────────
    rows.push({ "Cost Item": "Existing Labor" });

    const laborMonthlyTotals = months.map((m) =>
      researcherRows.reduce((s, r) => s + (r.monthHours[m - 1] || 0) * (r.rate || 0), 0)
    );

    rows.push(makeRow("Researchers", Object.fromEntries(months.map((m, i) => [m, laborMonthlyTotals[i]]))));

    for (let i = 0; i < researcherRows.length; i++) {
      const person = researcherRows[i];
      const label = person.name.trim() || `Researcher ${person.id}`;
      rows.push(makeRow(
        `${label} @ ${person.rate || 0}/hr`,
        Object.fromEntries(months.map((m, idx) => [m, person.monthHours[idx] || ""]))
      ));
    }

    rows.push(blank());
    rows.push({ "Cost Item": "Existing Interns" });
    rows.push(blank());

    // ── Incremental Spend ──────────────────────────────────────────
    rows.push({ "Cost Item": "Incremental Spend" });

    // Travel
    const travelMonthlyTotals = months.map((m) =>
      travelItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0)
    );
    rows.push(makeRow("Travel Cost", Object.fromEntries(months.map((m, i) => [m, travelMonthlyTotals[i]]))));
    travelItems.forEach((it) => {
      rows.push(makeRow(it.destination, it.monthlyAmounts as Partial<Record<number, number | string>>));
    });
    rows.push(blank());

    // Shipping
    const shippingMonthlyTotals = months.map((m) =>
      shippingItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0)
    );
    rows.push(makeRow("Shipping Cost", Object.fromEntries(months.map((m, i) => [m, shippingMonthlyTotals[i]]))));
    shippingItems.forEach((it) => {
      rows.push(makeRow(it.destination, it.monthlyAmounts as Partial<Record<number, number | string>>));
    });
    rows.push(blank());

    // Equipment
    const equipmentMonthlyTotals = months.map((m) =>
      equipmentItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0)
    );
    rows.push(makeRow("Equipment & Supply Purchase Cost", Object.fromEntries(months.map((m, i) => [m, equipmentMonthlyTotals[i]]))));
    equipmentItems.forEach((it) => {
      rows.push(makeRow(it.description, it.monthlyAmounts as Partial<Record<number, number | string>>));
    });
    rows.push(blank());

    rows.push({ "Cost Item": "New Labor" });
    rows.push(blank());

    // ── Summary rows ───────────────────────────────────────────────
    const incrementalMonthlyTotals = months.map((_, i) =>
      travelMonthlyTotals[i] + shippingMonthlyTotals[i] + equipmentMonthlyTotals[i]
    );
    const netMonthlyTotals = months.map((_, i) =>
      laborMonthlyTotals[i] - incrementalMonthlyTotals[i]
    );

    rows.push(makeRow("Total Labor",       Object.fromEntries(months.map((m, i) => [m, laborMonthlyTotals[i]]))));
    rows.push(makeRow("Total Incremental", Object.fromEntries(months.map((m, i) => [m, incrementalMonthlyTotals[i]]))));
    rows.push(makeRow("Net Funding",       Object.fromEntries(months.map((m, i) => [m, netMonthlyTotals[i]]))));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Budget");
    XLSX.writeFile(workbook, `${project?.name ?? "budget"}.xlsx`);
  }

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

  const projectDuration = useMemo(() => {
    return Math.max(1, project?.project_duration ?? 2);
  }, [project]);
  const visibleMonths = Math.max(
    project ? projectDuration : 1,
    ...researcherRows.map((row) => Math.max(row.monthHours.length, row.actualHours.length, 0)),
  );

  const totalFunding = project?.total_funding ?? 0;
  const planMonths = useMemo(
    () => Array.from({ length: projectDuration }, (_, i) => i + 1),
    [projectDuration]
  );
  const equipmentSpend = planMonths.reduce(
    (sum, month) => sum + resolvedMonthCost(equipmentItems, equipmentActualItems, month).amount,
    0
  );
  const travelSpend = planMonths.reduce(
    (sum, month) => sum + resolvedMonthCost(travelItems, travelActualItems, month).amount,
    0
  );
  const shippingSpend = planMonths.reduce(
    (sum, month) => sum + resolvedMonthCost(shippingItems, shippingActualItems, month).amount,
    0
  );
  const incrementalSpend = equipmentSpend + travelSpend + shippingSpend;
  const laborBudgetAvailable = totalFunding - incrementalSpend;

  const totalLaborCost = researcherRows.reduce(
    (acc, row) => acc + row.monthHours.reduce((s, h) => s + h, 0) * (row.rate || 0),
    0
  );
  const variance = laborBudgetAvailable - totalLaborCost;
  const rateGuides = researcherRows
    .filter((row) => row.rate > 0)
    .map((row) => ({
      id: row.id,
      label: row.name.trim() || `Researcher ${row.id}`,
      rate: row.rate,
    }));
  const sharedRate = rateGuides.length > 0 && rateGuides.every((row) => row.rate === rateGuides[0].rate)
    ? rateGuides[0].rate
    : 0;

  function hoursAtEachRate(amount: number, roundUp: boolean) {
    return rateGuides.map((row) => ({
      ...row,
      hours: roundUp ? Math.ceil(amount / row.rate) : Math.floor(amount / row.rate),
    }));
  }

  function hourSpan(rows: typeof researcherRows) {
    const stored = rows.reduce((max, row) => Math.max(max, row.monthHours.length, row.actualHours.length), 0);
    if (project?.project_duration && project.project_duration > 0) return Math.max(project.project_duration, stored);
    return Math.max(stored, 1);
  }

  function commitResearcherCount(raw: string, allowShrink: boolean) {
    const parsed = parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    setResearcherRows((prev) => {
      if (!allowShrink && parsed < prev.length) return prev;
      return resizeResearchers(prev, parsed, hourSpan(prev));
    });
  }

  function handleSplitEvenly() {
    const priced = researcherRows.filter((row) => row.rate > 0);
    if (!project || !priced.length || !projectDuration || laborBudgetAvailable <= 0) return;
    const share = laborBudgetAvailable / priced.length;
    setResearcherRows((prev) =>
      prev.map((row) => {
        const monthHours = Array(hourSpan(prev)).fill(0);
        if (row.rate) {
          const hoursPerMonth = Math.ceil(share / row.rate / projectDuration);
          monthHours.fill(hoursPerMonth, 0, projectDuration);
        }
        return { ...row, monthHours };
      })
    );
  }

  function handleNameChange(rowId: number, name: string) {
    setResearcherRows((prev) => prev.map((row) => (row.id === rowId ? { ...row, name } : row)));
  }

  function handleRateChange(rowId: number, val: string) {
    const rate = val === "" ? 0 : Math.max(0, Number(val));
    setResearcherRows((prev) => prev.map((row) => (row.id === rowId ? { ...row, rate } : row)));
  }

  function handleCellChange(rowId: number, monthIndex: number, val: string) {
    const value = isNaN(parseFloat(val)) ? 0 : parseFloat(val);
    setResearcherRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const monthHours = row.monthHours.slice();
        while (monthHours.length <= monthIndex) monthHours.push(0);
        monthHours[monthIndex] = value;
        return { ...row, monthHours };
      })
    );
  }

  const hasIncrementalData = incrementalSpend > 0;

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Labour Planning</h2>
            <p className="text-sm text-slate-500 mt-1">
              Name each researcher, set their hourly rate, and allocate planned hours. Actual hours replace this plan in invoice planning once they are entered.
            </p>
          </div>
          <Button variant="outline" size="sm" className="gap-2 mt-1" onClick={handleDownload}>
            <Download className="w-4 h-4" />
            Download Excel
          </Button>
        </div>

        {!hasIncrementalData && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <div className="mt-0.5 text-amber-500">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-900">
                No incremental costs recorded yet.
              </p>
              <p className="text-sm text-amber-700 mt-0.5">
                Complete Equipment, Travel, and Shipping planning first so your labor budget reflects actual available funds.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="border-amber-300 text-amber-800 hover:bg-amber-100 gap-1.5 text-xs"
                  onClick={() => setLocation(`/projects/${project_id}/equipment-planning`)}
                >
                  Equipment Planning <ArrowRight className="w-3 h-3" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-amber-300 text-amber-800 hover:bg-amber-100 gap-1.5 text-xs"
                  onClick={() => setLocation(`/projects/${project_id}/travel-planning`)}
                >
                  Travel Planning <ArrowRight className="w-3 h-3" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-amber-300 text-amber-800 hover:bg-amber-100 gap-1.5 text-xs"
                  onClick={() => setLocation(`/projects/${project_id}/shipping-planning`)}
                >
                  Shipping Planning <ArrowRight className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold">Incremental Costs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm px-1">
                  <span className="text-slate-500">Equipment</span>
                  <span className="font-mono font-medium text-slate-900">{fmt(equipmentSpend)}</span>
                </div>
                <div className="flex justify-between items-center text-sm px-1">
                  <span className="text-slate-500">Travel</span>
                  <span className="font-mono font-medium text-slate-900">{fmt(travelSpend)}</span>
                </div>
                <div className="flex justify-between items-center text-sm px-1">
                  <span className="text-slate-500">Shipping</span>
                  <span className="font-mono font-medium text-slate-900">{fmt(shippingSpend)}</span>
                </div>
              </div>
              <Separator />
              <div className="flex justify-between items-center text-sm px-1">
                <span className="text-slate-600 font-medium">Total Incremental Spend</span>
                <span className="font-mono font-semibold">{fmt(incrementalSpend)}</span>
              </div>
              <div className="bg-primary/5 p-3 rounded-md border border-primary/20 flex justify-between items-center">
                <span className="text-sm font-semibold text-slate-700">Labor Budget Available</span>
                <span className="font-mono font-bold text-primary text-base">{fmt(laborBudgetAvailable)}</span>
              </div>
              <p className="text-xs text-slate-400 px-1">
                Total Funding ({fmt(totalFunding)}) − Incremental Spend. A month uses actual equipment, travel, or shipping once those actuals are entered.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold">Labor Parameters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="numResearchers">Number of Researchers</Label>
                <Input
                  id="numResearchers"
                  type="number"
                  min="1"
                  value={researcherCountDraft ?? String(researcherRows.length)}
                  onChange={(e) => {
                    setResearcherCountDraft(e.target.value);
                    commitResearcherCount(e.target.value, false);
                  }}
                  onBlur={() => {
                    const raw = researcherCountDraft ?? String(researcherRows.length);
                    const parsed = parseInt(raw, 10);
                    commitResearcherCount(String(Math.max(1, Number.isFinite(parsed) ? parsed : researcherRows.length)), true);
                    setResearcherCountDraft(null);
                  }}
                  className="h-9 min-w-[8rem] px-3 text-right font-mono tabular-nums"
                  data-testid="input-num-researchers"
                />
              </div>
              <p className="text-xs text-slate-500">
                Each researcher has their own rate in the table below. The same name and rate appear on Labour Actuals.
              </p>
              <div className="bg-slate-50 p-3 rounded-md border border-slate-100 flex justify-between text-sm">
                <span className="text-slate-600 font-medium">Project Duration</span>
                <span className="font-mono font-semibold">{projectDuration} months</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-sm border-slate-200 overflow-hidden">
          <CardHeader className="bg-white border-b border-slate-100 flex flex-row items-center justify-between py-4">
            <CardTitle className="text-base font-semibold">Labor Plan</CardTitle>
            <Button
              onClick={handleSplitEvenly}
              variant="secondary"
              size="sm"
              className="font-medium gap-2"
              data-testid="button-split-evenly"
            >
              <SplitSquareHorizontal className="w-4 h-4" />
              Split Evenly
            </Button>
          </CardHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[200px] font-semibold text-slate-700">Researcher</TableHead>
                  <TableHead className="w-[120px] font-semibold text-slate-700">Rate ($/hr)</TableHead>
                  {Array.from({ length: visibleMonths }).map((_, i) => (
                    <TableHead key={i} className="text-center font-semibold text-slate-700 min-w-[7.5rem]">
                      Month {i + 1}
                    </TableHead>
                  ))}
                  <TableHead className="text-right font-semibold text-slate-700">Total Hours</TableHead>
                  <TableHead className="text-right font-semibold text-slate-700">Labor Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {researcherRows.map((row) => {
                  const hoursForRow = Array.from({ length: visibleMonths }, (_, i) => row.monthHours[i] || 0);
                  const totalHours = hoursForRow.reduce((s, h) => s + h, 0);
                  const laborCost = totalHours * (row.rate || 0);
                  return (
                    <TableRow key={row.id} className="hover:bg-slate-50/50 group" data-testid={`row-researcher-${row.id}`}>
                      <TableCell className="p-2">
                        <Input
                          value={row.name}
                          onChange={(e) => handleNameChange(row.id, e.target.value)}
                          placeholder={`Researcher ${row.id}`}
                          className="h-8 min-w-[10rem] text-sm"
                          data-testid={`input-researcher-name-${row.id}`}
                        />
                      </TableCell>
                      <TableCell className="p-2">
                        <Input
                          type="number"
                          min="0"
                          value={row.rate || ""}
                          onChange={(e) => handleRateChange(row.id, e.target.value)}
                          className="h-8 min-w-[6.5rem] px-2 text-right font-mono tabular-nums"
                          data-testid={`input-researcher-rate-${row.id}`}
                        />
                      </TableCell>
                      {hoursForRow.map((hours, mi) => (
                        <TableCell key={mi} className="p-2">
                          <Input
                            type="number"
                            step="1"
                            min="0"
                            className="h-8 min-w-[7rem] px-2 text-right font-mono tabular-nums w-full"
                            value={hours === 0 ? "" : hours}
                            placeholder="0"
                            onChange={(e) => handleCellChange(row.id, mi, String(Math.ceil(Number(e.target.value))))}
                            data-testid={`input-hours-${row.id}-month-${mi + 1}`}
                          />
                        </TableCell>
                      ))}
                      <TableCell className="text-right font-mono font-medium">
                        {totalHours}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium group-hover:text-primary transition-colors">
                        {fmt(laborCost)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-8 justify-between items-center">
              <div className="flex-1 w-full space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Budget Summary</h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Total Labor Allocated</span>
                    <span className="font-mono font-semibold" data-testid="text-total-labor">{fmt(totalLaborCost)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Labor Budget Available</span>
                    <span className="font-mono">{fmt(laborBudgetAvailable)}</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-900">Variance</span>
                    <span
                      className={`font-mono font-bold text-lg ${variance >= 0 ? "text-emerald-600" : "text-rose-600"}`}
                      data-testid="text-variance"
                    >
                      {variance > 0 ? "+" : ""}
                      {fmt(variance)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="hidden md:block w-px self-stretch bg-slate-200" />

              <div className="flex-1 w-full flex items-center justify-center p-4 rounded-xl bg-slate-50">
                <div className="max-w-sm text-center" data-testid="text-variance-message">
                  {variance === 0 ? (
                    <div className="flex flex-col items-center gap-2 text-emerald-700">
                      <CheckCircle2 className="w-8 h-8" />
                      <p className="font-medium">Your labor plan exactly matches the available labor budget.</p>
                    </div>
                  ) : variance > 0 ? (
                    <div className="flex flex-col items-center gap-2 text-emerald-700">
                      <CheckCircle2 className="w-8 h-8" />
                      <p className="font-medium">You still have {fmt(variance)} available to allocate toward labor.</p>
                      <HourGuide remove={false} sharedRate={sharedRate} rows={hoursAtEachRate(variance, false)} />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-rose-700">
                      <AlertCircle className="w-8 h-8" />
                      <p className="font-medium">You are {fmt(Math.abs(variance))} over the available labor budget.</p>
                      <HourGuide remove sharedRate={sharedRate} rows={hoursAtEachRate(Math.abs(variance), true)} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </ProjectLayout>
  );
}
