import { useState } from "react";
import { useLocation, Link } from "wouter";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

interface FormData {
  name: string;
  customer: string;
  start_date: string;
  end_date: string;
  total_funding: string;
  cost_share_amount: string;
  description: string;
}

export default function CreateProjectPage() {
  const [, setLocation] = useLocation();
  const [form, setForm] = useState<FormData>({
    name: "",
    customer: "",
    start_date: "",
    end_date: "",
    total_funding: "",
    cost_share_amount: "",
    description: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const body = {
      name: form.name,
      customer: form.customer,
      start_date: form.start_date,
      end_date: form.end_date || null,
      total_funding: form.total_funding ? Number(form.total_funding) : null,
      cost_share_amount: form.cost_share_amount ? Number(form.cost_share_amount) : null,
      description: form.description || null,
    };

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to create project");
        setSubmitting(false);
        return;
      }
      const project = await res.json();
      setLocation(`/projects/${project.id}/manage`);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link href="/" className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 transition-colors">
            <ChevronLeft className="w-4 h-4" />
            Portfolio
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900 text-sm">New Project</span>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-6 py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Create Project</h1>
          <p className="text-sm text-slate-500 mt-1">Define your project details to start budget planning.</p>
        </div>

        <Card className="shadow-sm border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Project Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Project Name *</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="e.g. Coastal Erosion Study"
                  value={form.name}
                  onChange={handleChange}
                  required
                  data-testid="input-project-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer">Customer / Sponsor *</Label>
                <Input
                  id="customer"
                  name="customer"
                  placeholder="e.g. NOAA"
                  value={form.customer}
                  onChange={handleChange}
                  required
                  data-testid="input-customer"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_date">Start Date *</Label>
                  <Input
                    id="start_date"
                    name="start_date"
                    type="date"
                    value={form.start_date}
                    onChange={handleChange}
                    required
                    data-testid="input-start-date"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_date">End Date</Label>
                  <Input
                    id="end_date"
                    name="end_date"
                    type="date"
                    value={form.end_date}
                    onChange={handleChange}
                    data-testid="input-end-date"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="total_funding">Total Funding ($)</Label>
                  <Input
                    id="total_funding"
                    name="total_funding"
                    type="number"
                    min="0"
                    placeholder="100000"
                    value={form.total_funding}
                    onChange={handleChange}
                    className="font-mono"
                    data-testid="input-total-funding"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cost_share_amount">Cost Share ($)</Label>
                  <Input
                    id="cost_share_amount"
                    name="cost_share_amount"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.cost_share_amount}
                    onChange={handleChange}
                    className="font-mono"
                    data-testid="input-cost-share"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Brief description of the project..."
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  data-testid="input-description"
                />
              </div>

              {error && (
                <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-3 py-2" data-testid="text-error">
                  {error}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={submitting} className="flex-1" data-testid="button-submit">
                  {submitting ? "Creating…" : "Create Project"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setLocation("/")} data-testid="button-cancel">
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
