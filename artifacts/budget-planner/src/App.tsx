import { Switch, Route } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PlanningProvider } from "@/contexts/planning-context";
import { DesktopFileBar } from "@/components/desktop-file-bar";
import PortfolioPage from "@/pages/portfolio";
import CreateProjectPage from "@/pages/create-project";
import ProjectDashboardPage from "@/pages/project-dashboard";
import LabourPlanningPage from "@/pages/labour-planning";
import EquipmentPlanningPage from "@/pages/equipment-planning";
import TravelPlanningPage from "@/pages/travel-planning";
import ShippingPlanningPage from "@/pages/shipping-planning";
import EquipmentActualsPage from "@/pages/equipment-actuals";
import TravelActualsPage from "@/pages/travel-actuals";
import ShippingActualsPage from "@/pages/shipping-actuals";
import LabourActualsPage from "@/pages/labour-actuals";
import InvoicePlanningPage from "@/pages/invoice-planning";
import InvoiceReportPage from "@/pages/invoice-report";
import NotFound from "@/pages/not-found";

function App() {
  return (
    <TooltipProvider>
      <PlanningProvider>
        <DesktopFileBar />
        <Switch>
          <Route path="/" component={PortfolioPage} />
          <Route path="/invoice-report" component={InvoiceReportPage} />
          <Route path="/projects/create" component={CreateProjectPage} />
          <Route path="/projects/:project_id/manage" component={ProjectDashboardPage} />
          <Route path="/projects/:project_id/labour-planning" component={LabourPlanningPage} />
          <Route path="/projects/:project_id/equipment-planning" component={EquipmentPlanningPage} />
          <Route path="/projects/:project_id/travel-planning" component={TravelPlanningPage} />
          <Route path="/projects/:project_id/shipping-planning" component={ShippingPlanningPage} />
          <Route path="/projects/:project_id/equipment-actuals" component={EquipmentActualsPage} />
          <Route path="/projects/:project_id/travel-actuals" component={TravelActualsPage} />
          <Route path="/projects/:project_id/shipping-actuals" component={ShippingActualsPage} />
          <Route path="/projects/:project_id/labour-actuals" component={LabourActualsPage} />
          <Route path="/projects/:project_id/invoice-planning" component={InvoicePlanningPage} />
          <Route component={NotFound} />
        </Switch>
      </PlanningProvider>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
