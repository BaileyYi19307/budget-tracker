import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { ClipboardList, Wrench, Plane, Package, Users, ArrowRight, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProjectLayout } from "@/components/project-layout";
import { Project } from "@/lib/types";
import { usePlanning } from "@/contexts/planning-context";

const fmt = (val: number | null) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val ?? 0);

function statusVariant(status: string): "default" | "secondary" | "outline" {
  if (status === "Active") return "default";
  if (status === "Completed") return "secondary";
  return "outline";
}

export default function ProjectDashboardPage() {
  const { project_id } = useParams<{ project_id: string }>();
  const [, setLocation] = useLocation();
  const [project, setProject] = useState<Project | null>(null);
  const { equipmentItems, travelItems, shippingItems, equipmentTotal, travelTotal, shippingTotal } = usePlanning();

  function handleDownload() {
    // TODO: implement Excel export
    // See comment block below for how to access all monthly data
    //
    // Equipment — equipmentItems: EquipmentItem[]
    //   each item: { description, qty, unitCost, monthlyAmounts: Record<number, number|""> }
    //   e.g. equipmentItems[0].monthlyAmounts[1] = cost in month 1
    //
    // Travel — travelItems: TravelItem[]
    //   each item: { destination, travelers, purpose, monthlyAmounts: Record<number, number|""> }
    //
    // Shipping — shippingItems: ShippingItem[]
    //   each item: { destination, monthlyAmounts: Record<number, number|""> }
    //
    // Labour — not yet in context; lives as local state in labour-planning.tsx
    //   researcherRows: { id: number; monthHours: number[] }[]
    //   researcherRate: number
    //   monthly labour cost for row i, month m = researcherRows[i].monthHours[m] * researcherRate
    //   To include labour in the export, lift researcherRows + researcherRate into PlanningContext
    //
    // Totals (already computed):
    //   equipmentTotal, travelTotal, shippingTotal  — from usePlanning()
    //   incrementalSpend = equipmentTotal + travelTotal + shippingTotal
    //   netFunding = (project?.total_funding ?? 0) - incrementalSpend
    alert("Export not yet implemented");
  }

  useEffect(() => {
    if (!project_id) return;
    fetch(`/api/projects/${project_id}`)
      .then((r) => r.json())
      .then(setProject)
      .catch(() => {});
  }, [project_id]);

  const totalFunding = project?.total_funding ?? 0;
  const incrementalSpend = equipmentTotal + travelTotal + shippingTotal;
  const netFunding = totalFunding - incrementalSpend;

  const workflow = [
    {
      step: 1,
      label: "Equipment Planning",
      description: "Track equipment items and monthly costs.",
      icon: Wrench,
      href: `/projects/${project_id}/equipment-planning`,
      color: "text-amber-600 bg-amber-100",
    },
    {
      step: 2,
      label: "Travel Planning",
      description: "Estimate travel costs by destination and month.",
      icon: Plane,
      href: `/projects/${project_id}/travel-planning`,
      color: "text-sky-600 bg-sky-100",
    },
    {
      step: 3,
      label: "Shipping Planning",
      description: "Estimate shipping costs by destination and month.",
      icon: Package,
      href: `/projects/${project_id}/shipping-planning`,
      color: "text-violet-600 bg-violet-100",
    },
    {
      step: 4,
      label: "Labour Planning",
      description: "Allocate researcher hours against the remaining labour budget.",
      icon: Users,
      href: `/projects/${project_id}/labour-planning`,
      color: "text-primary bg-primary/10",
      note: "Complete steps 1–3 first",
    },
  ];

  return (
    <ProjectLayout project={project}>
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{project?.name ?? "Loading…"}</h1>
            <p className="text-sm text-slate-500 mt-1">Project overview and planning workflow</p>
          </div>
          <div className="flex items-center gap-3 mt-1">
            {project && (
              <Badge variant={statusVariant(project.project_status)}>
                {project.project_status}
              </Badge>
            )}
            <Button variant="outline" size="sm" className="gap-2" onClick={handleDownload}>
              <Download className="w-4 h-4" />
              Download Excel
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Project details */}
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-6 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <ClipboardList className="w-4 h-4" />
                Project Details
              </h3>

              <div className="space-y-2.5 text-sm">
                {project?.contracted_customer && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 shrink-0">Contracted Customer</span>
                    <span className="font-medium text-slate-900 text-right" data-testid="text-contracted-customer">
                      {project.contracted_customer}
                    </span>
                  </div>
                )}
                {project?.end_customer && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 shrink-0">End Customer</span>
                    <span className="font-medium text-slate-900 text-right" data-testid="text-end-customer">
                      {project.end_customer}
                    </span>
                  </div>
                )}
                {project?.department_name && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 shrink-0">Department</span>
                    <span className="font-medium text-slate-900 text-right">{project.department_name}</span>
                  </div>
                )}
                {project?.lead_researcher && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 shrink-0">Lead Researcher</span>
                    <span className="font-medium text-slate-900 text-right">{project.lead_researcher}</span>
                  </div>
                )}
                {project?.project_duration && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 shrink-0">Duration</span>
                    <span className="font-medium text-slate-900">{project.project_duration} months</span>
                  </div>
                )}
              </div>

              {/* Financials */}
              <div className="border-t border-slate-100 pt-3 space-y-2.5 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 shrink-0">Total Funding</span>
                  <span className="font-mono font-semibold text-slate-900" data-testid="text-total-funding">
                    {fmt(project?.total_funding ?? null)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 shrink-0">Incremental Spend</span>
                  <span className="font-mono text-slate-700" data-testid="text-incremental-spend">
                    {fmt(incrementalSpend)}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-t border-slate-100 pt-2">
                  <span className="text-slate-700 font-medium shrink-0">Net Funding</span>
                  <span className={`font-mono font-bold ${netFunding < 0 ? "text-rose-600" : "text-emerald-700"}`} data-testid="text-net-funding">
                    {fmt(netFunding)}
                  </span>
                </div>
                {(project?.cost_share_amount ?? 0) > 0 && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 shrink-0">Cost Share</span>
                    <span className="font-mono text-slate-700" data-testid="text-cost-share">
                      {fmt(project?.cost_share_amount ?? null)}
                    </span>
                  </div>
                )}
              </div>

              {(project?.description || project?.notes) && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  {project.description && (
                    <p className="text-sm text-slate-600" data-testid="text-description">{project.description}</p>
                  )}
                  {project.notes && (
                    <p className="text-xs text-slate-400 italic" data-testid="text-notes">{project.notes}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Workflow */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-1">
              Planning Workflow — complete in order
            </p>
            {workflow.map((step, i) => {
              const Icon = step.icon;
              const isLast = i === workflow.length - 1;
              return (
                <div key={step.href}>
                  <button
                    onClick={() => setLocation(step.href)}
                    className="w-full text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-primary/30 hover:shadow-sm transition-all group"
                    data-testid={`button-step-${step.step}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`rounded-lg p-2.5 shrink-0 ${step.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-400">Step {step.step}</span>
                          {step.note && (
                            <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                              {step.note}
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-slate-900 text-sm group-hover:text-primary transition-colors">
                          {step.label}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 truncate">{step.description}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-primary transition-colors shrink-0" />
                    </div>
                  </button>
                  {!isLast && (
                    <div className="flex justify-center my-1">
                      <div className="w-px h-3 bg-slate-200" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ProjectLayout>
  );
}
