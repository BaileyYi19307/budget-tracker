import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectLayout } from "@/components/project-layout";
import { Project } from "@/lib/types";

type EquipmentItem = {
  id: number;
  description: string;
  qty: number | "";
  unitCost: number | "";
  orderMonth: string;
  notes: string;
};

let nextId = 4;

const defaultItems: EquipmentItem[] = [
  { id: 1, description: "DAS", qty: 1, unitCost: 30000, orderMonth: "Month 1", notes: "" },
  { id: 2, description: "", qty: "", unitCost: "", orderMonth: "", notes: "" },
  { id: 3, description: "", qty: "", unitCost: "", orderMonth: "", notes: "" },
];

const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

export default function EquipmentPlanningPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [items, setItems] = useState<EquipmentItem[]>(defaultItems);

  useEffect(() => {
    if (!project_id) return;
    fetch(`/api/projects/${project_id}`)
      .then((r) => r.json())
      .then(setProject)
      .catch(() => {});
  }, [project_id]);

  function updateItem<K extends keyof EquipmentItem>(id: number, key: K, value: EquipmentItem[K]) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [key]: value } : it)));
  }

  function addRow() {
    setItems((prev) => [
      ...prev,
      { id: nextId++, description: "", qty: "", unitCost: "", orderMonth: "", notes: "" },
    ]);
  }

  function removeRow(id: number) {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  const total = items.reduce((sum, it) => {
    const qty = Number(it.qty) || 0;
    const unit = Number(it.unitCost) || 0;
    return sum + qty * unit;
  }, 0);

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Equipment Planning</h2>
            <p className="text-sm text-slate-500 mt-1">Track equipment items, quantities, costs, and order timelines.</p>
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
                {items.map((item) => {
                  const rowTotal = (Number(item.qty) || 0) * (Number(item.unitCost) || 0);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 group" data-testid={`row-equipment-${item.id}`}>
                      <td className="px-3 py-2">
                        <Input
                          value={item.description}
                          onChange={(e) => updateItem(item.id, "description", e.target.value)}
                          placeholder="e.g. Data Acquisition System"
                          className="h-8 border-slate-200"
                          data-testid={`input-equipment-desc-${item.id}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          min="0"
                          value={item.qty === "" ? "" : item.qty}
                          onChange={(e) => updateItem(item.id, "qty", e.target.value === "" ? "" : Number(e.target.value))}
                          className="h-8 text-center font-mono border-slate-200"
                          placeholder="1"
                          data-testid={`input-equipment-qty-${item.id}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          min="0"
                          value={item.unitCost === "" ? "" : item.unitCost}
                          onChange={(e) => updateItem(item.id, "unitCost", e.target.value === "" ? "" : Number(e.target.value))}
                          className="h-8 text-center font-mono border-slate-200"
                          placeholder="0"
                          data-testid={`input-equipment-unit-${item.id}`}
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
                          data-testid={`input-equipment-month-${item.id}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.notes}
                          onChange={(e) => updateItem(item.id, "notes", e.target.value)}
                          placeholder="Optional notes"
                          className="h-8 border-slate-200"
                          data-testid={`input-equipment-notes-${item.id}`}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <button
                          onClick={() => removeRow(item.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 transition-all p-1 rounded"
                          data-testid={`button-remove-equipment-${item.id}`}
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
                  <td className="px-4 py-3 text-right font-mono font-bold text-slate-900" data-testid="text-equipment-total">
                    {fmt(total)}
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
