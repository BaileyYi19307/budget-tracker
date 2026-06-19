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
        { label: "Labour Planning", href: `/projects/${id}/labour-planning` },
        { label: "Equipment Planning", href: `/projects/${id}/equipment-planning` },
        { label: "Travel Planning", href: `/projects/${id}/travel-planning` },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link href="/" className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 transition-colors">
            <ChevronLeft className="w-4 h-4" />
            Portfolio
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900 text-sm">{project?.name ?? "Loading…"}</span>
        </div>
        {tabs.length > 0 && (
          <div className="max-w-7xl mx-auto px-6 flex gap-0 border-t border-slate-100">
            {tabs.map((tab) => {
              const active = location === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300"
                  }`}
                >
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
