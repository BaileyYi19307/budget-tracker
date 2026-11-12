import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDocumentStore } from "../src/document-store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, "../samples/Sample Project.budgetplan");

const store = await createDocumentStore();
const project = store.createProject({
  name: "Harbor Sensor Array",
  project_status: "Project Deployment",
  contracted_customer: "Northshore University",
  end_customer: "Coastal Research Agency",
  total_funding: 480000,
  cost_share_amount: 40000,
  project_duration: 12,
  description: "Fictional sample project for offline desktop handoff testing.",
  department_name: "ONS",
  lead_researcher: "Dr. Avery Quinn",
  notes: "Open this file, Save As a copy, then edit freely.",
});

store.putPlan(
  project.id,
  {
    equipmentItems: [
      {
        id: 1,
        description: "Water quality sondes",
        qty: 4,
        unitCost: 2500,
        monthlyAmounts: { 1: 10000, 2: "", 3: "" },
        notes: "",
      },
    ],
    travelItems: [
      {
        id: 1,
        destination: "Harbor field site",
        travelers: "2",
        purpose: "Sensor install",
        monthlyAmounts: { 1: 1800 },
      },
    ],
    shippingItems: [
      {
        id: 1,
        destination: "Dock warehouse",
        monthlyAmounts: { 1: 450 },
      },
    ],
    equipmentActualItems: [
      {
        id: 1,
        description: "Water quality sondes",
        qty: 4,
        unitCost: 2400,
        monthlyAmounts: { 1: 9600 },
        notes: "Vendor discount",
      },
    ],
    travelActualItems: [],
    shippingActualItems: [],
    researcherRows: [
      {
        id: 1,
        name: "Jordan Lee",
        rate: 120,
        monthHours: [40, 40, 35, 30, 30, 30, 25, 25, 20, 20, 15, 10],
        actualHours: [42, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
      {
        id: 2,
        name: "Sam Rivera",
        rate: 95,
        monthHours: [20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 10, 10],
        actualHours: [18, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
    ],
    numResearchers: 2,
    startMonthIndex: 9,
    startYear: 2025,
    quarterActuals: {},
    invoicingTime: { "Q4 2025": true },
  },
  true
);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
store.saveTo(outPath);
console.log(`Wrote ${outPath}`);
