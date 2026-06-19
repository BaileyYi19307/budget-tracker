import { createContext, useContext, useState, useMemo } from "react";
import { EquipmentItem, TravelItem, ShippingItem } from "@/lib/types";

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
