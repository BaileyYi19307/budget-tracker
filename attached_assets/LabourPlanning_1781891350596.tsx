import {
  ReactEventHandler,
  useEffect,
  useMemo,
  useState,
  ChangeEvent,
} from "react";
import React from "react";
import axios from "axios";
import "../styles/LabourPlanning.css";
import { useParams } from "react-router-dom";
import {
  createColumnHelper,
  useReactTable,
  getCoreRowModel,
  flexRender,
} from "@tanstack/react-table";


import { API_URL } from "../config";

import MonthlySpendChart from "../components/MonthlySpendChart";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceArea,
} from "recharts";

//Project

interface Project {
  id: number;
  name: string;
  customer: string;
  start_date: string;
  end_date: string | null;
  total_funding: number | null;
  cost_share_amount: number | null;
}

////Equipment types//

type EquipmentPlanningTableProps = {
  projectDurationMonths: string[];
  projectDurationMonthIndices: number[];
};

type EquipmentItem = {
  id: number;
  name?: string;
  monthlyCost: Record<string, number | "">; //{month: cost}
};


type ShippingItem = {
  id: number;
  name?: string;
  monthlyCost: Record<string, number | "">;
};

type TravelItem = {
  id: number;
  name?: string;
  monthlyCost: Record<string, number | "">;
};

type CostShareItem = {
  id: number;
  name?: string;
  monthlyCost: Record<string, number | "">;
};

type ShippingPlanningTableProps = EquipmentPlanningTableProps;
type TravelPlanningTableProps = EquipmentPlanningTableProps;
type CostSharePlanningTableProps = EquipmentPlanningTableProps;

//Researcher types

type ResearcherHours = {
  user_id: number;
  name?: string;
  hours: Record<string, number | "">;
};

const DEFAULT_RATE = 130;

//hours would be "2026-01":40, etc

// User 1: January Hrs, February Hrs, ..... End of Project Hrs:
//User 2: January Hrs, February Hrs, .... End

