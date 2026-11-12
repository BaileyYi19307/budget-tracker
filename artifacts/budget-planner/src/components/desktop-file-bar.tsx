import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type DesktopState = {
  filePath: string | null;
  dirty: boolean;
  untitled: boolean;
  title: string;
};

declare global {
  interface Window {
    budgetDesktop?: {
      isDesktop: boolean;
      getState: () => Promise<DesktopState>;
      newDocument: () => Promise<{ ok: boolean; canceled?: boolean }>;
      openDocument: () => Promise<{ ok: boolean; canceled?: boolean }>;
      saveDocument: () => Promise<{ ok: boolean }>;
      saveDocumentAs: () => Promise<{ ok: boolean }>;
      openSample: () => Promise<{ ok: boolean }>;
      onState: (handler: (state: DesktopState) => void) => () => void;
      onReload: (handler: () => void) => () => void;
    };
  }
}

export function isDesktopApp() {
  return typeof window !== "undefined" && Boolean(window.budgetDesktop?.isDesktop);
}

/** Excel-style New / Open / Save / Save As for the offline desktop shell. */
export function DesktopFileBar() {
  const api = typeof window !== "undefined" ? window.budgetDesktop : undefined;
  const [state, setState] = useState<DesktopState | null>(null);

  useEffect(() => {
    if (!api) return;
    let mounted = true;
    api.getState().then((next) => {
      if (mounted) setState(next);
    });
    const offState = api.onState(setState);
    const offReload = api.onReload(() => {
      window.location.hash = "";
      window.location.reload();
    });
    return () => {
      mounted = false;
      offState();
      offReload();
    };
  }, [api]);

  if (!api) return null;

  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="max-w-[1600px] mx-auto px-4 py-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-slate-800 mr-2">File</span>
        <Button size="sm" variant="outline" onClick={() => void api.newDocument()}>New</Button>
        <Button size="sm" variant="outline" onClick={() => void api.openDocument()}>Open…</Button>
        <Button size="sm" variant="outline" onClick={() => void api.saveDocument()}>Save</Button>
        <Button size="sm" variant="outline" onClick={() => void api.saveDocumentAs()}>Save As…</Button>
        <Button size="sm" variant="ghost" onClick={() => void api.openSample()}>Open Sample</Button>
        <span className="ml-auto text-xs text-slate-500 truncate max-w-[420px]" title={state?.filePath ?? undefined}>
          {state ? `${state.title}${state.dirty ? " (unsaved)" : ""}` : "Desktop"}
          {state?.filePath ? ` — ${state.filePath}` : " — not saved yet"}
        </span>
      </div>
    </div>
  );
}
