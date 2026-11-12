import { useEffect, useState, useMemo } from "react";
import { useParams } from "wouter";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectLayout } from "@/components/project-layout";
import { Project } from "@/lib/types";
import { buildMonthList } from "@/lib/project-months";
import { usePlanning } from "@/contexts/planning-context";

let nextId = 6000;

const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

export default function ShippingActualsPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const { shippingActualItems: items, setShippingActualItems: setItems, initializeForProject } = usePlanning();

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

  function updateDestination(id: number, value: string) {
    setItems(items.map((it) => (it.id === id ? { ...it, destination: value } : it)));
  }

  function updateMonthAmount(id: number, month: number, raw: string) {
    const value = raw === "" ? "" : Number(raw);
    setItems(items.map((it) =>
      it.id === id ? { ...it, monthlyAmounts: { ...it.monthlyAmounts, [month]: value } } : it
    ));
  }

  function addRow() {
    const id = nextId++;
    setItems([...items, { id, destination: "", monthlyAmounts: {} }]);
  }

  function removeRow(id: number) {
    setItems(items.filter((it) => it.id !== id));
  }

  const itemTotal = (item: { monthlyAmounts: Record<number, number | ""> }) =>
    months.reduce((s, m) => s + (Number(item.monthlyAmounts[m]) || 0), 0);

  const monthlyTotal = (m: number) =>
    items.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0);

  const grandTotal = months.reduce((s, m) => s + monthlyTotal(m), 0);

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Shipping Actuals</h2>
            <p className="text-sm text-slate-500 mt-1">
              Record actual shipping costs by destination and month as they are incurred.
            </p>
          </div>
          <Button onClick={addRow} variant="outline" size="sm" className="gap-2">
            <Plus className="w-4 h-4" />
            Add Destination
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-amber-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="text-sm border-collapse" style={{ minWidth: "100%" }}>
              <colgroup>
                <col style={{ minWidth: "200px" }} />
                {months.map((m) => <col key={m} style={{ width: "140px" }} />)}
                <col style={{ width: "110px" }} />
                <col style={{ width: "40px" }} />
              </colgroup>
              <thead>
                <tr className="bg-amber-50 border-b border-amber-200">
                  <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider sticky left-0 bg-amber-50 z-10 border-r border-amber-200">
                    Destination
                  </th>
                  {months.map((m) => (
                    <th key={m} className="px-2 py-3 text-center text-xs font-semibold text-amber-700 uppercase tracking-wider bg-amber-50">
                      Month {m}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Total</th>
                  <th className="px-2 py-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 && (
                  <tr>
                    <td colSpan={2 + months.length} className="px-6 py-10 text-center text-slate-400 text-sm">
                      No actuals entered yet. Click "Add Destination" to get started.
                    </td>
                  </tr>
                )}
                {items.map((item) => {
                  const total = itemTotal(item);
                  return (
                    <tr key={item.id} className="hover:bg-amber-50/30 group">
                      <td className="px-3 py-2 sticky left-0 bg-white group-hover:bg-amber-50/30 z-10 border-r border-slate-100">
                        <Input
                          value={item.destination}
                          onChange={(e) => updateDestination(item.id, e.target.value)}
                          placeholder="e.g. Test Site, Dallas TX"
                          className="h-8 border-slate-200 text-sm"
                        />
                      </td>
                      {months.map((m) => (
                        <td key={m} className="px-2 py-2 bg-amber-50/20">
                          <Input
                            type="number" min="0"
                            value={item.monthlyAmounts[m] === undefined || item.monthlyAmounts[m] === "" ? "" : item.monthlyAmounts[m]}
                            onChange={(e) => updateMonthAmount(item.id, m, e.target.value)}
                            className="h-8 min-w-[8rem] px-2 text-right font-mono tabular-nums border-slate-200 text-sm w-full focus:border-amber-400"
                            placeholder="—"
                          />
                        </td>
                      ))}
                      <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {total > 0 ? fmt(total) : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-1 py-2">
                        <button
                          onClick={() => removeRow(item.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 transition-all p-1 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-amber-300 bg-amber-50">
                  <td className="px-3 py-3 font-semibold text-slate-700 text-sm sticky left-0 bg-amber-50 z-10 border-r border-amber-200">
                    Monthly Total
                  </td>
                  {months.map((m) => {
                    const mt = monthlyTotal(m);
                    return (
                      <td key={m} className="px-2 py-3 text-center font-mono font-semibold text-slate-900 text-sm bg-amber-50">
                        {mt > 0 ? fmt(mt) : <span className="text-slate-300">—</span>}
                      </td>
                    );
                  })}
                  <td className="px-3 py-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                    {fmt(grandTotal)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </ProjectLayout>
  );
}