//helper functions
function formatDate(date: Date): string {
  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

function getYearFromMonthLabel(monthHeader: string): string {
  console.log("monthHeader is", monthHeader);
  const [, monthIndex] = monthHeader.split(" ");
  console.log("Month index is", monthIndex);
  const year = Math.ceil(Number(monthIndex) / 12) % 12;

  return "Year " + year;
}

function getYear(dateStr: string): string {
  const [, , year] = dateStr.split("-");
  return year;
}

function groupMonthsByYear(months: string[]): Record<string, string[]> {
  return months.reduce<Record<string, string[]>>((acc, month) => {
    const year = getYearFromMonthLabel(month);

    if (!acc[year]) {
      acc[year] = [];
    }

    acc[year].push(month);
    return acc;
  }, {});
}

function formatCurrency(value: number): string {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

//given a start date and end date, return a list of the months in between (inclusive)
function generateProjectDurationMonths(
  projectStart: string,
  projectEnd: string,
): [string[], number[]] {
  console.log("Generate project duration months is being triggered")
  const projectStartDate = new Date(projectStart);
  const projectEndDate = new Date(projectEnd);

  const projectDurationMonths =
    (projectEndDate.getFullYear() - projectStartDate.getFullYear()) * 12 +
    (projectEndDate.getMonth() - projectStartDate.getMonth()+1);

  //need to generate an array of months based on projectDurationMonths
  console.log("Project duration months is", projectDurationMonths);

  let monthHeaders: string[] = [];
  let monthIndices: number[] = [];
  //generate Months 1.... n, where n is projectDurationMonths as column headers
  for (let i = 0; i < projectDurationMonths; i++) {
    monthIndices.push(i + 1);
    monthHeaders.push("Month " + (i + 1));
  }

  console.log("Month headers and month indices are ", monthHeaders,monthIndices)

  return [monthHeaders, monthIndices];
}

export default function LabourPlanning() {
  // const table = useReactTable(options) //takes a options object and returns a table

  // creating a table instance required columns and data
  const [project, setProject] = useState<Project | null>(null);
  const { project_id } = useParams();
  const [error, setError] = useState<string>("");
  const [newResearcherName, setNewResearcherName] = useState("");
  const [showPlannedBreakdown, setShowPlannedBreakdown] = useState(false);

  const [activePlanTab, setActivePlanTab] = useState<"labor" | "equipment" | "travel" | "shipping"|"cost-share">("labor");


  const projectStart = project?.start_date;
  const projectEnd = project?.end_date;

  //column definitions
  //accessor columns - data model, sorted, filtered, groups
  //display columns - display arbitrary content in row (row actions button, checkbox, epxander)
  //grouping columns - no data model - group column

  /* {
  header: how the column header looks,
  cell: how each cell renders,
  footer: optional,
  meta: optional
} */

  //   const projectStart = project?.start_date
  // const projectEnd = project?.end_date

  const [projectDurationMonths, projectDurationMonthIndices] = useMemo(() => {
    if (!projectStart || !projectEnd) return [[], []];
    console.log("There is a project start and end")
    return generateProjectDurationMonths(projectStart, projectEnd);
  }, [projectStart, projectEnd]);

  const defaultHours = Object.fromEntries(
    projectDurationMonthIndices.map((month) => [month, 0]),
  );



  console.log("projectStart", projectStart);
console.log("projectEnd", projectEnd);
console.log("months", projectDurationMonths);



  console.log("indicies for the months are", projectDurationMonthIndices);

  console.log(defaultHours);

  const [data, setData] = useState<ResearcherHours[]>([]);

  const [incrementalEquipment, setIncrementalEquipment] = useState<number>(0);
  const [incrementalShipping, setIncrementalShipping] = useState<number>(0);
  const [incrementalTravel, setIncrementalTravel] = useState<number>(0);

  // const columnHelper = useMemo(()=>{createColumnHelper<ResearcherHours>()},[]);

  // const groupedMonths = useMemo(()=>{groupMonthsByYear(projectDurationMonths)},[]);
  const columnHelper = useMemo(() => createColumnHelper<ResearcherHours>(), []);

  const groupedMonths = useMemo(
    () => groupMonthsByYear(projectDurationMonths),
    [projectDurationMonths],
  );


  //Helper function 
  const getRowTotalHours = (row: ResearcherHours):number => {
    return Object.values(row.hours).reduce<number>(
      (total, value) => total + (value === "" ? 0 : value),
      0
    );
  };

  //want to calculate the months based on the duration of the project

  //CONSTANTS
  const totalFunding = project?.total_funding ?? 0;
  const totalIncrementalSpend =
    incrementalEquipment + incrementalShipping + incrementalTravel;
  const totalLaborPlanned = 0;
  const totalLabourCost = 0;

  const totalHours = data.reduce(
  (sum, row) => {
    return sum + getRowTotalHours(row);
  },
  0
  );


  const netFunding = totalFunding - totalIncrementalSpend;
  const laborRemaining = netFunding - totalLaborPlanned;
  const totalProjectPlanned = totalIncrementalSpend + totalLabourCost;


  let numOfPhases = 3;
  

  console.log("project Duration months are are", projectDurationMonths);

  //make some helpers
  const columns = useMemo(() => {
    return [
      // Display Column
      //what data to access, how to display it

      columnHelper.display({
        id: "Select",
        header: "Select",
        cell: (props) => {
          const row = props.row.original;
          console.log("What is row", row);
          return <input type="checkbox"></input>;
        },
      }),

      columnHelper.display({
        id: "name",
        header: "Name",
        cell: (props) => {
          const row = props.row.original;
          return row.name ?? `User ${row.user_id}`;
        },
      }),

      ...Object.entries(groupedMonths).map(([year, monthsInYear]) =>
        columnHelper.group({
          id: year,
          header: year,
          columns: monthsInYear.map((month) => {
            const monthIndex = Number(month.split(" ")[1]);

            return columnHelper.accessor((row) => row.hours[monthIndex] ?? "", {
              id: month,
              header: month,
              cell: (info) => {
                const row = info.row.original;
                const value = row.hours[monthIndex] ?? "";

                function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
                  const rawValue = e.target.value;

                  setData((prev) =>
                    prev.map((researcher) =>
                      researcher.user_id === row.user_id
                        ? {
                            ...researcher,
                            hours: {
                              ...researcher.hours,
                              [monthIndex]:
                                rawValue === "" ? "" : Number(rawValue),
                            },
                          }
                        : researcher,
                    ),
                  );
                }

                return (
                  <input
                    type="number"
                    min={0}
                    value={value}
                    onChange={handleChange}
                  />
                );
              },
            });
          }),
        }),
      ),

      //where does the data come from?
      //we take a row, we want the total hours in that row
      //const totalHours = Object.values(dictionary)-> gives you an array of their keys
      //once you have an array of the hours, you call reduce on it with an accumulator, and a current value
      // return what is being called on it, and an initial value
      //column for total hours
      columnHelper.accessor(
        (row) => {
          const hours = Object.values(row.hours);
          const totalHours = hours.reduce<number>((accumulator, currValue) => {
            return accumulator + (currValue === "" ? 0 : currValue);
          }, 0);
          return totalHours;
        },

        {
          id: "totalHours",
          header: "Total Hours",
        },
      ),

      //column for total monthly cost
      columnHelper.accessor(
        (row) => {
          const hours = Object.values(row.hours);
          const totalHours = hours.reduce<number>((accumulator, currValue) => {
            return accumulator + (currValue === "" ? 0 : currValue);
          }, 0);
          return totalHours * DEFAULT_RATE;
        },

        {
          id: "totalCost",
          header: "Total Cost",
        },
      ),
    ];
  }, [groupedMonths, columnHelper]);

  //fore each visible month column

  //figure out which month index it represents
  //get rows.hours[monthIndex]
  //add it to the total

  const table = useReactTable<ResearcherHours>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.user_id.toString(),
  });

  const monthlyTotals: Record<string, number> = {};

  projectDurationMonths.forEach((month) => {
    monthlyTotals[month] = 0;
  });

  table.getRowModel().rows.forEach((row) => {
    projectDurationMonths.forEach((month) => {
      const value = row.getValue(month);

      monthlyTotals[month] += Number(value || 0);
    });
  });

  console.log("The monthly totals are", monthlyTotals);


