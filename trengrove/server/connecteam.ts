/**
 * Connecteam API Client
 * Fetches user/employee data from Connecteam for driver profile sync.
 * API docs: https://developer.connecteam.com/docs/read-users-data
 */
import axios from "axios";
import { ENV } from "./_core/env";

const CONNECTEAM_BASE_URL = "https://api.connecteam.com";
const MAX_PAGE_SIZE = 500;

export interface ConnecteamUser {
  userId: number;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  email: string | null;
  userType: string; // "owner" | "admin" | "user"
  isArchived: boolean;
  createdAt: number; // unix seconds
  modifiedAt: number; // unix seconds
  lastLogin: number | null; // unix seconds
  customFields: ConnecteamCustomField[];
  smartGroupsIds: number[];
}

export interface ConnecteamCustomField {
  customFieldId: number;
  value: any;
  type: string;
  name: string;
}

interface ConnecteamUsersResponse {
  requestId: string;
  data: {
    users: ConnecteamUser[];
  };
  paging: {
    offset: number;
  };
}

/**
 * Check if Connecteam API is configured
 */
export function isConnecteamConfigured(): boolean {
  return !!ENV.connecteamApiKey;
}

/**
 * Make an authenticated request to the Connecteam API
 */
async function connecteamRequest<T>(
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  params?: Record<string, any>,
  body?: any
): Promise<T> {
  const url = `${CONNECTEAM_BASE_URL}${path}`;

  const response = await axios({
    method,
    url,
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json",
      "X-API-KEY": ENV.connecteamApiKey,
    },
    params,
    data: body,
    timeout: 30000,
  });

  return response.data as T;
}

/**
 * Fetch all active users from Connecteam (handles pagination)
 */
export async function getAllConnecteamUsers(): Promise<ConnecteamUser[]> {
  const allUsers: ConnecteamUser[] = [];
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    try {
      const response = await connecteamRequest<ConnecteamUsersResponse>(
        "GET",
        "/users/v1/users",
        {
          limit: MAX_PAGE_SIZE,
          offset,
          userStatus: "active",
        }
      );

      const users = response.data?.users || [];
      allUsers.push(...users);

      // If we got fewer than the page size, we've reached the end
      if (users.length < MAX_PAGE_SIZE) {
        hasMore = false;
      } else {
        offset += users.length;
      }
    } catch (error: any) {
      console.error("[Connecteam] Error fetching users:", error.message);
      throw new Error(
        `Connecteam API error: ${error.response?.data?.message || error.message}`
      );
    }
  }

  return allUsers;
}

/**
 * Fetch a single user by ID from Connecteam
 */
export async function getConnecteamUserById(
  userId: number
): Promise<ConnecteamUser | null> {
  try {
    const response = await connecteamRequest<ConnecteamUsersResponse>(
      "GET",
      "/users/v1/users",
      { userIds: [userId] }
    );
    return response.data?.users?.[0] || null;
  } catch (error: any) {
    console.error("[Connecteam] Error fetching user:", error.message);
    return null;
  }
}

/**
 * Validate the Connecteam API key by making a minimal request
 */
export async function validateConnecteamApiKey(): Promise<{
  valid: boolean;
  message: string;
  userCount?: number;
}> {
  try {
    const response = await connecteamRequest<ConnecteamUsersResponse>(
      "GET",
      "/users/v1/users",
      { limit: 1 }
    );
    const count = response.data?.users?.length ?? 0;
    return {
      valid: true,
      message: `API key valid. Found users in account.`,
      userCount: count,
    };
  } catch (error: any) {
    const status = error.response?.status;
    const msg = error.response?.data?.message || error.message;
    if (status === 401 || status === 403) {
      return { valid: false, message: `Invalid API key: ${msg}` };
    }
    return { valid: false, message: `API error: ${msg}` };
  }
}

/**
 * Extract a custom field value by name from a Connecteam user
 */
export function getCustomFieldValue(
  user: ConnecteamUser,
  fieldName: string
): string | null {
  const field = user.customFields?.find(
    (f) => f.name.toLowerCase() === fieldName.toLowerCase()
  );
  if (!field) return null;
  if (typeof field.value === "string") return field.value;
  if (typeof field.value === "number") return String(field.value);
  return null;
}

/**
 * Map a Connecteam user to the driver profile format used in our DB
 */
export function mapConnecteamUserToDriver(user: ConnecteamUser) {
  const fullName = `${user.firstName} ${user.lastName}`.trim();
  const phone = user.phoneNumber || null;
  const email = user.email || null;

  // Try to extract employment start date from custom fields
  const startDate = getCustomFieldValue(user, "Employment Start Date");
  // Try to extract job title
  const jobTitle = getCustomFieldValue(user, "Title");

  return {
    connecteamUserId: user.userId,
    name: fullName,
    phone,
    email,
    startDate: startDate || null,
    jobTitle: jobTitle || null,
    isArchived: user.isArchived,
    userType: user.userType,
  };
}
