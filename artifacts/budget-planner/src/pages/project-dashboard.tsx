import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { ClipboardList, Wrench, Plane, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProjectLayout } from "@/components/project-layout";
import { Project } from "@/lib/types";

const fmt = (val: number | null) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val ?? 0);

export default function ProjectDashboardPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [, setLocation] = useLocation();
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    if (!project_id) return;
    fetch(`/api/projects/${project_id}`)
      .then((r) => r.json())
      .then(setProject)
      .catch(() => {});
  }, [project_id]);

  const planningActions = [
    {
      label: "Labour Planning",
      description: "Plan researcher hours and compute labor costs.",
      icon: Users,
      href: `/projects/${project_id}/labour-planning`,
      color: "text-primary bg-primary/10",
    },
    {
      label: "Equipment Planning",
      description: "Track equipment items, quantities, and order timelines.",
      icon: Wrench,
      href: `/projects/${project_id}/equipment-planning`,
      color: "text-amber-600 bg-amber-100",
    },
    {
      label: "Travel Planning",
      description: "Estimate flights, hotels, and per diem for trips.",
      icon: Plane,
      href: `/projects/${project_id}/travel-planning`,
      color: "text-sky-600 bg-sky-100",
    },
  ];

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{project?.name ?? "Loading…"}</h1>
          <p className="text-sm text-slate-500 mt-1">Project overview and planning hub</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-6 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <ClipboardList className="w-4 h-4" />
                Project Details
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer</span>
                  <span className="font-medium text-slate-900" data-testid="text-customer">{project?.customer ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Start Date</span>
                  <span className="font-medium text-slate-900" data-testid="text-start-date">{project?.start_date ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">End Date</span>
                  <span className="font-medium text-slate-900" data-testid="text-end-date">{project?.end_date ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Funding</span>
                  <span className="font-mono font-semibold text-slate-900" data-testid="text-total-funding">{fmt(project?.total_funding ?? null)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cost Share</span>
                  <span className="font-mono font-medium text-slate-900" data-testid="text-cost-share">{fmt(project?.cost_share_amount ?? null)}</span>
                </div>
              </div>
              {project?.description && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-sm text-slate-600" data-testid="text-description">{project.description}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-3">
            {planningActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.href}
                  onClick={() => setLocation(action.href)}
                  className="w-full text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-primary/30 hover:shadow-sm transition-all group"
                  data-testid={`button-${action.label.toLowerCase().replace(" ", "-")}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`rounded-lg p-2.5 ${action.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900 text-sm group-hover:text-primary transition-colors">{action.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{action.description}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ProjectLayout>
  );
}
