import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectLayout } from "@/components/project-layout";
import { Project } from "@/lib/types";

type TravelItem = {
  id: number;
  destination: string;
  month: string;
  duration: string;
  travelers: string;
  purpose: string;
  flight: number | "";
  hotel: number | "";
  car: number | "";
  perDiem: number | "";
  requestedBy: string;
};

let nextId = 4;

const defaultItems: TravelItem[] = [
  {
    id: 1,
    destination: "San Diego",
    month: "Jun",
    duration: "4 days",
    travelers: "Billy",
    purpose: "Conference",
    flight: 1200,
    hotel: 1000,
    car: 0,
    perDiem: 200,
    requestedBy: "Billy",
  },
  {
    id: 2,
    destination: "Boston",
    month: "Mar",
    duration: "3 days",
    travelers: "Sarper",
    purpose: "Collaboration",
    flight: 600,
    hotel: 750,
    car: 0,
    perDiem: 200,
    requestedBy: "Jane",
  },
  {
    id: 3,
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
];

const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

export default function TravelPlanningPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [items, setItems] = useState<TravelItem[]>(defaultItems);

  useEffect(() => {
    if (!project_id) return;
    fetch(`/api/projects/${project_id}`)
      .then((r) => r.json())
      .then(setProject)
      .catch(() => {});
  }, [project_id]);

  function updateItem<K extends keyof TravelItem>(id: number, key: K, value: TravelItem[K]) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [key]: value } : it)));
  }

  function addRow() {
    setItems((prev) => [
      ...prev,
      {
        id: nextId++,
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
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  const rowTotal = (item: TravelItem) =>
    (Number(item.flight) || 0) +
    (Number(item.hotel) || 0) +
    (Number(item.car) || 0) +
    (Number(item.perDiem) || 0);

  const grandTotal = items.reduce((sum, it) => sum + rowTotal(it), 0);

  const numField = (
    id: number,
    key: keyof TravelItem,
    val: number | "",
    testId: string,
    placeholder = "0"
  ) => (
    <Input
      type="number"
      min="0"
      value={val === "" ? "" : val}
      onChange={(e) =>
        updateItem(id, key, e.target.value === "" ? "" : (Number(e.target.value) as TravelItem[typeof key]))
      }
      className="h-8 text-center font-mono border-slate-200 w-20"
      placeholder={placeholder}
      data-testid={testId}
    />
  );

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Travel Planning</h2>
            <p className="text-sm text-slate-500 mt-1">Estimate flights, hotels, transportation, and per diem for all trips.</p>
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
                {items.map((item) => {
                  const total = rowTotal(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 group" data-testid={`row-travel-${item.id}`}>
                      <td className="px-3 py-2">
                        <Input
                          value={item.destination}
                          onChange={(e) => updateItem(item.id, "destination", e.target.value)}
                          placeholder="City"
                          className="h-8 border-slate-200"
                          data-testid={`input-travel-dest-${item.id}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.month}
                          onChange={(e) => updateItem(item.id, "month", e.target.value)}
                          placeholder="Jan"
                          className="h-8 text-center border-slate-200 w-16"
                          data-testid={`input-travel-month-${item.id}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.duration}
                          onChange={(e) => updateItem(item.id, "duration", e.target.value)}
                          placeholder="3 days"
                          className="h-8 text-center border-slate-200"
                          data-testid={`input-travel-duration-${item.id}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.travelers}
                          onChange={(e) => updateItem(item.id, "travelers", e.target.value)}
                          placeholder="Name"
                          className="h-8 border-slate-200"
                          data-testid={`input-travel-travelers-${item.id}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.purpose}
                          onChange={(e) => updateItem(item.id, "purpose", e.target.value)}
                          placeholder="Conference"
                          className="h-8 border-slate-200"
                          data-testid={`input-travel-purpose-${item.id}`}
                        />
                      </td>
                      <td className="px-3 py-2">{numField(item.id, "flight", item.flight, `input-flight-${item.id}`)}</td>
                      <td className="px-3 py-2">{numField(item.id, "hotel", item.hotel, `input-hotel-${item.id}`)}</td>
                      <td className="px-3 py-2">{numField(item.id, "car", item.car, `input-car-${item.id}`)}</td>
                      <td className="px-3 py-2">{numField(item.id, "perDiem", item.perDiem, `input-perdiem-${item.id}`)}</td>
                      <td className="px-3 py-2 text-right font-mono font-medium text-slate-900">
                        {total > 0 ? fmt(total) : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={item.requestedBy}
                          onChange={(e) => updateItem(item.id, "requestedBy", e.target.value)}
                          placeholder="Name"
                          className="h-8 border-slate-200"
                          data-testid={`input-travel-reqby-${item.id}`}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <button
                          onClick={() => removeRow(item.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 transition-all p-1 rounded"
                          data-testid={`button-remove-travel-${item.id}`}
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
                  <td className="px-4 py-3 text-right font-mono font-bold text-slate-900" data-testid="text-travel-total">
                    {fmt(grandTotal)}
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