const monthlyCostBreakdown = [
  { month: "Month 1", phase: "Phase 1", Labor: 8000, Equipment: 3000, Travel: 1000, Shipping: 500 },
  { month: "Month 2", phase: "Phase 1", Labor: 12000, Equipment: 2000, Travel: 1500, Shipping: 600 },
  { month: "Month 3", phase: "Phase 1", Labor: 18000,  Equipment: 1500, Travel: 1200, Shipping: 400 },

  { month: "Month 4", phase: "Phase 2", Labor: 24000, Equipment: 5000, Travel: 2200, Shipping: 900 },
  { month: "Month 5", phase: "Phase 2", Labor: 31000,  Equipment: 4000, Travel: 2500, Shipping: 1000 },
  { month: "Month 6", phase: "Phase 2", Labor: 35500,  Equipment: 2000, Travel: 1800, Shipping: 800 },

  { month: "Month 7", phase: "Phase 3", Labor: 37200, Equipment: 1000, Travel: 1600, Shipping: 600 },
  { month: "Month 8", phase: "Phase 3", Labor: 34100, Equipment: 800, Travel: 1200, Shipping: 500 },
  { month: "Month 9", phase: "Phase 3", Labor: 29000, Equipment: 500, Travel: 1000, Shipping: 400 },
];





  useEffect(() => {
    console.log("Project state updated:", project);
  }, [project]);

  useEffect(() => {
    async function fetchData() {
      try {
        //fetch all projects
        const project_response = await axios.get(
          `${API_URL}/projects/${project_id}`,
        );
        console.log("The project data is", project_response.data);
        setProject(project_response.data);

        const hours_response = await axios.get(
          `${API_URL}/projects/${project_id}/hours`,
        );

        console.log("hours_response.data", hours_response.data);

        const researchers = Array.isArray(hours_response.data)
          ? hours_response.data
          : hours_response.data.researchers;

        setData(Array.isArray(researchers) ? researchers : []);

        // setData(hours_response.data.researchers)
      } catch (error) {
        console.error("Failed to fetch project data", error);
      }
    }
    fetchData();
  }, []);

  if (!project) {
    return <div> Loading...</div>;
  }

  async function patchHours() {
    try {
      //clean the data, build the payload
      const cleanedData = data.map((researcher) => {
        //researcher is {user_id, hours}
        console.log("here:", researcher);
        let hours = researcher.hours;
        let cleanedHours = Object.fromEntries(
          Object.entries(hours).map(([key, value]) => {
            return [key, value === "" ? 0 : value];
          }),
        );

        return {
          ...researcher,
          hours: cleanedHours,
        };
      });

      console.log("Here is researchers:data", { researchers: cleanedData });
      const response = await axios.patch(
        `${API_URL}/projects/${project_id}/hours/`,
        { researchers: cleanedData },
      );
      console.log("The response is", response);
    } catch (error: any) {
      const message = error.response?.data?.detail || "Something went wrong";
      console.log(message);
      setError(message);
    }
  }

  async function handleAddResearcher() {
    if (!newResearcherName.trim()) {
      return;
    }

    try {
      const response = await axios.post(
        `${API_URL}/projects/${project_id}/researchers/`,
        { name: newResearcherName.trim() },
      );

      setData((prev) => [
        ...prev,
        {
          user_id: response.data.user_id,
          name: response.data.name,
          hours: { ...defaultHours },
        },
      ]);
      setNewResearcherName("");
    } catch (error: any) {
      setError(error.response?.data?.detail || "Something went wrong");
    }
  }

  async function handleChange(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    //try sending data to the place
    patchHours();
  }




const months = [
  { name: "Month 1", phase: "Phase 1" },
  { name: "Month 2", phase: "Phase 1" },
  { name: "Month 3", phase: "Phase 1" },
  { name: "Month 4", phase: "Phase 2" },
  { name: "Month 5", phase: "Phase 2" },
  { name: "Month 6", phase: "Phase 2" },
  { name: "Month 7", phase: "Phase 3" },
  { name: "Month 8", phase: "Phase 3" },
  { name: "Month 9", phase: "Phase 3" },
];

const activities = [
  {
    name: "Activity 1: system dev",
    deliverables: [
      { name: "prototype", months: ["Month 1", "Month 2"] },
      { name: "frontend", months: ["Month 3", "Month 4", "Month 5"] },
      { name: "final report", months: ["Month 8", "Month 9"] },
    ],
  },
];

