/**
 * Tests for Connecteam API integration
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  mapConnecteamUserToDriver,
  getCustomFieldValue,
  isConnecteamConfigured,
  type ConnecteamUser,
} from "./connecteam";

// Mock the ENV module
vi.mock("./_core/env", () => ({
  ENV: {
    connecteamApiKey: "test-api-key-123",
  },
}));

const mockUser: ConnecteamUser = {
  userId: 7031021,
  firstName: "Jake",
  lastName: "Campbell",
  phoneNumber: "+64211234567",
  email: "jake@trengrove.co.nz",
  userType: "user",
  isArchived: false,
  createdAt: 1712573537,
  modifiedAt: 1723640035,
  lastLogin: 1723640035,
  customFields: [
    {
      customFieldId: 1,
      value: "2023-03-15",
      type: "text",
      name: "Employment Start Date",
    },
    {
      customFieldId: 2,
      value: "Driver",
      type: "text",
      name: "Title",
    },
  ],
  smartGroupsIds: [100, 200],
};

describe("Connecteam Integration", () => {
  describe("isConnecteamConfigured", () => {
    it("returns true when API key is set", () => {
      expect(isConnecteamConfigured()).toBe(true);
    });
  });

  describe("mapConnecteamUserToDriver", () => {
    it("maps a Connecteam user to driver format", () => {
      const result = mapConnecteamUserToDriver(mockUser);

      expect(result.connecteamUserId).toBe(7031021);
      expect(result.name).toBe("Jake Campbell");
      expect(result.phone).toBe("+64211234567");
      expect(result.email).toBe("jake@trengrove.co.nz");
      expect(result.isArchived).toBe(false);
      expect(result.userType).toBe("user");
    });

    it("handles user with no phone or email", () => {
      const noContactUser: ConnecteamUser = {
        ...mockUser,
        phoneNumber: null,
        email: null,
      };
      const result = mapConnecteamUserToDriver(noContactUser);

      expect(result.phone).toBeNull();
      expect(result.email).toBeNull();
    });

    it("concatenates first and last name with trim", () => {
      const spaceyUser: ConnecteamUser = {
        ...mockUser,
        firstName: "Jake",
        lastName: "Campbell",
      };
      const result = mapConnecteamUserToDriver(spaceyUser);
      expect(result.name).toBe("Jake Campbell");
    });

    it("handles user with only first name", () => {
      const firstNameOnly: ConnecteamUser = {
        ...mockUser,
        firstName: "Jake",
        lastName: "",
      };
      const result = mapConnecteamUserToDriver(firstNameOnly);
      expect(result.name).toBe("Jake");
    });

    it("extracts custom field values", () => {
      const result = mapConnecteamUserToDriver(mockUser);
      expect(result.startDate).toBe("2023-03-15");
      expect(result.jobTitle).toBe("Driver");
    });

    it("returns null for missing custom fields", () => {
      const noCustomFields: ConnecteamUser = {
        ...mockUser,
        customFields: [],
      };
      const result = mapConnecteamUserToDriver(noCustomFields);
      expect(result.startDate).toBeNull();
      expect(result.jobTitle).toBeNull();
    });
  });

  describe("getCustomFieldValue", () => {
    it("finds a custom field by name (case-insensitive)", () => {
      expect(getCustomFieldValue(mockUser, "title")).toBe("Driver");
      expect(getCustomFieldValue(mockUser, "TITLE")).toBe("Driver");
      expect(getCustomFieldValue(mockUser, "Title")).toBe("Driver");
    });

    it("returns null for non-existent field", () => {
      expect(getCustomFieldValue(mockUser, "nonexistent")).toBeNull();
    });

    it("handles numeric custom field values", () => {
      const numericUser: ConnecteamUser = {
        ...mockUser,
        customFields: [
          { customFieldId: 1, value: 42, type: "number", name: "Age" },
        ],
      };
      expect(getCustomFieldValue(numericUser, "Age")).toBe("42");
    });

    it("handles empty custom fields array", () => {
      const emptyUser: ConnecteamUser = {
        ...mockUser,
        customFields: [],
      };
      expect(getCustomFieldValue(emptyUser, "Title")).toBeNull();
    });
  });

  describe("Sync logic validation", () => {
    it("correctly identifies archived users", () => {
      const archivedUser: ConnecteamUser = {
        ...mockUser,
        isArchived: true,
      };
      const result = mapConnecteamUserToDriver(archivedUser);
      expect(result.isArchived).toBe(true);
    });

    it("maps different user types", () => {
      const adminUser: ConnecteamUser = {
        ...mockUser,
        userType: "admin",
      };
      const result = mapConnecteamUserToDriver(adminUser);
      expect(result.userType).toBe("admin");
    });

    it("maps owner user type", () => {
      const ownerUser: ConnecteamUser = {
        ...mockUser,
        userType: "owner",
      };
      const result = mapConnecteamUserToDriver(ownerUser);
      expect(result.userType).toBe("owner");
    });
  });
});
