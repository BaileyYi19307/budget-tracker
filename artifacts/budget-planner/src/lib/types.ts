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
  orderMonth: string;
  notes: string;
};

export type TravelItem = {
  id: number;
  destination: string;
  month: string;
  duration: string;
  travelers: string;
  purpose: string;
  flight: number | "";
  hotel: number | "";
  car: number | "";
  perDiem: number | "";
  requestedBy: string;
};

export type ShippingItem = {
  id: number;
  description: string;
  qty: number | "";
  unitCost: number | "";
  shipMonth: string;
  vendor: string;
  notes: string;
};
