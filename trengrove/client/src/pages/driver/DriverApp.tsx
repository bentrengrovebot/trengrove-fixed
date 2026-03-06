/**
 * DriverApp — Main shell for the driver web app.
 * Handles PIN login state and routes to sub-pages within DriverLayout.
 * Connecteam-inspired: Home feed, Clock, Timesheet, Requests, Profile, SOPs, Truck Checks
 */
import { useState, useCallback } from "react";
import { Route, Switch } from "wouter";
import DriverLayout from "@/components/DriverLayout";
import DriverLogin from "./DriverLogin";
import DriverHome from "./DriverHome";
import DriverClock from "./DriverClock";
import DriverHistory from "./DriverHistory";
import DriverTimeOff from "./DriverTimeOff";
import DriverProfile from "./DriverProfile";
import DriverSOPs from "./DriverSOPs";
import DriverTruckCheck from "./DriverTruckCheck";
import DriverPayslips from "./DriverPayslips";
import DriverProgressionView from "./DriverProgressionView";

interface DriverSession {
  id: number;
  name: string;
}

const STORAGE_KEY = "trengrove_driver_session";

export default function DriverApp() {
  const [driver, setDriver] = useState<DriverSession | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const handleLogin = useCallback((d: DriverSession) => {
    setDriver(d);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  }, []);

  const handleLogout = useCallback(() => {
    setDriver(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  if (!driver) {
    return <DriverLogin onLogin={handleLogin} />;
  }

  return (
    <DriverLayout driverName={driver.name} onLogout={handleLogout}>
      <Switch>
        <Route path="/driver">
          <DriverHome driverId={driver.id} driverName={driver.name} />
        </Route>
        <Route path="/driver/clock">
          <DriverClock driverId={driver.id} driverName={driver.name} />
        </Route>
        <Route path="/driver/history">
          <DriverHistory driverId={driver.id} />
        </Route>
        <Route path="/driver/time-off">
          <DriverTimeOff driverId={driver.id} />
        </Route>
        <Route path="/driver/profile">
          <DriverProfile driverId={driver.id} onLogout={handleLogout} />
        </Route>
        <Route path="/driver/sops">
          <DriverSOPs />
        </Route>
        <Route path="/driver/truck-check">
          <DriverTruckCheck driverId={driver.id} driverName={driver.name} />
        </Route>
        <Route path="/driver/payslips">
          <DriverPayslips />
        </Route>
        <Route path="/driver/progression">
          <DriverProgressionView driverId={driver.id} driverName={driver.name} />
        </Route>
      </Switch>
    </DriverLayout>
  );
}
