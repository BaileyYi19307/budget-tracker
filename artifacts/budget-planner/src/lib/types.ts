export interface Project {
  id: number;
  name: string;
  project_status: string;
  contracted_customer: string;
  end_customer: string | null;
  total_funding: number | null;
  cost_share_amount: number | null;
  project_duration: number | null;
  description: string | null;
  department_name: string | null;
  lead_researcher: string | null;
  notes: string | null;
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
  destination: string;
  monthlyAmounts: Record<number, number | "">;
};
