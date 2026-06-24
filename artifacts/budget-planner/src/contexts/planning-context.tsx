import { createContext, useContext, useState, useMemo } from "react";
import { EquipmentItem, TravelItem, ShippingItem } from "@/lib/types";

export type ResearcherRow = { id: number; monthHours: number[] };

interface PlanningContextType {
  currentProjectId: string | null;
  equipmentItems: EquipmentItem[];
  travelItems: TravelItem[];
  shippingItems: ShippingItem[];
  equipmentTotal: number;
  travelTotal: number;
  shippingTotal: number;
  setEquipmentItems: (items: EquipmentItem[]) => void;
  setTravelItems: (items: TravelItem[]) => void;
  setShippingItems: (items: ShippingItem[]) => void;
  // Labour
  researcherRows: ResearcherRow[];
  setResearcherRows: React.Dispatch<React.SetStateAction<ResearcherRow[]>>;
  researcherRate: number;
  setResearcherRate: (rate: number) => void;
  numResearchers: number;
  setNumResearchers: (n: number) => void;
  initializeForProject: (projectId: string) => void;
}

const PlanningContext = createContext<PlanningContextType | null>(null);

function sumMonthlyAmounts(amounts: Record<number, number | "">) {
  return Object.values(amounts).reduce<number>((s, v) => s + (Number(v) || 0), 0);
}

export function PlanningProvider({ children }: { children: React.ReactNode }) {
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [equipmentItems, setEquipmentItemsState] = useState<EquipmentItem[]>([]);
  const [travelItems, setTravelItemsState] = useState<TravelItem[]>([]);
  const [shippingItems, setShippingItemsState] = useState<ShippingItem[]>([]);

  // Labour state — shared so invoice-planning can read without re-entry
  const [researcherRows, setResearcherRows] = useState<ResearcherRow[]>([
    { id: 1, monthHours: [0, 0] },
    { id: 2, monthHours: [0, 0] },
  ]);
  const [researcherRate, setResearcherRate] = useState(130);
  const [numResearchers, setNumResearchers] = useState(2);

  const equipmentTotal = useMemo(
    () => equipmentItems.reduce((s, it) => s + sumMonthlyAmounts(it.monthlyAmounts), 0),
    [equipmentItems]
  );
  const travelTotal = useMemo(
    () => travelItems.reduce((s, it) => s + sumMonthlyAmounts(it.monthlyAmounts), 0),
    [travelItems]
  );
  const shippingTotal = useMemo(
    () => shippingItems.reduce((s, it) => s + sumMonthlyAmounts(it.monthlyAmounts), 0),
    [shippingItems]
  );

  function initializeForProject(projectId: string) {
    if (currentProjectId !== projectId) {
      setCurrentProjectId(projectId);
      setEquipmentItemsState([]);
      setTravelItemsState([]);
      setShippingItemsState([]);
      setResearcherRows([
        { id: 1, monthHours: [0, 0] },
        { id: 2, monthHours: [0, 0] },
      ]);
      setResearcherRate(130);
      setNumResearchers(2);
    }
  }

  return (
    <PlanningContext.Provider
      value={{
        currentProjectId,
        equipmentItems,
        travelItems,
        shippingItems,
        equipmentTotal,
        travelTotal,
        shippingTotal,
        setEquipmentItems: setEquipmentItemsState,
        setTravelItems: setTravelItemsState,
        setShippingItems: setShippingItemsState,
        researcherRows,
        setResearcherRows,
        researcherRate,
        setResearcherRate,
        numResearchers,
        setNumResearchers,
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
