import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectLayout } from "@/components/project-layout";
import { Project, TravelItem } from "@/lib/types";
import { usePlanning } from "@/contexts/planning-context";

let nextId = 2000;

const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

export default function TravelPlanningPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const { travelItems, setTravelItems, travelTotal, initializeForProject } = usePlanning();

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

  function updateItem<K extends keyof TravelItem>(id: number, key: K, value: TravelItem[K]) {
    setTravelItems(travelItems.map((it) => (it.id === id ? { ...it, [key]: value } : it)));
  }

  function addRow() {
    const id = nextId++;
    setTravelItems([
      ...travelItems,
      {
        id,
        destination: "",
        month: "",
        duration: "",
        travelers: "",
        purpose: "",
        flight: "",
        hotel: "",
        car: "",
        perDiem: "",
        requestedBy: "",
      },
    ]);
  }

  function removeRow(id: number) {
    setTravelItems(travelItems.filter((it) => it.id !== id));
  }

  const rowTotal = (item: TravelItem) =>
    (Number(item.flight) || 0) +
    (Number(item.hotel) || 0) +
    (Number(item.car) || 0) +
    (Number(item.perDiem) || 0);

  const numField = (id: number, key: keyof TravelItem, val: number | "", placeholder = "0") => (
    <Input
      type="number"
      min="0"
      value={val === "" ? "" : val}
      onChange={(e) =>
        updateItem(id, key, e.target.value === "" ? "" : (Number(e.target.value) as TravelItem[typeof key]))
      }
      className="h-8 text-center font-mono border-slate-200 w-20"
      placeholder={placeholder}
    />
  );

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Travel Planning</h2>
            <p className="text-sm text-slate-500 mt-1">
              Estimate trip costs. This total feeds into Labour Planning.
            </p>
          </div>
          <Button onClick={addRow} variant="outline" size="sm" className="gap-2" data-testid="button-add-travel">
            <Plus className="w-4 h-4" />
            Add Trip
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="table-travel">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase tracking-wider">
                  <th className="px-3 py-3 text-left font-semibold">Destination</th>
                  <th className="px-3 py-3 text-center font-semibold w-16">Month</th>
                  <th className="px-3 py-3 text-center font-semibold w-24">Duration</th>
                  <th className="px-3 py-3 text-left font-semibold w-24">Travelers</th>
                  <th className="px-3 py-3 text-left font-semibold w-28">Purpose</th>
                  <th className="px-3 py-3 text-center font-semibold w-24">Flight ($)</th>
                  <th className="px-3 py-3 text-center font-semibold w-24">Hotel ($)</th>
                  <th className="px-3 py-3 text-center font-semibold w-20">Car ($)</th>
                  <th className="px-3 py-3 text-center font-semibold w-24">Per Diem ($)</th>
                  <th className="px-3 py-3 text-right font-semibold w-28">Est. Total</th>
                  <th className="px-3 py-3 text-left font-semibold w-28">Requested By</th>
                  <th className="px-3 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {travelItems.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-6 py-10 text-center text-slate-400 text-sm">
                      No trips planned yet. Click "Add Trip" to get started.
                    </td>
                  </tr>
                )}
                {travelItems.map((item) => {
                  const total = rowTotal(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 group" data-testid={`row-travel-${item.id}`}>
                      <td className="px-3 py-2">
                        <Input
                          value={item.destination}
                          onChange={(e) => updateItem(item.id, "destination", e.target.value)}
                          placeholder="City"
                          className="h-8 border-slate-200"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.month}
                          onChange={(e) => updateItem(item.id, "month", e.target.value)}
                          placeholder="Jan"
                          className="h-8 text-center border-slate-200 w-16"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.duration}
                          onChange={(e) => updateItem(item.id, "duration", e.target.value)}
                          placeholder="3 days"
                          className="h-8 text-center border-slate-200"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.travelers}
                          onChange={(e) => updateItem(item.id, "travelers", e.target.value)}
                          placeholder="Name"
                          className="h-8 border-slate-200"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.purpose}
                          onChange={(e) => updateItem(item.id, "purpose", e.target.value)}
                          placeholder="Conference"
                          className="h-8 border-slate-200"
                        />
                      </td>
                      <td className="px-3 py-2">{numField(item.id, "flight", item.flight)}</td>
                      <td className="px-3 py-2">{numField(item.id, "hotel", item.hotel)}</td>
                      <td className="px-3 py-2">{numField(item.id, "car", item.car)}</td>
                      <td className="px-3 py-2">{numField(item.id, "perDiem", item.perDiem)}</td>
                      <td className="px-3 py-2 text-right font-mono font-medium text-slate-900">
                        {total > 0 ? fmt(total) : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.requestedBy}
                          onChange={(e) => updateItem(item.id, "requestedBy", e.target.value)}
                          placeholder="Name"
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
                  <td colSpan={9} className="px-4 py-3 font-semibold text-slate-700 text-sm">
                    Total Travel
                  </td>
                  <td
                    className="px-4 py-3 text-right font-mono font-bold text-slate-900"
                    data-testid="text-travel-total"
                  >
                    {fmt(travelTotal)}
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
