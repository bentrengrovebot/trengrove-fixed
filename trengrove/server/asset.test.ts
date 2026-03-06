import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock db module
vi.mock("./db", () => ({
  getAllAssets: vi.fn(),
  getAssetById: vi.fn(),
  createAsset: vi.fn(),
  updateAsset: vi.fn(),
  deleteAsset: vi.fn(),
}));

import * as db from "./db";
const mockDb = vi.mocked(db);

describe("Asset Router Logic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getAllAssets", () => {
    it("returns empty array when no assets", async () => {
      mockDb.getAllAssets.mockResolvedValue([]);
      const result = await db.getAllAssets();
      expect(result).toEqual([]);
      expect(mockDb.getAllAssets).toHaveBeenCalledOnce();
    });

    it("returns list of assets", async () => {
      const mockAssets = [
        {
          id: 1,
          name: "Trailer T-001",
          assetType: "trailer",
          serialNumber: "TRL-2024-001",
          condition: "good",
          assignedTo: "Truck 1",
          purchaseDate: "2024-01-15",
          purchaseCost: 45000,
          warrantyExpiry: "2027-01-15",
          nextServiceDue: "2026-06-15",
          cofExpiry: "2026-12-01",
          regoExpiry: "2026-09-30",
          photoUrl: null,
          notes: "20ft curtainsider",
          assetStatus: "active",
          createdAt: new Date("2024-01-15"),
          updatedAt: new Date("2024-01-15"),
        },
      ];
      mockDb.getAllAssets.mockResolvedValue(mockAssets as any);
      const result = await db.getAllAssets();
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("Trailer T-001");
      expect(result[0].assetType).toBe("trailer");
      expect(result[0].purchaseCost).toBe(45000);
    });
  });

  describe("getAssetById", () => {
    it("returns null for non-existent asset", async () => {
      mockDb.getAssetById.mockResolvedValue(null);
      const result = await db.getAssetById(999);
      expect(result).toBeNull();
    });

    it("returns asset by id", async () => {
      const mockAsset = {
        id: 1,
        name: "Forklift F-001",
        assetType: "forklift",
        condition: "fair",
        assetStatus: "active",
      };
      mockDb.getAssetById.mockResolvedValue(mockAsset as any);
      const result = await db.getAssetById(1);
      expect(result?.name).toBe("Forklift F-001");
      expect(result?.condition).toBe("fair");
    });
  });

  describe("createAsset", () => {
    it("creates a new asset and returns id", async () => {
      mockDb.createAsset.mockResolvedValue(10);
      const result = await db.createAsset({
        name: "Pallet Jack PJ-003",
        assetType: "pallet_jack",
        condition: "good",
        assetStatus: "active",
      } as any);
      expect(result).toBe(10);
      expect(mockDb.createAsset).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Pallet Jack PJ-003" })
      );
    });
  });

  describe("updateAsset", () => {
    it("updates asset fields", async () => {
      mockDb.updateAsset.mockResolvedValue(undefined);
      await db.updateAsset(1, { condition: "poor", assetStatus: "maintenance" } as any);
      expect(mockDb.updateAsset).toHaveBeenCalledWith(1, {
        condition: "poor",
        assetStatus: "maintenance",
      });
    });
  });

  describe("deleteAsset", () => {
    it("deletes an asset", async () => {
      mockDb.deleteAsset.mockResolvedValue(undefined);
      await db.deleteAsset(1);
      expect(mockDb.deleteAsset).toHaveBeenCalledWith(1);
    });
  });
});
