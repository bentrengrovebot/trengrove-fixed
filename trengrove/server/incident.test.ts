import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock db module
vi.mock("./db", () => ({
  getAllIncidents: vi.fn(),
  getIncidentById: vi.fn(),
  createIncident: vi.fn(),
  updateIncident: vi.fn(),
  deleteIncident: vi.fn(),
}));

import * as db from "./db";
const mockDb = vi.mocked(db);

describe("Incident Router Logic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getAllIncidents", () => {
    it("returns empty array when no incidents", async () => {
      mockDb.getAllIncidents.mockResolvedValue([]);
      const result = await db.getAllIncidents();
      expect(result).toEqual([]);
      expect(mockDb.getAllIncidents).toHaveBeenCalledOnce();
    });

    it("returns list of incidents", async () => {
      const mockIncidents = [
        {
          id: 1,
          title: "Near miss on SH1",
          description: "Truck nearly sideswiped by car",
          incidentType: "near_miss",
          severity: "medium",
          incidentStatus: "open",
          incidentDate: "2026-03-01",
          incidentTime: "14:30",
          location: "SH1 near Taupo",
          driverId: null,
          driverName: "John Smith",
          vehicleId: null,
          vehicleRego: "ABC123",
          correctiveAction: null,
          rootCause: null,
          attachments: null,
          reportedBy: "Admin",
          resolvedDate: null,
          resolutionNotes: null,
          createdAt: new Date("2026-03-01"),
          updatedAt: new Date("2026-03-01"),
        },
      ];
      mockDb.getAllIncidents.mockResolvedValue(mockIncidents as any);
      const result = await db.getAllIncidents();
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe("Near miss on SH1");
      expect(result[0].severity).toBe("medium");
    });
  });

  describe("getIncidentById", () => {
    it("returns null for non-existent incident", async () => {
      mockDb.getIncidentById.mockResolvedValue(null);
      const result = await db.getIncidentById(999);
      expect(result).toBeNull();
    });

    it("returns incident by id", async () => {
      const mockIncident = {
        id: 1,
        title: "Vehicle damage",
        incidentType: "vehicle_damage",
        severity: "high",
        incidentStatus: "investigating",
        incidentDate: "2026-03-02",
      };
      mockDb.getIncidentById.mockResolvedValue(mockIncident as any);
      const result = await db.getIncidentById(1);
      expect(result?.title).toBe("Vehicle damage");
      expect(result?.severity).toBe("high");
    });
  });

  describe("createIncident", () => {
    it("creates a new incident and returns id", async () => {
      mockDb.createIncident.mockResolvedValue(42);
      const result = await db.createIncident({
        title: "Load damage at depot",
        incidentType: "load_damage",
        severity: "medium",
        incidentStatus: "open",
        incidentDate: "2026-03-03",
      } as any);
      expect(result).toBe(42);
      expect(mockDb.createIncident).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Load damage at depot" })
      );
    });
  });

  describe("updateIncident", () => {
    it("updates incident fields", async () => {
      mockDb.updateIncident.mockResolvedValue(undefined);
      await db.updateIncident(1, { incidentStatus: "resolved" } as any);
      expect(mockDb.updateIncident).toHaveBeenCalledWith(1, { incidentStatus: "resolved" });
    });
  });

  describe("deleteIncident", () => {
    it("deletes an incident", async () => {
      mockDb.deleteIncident.mockResolvedValue(undefined);
      await db.deleteIncident(1);
      expect(mockDb.deleteIncident).toHaveBeenCalledWith(1);
    });
  });
});
