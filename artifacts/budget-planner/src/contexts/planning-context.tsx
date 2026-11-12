import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { EquipmentItem, TravelItem, ShippingItem } from "@/lib/types";

export type ResearcherRow = {
  id: number;
  name: string;
  rate: number;
  monthHours: number[];
  actualHours: number[];
};

export type ProjectPlan = {
  equipmentItems: EquipmentItem[];
  travelItems: TravelItem[];
  shippingItems: ShippingItem[];
  equipmentActualItems: EquipmentItem[];
  travelActualItems: TravelItem[];
  shippingActualItems: ShippingItem[];
  researcherRows: ResearcherRow[];
  numResearchers: number;
  startMonthIndex: number;
  startYear: number;
  quarterActuals: Record<string, number | "">;
  invoicingTime: Record<string, boolean>;
};

export function blankResearcher(id: number, months = 2): ResearcherRow {
  const span = Math.max(1, months);
  return {
    id,
    name: "",
    rate: 130,
    monthHours: Array(span).fill(0),
    actualHours: Array(span).fill(0),
  };
}

export function cloneResearcher(row: Partial<ResearcherRow>): ResearcherRow {
  return {
    id: Number(row.id) || 0,
    name: row.name ?? "",
    rate: row.rate == null ? 130 : Math.max(0, Number(row.rate) || 0),
    monthHours: Array.isArray(row.monthHours) ? row.monthHours.map((hours) => Number(hours) || 0) : [],
    actualHours: Array.isArray(row.actualHours) ? row.actualHours.map((hours) => Number(hours) || 0) : [],
  };
}

function padHours(hours: number[], months: number) {
  const copy = hours.slice();
  if (copy.length >= months) return copy;
  return [...copy, ...Array(months - copy.length).fill(0)];
}

export function resizeResearchers(rows: ResearcherRow[], count: number, months: number): ResearcherRow[] {
  const target = Math.max(1, Math.floor(count) || 1);
  const span = Math.max(1, months);
  let next = rows.map((row) => {
    const cloned = cloneResearcher(row);
    return {
      ...cloned,
      monthHours: padHours(cloned.monthHours, span),
      actualHours: padHours(cloned.actualHours, span),
    };
  });
  if (next.length < target) {
    for (let i = next.length; i < target; i++) {
      const id = Math.max(0, ...next.map((row) => row.id)) + 1;
      next.push(blankResearcher(id, span));
    }
  } else if (next.length > target) {
    next = next.slice(0, target);
  }
  return next;
}

export function emptyPlan(): ProjectPlan {
  return {
    equipmentItems: [],
    travelItems: [],
    shippingItems: [],
    equipmentActualItems: [],
    travelActualItems: [],
    shippingActualItems: [],
    researcherRows: [blankResearcher(1), blankResearcher(2)],
    numResearchers: 2,
    startMonthIndex: 9,
    startYear: 2025,
    quarterActuals: {},
    invoicingTime: {},
  };
}

function normalizeInvoicingTime(value: unknown): Record<string, boolean> {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, checked]) => [key, checked === true])
  );
}

function normalize(raw: Partial<ProjectPlan> | undefined): ProjectPlan {
  const base = emptyPlan();
  if (!raw || Object.keys(raw).length === 0) return base;
  const researcherRows = raw.researcherRows?.length
    ? raw.researcherRows.map((row) => cloneResearcher(row))
    : base.researcherRows;
  return {
    ...base,
    ...raw,
    researcherRows,
    numResearchers: researcherRows.length,
    quarterActuals: raw.quarterActuals ?? {},
    invoicingTime: normalizeInvoicingTime(raw.invoicingTime),
  };
}

const LEGACY_STORAGE_KEY = "budget-planner-plans";
const LEGACY_INCLUSION_KEY = "budget-planner-report-inclusion";
const SAVE_DEBOUNCE_MS = 400;

function readLegacyPlans(): Record<string, ProjectPlan> {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<ProjectPlan>>;
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(Object.entries(parsed).map(([id, plan]) => [id, normalize(plan)]));
  } catch {
    return {};
  }
}

