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
