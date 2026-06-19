import React, { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calculator, SplitSquareHorizontal, CheckCircle2, AlertCircle } from "lucide-react";

type ResearcherRow = {
  id: number;
  monthHours: number[];
};

function Home() {
  // Budget Inputs
  const [totalFunding, setTotalFunding] = useState<number>(100000);
  const [shippingCost, setShippingCost] = useState<number>(10000);
  const [travelCost, setTravelCost] = useState<number>(10000);
  const [equipmentCost, setEquipmentCost] = useState<number>(10000);

  // Project Parameters
  const [numResearchers, setNumResearchers] = useState<number>(2);
  const [researcherRate, setResearcherRate] = useState<number>(130);
  const [projectDuration, setProjectDuration] = useState<number>(2);

  // Table State
  const [researcherRows, setResearcherRows] = useState<ResearcherRow[]>([
    { id: 1, monthHours: [0, 0] },
    { id: 2, monthHours: [0, 0] }
  ]);

  // Sync rows with numResearchers and projectDuration
  useEffect(() => {
    setResearcherRows(prev => {
      let next = [...prev];
      
      // Adjust rows
      if (next.length < numResearchers) {
        for (let i = next.length; i < numResearchers; i++) {
          next.push({ id: i + 1, monthHours: Array(projectDuration).fill(0) });
        }
      } else if (next.length > numResearchers) {
        next = next.slice(0, numResearchers);
      }

      // Adjust columns (months)
      next = next.map(row => {
        let hours = [...row.monthHours];
        if (hours.length < projectDuration) {
          hours = [...hours, ...Array(projectDuration - hours.length).fill(0)];
        } else if (hours.length > projectDuration) {
          hours = hours.slice(0, projectDuration);
        }
        return { ...row, monthHours: hours };
      });

      return next;
    });
  }, [numResearchers, projectDuration]);

  // Derived Values
  const incrementalSpend = shippingCost + travelCost + equipmentCost;
  const laborBudgetAvailable = totalFunding - incrementalSpend;

  const totalLaborCost = researcherRows.reduce((acc, row) => {
    const totalHours = row.monthHours.reduce((sum, h) => sum + h, 0);
    return acc + (totalHours * researcherRate);
  }, 0);

  const variance = laborBudgetAvailable - totalLaborCost;

  // Handlers
  const handleSplitEvenly = () => {
    if (numResearchers === 0 || projectDuration === 0 || researcherRate === 0) return;
    
    const hoursPerResearcher = laborBudgetAvailable / numResearchers / researcherRate;
    const hoursPerMonth = parseFloat((hoursPerResearcher / projectDuration).toFixed(2));

    setResearcherRows(prev => prev.map(row => ({
      ...row,
      monthHours: Array(projectDuration).fill(hoursPerMonth)
    })));
  };

  const handleCellChange = (rowIndex: number, monthIndex: number, val: string) => {
    const parsed = parseFloat(val);
    const value = isNaN(parsed) ? 0 : parsed;
    
    setResearcherRows(prev => {
      const next = [...prev];
      next[rowIndex].monthHours[monthIndex] = value;
      return next;
    });
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 p-6 md:p-12 font-sans text-slate-900">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Calculator className="w-8 h-8 text-primary" />
              Research Budget Planner
            </h1>
            <p className="text-slate-500 mt-1">Plan funding allocation and labor hours with precision.</p>
          </div>
          <div className="flex gap-4">
            <div className="text-right">
              <div className="text-sm font-medium text-slate-500">Labor Budget Available</div>
              <div className="text-2xl font-bold text-slate-900">{formatCurrency(laborBudgetAvailable)}</div>
            </div>
          </div>
        </header>

        {/* Section 1: Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold flex items-center justify-between">
                Funding & Costs
                <Badge variant="secondary" className="font-mono">{formatCurrency(totalFunding)} Total</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="totalFunding">Total Funding ($)</Label>
                <Input 
                  id="totalFunding" 
                  type="number" 
                  value={totalFunding || ''} 
                  onChange={(e) => setTotalFunding(Number(e.target.value))} 
                  className="font-mono"
                />
              </div>
              <div className="grid grid-cols-3 gap-4 pt-2">
                <div className="space-y-2">
                  <Label htmlFor="shipping" className="text-xs text-slate-500">Shipping</Label>
                  <Input id="shipping" type="number" value={shippingCost || ''} onChange={(e) => setShippingCost(Number(e.target.value))} className="font-mono text-sm" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="travel" className="text-xs text-slate-500">Travel</Label>
                  <Input id="travel" type="number" value={travelCost || ''} onChange={(e) => setTravelCost(Number(e.target.value))} className="font-mono text-sm" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="equipment" className="text-xs text-slate-500">Equipment</Label>
                  <Input id="equipment" type="number" value={equipmentCost || ''} onChange={(e) => setEquipmentCost(Number(e.target.value))} className="font-mono text-sm" />
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-md border border-slate-100 flex justify-between items-center text-sm">
                <span className="text-slate-600 font-medium">Incremental Spend</span>
                <span className="font-mono font-semibold">{formatCurrency(incrementalSpend)}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">Labor Parameters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="numResearchers">Number of Researchers</Label>
                <Input 
                  id="numResearchers" 
                  type="number" 
                  min="1"
                  value={numResearchers || ''} 
                  onChange={(e) => setNumResearchers(Math.max(1, Number(e.target.value)))} 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="rate">Rate ($/hr)</Label>
                  <Input 
                    id="rate" 
                    type="number" 
                    min="1"
                    value={researcherRate || ''} 
                    onChange={(e) => setResearcherRate(Math.max(1, Number(e.target.value)))} 
                    className="font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">Project Duration (months)</Label>
                  <Input 
                    id="duration" 
                    type="number" 
                    min="1"
                    value={projectDuration || ''} 
                    onChange={(e) => setProjectDuration(Math.max(1, Number(e.target.value)))} 
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Section 2: Labor Planning Table */}
        <Card className="shadow-sm border-slate-200 overflow-hidden">
          <CardHeader className="bg-white border-b border-slate-100 flex flex-row items-center justify-between py-4">
            <CardTitle className="text-lg font-semibold">Labor Plan</CardTitle>
            <Button onClick={handleSplitEvenly} variant="secondary" size="sm" className="font-medium gap-2">
              <SplitSquareHorizontal className="w-4 h-4" />
              Split Evenly
            </Button>
          </CardHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[150px] font-semibold text-slate-700">Researcher</TableHead>
                  <TableHead className="w-[100px] text-right font-semibold text-slate-700">Rate</TableHead>
                  {Array.from({ length: projectDuration }).map((_, i) => (
                    <TableHead key={i} className="text-center font-semibold text-slate-700 min-w-[100px]">Month {i + 1}</TableHead>
                  ))}
                  <TableHead className="text-right font-semibold text-slate-700">Total Hours</TableHead>
                  <TableHead className="text-right font-semibold text-slate-700">Labor Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {researcherRows.map((row, rowIndex) => {
                  const totalRowHours = row.monthHours.reduce((sum, h) => sum + h, 0);
                  const rowLaborCost = totalRowHours * researcherRate;
                  
                  return (
                    <TableRow key={row.id} className="hover:bg-slate-50/50 transition-colors group">
                      <TableCell className="font-medium">Researcher {row.id}</TableCell>
                      <TableCell className="text-right text-slate-500 font-mono">{formatCurrency(researcherRate)}</TableCell>
                      {row.monthHours.map((hours, monthIndex) => (
                        <TableCell key={monthIndex} className="p-2">
                          <Input 
                            type="number" 
                            className="h-8 text-center font-mono w-full min-w-[80px] border-slate-200 focus:border-primary transition-colors"
                            value={hours === 0 ? '' : hours}
                            placeholder="0"
                            onChange={(e) => handleCellChange(rowIndex, monthIndex, e.target.value)}
                          />
                        </TableCell>
                      ))}
                      <TableCell className="text-right font-mono font-medium">{parseFloat(totalRowHours.toFixed(2))}</TableCell>
                      <TableCell className="text-right font-mono font-medium text-slate-900 group-hover:text-primary transition-colors">
                        {formatCurrency(rowLaborCost)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* Section 3: Budget Summary */}
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-8 justify-between items-center">
              
              <div className="flex-1 w-full space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Summary</h3>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600">Total Labor Allocated</span>
                    <span className="font-mono font-semibold">{formatCurrency(totalLaborCost)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600">Labor Budget Available</span>
                    <span className="font-mono">{formatCurrency(laborBudgetAvailable)}</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-900">Variance</span>
                    <span className={`font-mono font-bold text-lg ${variance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {variance > 0 ? '+' : ''}{formatCurrency(variance)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="hidden md:block w-px h-32 bg-slate-200"></div>

              <div className="flex-1 w-full flex items-center justify-center p-4 rounded-xl transition-colors duration-500 bg-slate-50">
                <div className="max-w-sm text-center">
                  {variance === 0 ? (
                    <div className="flex flex-col items-center gap-2 text-emerald-700">
                      <CheckCircle2 className="w-8 h-8" />
                      <p className="font-medium">Your labor plan exactly matches the available labor budget.</p>
                    </div>
                  ) : variance > 0 ? (
                    <div className="flex flex-col items-center gap-2 text-emerald-700">
                      <CheckCircle2 className="w-8 h-8" />
                      <p className="font-medium">You still have {formatCurrency(variance)} available to allocate toward labor.</p>
                      <p className="text-sm opacity-90">At {formatCurrency(researcherRate)}/hour, this represents ~{Math.floor(variance / researcherRate)} additional hours.</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-rose-700">
                      <AlertCircle className="w-8 h-8" />
                      <p className="font-medium">You are {formatCurrency(Math.abs(variance))} over the available labor budget.</p>
                      <p className="text-sm opacity-90">At {formatCurrency(researcherRate)}/hour, approximately {Math.ceil(Math.abs(variance) / researcherRate)} hours need to be removed.</p>
                    </div>
                  )}
                </div>
              </div>
              
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

function App() {
  return (
    <TooltipProvider>
      <Home />
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