function readLegacyInclusion(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(LEGACY_INCLUSION_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(Object.entries(parsed).map(([id, included]) => [id, included !== false]));
  } catch {
    return {};
  }
}

function clearLegacyStorage() {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    localStorage.removeItem(LEGACY_INCLUSION_KEY);
  } catch {
    // Ignore storage errors.
  }
}

async function fetchPlansFromApi(): Promise<{
  plans: Record<string, ProjectPlan>;
  inclusion: Record<string, boolean>;
}> {
  const response = await fetch("/api/project-plans");
  if (!response.ok) throw new Error(`Failed to load plans (${response.status})`);
  const data = (await response.json()) as {
    plans?: Record<string, Partial<ProjectPlan>>;
    inclusion?: Record<string, boolean>;
  };
  const plans = Object.fromEntries(
    Object.entries(data.plans ?? {}).map(([id, plan]) => [id, normalize(plan)])
  );
  const inclusion = Object.fromEntries(
    Object.entries(data.inclusion ?? {}).map(([id, included]) => [id, included !== false])
  );
  return { plans, inclusion };
}

async function putPlanToApi(projectId: string, plan: ProjectPlan, includedInReport: boolean) {
  const response = await fetch(`/api/projects/${projectId}/plan`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plan, includedInReport }),
  });
  if (!response.ok) throw new Error(`Failed to save plan (${response.status})`);
  return response.json();
}

async function putInclusionToApi(projectId: string, included: boolean) {
  const response = await fetch(`/api/projects/${projectId}/report-inclusion`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ included }),
  });
  if (!response.ok) throw new Error(`Failed to save inclusion (${response.status})`);
  return response.json();
}

interface PlanningContextType {
  currentProjectId: string | null;
  plansReady: boolean;
  savedPlans: Record<string, ProjectPlan>;
  equipmentItems: EquipmentItem[];
  travelItems: TravelItem[];
  shippingItems: ShippingItem[];
  equipmentActualItems: EquipmentItem[];
  travelActualItems: TravelItem[];
  shippingActualItems: ShippingItem[];
  equipmentTotal: number;
  travelTotal: number;
  shippingTotal: number;
  setEquipmentItems: (items: EquipmentItem[]) => void;
  setTravelItems: (items: TravelItem[]) => void;
  setShippingItems: (items: ShippingItem[]) => void;
  setEquipmentActualItems: (items: EquipmentItem[]) => void;
  setTravelActualItems: (items: TravelItem[]) => void;
  setShippingActualItems: (items: ShippingItem[]) => void;
  researcherRows: ResearcherRow[];
  setResearcherRows: React.Dispatch<React.SetStateAction<ResearcherRow[]>>;
  numResearchers: number;
  setNumResearchers: (n: number) => void;
  startMonthIndex: number;
  setStartMonthIndex: (month: number) => void;
  startYear: number;
  setStartYear: (year: number) => void;
  quarterActuals: Record<string, number | "">;
  setQuarterActuals: React.Dispatch<React.SetStateAction<Record<string, number | "">>>;
  invoicingTime: Record<string, boolean>;
  setInvoicingTime: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  reportInclusion: Record<string, boolean>;
  setProjectIncluded: (projectId: string, included: boolean) => void;
  initializeForProject: (projectId: string) => void;
}

const PlanningContext = createContext<PlanningContextType | null>(null);

function sumMonthlyAmounts(amounts: Record<number, number | "">) {
  return Object.values(amounts).reduce<number>((s, v) => s + (Number(v) || 0), 0);
}

