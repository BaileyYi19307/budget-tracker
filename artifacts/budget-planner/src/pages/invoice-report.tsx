import { Fragment, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ChevronLeft, Download } from "lucide-react";
import XLSX from "xlsx-js-style";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Project } from "@/lib/types";
import { usePlanning } from "@/contexts/planning-context";
import {
  buildInvoiceReport,
  CostSource,
  currentFiscalYear,
  Figure,
  FISCAL_QUARTERS,
  invoicingActualsOutsideFy,
  ProjectReportRow,
} from "@/lib/invoice-report";

const fmt = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);

/** Screen highlight for plan vs actual vs mixed rollups. */
function sourceClass(source: CostSource) {
  if (source === "actual") return "bg-amber-50 text-amber-900";
  if (source === "mixed") return "bg-orange-50 text-orange-900";
  if (source === "plan") return "bg-violet-50/70 text-slate-800";
  return "text-slate-800";
}

/** Excel fills: amber = actuals, violet = plan, peach = mixed. */
function excelFill(source: CostSource): { patternType: "solid"; fgColor: { rgb: string } } | undefined {
  if (source === "actual") return { patternType: "solid", fgColor: { rgb: "FEF3C7" } };
  if (source === "mixed") return { patternType: "solid", fgColor: { rgb: "FFEDD5" } };
  if (source === "plan") return { patternType: "solid", fgColor: { rgb: "EDE9FE" } };
  return undefined;
}

function excelFontColor(source: CostSource, negative: boolean) {
  if (negative) return { rgb: "BE123C" };
  if (source === "actual") return { rgb: "92400E" };
  if (source === "mixed") return { rgb: "9A3412" };
  return { rgb: "1E293B" };
}

function Money({ figure, field, grouped = false }: { figure: Figure; field: "invoice" | "incremental" | "net"; grouped?: boolean }) {
  const value = figure[field];
  return (
    <td
      className={`px-2 py-2 text-right font-mono text-xs whitespace-nowrap ${grouped ? "border-l border-slate-100" : ""} ${
        value < 0 ? "text-rose-600" : sourceClass(figure.source)
      }`}
    >
      {value === 0 ? <span className="text-slate-300">—</span> : fmt(value)}
    </td>
  );
}

function Triple({ figure }: { figure: Figure }) {
  return (
    <>
      <Money figure={figure} field="invoice" grouped />
      <Money figure={figure} field="incremental" />
      <Money figure={figure} field="net" />
    </>
  );
}

type SheetCell = string | number | { v: string | number; t?: "s" | "n"; s?: Record<string, unknown> };

function moneyCell(value: number, source: CostSource): SheetCell {
  const fill = excelFill(source);
  return {
    v: value,
    t: "n",
    s: {
      fill,
      font: { color: excelFontColor(source, value < 0), name: "Calibri", sz: 11 },
      alignment: { horizontal: "right" },
      numFmt: '"$"#,##0',
    },
  };
}

function textCell(value: string, bold = false): SheetCell {
  return {
    v: value,
    t: "s",
    s: {
      font: { bold, name: "Calibri", sz: 11, color: { rgb: "1E293B" } },
      alignment: { horizontal: "left" },
    },
  };
}

function headerCell(value: string): SheetCell {
  return {
    v: value,
    t: "s",
    s: {
      font: { bold: true, name: "Calibri", sz: 10, color: { rgb: "475569" } },
      fill: { patternType: "solid", fgColor: { rgb: "F8FAFC" } },
      alignment: { horizontal: "center" },
    },
  };
}

function figureCells(parts: Figure[]): SheetCell[] {
  return parts.flatMap((part) => [
    moneyCell(part.invoice, part.source),
    moneyCell(part.incremental, part.source),
    moneyCell(part.net, part.source),
  ]);
}

