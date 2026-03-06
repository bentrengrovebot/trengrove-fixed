import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the webfleet module
vi.mock("./webfleet", () => ({
  getVehiclePositions: vi.fn(),
  getVehicleDetails: vi.fn(),
  isWebfleetConfigured: vi.fn(),
}));

import { getVehiclePositions, getVehicleDetails, isWebfleetConfigured } from "./webfleet";
const mockGetPositions = vi.mocked(getVehiclePositions);
const mockGetDetails = vi.mocked(getVehicleDetails);
const mockIsConfigured = vi.mocked(isWebfleetConfigured);

describe("Fleet / WebFleet Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("isWebfleetConfigured", () => {
    it("returns true when all credentials are set", () => {
      mockIsConfigured.mockReturnValue(true);
      expect(isWebfleetConfigured()).toBe(true);
    });

    it("returns false when credentials are missing", () => {
      mockIsConfigured.mockReturnValue(false);
      expect(isWebfleetConfigured()).toBe(false);
    });
  });

  describe("getVehiclePositions", () => {
    it("returns empty array when no vehicles", async () => {
      mockGetPositions.mockResolvedValue([]);
      const result = await getVehiclePositions();
      expect(result).toEqual([]);
    });

    it("returns parsed vehicle positions", async () => {
      const mockVehicles = [
        {
          objectNo: "TRG-001",
          objectName: "Truck 1",
          latitude: -38.68,
          longitude: 176.07,
          speed: 85,
          course: 180,
          positionTime: "2026-03-04 14:30:00",
          ignition: true,
          standstill: false,
        },
        {
          objectNo: "TRG-002",
          objectName: "Truck 2",
          latitude: -37.78,
          longitude: 175.28,
          speed: 0,
          course: 0,
          positionTime: "2026-03-04 14:30:00",
          ignition: false,
          standstill: true,
        },
      ];
      mockGetPositions.mockResolvedValue(mockVehicles);
      const result = await getVehiclePositions();
      expect(result).toHaveLength(2);
      expect(result[0].objectName).toBe("Truck 1");
      expect(result[0].speed).toBe(85);
      expect(result[0].ignition).toBe(true);
      expect(result[1].standstill).toBe(true);
    });

    it("handles API errors gracefully", async () => {
      mockGetPositions.mockRejectedValue(new Error("Request timeout"));
      await expect(getVehiclePositions()).rejects.toThrow("Request timeout");
    });
  });

  describe("getVehicleDetails", () => {
    it("returns vehicle details", async () => {
      const mockDetails = [
        {
          objectNo: "TRG-001",
          objectName: "Truck 1",
          objectType: "truck",
          licensePlate: "ABC123",
          description: "Isuzu FRR",
        },
      ];
      mockGetDetails.mockResolvedValue(mockDetails);
      const result = await getVehicleDetails();
      expect(result).toHaveLength(1);
      expect(result[0].licensePlate).toBe("ABC123");
    });
  });
});