const phases = [
  { name: "Phase 1", start: 1, span: 3 },
  { name: "Phase 2", start: 4, span: 3 },
  { name: "Phase 3", start: 7, span: 3 },
];

  //skeleton html - will hook in functionality later
  return (
    <div className="labour-page">
      {error && <div className="error-message">{error}</div>}

      <header className="labour-header">
        <div>
          <p className="eyebrow">Labour Planning</p>
          <h1>{project.name}</h1>
          <p className="muted">
            {project.customer} · {project.start_date} to {project.end_date}
          </p>
        </div>

      </header>

{/* 
<div className="dashboard-section">
  <div className="section-header">
    <div>
      <h2>Monthly Cost Breakdown</h2>
      <p className="muted">Labor, equipment, travel, and shipping by month</p>
    </div>
  </div>

<ResponsiveContainer width="100%" height={360}>
  <BarChart data={monthlyCostBreakdown}>
    <CartesianGrid strokeDasharray="3 3" />

    <ReferenceArea
      x1="Month 1"
      x2="Month 3"
      fill="#dbeafe"
      fillOpacity={0.35}
      label={{
        value: "Phase 1",
        position: "top",
        dy: 50,
        style: {
          fill: "#1e3a8a",
          fontWeight: 700,
          fontSize: 13,
        },
      }}
    />

        <ReferenceArea
      x1="Month 4"
      x2="Month 6"
     fill="#f0fdf4" 
      fillOpacity={0.35}
      label={{
        value: "Phase 2",
        position: "top",
        dy: 50,
        style: {
          fill: "#1e3a8a",
          fontWeight: 700,
          fontSize: 13,
        },
      }}
    />

        <ReferenceArea
      x1="Month 7"
      x2="Month 9"
fill="#fff7ed"      fillOpacity={0.35}
      label={{
        value: "Phase 3",
        position: "top",
        dy: 50,
        style: {
          fill: "#1e3a8a",
          fontWeight: 700,
          fontSize: 13,
        },
      }}
    />


    <XAxis dataKey="month" />
    <YAxis />
    <Tooltip />
    <Legend />

    <Bar dataKey="Labor" stackId="cost" fill="#2563eb" />
    <Bar dataKey="Equipment" stackId="cost" fill="#16a34a" />
    <Bar dataKey="Travel" stackId="cost" fill="#f97316" />
    <Bar dataKey="Shipping" stackId="cost" fill="#64748b" />
  </BarChart>
</ResponsiveContainer>
</div>

<div className="month-matrix">
<div className="phase-row">
  <div></div>

  {phases.map((phase) => (
    <div
      key={phase.name}
      className={phase.name.toLowerCase().replace(" ", "-")}
      style={{
        gridColumn: `${phase.start + 1} / span ${phase.span}`,
      }}
    >
      {phase.name}
    </div>
  ))}
</div>

  <div className="month-matrix-row month-header">
    <div>Deliverable</div>

    {months.map((month) => (
      <div key={month.name}>{month.name}</div>
    ))}
  </div>

  {activities.map((activity) => (
    <React.Fragment key={activity.name}>
      <div className="activity-title">{activity.name}</div>

      {activity.deliverables.map((deliverable) => (
        <div className="month-matrix-row" key={deliverable.name}>
          <div>{deliverable.name}</div>

          {months.map((month) => (
            <div key={month.name} className="matrix-cell">
              {deliverable.months.includes(month.name) ? "●" : ""}
            </div>
          ))}
        </div>
      ))}
    </React.Fragment>
  ))}
</div>
       */}




 <section className="dashboard-section">
        <div className="section-header">
          <div>
            <h2>Finance Summary</h2>
            <p className="muted"></p>
          </div>
        </div>

        <div className="funding-list">
          <div>
            <span>Total Funding</span>
            <strong>{formatCurrency(totalFunding)}</strong>
          </div>


          <div>
            <span>Total Labour Hours Planned</span>
            <strong>{formatCurrency(totalHours)}</strong>
          </div>

          <div>
            <span>Labor Planned</span>
            <strong>{formatCurrency(totalLaborPlanned)}</strong>
          </div>

          <div>
            <span>Incremental Spend</span>
            <strong>{formatCurrency(totalIncrementalSpend)}</strong>
          </div>

          <div>
            <span>Planned Project Cost</span>
            <strong>{formatCurrency(totalProjectPlanned)}</strong>
          </div>

          <div>
            <span>Remaining Funding</span>
            <strong>{formatCurrency(laborRemaining)}</strong>
          </div>

          <div>
            <span>Cost Share Amount</span>
            <strong>{formatCurrency(project.cost_share_amount ?? 0)}</strong>
          </div>
        </div>
      </section>

      
{/* 
      <section className="breakdown-grid">
        <div className="dashboard-section">
          <div className="section-header">
            <div>
              <h2>Labor Spend Over Time</h2>
              <p className="muted">
              </p>
            </div>
          </div>

          <div className="monthly-burn-list">
            {Object.entries(monthlyTotals).map(([month, value]) => {
              const cost = value * DEFAULT_RATE;
              const maxMonthlyHours = Math.max(
                ...Object.values(monthlyTotals).map((hours) =>
                  Number(hours || 0),
                ),
                1,
              );
              const barWidth = `${Math.max(
                6,
                (Number(value || 0) / maxMonthlyHours) * 100,
              )}%`;

              return (
                <div className="monthly-burn-row" key={month}>
                  <div className="monthly-burn-label">
                    <strong>{month}</strong>
                    <span>
                      {value} hrs · {formatCurrency(cost)}
                    </span>
                  </div>

                  <div className="monthly-burn-track">
                    <div
                      className="monthly-burn-bar"
                      style={{ width: barWidth }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section> */}

      <section className="dashboard-section">
        <div className="section-header">
          <div>
            <h2>Edit Plan</h2>
            <p className="muted"></p>
          </div>
        </div>

      <div className="tabs">
        <button
          className={`tab ${activePlanTab === "labor" ? "active" : ""}`}
          onClick={() => setActivePlanTab("labor")}
        >
          Labor
        </button>

        <button
          className={`tab ${activePlanTab === "equipment" ? "active" : ""}`}
          onClick={() => setActivePlanTab("equipment")}
        >
          Equipment
        </button>

        <button
          className={`tab ${activePlanTab === "travel" ? "active" : ""}`}
          onClick={() => setActivePlanTab("travel")}
        >
          Travel
        </button>

        <button
          className={`tab ${activePlanTab === "shipping" ? "active" : ""}`}
          onClick={() => setActivePlanTab("shipping")}
        >
          Shipping
        </button>
        <button
          className={`tab ${activePlanTab === "cost-share" ? "active" : ""}`}
          onClick={() => setActivePlanTab("cost-share")}
        >
          Cost Share
        </button>
      </div>



      {activePlanTab === "labor" && (
        <>
        <div className="labor-toolbar">
          <div className="toolbar-left">
            <input
              type="text"
              value={newResearcherName}
              onChange={(e) => setNewResearcherName(e.target.value)}
              placeholder="Add researcher name"
            />
            <button onClick={handleAddResearcher}>Add Researcher</button>
            
          </div>

          {/* <div className="toolbar-right">
            <label>
              View
              <select>
                <option>Monthly</option>
              </select>
            </label>

            <div className="toolbar-button-group">
              <button>Even</button>
              <button>Quarterly</button>
              <button>Yearly</button>
              <button>Clear</button>
            </div>

            <label>
              Rate
              <input type="text" placeholder="132" />
            </label>

            <button>Apply Rate</button>
          </div> */}
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      colSpan={header.colSpan}
                      style={{
                        ...(header.column.id === "totalHours"
                          ? {
                              position: "sticky",
                              right: 140,
                              background: "white",
                              zIndex: 2,
                              minWidth: 140,
                              boxShadow: "-4px 0 6px -2px rgba(0,0,0,0.1)",
                            }
                          : {}),
                        ...(header.column.id === "totalCost"
                          ? {
                              position: "sticky" as const,
                              right: 0,
                              background: "white",
                              zIndex: 2,
                              minWidth: 140,
                              boxShadow: "-4px 0 6px -2px rgba(0,0,0,0.1)",
                            }
                          : {}),
                      }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      style={{
                        ...(cell.column.id === "totalHours"
                          ? {
                              position: "sticky" as const,
                              right: 140,
                              background: "white",
                              zIndex: 2,
                              minWidth: 140,
                              boxShadow: "-4px 0 6px -2px rgba(0,0,0,0.1)",
                            }
                          : {}),
                        ...(cell.column.id === "totalCost"
                          ? {
                              position: "sticky" as const,
                              right: 0,
                              background: "white",
                              zIndex: 2,
                              minWidth: 140,
                              boxShadow: "-4px 0 6px -2px rgba(0,0,0,0.1)",
                            }
                          : {}),
                      }}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
                  <button className="primary-button" onClick={(e) => handleChange(e)}>
          Save Plan
        </button>
        </div>
        </>)}


        {activePlanTab === "equipment" && (
  <EquipmentPlanningTable
    projectDurationMonths={projectDurationMonths}
    projectDurationMonthIndices={projectDurationMonthIndices}
  />
)}

{activePlanTab === "shipping" && (
  <ShippingPlanningTable
    projectDurationMonths={projectDurationMonths}
    projectDurationMonthIndices={projectDurationMonthIndices}
  />
)}

{activePlanTab === "travel" && (
  <TravelPlanningTable
    projectDurationMonths={projectDurationMonths}
    projectDurationMonthIndices={projectDurationMonthIndices}
  />
)}

{activePlanTab === "cost-share" && (
  <CostSharePlanningTable
    projectDurationMonths={projectDurationMonths}
    projectDurationMonthIndices={projectDurationMonthIndices}
  />
)}
      </section>

     
    </div>
  );
}