function downloadReport(
  fyStartYear: number,
  months: { label: string }[],
  rows: ProjectReportRow[],
  totals: ReturnType<typeof buildInvoiceReport>["totals"]
) {
  const top: SheetCell[] = [headerCell("Project"), headerCell("Dept"), headerCell("Funding source"), headerCell("Status")];
  const sub: SheetCell[] = [headerCell(""), headerCell(""), headerCell(""), headerCell("")];
  const pushTriple = (label: string) => {
    top.push(headerCell(label), headerCell(""), headerCell(""));
    sub.push(headerCell("Invoice"), headerCell("Incremental"), headerCell("Net funding"));
  };
  pushTriple(`FY${fyStartYear} total`);
  pushTriple("1st half (Apr–Sep)");
  pushTriple("2nd half (Oct–Mar)");
  FISCAL_QUARTERS.forEach((quarter, index) => {
    pushTriple(`${quarter.label} ${quarter.range}`);
    months.slice(index * 3, index * 3 + 3).forEach((month) => pushTriple(month.label));
  });

  const rowCells = (row: ProjectReportRow): SheetCell[] => {
    const cells: SheetCell[] = [textCell(row.name, true), textCell(row.department), textCell(row.fundingSource), textCell(row.status)];
    cells.push(...figureCells([row.fy, row.firstHalf, row.secondHalf]));
    FISCAL_QUARTERS.forEach((_, index) => {
      cells.push(...figureCells([row.quarters[index], ...row.months.slice(index * 3, index * 3 + 3)]));
    });
    return cells;
  };
  const totalCells = (): SheetCell[] => {
    const cells: SheetCell[] = [textCell("Totals", true), textCell(""), textCell(""), textCell("")];
    cells.push(...figureCells([totals.fy, totals.firstHalf, totals.secondHalf]));
    FISCAL_QUARTERS.forEach((_, index) => {
      cells.push(...figureCells([totals.quarters[index], ...totals.months.slice(index * 3, index * 3 + 3)]));
    });
    return cells;
  };

  const legend: SheetCell[][] = [
    [],
    [textCell("Color key", true)],
    [
      {
        v: "Plan (Invoicing time unchecked)",
        t: "s",
        s: {
          fill: excelFill("plan"),
          font: { name: "Calibri", sz: 11, color: excelFontColor("plan", false) },
        },
      },
    ],
    [
      {
        v: "Actuals (Invoicing time checked)",
        t: "s",
        s: {
          fill: excelFill("actual"),
          font: { name: "Calibri", sz: 11, color: excelFontColor("actual", false) },
        },
      },
    ],
    [
      {
        v: "Mixed (rollup includes both plan and actual months)",
        t: "s",
        s: {
          fill: excelFill("mixed"),
          font: { name: "Calibri", sz: 11, color: excelFontColor("mixed", false) },
        },
      },
    ],
  ];

  const sheet = XLSX.utils.aoa_to_sheet([top, sub, ...rows.map(rowCells), totalCells(), ...legend]);
  sheet["!cols"] = [
    { wch: 28 },
    { wch: 8 },
    { wch: 22 },
    { wch: 22 },
    ...Array.from({ length: top.length - 4 }, () => ({ wch: 12 })),
  ];
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, `FY${fyStartYear}`);
  XLSX.writeFile(book, `FY${fyStartYear} Invoice Report.xlsx`);
}

