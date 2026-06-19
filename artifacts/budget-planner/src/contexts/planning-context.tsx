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

export function PlanningProvider({ children }: { children: React.ReactNode }) {
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [equipmentItems, setEquipmentItemsState] = useState<EquipmentItem[]>([]);
  const [travelItems, setTravelItemsState] = useState<TravelItem[]>([]);
  const [shippingItems, setShippingItemsState] = useState<ShippingItem[]>([]);

  const equipmentTotal = useMemo(
    () => equipmentItems.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.unitCost) || 0), 0),
    [equipmentItems]
  );
  const travelTotal = useMemo(
    () =>
      travelItems.reduce(
        (s, it) =>
          s +
          (Number(it.flight) || 0) +
          (Number(it.hotel) || 0) +
          (Number(it.car) || 0) +
          (Number(it.perDiem) || 0),
        0
      ),
    [travelItems]
  );
  const shippingTotal = useMemo(
    () => shippingItems.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.unitCost) || 0), 0),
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