function EquipmentPlanningTable({
  projectDurationMonths,
  projectDurationMonthIndices,
}: EquipmentPlanningTableProps) {
  //make equipment table
  //equipment name | month 1 | month 2| .... |Total cost


  const { project_id } = useParams();

  const defaultCost = Object.fromEntries(
    projectDurationMonthIndices.map((month) => [month, 0]),
  );

  const testData = [{ id: 1, name:"Banana", monthlyCost: defaultCost }];

  const [error, setError] = useState<string>("");
  const [data, setData] = useState<EquipmentItem[]>(testData);
  const [newEquipmentName, setNewEquipmentName] = useState("");




  const columnHelper = useMemo(() => createColumnHelper<EquipmentItem>(), []);

  const groupedMonths = useMemo(
    () => groupMonthsByYear(projectDurationMonths),
    [projectDurationMonths],
  );


  useEffect(() => {
  async function fetchEquipment() {
    try {
      const response = await axios.get(
        `${API_URL}/projects/${project_id}/equipment/`
      );

      const equipment = response.data.equipment ?? [];

      setData(
        equipment.map((item: EquipmentItem) => ({
          ...item,
          monthlyCost: {
            ...defaultCost,
            ...item.monthlyCost,
          },
        }))
      );
    } catch (error: any) {
      setError(error.response?.data?.detail || "Failed to load equipment");
    }
  }

  fetchEquipment();
}, [project_id]);



async function patchEquipment() {
  try {
    const cleanedData = data.map((equipment) => {
      const cleanedMonthlyCost = Object.fromEntries(
        Object.entries(equipment.monthlyCost).map(([key, value]) => [
          key,
          value === "" ? 0 : value,
        ])
      );

      return {
        ...equipment,
        monthlyCost: cleanedMonthlyCost,
      };
    });

    const response = await axios.patch(
      `${API_URL}/projects/${project_id}/equipment/`,
      { equipment: cleanedData }
    );

    console.log("Saved equipment:", response.data);
  } catch (error: any) {
    setError(error.response?.data?.detail || "Failed to save equipment");
  }
}


  async function handleAddEquipment() {
    if (!newEquipmentName.trim()) {
      return;
    }

    try {
      const response = await axios.post(
        `${API_URL}/projects/${project_id}/equipment/`,
        { name: newEquipmentName.trim() },
      );

      setData((prev) => [
        ...prev,
        {
          id: response.data.id,
          name: response.data.name,
          monthlyCost: { ...defaultCost },
        },
      ]);
      setNewEquipmentName("");
    } catch (error: any) {
      setError(error.response?.data?.detail || "Something went wrong");
    }
  }



  //make some helpers
  const columns = useMemo(() => {
    return [
      // Display Column
      //what data to access, how to display it

      columnHelper.display({
        id: "Select",
        header: "Select",
        cell: (props) => {
          const row = props.row.original;
          console.log("What is row", row);
          return <input type="checkbox"></input>;
        },
      }),

      columnHelper.display({
        id: "name",
        header: "Equipment Item",
        cell: (props) => {
          const row = props.row.original;
          return row.name ?? `Equipment ${row.id}`;
        },
      }),

      ...Object.entries(groupedMonths).map(([year, monthsInYear]) =>
        columnHelper.group({
          id: year,
          header: year,
          columns: monthsInYear.map((month) => {
            const monthIndex = Number(month.split(" ")[1]);

            return columnHelper.accessor((row) => row.monthlyCost[monthIndex] ?? "", {
              id: month,
              header: month,
              cell: (info) => {
                const row = info.row.original;
                const value = row.monthlyCost[monthIndex] ?? "";

                function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
                  const rawValue = e.target.value;

                  setData((prev) =>
                    prev.map((equipment) =>
                      equipment.id === row.id
                        ? {
                            ...equipment,
                            monthlyCost: {
                              ...equipment.monthlyCost,
                              [monthIndex]:
                                rawValue === "" ? "" : Number(rawValue),
                            },
                          }
                        : equipment,
                    ),
                  );
                }

                return (
                  <input
                    type="number"
                    min={0}
                    value={value}
                    onChange={handleChange}
                  />
                );
              },
            });
          }),
        }),
      ),

      //where does the data come from?
      //we take a row, we want the total hours in that row
      //const totalHours = Object.values(dictionary)-> gives you an array of their keys
      //once you have an array of the hours, you call reduce on it with an accumulator, and a current value
      // return what is being called on it, and an initial value
      //column for total hours

      //column for total monthly cost
      columnHelper.accessor(
        (row) => {
          const monthlyCosts = Object.values(row.monthlyCost);
          const totalCost = monthlyCosts.reduce<number>((accumulator, currValue) => {
            return accumulator + (currValue === "" ? 0 : currValue);
          }, 0);
          return totalCost;
        },

        {
          id: "totalCost",
          header: "Total Cost",
        },
      ),
    ];
  }, [groupedMonths, columnHelper]);

    const table = useReactTable<EquipmentItem>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id.toString(),
  });




  return <div>        


