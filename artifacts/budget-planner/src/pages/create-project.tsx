import { useState } from "react";
import { useLocation, Link } from "wouter";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface FormData {
  name: string;
  project_status: string;
  contracted_customer: string;
  end_customer: string;
  total_funding: string;
  cost_share_amount: string;
  project_duration: string;
  description: string;
  department_name: string;
  lead_researcher: string;
  notes: string;
}

export default function CreateProjectPage() {
  const [, setLocation] = useLocation();
  const [form, setForm] = useState<FormData>({
    name: "",
    project_status: "Possible Opportunity",
    contracted_customer: "",
    end_customer: "",
    total_funding: "",
    cost_share_amount: "",
    project_duration: "",
    description: "",
    department_name: "",
    lead_researcher: "",
    notes: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleSelect(name: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const body = {
      name: form.name,
      project_status: form.project_status,
      contracted_customer: form.contracted_customer,
      end_customer: form.end_customer || null,
      total_funding: form.total_funding ? Number(form.total_funding) : null,
      cost_share_amount: form.cost_share_amount ? Number(form.cost_share_amount) : null,
      project_duration: form.project_duration ? Number(form.project_duration) : null,
      description: form.description || null,
      department_name: form.department_name || null,
      lead_researcher: form.lead_researcher || null,
      notes: form.notes || null,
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

      <div className="max-w-2xl mx-auto px-6 py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Create Project</h1>
          <p className="text-sm text-slate-500 mt-1">Define your project details to start budget planning.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Identity */}
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-2 pt-5">
              <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Project Identity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="project_status">Status</Label>
                  <Select value={form.project_status} onValueChange={(v) => handleSelect("project_status", v)}>
                    <SelectTrigger id="project_status" data-testid="select-project-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Possible Opportunity">Possible Opportunity</SelectItem>
                      <SelectItem value="Proposal Development">Proposal Development</SelectItem>
                      <SelectItem value="Proposal Submitted">Proposal Submitted</SelectItem>
                      <SelectItem value="In Contract Negotiations">In Contract Negotiations</SelectItem>
                      <SelectItem value="Project Deployment">Project Deployment</SelectItem>
                      <SelectItem value="Project Completed">Project Completed</SelectItem>
                      <SelectItem value="On Hold">On Hold</SelectItem>
                      <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department_name">Department</Label>
                  <Select value={form.department_name} onValueChange={(v) => handleSelect("department_name", v)}>
                    <SelectTrigger id="department_name" data-testid="input-department">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ONS">OCC</SelectItem>
                      <SelectItem value="DSS">DSS</SelectItem>
                      <SelectItem value="IS">IS</SelectItem>
                      <SelectItem value="OSS">OSS</SelectItem>
                      <SelectItem value="ML">ML</SelectItem>
                      <SelectItem value="MA">MA</SelectItem>
                      <SelectItem value="Kay">Kay</SelectItem>
                      <SelectItem value="Moto">Moto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="lead_researcher">Lead Researcher</Label>
                <Input
                  id="lead_researcher"
                  name="lead_researcher"
                  placeholder="e.g. Dr. Jane Smith"
                  value={form.lead_researcher}
                  onChange={handleChange}
                  data-testid="input-lead-researcher"
                />
              </div>
            </CardContent>
          </Card>

          {/* Customer Chain */}
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-2 pt-5">
              <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Customer Chain</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="contracted_customer">Contracted Customer *</Label>
                <Input
                  id="contracted_customer"
                  name="contracted_customer"
                  placeholder="e.g. University of Texas"
                  value={form.contracted_customer}
                  onChange={handleChange}
                  required
                  data-testid="input-contracted-customer"
                />
                <p className="text-xs text-slate-400">The organisation NEC has a direct contract with</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_customer">End Customer</Label>
                <Input
                  id="end_customer"
                  name="end_customer"
                  placeholder="e.g. Department of Energy"
                  value={form.end_customer}
                  onChange={handleChange}
                  data-testid="input-end-customer"
                />
                <p className="text-xs text-slate-400">The organisation that provides the funding (e.g. DOE, NSF)</p>
              </div>
            </CardContent>
          </Card>

          {/* Financials */}
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-2 pt-5">
              <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Financials &amp; Duration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
                <Label htmlFor="project_duration">Project Duration (months)</Label>
                <Input
                  id="project_duration"
                  name="project_duration"
                  type="number"
                  min="1"
                  max="120"
                  step="1"
                  placeholder="e.g. 12"
                  value={form.project_duration}
                  onChange={handleChange}
                  className="font-mono"
                  data-testid="input-project-duration"
                />
              </div>
            </CardContent>
          </Card>

          {/* Details */}
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-2 pt-5">
              <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="description">Short Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Brief description of the project scope..."
                  value={form.description}
                  onChange={handleChange}
                  rows={2}
                  data-testid="input-description"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  placeholder="Any additional notes or context..."
                  value={form.notes}
                  onChange={handleChange}
                  rows={2}
                  data-testid="input-notes"
                />
              </div>
            </CardContent>
          </Card>

          {error && (
            <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-3 py-2" data-testid="text-error">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1 pb-6">
            <Button type="submit" disabled={submitting} className="flex-1" data-testid="button-submit">
              {submitting ? "Creating…" : "Create Project"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setLocation("/")} data-testid="button-cancel">
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
