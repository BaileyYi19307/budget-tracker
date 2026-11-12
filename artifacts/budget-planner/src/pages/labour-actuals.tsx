import { useEffect, useState, useMemo } from "react";
import { useParams } from "wouter";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectLayout } from "@/components/project-layout";
import { Project } from "@/lib/types";
import { buildMonthList } from "@/lib/project-months";
import { blankResearcher, usePlanning } from "@/contexts/planning-context";

const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

export default function LabourActualsPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const { researcherRows, setResearcherRows, initializeForProject } = usePlanning();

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
  const projectDuration = months.length;

  function addRow() {
    setResearcherRows((prev) => {
      const span = Math.max(
        projectDuration,
        ...prev.map((row) => Math.max(row.monthHours.length, row.actualHours.length)),
        1,
      );
      const id = Math.max(0, ...prev.map((row) => row.id)) + 1;
      return [...prev, blankResearcher(id, span)];
    });
  }

  function removeRow(id: number) {
    setResearcherRows((prev) => prev.filter((row) => row.id !== id));
  }

  function handleNameChange(id: number, name: string) {
    setResearcherRows((prev) => prev.map((row) => (row.id === id ? { ...row, name } : row)));
  }

  function handleRateChange(id: number, val: string) {
    const rate = val === "" ? 0 : Math.max(0, Number(val));
    setResearcherRows((prev) => prev.map((row) => (row.id === id ? { ...row, rate } : row)));
  }

  function handleCellChange(rowId: number, monthIndex: number, val: string) {
    const value = isNaN(parseFloat(val)) ? 0 : parseFloat(val);
    setResearcherRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const actualHours = row.actualHours.slice();
        while (actualHours.length <= monthIndex) actualHours.push(0);
        actualHours[monthIndex] = value;
        return { ...row, actualHours };
      })
    );
  }

  const rows = researcherRows;
  const monthlyTotals = months.map((_, mi) =>
    rows.reduce((sum, row) => sum + (row.actualHours[mi] || 0) * (row.rate || 0), 0)
  );
  const grandTotal = monthlyTotals.reduce((s, v) => s + v, 0);

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Labour Actuals</h2>
            <p className="text-sm text-slate-500 mt-1">
              These are the same researchers as Labour Planning. Name and rate are shared. Hours entered here replace the plan in invoice planning.
            </p>
          </div>
          <Button onClick={addRow} variant="outline" size="sm" className="gap-2 mt-1">
            <Plus className="w-4 h-4" />
            Add Researcher
          </Button>
        </div>

        <Card className="shadow-sm border-amber-200">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold">Parameters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="bg-amber-50 border border-amber-200 px-4 py-2.5 rounded-md text-sm">
                <span className="text-slate-500">Project Duration: </span>
                <span className="font-semibold font-mono">{projectDuration} months</span>
              </div>
              <div className="bg-amber-50 border border-amber-200 px-4 py-2.5 rounded-md text-sm">
                <span className="text-slate-500">Total Actual Labour: </span>
                <span className="font-semibold font-mono text-amber-700">{fmt(grandTotal)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-amber-200 overflow-hidden">
          <CardHeader className="bg-amber-50 border-b border-amber-200 py-4">
            <CardTitle className="text-base font-semibold">Actual Hours by Researcher</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-amber-50">
                <TableRow className="hover:bg-transparent border-b border-amber-200">
                  <TableHead className="w-[180px] font-semibold text-slate-700">Researcher</TableHead>
                  <TableHead className="w-[100px] text-right font-semibold text-slate-700">Rate</TableHead>
                  {months.map((_, i) => (
                    <TableHead key={i} className="text-center font-semibold text-amber-700 min-w-[7.5rem]">
                      Month {i + 1}
                    </TableHead>
                  ))}
                  <TableHead className="text-right font-semibold text-slate-700">Total Hours</TableHead>
                  <TableHead className="text-right font-semibold text-slate-700">Labour Cost</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5 + months.length} className="px-6 py-10 text-center text-slate-400 text-sm">
                      No researchers added yet. Click "Add Researcher" to get started.
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((row) => {
                  const hoursForRow = Array.from({ length: projectDuration }, (_, i) => row.actualHours[i] || 0);
                  const totalHours = hoursForRow.reduce((s, h) => s + h, 0);
                  const laborCost = totalHours * (row.rate || 0);
                  return (
                    <TableRow key={row.id} className="hover:bg-amber-50/30 group">
                      <TableCell className="p-2">
                        <Input
                          value={row.name}
                          onChange={(e) => handleNameChange(row.id, e.target.value)}
                          placeholder="Researcher name"
                          className="h-8 border-slate-200 text-sm"
                        />
                      </TableCell>
                      <TableCell className="p-2">
                        <Input
                          type="number"
                          min="0"
                          value={row.rate || ""}
                          onChange={(e) => handleRateChange(row.id, e.target.value)}
                          className="h-8 min-w-[6.5rem] px-2 text-right font-mono tabular-nums"
                        />
                      </TableCell>
                      {hoursForRow.map((hours, mi) => (
                        <TableCell key={mi} className="p-2">
                          <Input
                            type="number"
                            step="1"
                            min="0"
                            className="h-8 min-w-[7rem] px-2 text-right font-mono tabular-nums w-full focus:border-amber-400"
                            value={hours === 0 ? "" : hours}
                            placeholder="0"
                            onChange={(e) => handleCellChange(row.id, mi, String(Math.ceil(Number(e.target.value))))}
                          />
                        </TableCell>
                      ))}
                      <TableCell className="text-right font-mono font-medium">{totalHours}</TableCell>
                      <TableCell className="text-right font-mono font-medium text-amber-700">{fmt(laborCost)}</TableCell>
                      <TableCell className="p-1">
                        <button
                          onClick={() => removeRow(row.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 transition-all p-1 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          {rows.length > 0 && (
            <div className="border-t-2 border-amber-300 bg-amber-50 px-4 py-3 flex justify-between items-center text-sm">
              <span className="font-semibold text-slate-700">Monthly Totals</span>
              <div className="flex gap-6 font-mono">
                {monthlyTotals.map((t, i) => (
                  <span key={i} className="text-amber-700 font-semibold">
                    M{i + 1}: {t > 0 ? fmt(t) : "—"}
                  </span>
                ))}
              </div>
              <span className="font-bold text-slate-900">{fmt(grandTotal)}</span>
            </div>
          )}
        </Card>
      </div>
    </ProjectLayout>
  );
}