<div className="labor-toolbar">
  <div className="toolbar-left">
    <input
      type="text"
      value={newEquipmentName}
      onChange={(e) => setNewEquipmentName(e.target.value)}
      placeholder="Add New Equipment Item"
    />
    <button onClick={handleAddEquipment}>Add Equipment Item</button>
    <button onClick={patchEquipment}>Save Equipment</button>
  </div>
</div>
    <div className="table-wrapper">
          <table>
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      colSpan={header.colSpan}
                      style={{
                        ...(header.column.id === "totalHours"
                          ? {
                              position: "sticky",
                              right: 140,
                              background: "white",
                              zIndex: 2,
                              minWidth: 140,
                              boxShadow: "-4px 0 6px -2px rgba(0,0,0,0.1)",
                            }
                          : {}),
                        ...(header.column.id === "totalCost"
                          ? {
                              position: "sticky" as const,
                              right: 0,
                              background: "white",
                              zIndex: 2,
                              minWidth: 140,
                              boxShadow: "-4px 0 6px -2px rgba(0,0,0,0.1)",
                            }
                          : {}),
                      }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      style={{
                        ...(cell.column.id === "totalHours"
                          ? {
                              position: "sticky" as const,
                              right: 140,
                              background: "white",
                              zIndex: 2,
                              minWidth: 140,
                              boxShadow: "-4px 0 6px -2px rgba(0,0,0,0.1)",
                            }
                          : {}),
                        ...(cell.column.id === "totalCost"
                          ? {
                              position: "sticky" as const,
                              right: 0,
                              background: "white",
                              zIndex: 2,
                              minWidth: 140,
                              boxShadow: "-4px 0 6px -2px rgba(0,0,0,0.1)",
                            }
                          : {}),
                      }}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>;
}


function ShippingPlanningTable({
  projectDurationMonths,
  projectDurationMonthIndices,
}: ShippingPlanningTableProps) {
  const { project_id } = useParams();

  const defaultCost = Object.fromEntries(
    projectDurationMonthIndices.map((month) => [month, 0])
  );

  const [error, setError] = useState<string>("");
  const [data, setData] = useState<ShippingItem[]>([]);
  const [newShippingName, setNewShippingName] = useState("");

  const columnHelper = useMemo(() => createColumnHelper<ShippingItem>(), []);

  const groupedMonths = useMemo(
    () => groupMonthsByYear(projectDurationMonths),
    [projectDurationMonths]
  );

  useEffect(() => {
    async function fetchShipping() {
      try {
        const response = await axios.get(
          `${API_URL}/projects/${project_id}/shipping/`
        );

        const shipping = response.data.shipping ?? [];

        setData(
          shipping.map((item: ShippingItem) => ({
            ...item,
            monthlyCost: {
              ...defaultCost,
              ...item.monthlyCost,
            },
          }))
        );
      } catch (error: any) {
        setError(error.response?.data?.detail || "Failed to load shipping");
      }
    }

    fetchShipping();
  }, [project_id, projectDurationMonthIndices.join(",")]);

  async function handleAddShipping() {
    if (!newShippingName.trim()) return;

    try {
      const response = await axios.post(
        `${API_URL}/projects/${project_id}/shipping/`,
        { name: newShippingName.trim() }
      );

      setData((prev) => [
        ...prev,
        {
          id: response.data.id,
          name: response.data.name,
          monthlyCost: { ...defaultCost },
        },
      ]);

      setNewShippingName("");
    } catch (error: any) {
      setError(error.response?.data?.detail || "Something went wrong");
    }
  }

  async function patchShipping() {
    try {
      const cleanedData = data.map((shipping) => ({
        ...shipping,
        monthlyCost: Object.fromEntries(
          Object.entries(shipping.monthlyCost).map(([key, value]) => [
            key,
            value === "" ? 0 : value,
          ])
        ),
      }));

      const response = await axios.patch(
        `${API_URL}/projects/${project_id}/shipping/`,
        { shipping: cleanedData }
      );

      console.log("Saved shipping:", response.data);
    } catch (error: any) {
      setError(error.response?.data?.detail || "Failed to save shipping");
    }
  }

  const columns = useMemo(() => {
    return [
      columnHelper.display({
        id: "name",
        header: "Shipping Item",
        cell: (props) => {
          const row = props.row.original;
          return row.name ?? `Shipping ${row.id}`;
        },
      }),

      ...Object.entries(groupedMonths).map(([year, monthsInYear]) =>
        columnHelper.group({
          id: year,
          header: year,
          columns: monthsInYear.map((month) => {
            const monthIndex = Number(month.split(" ")[1]);

            return columnHelper.accessor(
              (row) => row.monthlyCost[monthIndex] ?? "",
              {
                id: month,
                header: month,
                cell: (info) => {
                  const row = info.row.original;
                  const value = row.monthlyCost[monthIndex] ?? "";

                  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
                    const rawValue = e.target.value;

                    setData((prev) =>
                      prev.map((shipping) =>
                        shipping.id === row.id
                          ? {
                              ...shipping,
                              monthlyCost: {
                                ...shipping.monthlyCost,
                                [monthIndex]:
                                  rawValue === "" ? "" : Number(rawValue),
                              },
                            }
                          : shipping
                      )
                    );
                  }

                  return (
                    <input
                      type="number"
                      min={0}
                      value={value}
                      onChange={handleChange}
                    />
                  );
                },
              }
            );
          }),
        })
      ),

      columnHelper.accessor(
        (row) => {
          return Object.values(row.monthlyCost).reduce<number>(
            (sum, value) => sum + (value === "" ? 0 : value),
            0
          );
        },
        {
          id: "totalCost",
          header: "Total Shipping Cost",
        }
      ),
    ];
  }, [groupedMonths, columnHelper]);

  const table = useReactTable<ShippingItem>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id.toString(),
  });

  return (
    <div>
      {error && <div className="error-message">{error}</div>}

      <div className="labor-toolbar">
        <div className="toolbar-left">
          <input
            type="text"
            value={newShippingName}
            onChange={(e) => setNewShippingName(e.target.value)}
            placeholder="Add New Shipping Cost"
          />
          <button onClick={handleAddShipping}>Add Shipping Cost</button>
          <button onClick={patchShipping}>Save Shipping</button>
        </div>
      </div>

      <PlanningTable table={table} />
    </div>
  );
}


