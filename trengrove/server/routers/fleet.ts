/**
 * Fleet Router
 * WebFleet GPS integration for live vehicle positions and fleet data.
 */
import { protectedProcedure, router } from "../_core/trpc";
import { getVehiclePositions, getVehicleDetails, isWebfleetConfigured } from "../webfleet";

export const fleetRouter = router({
  /** Check if WebFleet is configured */
  status: protectedProcedure.query(async () => {
    return { configured: isWebfleetConfigured() };
  }),

  /** Get live vehicle positions */
  positions: protectedProcedure.query(async () => {
    if (!isWebfleetConfigured()) {
      return { configured: false, vehicles: [] };
    }
    try {
      const vehicles = await getVehiclePositions();
      return { configured: true, vehicles };
    } catch (error: any) {
      return { configured: true, vehicles: [], error: error.message };
    }
  }),

  /** Get vehicle details */
  vehicles: protectedProcedure.query(async () => {
    if (!isWebfleetConfigured()) {
      return { configured: false, vehicles: [] };
    }
    try {
      const vehicles = await getVehicleDetails();
      return { configured: true, vehicles };
    } catch (error: any) {
      return { configured: true, vehicles: [], error: error.message };
    }
  }),
});
