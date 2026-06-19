import { Switch, Route } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PlanningProvider } from "@/contexts/planning-context";
import PortfolioPage from "@/pages/portfolio";
import CreateProjectPage from "@/pages/create-project";
import ProjectDashboardPage from "@/pages/project-dashboard";
import LabourPlanningPage from "@/pages/labour-planning";
import EquipmentPlanningPage from "@/pages/equipment-planning";
import TravelPlanningPage from "@/pages/travel-planning";
import ShippingPlanningPage from "@/pages/shipping-planning";
import NotFound from "@/pages/not-found";

function App() {
  return (
    <TooltipProvider>
      <PlanningProvider>
        <Switch>
          <Route path="/" component={PortfolioPage} />
          <Route path="/projects/create" component={CreateProjectPage} />
          <Route path="/projects/:project_id/manage" component={ProjectDashboardPage} />
          <Route path="/projects/:project_id/labour-planning" component={LabourPlanningPage} />
          <Route path="/projects/:project_id/equipment-planning" component={EquipmentPlanningPage} />
          <Route path="/projects/:project_id/travel-planning" component={TravelPlanningPage} />
          <Route path="/projects/:project_id/shipping-planning" component={ShippingPlanningPage} />
          <Route component={NotFound} />
        </Switch>
      </PlanningProvider>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
