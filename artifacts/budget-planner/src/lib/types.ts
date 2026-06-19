export interface Project {
  id: number;
  name: string;
  customer: string;
  start_date: string;
  end_date: string | null;
  total_funding: number | null;
  cost_share_amount: number | null;
  description: string | null;
}

export type EquipmentItem = {
  id: number;
  description: string;
  qty: number | "";
  unitCost: number | "";
  monthlyAmounts: Record<number, number | "">;
  notes: string;
};

export type TravelItem = {
  id: number;
  destination: string;
  travelers: string;
  purpose: string;
  monthlyAmounts: Record<number, number | "">;
};

export type ShippingItem = {
  id: number;
  description: string;
  qty: number | "";
  unitCost: number | "";
  monthlyAmounts: Record<number, number | "">;
  vendor: string;
  notes: string;
};