export default function InvoiceReportPage() {
  const { savedPlans, reportInclusion, plansReady } = usePlanning();
  const [projects, setProjects] = useState<Project[]>([]);
  const [fyStartYear, setFyStartYear] = useState(currentFiscalYear);

  useEffect(() => {
    fetch("/api/projects")
      .then((response) => response.json())
      .then(setProjects)
      .catch(() => {});
  }, []);

  const includedProjects = useMemo(
    () => projects.filter((project) => reportInclusion[String(project.id)] !== false),
    [projects, reportInclusion]
  );
  const report = useMemo(
    () => buildInvoiceReport(includedProjects, savedPlans, fyStartYear),
    [includedProjects, savedPlans, fyStartYear]
  );
  const outsideHints = useMemo(
    () => invoicingActualsOutsideFy(includedProjects, savedPlans, fyStartYear),
    [includedProjects, savedPlans, fyStartYear]
  );
  const suggestedFyYears = useMemo(
    () => [...new Set(outsideHints.flatMap((hint) => hint.fiscalYears))].sort((a, b) => a - b),
    [outsideHints]
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-[1600px] mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
              <ChevronLeft className="w-4 h-4" />
              Portfolio
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Invoice Report</h1>
              <p className="text-xs text-slate-500">Department view for FY{fyStartYear}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Select value={String(fyStartYear)} onValueChange={(value) => setFyStartYear(Number(value))}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[2024, 2025, 2026, 2027, 2028].map((year) => (
                  <SelectItem key={year} value={String(year)}>FY{year}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => downloadReport(fyStartYear, report.months, report.rows, report.totals)}
            >
              <Download className="w-4 h-4" />
              Download Excel
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto px-6 py-6 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600 space-y-1">
          <p>This is the fiscal-year grid other departments use. A fiscal year runs April through March.</p>
          <p><span className="font-medium text-slate-800">Invoice</span> is labour plus incremental for that month. Only projects checked on the portfolio are included.</p>
          <p><span className="font-medium text-slate-800">Incremental</span> is equipment, travel, and shipping. A quarter marked as invoicing time uses that quarter’s actual costs; every other quarter stays on the plan.</p>
          <p><span className="font-medium text-slate-800">Net funding</span> is invoice minus incremental. Quarters, halves, and the year are sums of the months inside them.</p>
          <div className="flex flex-wrap gap-4 pt-2 text-xs">
            <span className="inline-flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-sm bg-violet-100 border border-violet-200" /> Plan</span>
            <span className="inline-flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-sm bg-amber-100 border border-amber-200" /> Actuals (invoicing time)</span>
            <span className="inline-flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-sm bg-orange-100 border border-orange-200" /> Mixed</span>
          </div>
        </div>

        {outsideHints.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-900 space-y-2">
            <p className="font-medium">Invoicing-time actuals sit in a different fiscal year than FY{fyStartYear}.</p>
            <ul className="list-disc pl-5 space-y-1 text-amber-800">
              {outsideHints.map((hint) => (
                <li key={hint.name}>
                  {hint.name}: {hint.labels.join(", ")} → FY{hint.fiscalYears.join(", FY")}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              {suggestedFyYears.map((year) => (
                <Button key={year} size="sm" variant="outline" className="border-amber-300 bg-white hover:bg-amber-100" onClick={() => setFyStartYear(year)}>
                  Switch to FY{year}
                </Button>
              ))}
            </div>
          </div>
        )}

        {!plansReady ? (
          <div className="bg-white border border-slate-200 rounded-xl px-6 py-12 text-center text-sm text-slate-500">
            Loading saved plans…
          </div>
        ) : report.rows.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl px-6 py-12 text-center text-sm text-slate-500">
            No projects are selected. Check the projects to include on the portfolio.
          </div>
        ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-auto">
          <table className="text-sm border-collapse min-w-max">
            <thead>
              <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="sticky left-0 bg-slate-50 px-4 py-2 text-left font-semibold min-w-[220px]" rowSpan={2}>Project</th>
                <th className="px-3 py-2 text-left font-semibold" rowSpan={2}>Dept</th>
                <th className="px-3 py-2 text-left font-semibold" rowSpan={2}>Funding source</th>
                <th className="px-3 py-2 text-left font-semibold" rowSpan={2}>Status</th>
                <th className="px-2 py-2 text-center font-semibold border-l border-slate-200" colSpan={3}>FY{fyStartYear}</th>
                <th className="px-2 py-2 text-center font-semibold border-l border-slate-200" colSpan={3}>1st half</th>
                <th className="px-2 py-2 text-center font-semibold border-l border-slate-200" colSpan={3}>2nd half</th>
                {FISCAL_QUARTERS.map((quarter, index) => (
                  <Fragment key={quarter.label}>
                    <th className="px-2 py-2 text-center font-semibold border-l border-slate-200" colSpan={3}>
                      {quarter.label}
                      <span className="block normal-case tracking-normal text-slate-400">{quarter.range}</span>
                    </th>
                    {report.months.slice(index * 3, index * 3 + 3).map((month) => (
                      <th key={month.label} className="px-2 py-2 text-center font-semibold border-l border-slate-200" colSpan={3}>
                        {month.label}
                      </th>
                    ))}
                  </Fragment>
                ))}
              </tr>
              <tr className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                {Array.from({ length: 3 + FISCAL_QUARTERS.length * 4 }).map((_, index) => (
                  <TripleHeader key={index} first />
                ))}
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row) => (
                <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="sticky left-0 bg-white px-4 py-2 font-medium text-slate-900">{row.name}</td>
                  <td className="px-3 py-2 text-slate-600">{row.department || "—"}</td>
                  <td className="px-3 py-2 text-slate-600">{row.fundingSource}</td>
                  <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{row.status}</td>
                  <Triple figure={row.fy} />
                  <Triple figure={row.firstHalf} />
                  <Triple figure={row.secondHalf} />
                  {FISCAL_QUARTERS.map((_, index) => (
                    <Fragment key={index}>
                      <Triple figure={row.quarters[index]} />
                      {row.months.slice(index * 3, index * 3 + 3).map((month, monthIndex) => (
                        <Triple key={monthIndex} figure={month} />
                      ))}
                    </Fragment>
                  ))}
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 bg-slate-50 font-semibold">
                <td className="sticky left-0 bg-slate-50 px-4 py-2">Totals</td>
                <td /><td /><td />
                <Triple figure={report.totals.fy} />
                <Triple figure={report.totals.firstHalf} />
                <Triple figure={report.totals.secondHalf} />
                {FISCAL_QUARTERS.map((_, index) => (
                  <Fragment key={index}>
                    <Triple figure={report.totals.quarters[index]} />
                    {report.totals.months.slice(index * 3, index * 3 + 3).map((month, monthIndex) => (
                      <Triple key={monthIndex} figure={month} />
                    ))}
                  </Fragment>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        )}
      </div>
    </div>
  );
}

function TripleHeader({ first }: { first: boolean }) {
  return (
    <>
      <th className={`px-2 py-1 text-right font-semibold ${first ? "border-l border-slate-200" : ""}`}>Invoice</th>
      <th className="px-2 py-1 text-right font-semibold">Incremental</th>
      <th className="px-2 py-1 text-right font-semibold">Net</th>
    </>
  );
}
