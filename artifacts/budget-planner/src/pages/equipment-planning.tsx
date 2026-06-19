import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectLayout } from "@/components/project-layout";
import { Project, EquipmentItem } from "@/lib/types";
import { usePlanning } from "@/contexts/planning-context";

let nextId = 1000;

const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

export default function EquipmentPlanningPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const { equipmentItems, setEquipmentItems, equipmentTotal, initializeForProject } = usePlanning();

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

  function updateItem<K extends keyof EquipmentItem>(id: number, key: K, value: EquipmentItem[K]) {
    setEquipmentItems(equipmentItems.map((it) => (it.id === id ? { ...it, [key]: value } : it)));
  }

  function addRow() {
    const id = nextId++;
    setEquipmentItems([
      ...equipmentItems,
      { id, description: "", qty: "", unitCost: "", orderMonth: "", notes: "" },
    ]);
  }

  function removeRow(id: number) {
    setEquipmentItems(equipmentItems.filter((it) => it.id !== id));
  }

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Equipment Planning</h2>
            <p className="text-sm text-slate-500 mt-1">
              Track equipment items, quantities, and costs. This total feeds into Labour Planning.
            </p>
          </div>
          <Button onClick={addRow} variant="outline" size="sm" className="gap-2" data-testid="button-add-equipment">
            <Plus className="w-4 h-4" />
            Add Item
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="table-equipment">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase tracking-wider">
                  <th className="px-4 py-3 text-left font-semibold">Item / Description</th>
                  <th className="px-4 py-3 text-center font-semibold w-24">Est. Qty</th>
                  <th className="px-4 py-3 text-center font-semibold w-32">Est. Unit ($)</th>
                  <th className="px-4 py-3 text-right font-semibold w-32">Est. Total</th>
                  <th className="px-4 py-3 text-center font-semibold w-28">Order Month</th>
                  <th className="px-4 py-3 text-left font-semibold">Notes</th>
                  <th className="px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {equipmentItems.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-slate-400 text-sm">
                      No equipment items yet. Click "Add Item" to get started.
                    </td>
                  </tr>
                )}
                {equipmentItems.map((item) => {
                  const rowTotal = (Number(item.qty) || 0) * (Number(item.unitCost) || 0);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 group" data-testid={`row-equipment-${item.id}`}>
                      <td className="px-3 py-2">
                        <Input
                          value={item.description}
                          onChange={(e) => updateItem(item.id, "description", e.target.value)}
                          placeholder="e.g. Data Acquisition System"
                          className="h-8 border-slate-200"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          min="0"
                          value={item.qty === "" ? "" : item.qty}
                          onChange={(e) =>
                            updateItem(item.id, "qty", e.target.value === "" ? "" : Number(e.target.value))
                          }
                          className="h-8 text-center font-mono border-slate-200"
                          placeholder="1"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          min="0"
                          value={item.unitCost === "" ? "" : item.unitCost}
                          onChange={(e) =>
                            updateItem(item.id, "unitCost", e.target.value === "" ? "" : Number(e.target.value))
                          }
                          className="h-8 text-center font-mono border-slate-200"
                          placeholder="0"
                        />
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-medium text-slate-900">
                        {rowTotal > 0 ? fmt(rowTotal) : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.orderMonth}
                          onChange={(e) => updateItem(item.id, "orderMonth", e.target.value)}
                          placeholder="Month 1"
                          className="h-8 text-center border-slate-200"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.notes}
                          onChange={(e) => updateItem(item.id, "notes", e.target.value)}
                          placeholder="Optional notes"
                          className="h-8 border-slate-200"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <button
                          onClick={() => removeRow(item.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 transition-all p-1 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td colSpan={3} className="px-4 py-3 font-semibold text-slate-700 text-sm">
                    Total Equipment
                  </td>
                  <td
                    className="px-4 py-3 text-right font-mono font-bold text-slate-900"
                    data-testid="text-equipment-total"
                  >
                    {fmt(equipmentTotal)}
                  </td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </ProjectLayout>
  );
}
