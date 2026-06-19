import { useEffect, useState, useMemo } from "react";
import { useParams } from "wouter";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectLayout } from "@/components/project-layout";
import { Project, ShippingItem } from "@/lib/types";
import { usePlanning } from "@/contexts/planning-context";
import { buildMonthList } from "@/lib/project-months";

let nextId = 3000;

const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

export default function ShippingPlanningPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const { shippingItems, setShippingItems, shippingTotal, initializeForProject } = usePlanning();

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

  function updateItem<K extends keyof ShippingItem>(id: number, key: K, value: ShippingItem[K]) {
    setShippingItems(shippingItems.map((it) => (it.id === id ? { ...it, [key]: value } : it)));
  }

  function updateMonthAmount(id: number, month: number, raw: string) {
    const value = raw === "" ? "" : Number(raw);
    setShippingItems(
      shippingItems.map((it) =>
        it.id === id ? { ...it, monthlyAmounts: { ...it.monthlyAmounts, [month]: value } } : it
      )
    );
  }

  function addRow() {
    const id = nextId++;
    setShippingItems([
      ...shippingItems,
      { id, description: "", qty: "", unitCost: "", monthlyAmounts: {}, vendor: "", notes: "" },
    ]);
  }

  function removeRow(id: number) {
    setShippingItems(shippingItems.filter((it) => it.id !== id));
  }

  const itemTotal = (item: ShippingItem) =>
    months.reduce((s, m) => s + (Number(item.monthlyAmounts[m]) || 0), 0);

  const monthlyTotal = (m: number) =>
    shippingItems.reduce((s, it) => s + (Number(it.monthlyAmounts[m]) || 0), 0);

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Shipping Planning</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter shipping costs by month. These totals feed directly into Labour Planning.
            </p>
          </div>
          <Button onClick={addRow} variant="outline" size="sm" className="gap-2" data-testid="button-add-shipping">
            <Plus className="w-4 h-4" />
            Add Item
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="text-sm border-collapse" style={{ minWidth: "100%" }}>
              <colgroup>
                <col style={{ minWidth: "180px" }} />
                <col style={{ width: "80px" }} />
                <col style={{ width: "100px" }} />
                <col style={{ minWidth: "130px" }} />
                {months.map((m) => <col key={m} style={{ width: "96px" }} />)}
                <col style={{ width: "110px" }} />
                <col style={{ minWidth: "140px" }} />
                <col style={{ width: "40px" }} />
              </colgroup>
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider sticky left-0 bg-slate-50 z-10 border-r border-slate-200">
                    Item / Description
                  </th>
                  <th className="px-2 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Qty
                  </th>
                  <th className="px-2 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Unit ($)
                  </th>
                  <th className="px-2 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Vendor
                  </th>
                  {months.map((m) => (
                    <th
                      key={m}
                      className="px-2 py-3 text-center text-xs font-semibold text-primary uppercase tracking-wider bg-primary/5"
                    >
                      Month {m}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-2 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Notes
                  </th>
                  <th className="px-2 py-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shippingItems.length === 0 && (
                  <tr>
                    <td
                      colSpan={6 + months.length}
                      className="px-6 py-10 text-center text-slate-400 text-sm"
                    >
                      No shipping items yet. Click "Add Item" to get started.
                    </td>
                  </tr>
                )}
                {shippingItems.map((item) => {
                  const total = itemTotal(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 group" data-testid={`row-shipping-${item.id}`}>
                      <td className="px-3 py-2 sticky left-0 bg-white group-hover:bg-slate-50/50 z-10 border-r border-slate-100">
                        <Input
                          value={item.description}
                          onChange={(e) => updateItem(item.id, "description", e.target.value)}
                          placeholder="e.g. Sample containers"
                          className="h-8 border-slate-200 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          type="number"
                          min="0"
                          value={item.qty === "" ? "" : item.qty}
                          onChange={(e) =>
                            updateItem(item.id, "qty", e.target.value === "" ? "" : Number(e.target.value))
                          }
                          className="h-8 text-center font-mono border-slate-200 text-sm w-full"
                          placeholder="1"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          type="number"
                          min="0"
                          value={item.unitCost === "" ? "" : item.unitCost}
                          onChange={(e) =>
                            updateItem(item.id, "unitCost", e.target.value === "" ? "" : Number(e.target.value))
                          }
                          className="h-8 text-center font-mono border-slate-200 text-sm w-full"
                          placeholder="0"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={item.vendor}
                          onChange={(e) => updateItem(item.id, "vendor", e.target.value)}
                          placeholder="Vendor"
                          className="h-8 border-slate-200 text-sm"
                        />
                      </td>
                      {months.map((m) => (
                        <td key={m} className="px-1.5 py-2 bg-primary/[0.02]">
                          <Input
                            type="number"
                            min="0"
                            value={item.monthlyAmounts[m] === undefined || item.monthlyAmounts[m] === "" ? "" : item.monthlyAmounts[m]}
                            onChange={(e) => updateMonthAmount(item.id, m, e.target.value)}
                            className="h-8 text-center font-mono border-slate-200 text-sm w-full focus:border-primary"
                            placeholder="—"
                          />
                        </td>
                      ))}
                      <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {total > 0 ? fmt(total) : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={item.notes}
                          onChange={(e) => updateItem(item.id, "notes", e.target.value)}
                          placeholder="Notes"
                          className="h-8 border-slate-200 text-sm"
                        />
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
                <tr className="border-t-2 border-slate-300 bg-slate-50">
                  <td className="px-3 py-3 font-semibold text-slate-700 text-sm sticky left-0 bg-slate-50 z-10 border-r border-slate-200">
                    Monthly Total
                  </td>
                  <td colSpan={3} />
                  {months.map((m) => {
                    const mt = monthlyTotal(m);
                    return (
                      <td key={m} className="px-2 py-3 text-center font-mono font-semibold text-slate-900 text-sm bg-primary/[0.04]">
                        {mt > 0 ? fmt(mt) : <span className="text-slate-300">—</span>}
                      </td>
                    );
                  })}
                  <td className="px-3 py-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap" data-testid="text-shipping-total">
                    {fmt(shippingTotal)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </ProjectLayout>
  );
}
