import { Link, useLocation } from "wouter";
import { ChevronLeft } from "lucide-react";
import { Project } from "@/lib/types";

interface Tab {
  label: string;
  href: string;
}

interface ProjectLayoutProps {
  project: Project | null;
  children: React.ReactNode;
}

export function ProjectLayout({ project, children }: ProjectLayoutProps) {
  const [location] = useLocation();
  const id = project?.id;

  const tabs: Tab[] = id
    ? [
        { label: "Dashboard", href: `/projects/${id}/manage` },
        { label: "Equipment", href: `/projects/${id}/equipment-planning` },
        { label: "Travel", href: `/projects/${id}/travel-planning` },
        { label: "Shipping", href: `/projects/${id}/shipping-planning` },
        { label: "Labour", href: `/projects/${id}/labour-planning` },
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
        {tabs.length > 0 && (
          <div className="max-w-7xl mx-auto px-6 flex gap-0 border-t border-slate-100 overflow-x-auto">
            {tabs.map((tab, i) => {
              const active = location === tab.href;
              const isLabour = tab.label === "Labour";
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300"
                  }`}
                >
                  {!isLabour && (
                    <span
                      className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold ${
                        active ? "bg-primary text-white" : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {i}
                    </span>
                  )}
                  {tab.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
      <div className="max-w-7xl mx-auto px-6 py-8">{children}</div>
    </div>
  );
}