function TravelPlanningTable({
  projectDurationMonths,
  projectDurationMonthIndices,
}: TravelPlanningTableProps) {
  const { project_id } = useParams();

  const defaultCost = Object.fromEntries(
    projectDurationMonthIndices.map((month) => [month, 0])
  );

  const [error, setError] = useState<string>("");
  const [data, setData] = useState<TravelItem[]>([]);
  const [newTravelName, setNewTravelName] = useState("");

  const columnHelper = useMemo(() => createColumnHelper<TravelItem>(), []);

  const groupedMonths = useMemo(
    () => groupMonthsByYear(projectDurationMonths),
    [projectDurationMonths]
  );

  useEffect(() => {
    async function fetchTravel() {
      try {
        const response = await axios.get(
          `${API_URL}/projects/${project_id}/travel/`
        );

        const travel = response.data.travel ?? [];

        setData(
          travel.map((item: TravelItem) => ({
            ...item,
            monthlyCost: {
              ...defaultCost,
              ...item.monthlyCost,
            },
          }))
        );
      } catch (error: any) {
        setError(error.response?.data?.detail || "Failed to load travel");
      }
    }

    fetchTravel();
  }, [project_id, projectDurationMonthIndices.join(",")]);

  async function handleAddTravel() {
    if (!newTravelName.trim()) return;

    try {
      const response = await axios.post(
        `${API_URL}/projects/${project_id}/travel/`,
        { name: newTravelName.trim() }
      );

      setData((prev) => [
        ...prev,
        {
          id: response.data.id,
          name: response.data.name,
          monthlyCost: { ...defaultCost },
        },
      ]);

      setNewTravelName("");
    } catch (error: any) {
      setError(error.response?.data?.detail || "Something went wrong");
    }
  }

  async function patchTravel() {
    try {
      const cleanedData = data.map((travel) => ({
        ...travel,
        monthlyCost: Object.fromEntries(
          Object.entries(travel.monthlyCost).map(([key, value]) => [
            key,
            value === "" ? 0 : value,
          ])
        ),
      }));

      const response = await axios.patch(
        `${API_URL}/projects/${project_id}/travel/`,
        { travel: cleanedData }
      );

      console.log("Saved travel:", response.data);
    } catch (error: any) {
      setError(error.response?.data?.detail || "Failed to save travel");
    }
  }

  const columns = useMemo(() => {
    return [
      columnHelper.display({
        id: "name",
        header: "Traveller",
        cell: (props) => {
          const row = props.row.original;
          return row.name ?? `Travel ${row.id}`;
        },
      }),

      ...Object.entries(groupedMonths).map(([year, monthsInYear]) =>
        columnHelper.group({
          id: year,
          header: year,
          columns: monthsInYear.map((month) => {
            const monthIndex = Number(month.split(" ")[1]);

            return columnHelper.accessor(
              (row) => row.monthlyCost[monthIndex] ?? "",
              {
                id: month,
                header: month,
                cell: (info) => {
                  const row = info.row.original;
                  const value = row.monthlyCost[monthIndex] ?? "";

                  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
                    const rawValue = e.target.value;

                    setData((prev) =>
                      prev.map((travel) =>
                        travel.id === row.id
                          ? {
                              ...travel,
                              monthlyCost: {
                                ...travel.monthlyCost,
                                [monthIndex]:
                                  rawValue === "" ? "" : Number(rawValue),
                              },
                            }
                          : travel
                      )
                    );
                  }

                  return (
                    <input
                      type="number"
                      min={0}
                      value={value}
                      onChange={handleChange}
                    />
                  );
                },
              }
            );
          }),
        })
      ),

      columnHelper.accessor(
        (row) => {
          return Object.values(row.monthlyCost).reduce<number>(
            (sum, value) => sum + (value === "" ? 0 : value),
            0
          );
        },
        {
          id: "totalCost",
          header: "Total Travel Cost",
        }
      ),
    ];
  }, [groupedMonths, columnHelper]);

  const table = useReactTable<TravelItem>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id.toString(),
  });

  return (
    <div>
      {error && <div className="error-message">{error}</div>}

      <div className="labor-toolbar">
        <div className="toolbar-left">
          <input
            type="text"
            value={newTravelName}
            onChange={(e) => setNewTravelName(e.target.value)}
            placeholder="Add New Travel Cost"
          />
          <button onClick={handleAddTravel}>Add Travel Cost</button>
          <button onClick={patchTravel}>Save Travel</button>
        </div>
      </div>

      <PlanningTable table={table} />
    </div>
  );
}

