import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Calculator, Plus, TrendingUp, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Project } from "@/lib/types";

const fmt = (val: number | null) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val ?? 0);

function statusVariant(status: string): "default" | "secondary" | "outline" {
  if (status === "Active") return "default";
  if (status === "Completed") return "secondary";
  return "outline";
}

export default function PortfolioPage() {
  const [, setLocation] = useLocation();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((data) => { setProjects(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const activeCount = projects.filter((p) => p.project_status === "Active").length;

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center gap-3">
          <Calculator className="w-7 h-7 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">Research Budget Planner</h1>
            <p className="text-xs text-slate-500">Project portfolio overview</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Projects</h2>
          <Button onClick={() => setLocation("/projects/create")} className="gap-2" data-testid="button-create-project">
            <Plus className="w-4 h-4" />
            New Project
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4" data-testid="stat-total-projects">
            <div className="bg-primary/10 rounded-lg p-2">
              <Briefcase className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900">{projects.length}</div>
              <div className="text-xs text-slate-500 font-medium">Total Projects</div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4" data-testid="stat-active-projects">
            <div className="bg-emerald-100 rounded-lg p-2">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900">{activeCount}</div>
              <div className="text-xs text-slate-500 font-medium">Active</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-900">All Projects</h3>
          </div>
          {loading ? (
            <div className="px-6 py-12 text-center text-slate-400 text-sm">Loading…</div>
          ) : projects.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-slate-500 text-sm">No projects yet.</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => setLocation("/projects/create")}>
                Create your first project
              </Button>
            </div>
          ) : (
            <table className="w-full text-sm" data-testid="table-projects">
              <thead>
                <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3 text-left font-semibold">Project</th>
                  <th className="px-6 py-3 text-left font-semibold">Contracted Customer</th>
                  <th className="px-6 py-3 text-left font-semibold">End Customer</th>
                  <th className="px-6 py-3 text-left font-semibold">Lead Researcher</th>
                  <th className="px-6 py-3 text-center font-semibold">Duration</th>
                  <th className="px-6 py-3 text-right font-semibold">Total Funding</th>
                  <th className="px-6 py-3 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                    onClick={() => setLocation(`/projects/${p.id}/manage`)}
                    data-testid={`row-project-${p.id}`}
                  >
                    <td className="px-6 py-4 font-medium text-slate-900">{p.name}</td>
                    <td className="px-6 py-4 text-slate-600">{p.contracted_customer}</td>
                    <td className="px-6 py-4 text-slate-500">{p.end_customer ?? "—"}</td>
                    <td className="px-6 py-4 text-slate-600">{p.lead_researcher ?? "—"}</td>
                    <td className="px-6 py-4 text-center text-slate-600">
                      {p.project_duration ? `${p.project_duration} mo` : "—"}
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-slate-900">{fmt(p.total_funding)}</td>
                    <td className="px-6 py-4 text-center">
                      <Badge variant={statusVariant(p.project_status)} className="text-xs">
                        {p.project_status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
