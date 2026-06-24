import { Link, useLocation } from "wouter";
import { ChevronLeft } from "lucide-react";
import { Project } from "@/lib/types";

interface Tab {
  label: string;
  href: string;
  numbered?: boolean;
}

type GroupColor = "blue" | "amber" | "violet";

interface TabGroup {
  label: string;
  color: GroupColor;
  tabs: Tab[];
}

interface ProjectLayoutProps {
  project: Project | null;
  children: React.ReactNode;
}

const labelClass: Record<GroupColor, string> = {
  blue:   "text-slate-400 bg-slate-50",
  amber:  "text-amber-600 bg-amber-50",
  violet: "text-violet-600 bg-violet-50",
};

const activeTabClass: Record<GroupColor, string> = {
  blue:   "border-primary text-primary",
  amber:  "border-amber-500 text-amber-700",
  violet: "border-violet-500 text-violet-700",
};

export function ProjectLayout({ project, children }: ProjectLayoutProps) {
  const [location] = useLocation();
  const id = project?.id;

  const groups: TabGroup[] = id
    ? [
        {
          label: "Plan",
          color: "blue",
          tabs: [
            { label: "Dashboard", href: `/projects/${id}/manage` },
            { label: "Equipment", href: `/projects/${id}/equipment-planning`, numbered: true },
            { label: "Travel", href: `/projects/${id}/travel-planning`, numbered: true },
            { label: "Shipping", href: `/projects/${id}/shipping-planning`, numbered: true },
            { label: "Labour", href: `/projects/${id}/labour-planning` },
          ],
        },
        {
          label: "Actuals",
          color: "amber",
          tabs: [
            { label: "Equipment", href: `/projects/${id}/equipment-actuals` },
            { label: "Travel", href: `/projects/${id}/travel-actuals` },
            { label: "Shipping", href: `/projects/${id}/shipping-actuals` },
            { label: "Labour", href: `/projects/${id}/labour-actuals` },
          ],
        },
        {
          label: "Invoice",
          color: "violet",
          tabs: [
            { label: "Invoice Planning", href: `/projects/${id}/invoice-planning` },
          ],
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <div className="border-b border-slate-200 bg-white sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Portfolio
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900 text-sm truncate max-w-xs">
            {project?.name ?? "Loading…"}
          </span>
        </div>

        {groups.length > 0 && (
          <div className="max-w-7xl mx-auto px-6 flex items-stretch border-t border-slate-100 overflow-x-auto">
            {groups.map((group, gi) => (
              <div key={group.label} className="flex items-stretch">
                {gi > 0 && (
                  <div className="flex items-center px-2">
                    <div className="w-px h-5 bg-slate-200" />
                  </div>
                )}
                <div className="flex items-center pr-1">
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded ${labelClass[group.color]}`}>
                    {group.label}
                  </span>
                </div>
                {group.tabs.map((tab, ti) => {
                  const active = location === tab.href;
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={`flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                        active
                          ? activeTabClass[group.color]
                          : "border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300"
                      }`}
                    >
                      {tab.numbered && (
                        <span
                          className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold ${
                            active ? "bg-primary text-white" : "bg-slate-200 text-slate-500"
                          }`}
                        >
                          {ti}
                        </span>
                      )}
                      {tab.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="max-w-7xl mx-auto px-6 py-8">{children}</div>
    </div>
  );
}