function PlanningTable({ table }: { table: any }) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          {table.getHeaderGroups().map((headerGroup: any) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header: any) => (
                <th key={header.id} colSpan={header.colSpan}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </th>
              ))}
            </tr>
          ))}
        </thead>

        <tbody>
          {table.getRowModel().rows.map((row: any) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell: any) => (
                <td key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}






function CostSharePlanningTable({
  projectDurationMonths,
  projectDurationMonthIndices,
}: CostSharePlanningTableProps) {
  const { project_id } = useParams();

  const defaultCost = Object.fromEntries(
    projectDurationMonthIndices.map((month) => [month, 0])
  );

  const [error, setError] = useState<string>("");
  const [data, setData] = useState<CostShareItem[]>([]);
  const [newCostShareName, setNewCostShareName] = useState("");

  const columnHelper = useMemo(() => createColumnHelper<TravelItem>(), []);

  const groupedMonths = useMemo(
    () => groupMonthsByYear(projectDurationMonths),
    [projectDurationMonths]
  );

  useEffect(() => {
    async function fetchTravel() {
      try {
        const response = await axios.get(
          `${API_URL}/projects/${project_id}/cost-share/`
        );

        const travel = response.data.travel ?? [];

        setData(
          travel.map((item: TravelItem) => ({
            ...item,
            monthlyCost: {
              ...defaultCost,
              ...item.monthlyCost,
            },
          }))
        );
      } catch (error: any) {
        setError(error.response?.data?.detail || "Failed to load travel");
      }
    }

    fetchTravel();
  }, [project_id, projectDurationMonthIndices.join(",")]);

  async function handleAddTravel() {
    if (!newCostShareName.trim()) return;

    try {
      const response = await axios.post(
        `${API_URL}/projects/${project_id}/cost-share/`,
        { name: newCostShareName.trim() }
      );

      setData((prev) => [
        ...prev,
        {
          id: response.data.id,
          name: response.data.name,
          monthlyCost: { ...defaultCost },
        },
      ]);

      setNewCostShareName("");
    } catch (error: any) {
      setError(error.response?.data?.detail || "Something went wrong");
    }
  }

  async function patchTravel() {
    try {
      const cleanedData = data.map((travel) => ({
        ...travel,
        monthlyCost: Object.fromEntries(
          Object.entries(travel.monthlyCost).map(([key, value]) => [
            key,
            value === "" ? 0 : value,
          ])
        ),
      }));

      const response = await axios.patch(
        `${API_URL}/projects/${project_id}/cost-share/`,
        { travel: cleanedData }
      );

      console.log("Saved cost share:", response.data);
    } catch (error: any) {
      setError(error.response?.data?.detail || "Failed to save cost share");
    }
  }

  const columns = useMemo(() => {
    return [
      columnHelper.display({
        id: "name",
        header: "Cost-share item",
        cell: (props) => {
          const row = props.row.original;
          return row.name ?? `Item ${row.id}`;
        },
      }),

      ...Object.entries(groupedMonths).map(([year, monthsInYear]) =>
        columnHelper.group({
          id: year,
          header: year,
          columns: monthsInYear.map((month) => {
            const monthIndex = Number(month.split(" ")[1]);

            return columnHelper.accessor(
              (row) => row.monthlyCost[monthIndex] ?? "",
              {
                id: month,
                header: month,
                cell: (info) => {
                  const row = info.row.original;
                  const value = row.monthlyCost[monthIndex] ?? "";

                  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
                    const rawValue = e.target.value;

                    setData((prev) =>
                      prev.map((travel) =>
                        travel.id === row.id
                          ? {
                              ...travel,
                              monthlyCost: {
                                ...travel.monthlyCost,
                                [monthIndex]:
                                  rawValue === "" ? "" : Number(rawValue),
                              },
                            }
                          : travel
                      )
                    );
                  }

                  return (
                    <input
                      type="number"
                      min={0}
                      value={value}
                      onChange={handleChange}
                    />
                  );
                },
              }
            );
          }),
        })
      ),

      columnHelper.accessor(
        (row) => {
          return Object.values(row.monthlyCost).reduce<number>(
            (sum, value) => sum + (value === "" ? 0 : value),
            0
          );
        },
        {
          id: "totalCost",
          header: "Total Cost Share",
        }
      ),
    ];
  }, [groupedMonths, columnHelper]);

  const table = useReactTable<TravelItem>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id.toString(),
  });

  return (
    <div>
      {error && <div className="error-message">{error}</div>}

      <div className="labor-toolbar">
        <div className="toolbar-left">
          <input
            type="text"
            value={newCostShareName}
            onChange={(e) => setNewCostShareName(e.target.value)}
            placeholder="Add New Cost Share Item"
          />
          <button onClick={handleAddTravel}>Add Cost Share Item</button>
          <button onClick={patchTravel}>Save Cost Share</button>
        </div>
      </div>

      <PlanningTable table={table} />
    </div>
  );
}