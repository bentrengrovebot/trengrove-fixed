import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import { lazy, Suspense } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import { DashboardLayoutSkeleton } from "./components/DashboardLayoutSkeleton";
import { DataProvider } from "./contexts/DataContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "./const";

// Critical path — keep eagerly loaded
import Overview from "./pages/Overview";

// Lazy-loaded pages (code-split into separate chunks)
const TruckView = lazy(() => import("./pages/TruckView"));
const DriverView = lazy(() => import("./pages/DriverView"));
const CostManager = lazy(() => import("./pages/CostManager"));
const DataUpload = lazy(() => import("./pages/DataUpload"));
const WeeklyPL = lazy(() => import("./pages/WeeklyPL"));
const PricingAnalysis = lazy(() => import("./pages/PricingAnalysis"));
const CustomerProfitability = lazy(() => import("./pages/CustomerProfitability"));
const RepricingAlerts = lazy(() => import("./pages/RepricingAlerts"));
const PricingSimulator = lazy(() => import("./pages/PricingSimulator"));

const TeamDashboard = lazy(() => import("./pages/workforce/TeamDashboard"));
const TeamOverview = lazy(() => import("./pages/workforce/TeamOverview"));
const DriverDetail = lazy(() => import("./pages/workforce/DriverDetail"));
const Alerts = lazy(() => import("./pages/workforce/Alerts"));
const AIInsights = lazy(() => import("./pages/workforce/AIInsights"));
const Trends = lazy(() => import("./pages/workforce/Trends"));
const PayrollExport = lazy(() => import("./pages/workforce/PayrollExport"));
const Settings = lazy(() => import("./pages/workforce/Settings"));
const DriverManagement = lazy(() => import("./pages/workforce/DriverManagement"));
const GeofenceEditor = lazy(() => import("./pages/workforce/GeofenceEditor"));
const AvailabilityCalendar = lazy(() => import("./pages/workforce/AvailabilityCalendar"));

const TaskBoard = lazy(() => import("./pages/tasks/TaskBoard"));
const TaskList = lazy(() => import("./pages/tasks/TaskList"));

const KnowledgeBase = lazy(() => import("./pages/KnowledgeBase"));

const IncidentRegister = lazy(() => import("./pages/operations/IncidentRegister"));
const AssetRegister = lazy(() => import("./pages/operations/AssetRegister"));

const FleetOverview = lazy(() => import("./pages/fleet/FleetOverview"));
const Maintenance = lazy(() => import("./pages/fleet/Maintenance"));
const FuelTracking = lazy(() => import("./pages/fleet/FuelTracking"));
const TruckChecks = lazy(() => import("./pages/fleet/TruckChecks"));

const PerformanceLog = lazy(() => import("./pages/workforce/PerformanceLog"));

const DriverApp = lazy(() => import("./pages/driver/DriverApp"));

/** Loading spinner for lazy-loaded pages */
function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );
}

/**
 * AuthGuard — Protects dashboard routes with OAuth.
 * Shows a loading skeleton while checking auth, then redirects to login if not authenticated.
 */
function AuthGuard({ children }: { children: React.ReactNode }) {
  // Auth guard bypassed — Manus OAuth removed for standalone deployment
  return <>{children}</>;
}

function DashboardRouter() {
  return (
    <DashboardLayout>
      <Suspense fallback={<PageLoader />}>
        <Switch>
          {/* Profitability */}
          <Route path="/" component={Overview} />
          <Route path="/trucks" component={TruckView} />
          <Route path="/drivers" component={DriverView} />
          <Route path="/weekly" component={WeeklyPL} />
          <Route path="/costs" component={CostManager} />
          <Route path="/pricing" component={PricingAnalysis} />
          <Route path="/customers" component={CustomerProfitability} />
          <Route path="/repricing" component={RepricingAlerts} />
          <Route path="/simulator" component={PricingSimulator} />

          {/* Workforce */}
          <Route path="/workforce" component={TeamDashboard} />
          <Route path="/workforce/team" component={TeamOverview} />
          <Route path="/workforce/team/:id" component={DriverDetail} />
          <Route path="/workforce/alerts" component={Alerts} />
          <Route path="/workforce/insights" component={AIInsights} />
          <Route path="/workforce/trends" component={Trends} />
          <Route path="/workforce/export" component={PayrollExport} />
          <Route path="/workforce/drivers" component={DriverManagement} />
          <Route path="/workforce/geofence" component={GeofenceEditor} />
          <Route path="/workforce/availability" component={AvailabilityCalendar} />

          {/* Tasks */}
          <Route path="/tasks" component={TaskBoard} />
          <Route path="/tasks/list" component={TaskList} />

          {/* Knowledge Base */}
          <Route path="/knowledge-base" component={KnowledgeBase} />

          {/* Operations */}
          <Route path="/operations/incidents" component={IncidentRegister} />
          <Route path="/operations/assets" component={AssetRegister} />

          {/* Fleet */}
          <Route path="/fleet" component={FleetOverview} />
          <Route path="/fleet/maintenance" component={Maintenance} />
          <Route path="/fleet/fuel" component={FuelTracking} />
          <Route path="/fleet/truck-checks" component={TruckChecks} />

          {/* Performance */}
          <Route path="/workforce/performance" component={PerformanceLog} />

          {/* Tools */}
          <Route path="/upload" component={DataUpload} />
          <Route path="/settings" component={Settings} />

          <Route path="/404" component={NotFound} />
          <Route component={NotFound} />
        </Switch>
      </Suspense>
    </DashboardLayout>
  );
}

function Router() {
  return (
    <Suspense fallback={<DashboardLayoutSkeleton />}>
      <Switch>
        {/* Driver app — separate layout, NO OAuth, PIN-only auth */}
        <Route path="/driver/:rest*" component={DriverApp} />
        <Route path="/driver" component={DriverApp} />

        {/* Dashboard — protected by OAuth */}
        <Route>
          <AuthGuard>
            <DataProvider>
              <DashboardRouter />
            </DataProvider>
          </AuthGuard>
        </Route>
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