export function PlanningProvider({ children }: { children: React.ReactNode }) {
  const [plans, setPlans] = useState<Record<string, ProjectPlan>>({});
  const [reportInclusion, setReportInclusion] = useState<Record<string, boolean>>({});
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [plansReady, setPlansReady] = useState(false);
  const currentIdRef = useRef<string | null>(null);
  const plansRef = useRef(plans);
  const inclusionRef = useRef(reportInclusion);
  const saveTimersRef = useRef<Record<string, number>>({});
  const hydratedRef = useRef(false);

  plansRef.current = plans;
  inclusionRef.current = reportInclusion;

  const plan = currentProjectId ? normalize(plans[currentProjectId]) : emptyPlan();

  function scheduleSave(projectId: string) {
    window.clearTimeout(saveTimersRef.current[projectId]);
    saveTimersRef.current[projectId] = window.setTimeout(() => {
      const latest = plansRef.current[projectId];
      if (!latest) return;
      const included = inclusionRef.current[projectId] !== false;
      putPlanToApi(projectId, latest, included).catch((error) => {
        console.error("Failed to save project plan", projectId, error);
      });
    }, SAVE_DEBOUNCE_MS);
  }

  function flushSaves() {
    for (const [projectId, timer] of Object.entries(saveTimersRef.current)) {
      window.clearTimeout(timer);
      const latest = plansRef.current[projectId];
      if (!latest) continue;
      const included = inclusionRef.current[projectId] !== false;
      const body = JSON.stringify({ plan: latest, includedInReport: included });
      void fetch(`/api/projects/${projectId}/plan`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch((error) => {
        console.error("Failed to flush project plan", projectId, error);
      });
    }
    saveTimersRef.current = {};
  }

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      try {
        let { plans: remotePlans, inclusion: remoteInclusion } = await fetchPlansFromApi();
        const legacyPlans = readLegacyPlans();
        const legacyInclusion = readLegacyInclusion();
        const missingIds = Object.keys(legacyPlans).filter((id) => !remotePlans[id]);

        if (missingIds.length > 0) {
          await Promise.all(
            missingIds.map((id) =>
              putPlanToApi(id, legacyPlans[id], legacyInclusion[id] !== false).catch((error) => {
                console.error("Failed to migrate plan", id, error);
              })
            )
          );
          const refreshed = await fetchPlansFromApi();
          remotePlans = refreshed.plans;
          remoteInclusion = refreshed.inclusion;
        }

        // Preserve inclusion flags that exist only in legacy storage.
        for (const [id, included] of Object.entries(legacyInclusion)) {
          if (remoteInclusion[id] === undefined) {
            remoteInclusion[id] = included;
            if (remotePlans[id]) {
              await putInclusionToApi(id, included).catch(() => {});
            }
          }
        }

        if (Object.keys(legacyPlans).length > 0 || Object.keys(legacyInclusion).length > 0) {
          clearLegacyStorage();
        }

        if (cancelled) return;
        setPlans(remotePlans);
        setReportInclusion(remoteInclusion);
      } catch (error) {
        console.error("Failed to load plans from database", error);
        // Fall back to any legacy browser data so the session still works offline.
        if (!cancelled) {
          setPlans(readLegacyPlans());
          setReportInclusion(readLegacyInclusion());
        }
      } finally {
        if (!cancelled) {
          hydratedRef.current = true;
          setPlansReady(true);
        }
      }
    }

    void hydrate();
    window.addEventListener("beforeunload", flushSaves);
    return () => {
      cancelled = true;
      window.removeEventListener("beforeunload", flushSaves);
      flushSaves();
    };
  }, []);

  function updatePlan(id: string, updater: (current: ProjectPlan) => ProjectPlan) {
    setPlans((prev) => {
      const current = normalize(prev[id]);
      const updated = updater(current);
      if (updated === current) return prev;
      const next = { ...prev, [id]: updated };
      scheduleSave(id);
      return next;
    });
  }

  function patch(fields: Partial<ProjectPlan>) {
    const id = currentIdRef.current;
    if (!id) return;
    updatePlan(id, (current) => ({ ...current, ...fields }));
  }

  const equipmentTotal = useMemo(
    () => plan.equipmentItems.reduce((s, it) => s + sumMonthlyAmounts(it.monthlyAmounts), 0),
    [plan.equipmentItems]
  );
  const travelTotal = useMemo(
    () => plan.travelItems.reduce((s, it) => s + sumMonthlyAmounts(it.monthlyAmounts), 0),
    [plan.travelItems]
  );
  const shippingTotal = useMemo(
    () => plan.shippingItems.reduce((s, it) => s + sumMonthlyAmounts(it.monthlyAmounts), 0),
    [plan.shippingItems]
  );

  const savedPlans = useMemo(
    () => Object.fromEntries(Object.entries(plans).map(([id, saved]) => [id, normalize(saved)])),
    [plans]
  );

  function initializeForProject(projectId: string) {
    currentIdRef.current = projectId;
    setCurrentProjectId(projectId);
    setPlans((prev) => {
      if (prev[projectId]) return prev;
      if (!hydratedRef.current) return prev;
      const next = { ...prev, [projectId]: emptyPlan() };
      scheduleSave(projectId);
      return next;
    });
  }

  // After hydrate, ensure the open project has a plan row.
  useEffect(() => {
    if (!plansReady || !currentProjectId) return;
    setPlans((prev) => {
      if (prev[currentProjectId]) return prev;
      const next = { ...prev, [currentProjectId]: emptyPlan() };
      scheduleSave(currentProjectId);
      return next;
    });
  }, [plansReady, currentProjectId]);

  function setResearcherRows(action: React.SetStateAction<ResearcherRow[]>) {
    const id = currentIdRef.current;
    if (!id) return;
    updatePlan(id, (current) => {
      const nextRows = typeof action === "function" ? action(current.researcherRows) : action;
      if (nextRows === current.researcherRows) return current;
      const researcherRows = nextRows.map((row) => cloneResearcher(row));
      return { ...current, researcherRows, numResearchers: researcherRows.length };
    });
  }

  function setQuarterActuals(action: React.SetStateAction<Record<string, number | "">>) {
    const id = currentIdRef.current;
    if (!id) return;
    updatePlan(id, (current) => ({
      ...current,
      quarterActuals: typeof action === "function" ? action(current.quarterActuals) : action,
    }));
  }

  function setInvoicingTime(action: React.SetStateAction<Record<string, boolean>>) {
    const id = currentIdRef.current;
    if (!id) return;
    updatePlan(id, (current) => ({
      ...current,
      invoicingTime: typeof action === "function" ? action(current.invoicingTime) : action,
    }));
  }

  function setProjectIncluded(projectId: string, included: boolean) {
    setReportInclusion((prev) => {
      const next = { ...prev, [projectId]: included };
      inclusionRef.current = next;
      return next;
    });
    if (plansRef.current[projectId]) {
      scheduleSave(projectId);
    } else {
      void putInclusionToApi(projectId, included).catch((error) => {
        console.error("Failed to save report inclusion", projectId, error);
      });
    }
  }

  return (
    <PlanningContext.Provider
      value={{
        currentProjectId,
        plansReady,
        savedPlans,
        equipmentItems: plan.equipmentItems,
        travelItems: plan.travelItems,
        shippingItems: plan.shippingItems,
        equipmentActualItems: plan.equipmentActualItems,
        travelActualItems: plan.travelActualItems,
        shippingActualItems: plan.shippingActualItems,
        equipmentTotal,
        travelTotal,
        shippingTotal,
        setEquipmentItems: (items) => patch({ equipmentItems: items }),
        setTravelItems: (items) => patch({ travelItems: items }),
        setShippingItems: (items) => patch({ shippingItems: items }),
        setEquipmentActualItems: (items) => patch({ equipmentActualItems: items }),
        setTravelActualItems: (items) => patch({ travelActualItems: items }),
        setShippingActualItems: (items) => patch({ shippingActualItems: items }),
        researcherRows: plan.researcherRows,
        setResearcherRows,
        numResearchers: plan.numResearchers,
        setNumResearchers: (numResearchers) => patch({ numResearchers }),
        startMonthIndex: plan.startMonthIndex,
        setStartMonthIndex: (startMonthIndex) => patch({ startMonthIndex }),
        startYear: plan.startYear,
        setStartYear: (startYear) => patch({ startYear }),
        quarterActuals: plan.quarterActuals,
        setQuarterActuals,
        invoicingTime: plan.invoicingTime,
        setInvoicingTime,
        reportInclusion,
        setProjectIncluded,
        initializeForProject,
      }}
    >
      {children}
    </PlanningContext.Provider>
  );
}

export function usePlanning() {
  const ctx = useContext(PlanningContext);
  if (!ctx) throw new Error("usePlanning must be used inside PlanningProvider");
  return ctx;
}
