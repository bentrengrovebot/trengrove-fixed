/**
 * WebFleet.connect API Helper
 * Connects to the WEBFLEET.connect API for live GPS/fleet data.
 * Base URL: https://csv.webfleet.com/extern
 */
import axios from "axios";
import { ENV } from "./_core/env";

const WEBFLEET_BASE_URL = "https://csv.webfleet.com/extern";

interface WebfleetParams {
  [key: string]: string | number | boolean | undefined;
}

async function webfleetRequest(action: string, params: WebfleetParams = {}) {
  const queryParams: Record<string, string> = {
    account: ENV.webfleetAccount,
    apikey: ENV.webfleetApiKey,
    lang: "en",
    action,
    ...Object.fromEntries(
      Object.entries(params)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, String(v)])
    ),
  };

  const url = new URL(WEBFLEET_BASE_URL);
  Object.entries(queryParams).forEach(([k, v]) => url.searchParams.set(k, v));

  // Use HTTP Basic Auth instead of URL credentials (WebFleet error 1180)
  const response = await axios.get(url.toString(), {
    timeout: 30000,
    auth: {
      username: ENV.webfleetUsername,
      password: ENV.webfleetPassword,
    },
  });
  const data = response.data as string;

  // Check for API errors (error responses are like "8014,error message")
  if (/^\d{4},/.test(data.trim())) {
    const parts = data.trim().split(",");
    throw new Error(`WebFleet API error ${parts[0]}: ${parts.slice(1).join(",")}`);
  }

  return parseCSVResponse(data);
}

/**
 * Parse WebFleet CSV response.
 * Format: semicolon-separated, values wrapped in double quotes.
 * Example header: "objectno";"objectname";"latitude";"longitude"
 * Example row: "001";"FWW266 ";"43°30'35.1"" S";"172°33'30.9"" E"
 */
function parseCSVResponse(csvData: string): Record<string, string>[] {
  const lines = csvData.trim().split("\n");
  if (lines.length < 2) return [];

  // Parse headers - remove surrounding quotes
  const headers = parseSemicolonLine(lines[0]);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const values = parseSemicolonLine(line);
    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = (values[idx] ?? "").trim();
    });
    rows.push(row);
  }

  return rows;
}

/**
 * Parse a semicolon-separated line with quoted fields.
 * Handles escaped quotes ("") within fields.
 */
function parseSemicolonLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  let i = 0;

  while (i < line.length) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        // Check if it's an escaped quote ("")
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 2;
          continue;
        } else {
          // End of quoted field
          inQuotes = false;
          i++;
          continue;
        }
      } else {
        current += char;
        i++;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
        i++;
      } else if (char === ";") {
        result.push(current);
        current = "";
        i++;
      } else {
        current += char;
        i++;
      }
    }
  }
  result.push(current);
  return result;
}

export interface VehiclePosition {
  objectNo: string;
  objectName: string;
  latitude: number;
  longitude: number;
  speed: number;
  course: number;
  positionTime: string;
  positionTimestamp: number; // Unix ms for staleness comparison
  positionText: string;
  ignition: boolean;
  standstill: boolean;
  odometer: number;
  isStale: boolean; // true if position is older than 30 minutes
}

/**
 * Parse WebFleet date format "DD/MM/YYYY HH:MM" to Unix timestamp (ms)
 */
function parseWebfleetDate(dateStr: string): number {
  if (!dateStr) return 0;
  // Format: "DD/MM/YYYY HH:MM"
  const match = dateStr.match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/);
  if (!match) return 0;
  const [, day, month, year, hour, minute] = match;
  // WebFleet times are in the account's timezone (NZ = UTC+13)
  const d = new Date(`${year}-${month}-${day}T${hour}:${minute}:00+13:00`);
  return d.getTime();
}

const STALE_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Get all vehicle positions from WebFleet
 * The API returns latitude_mdeg and longitude_mdeg as millidegrees (degrees * 1,000,000)
 */
export async function getVehiclePositions(): Promise<VehiclePosition[]> {
  try {
    const data = await webfleetRequest("showObjectReportExtern");
    const now = Date.now();
    return data.map((row) => {
      const posTimeStr = row["pos_time"] || row["msgtime"] || "";
      const posTimestamp = parseWebfleetDate(posTimeStr);
      const isStale = posTimestamp > 0 && (now - posTimestamp) > STALE_THRESHOLD_MS;
      return {
        objectNo: row["objectno"] || "",
        objectName: row["objectname"] || "",
        latitude: parseInt(row["latitude_mdeg"] || "0", 10) / 1_000_000,
        longitude: parseInt(row["longitude_mdeg"] || "0", 10) / 1_000_000,
        speed: parseInt(row["speed"] || "0", 10),
        course: parseInt(row["course"] || "0", 10),
        positionTime: posTimeStr,
        positionTimestamp: posTimestamp,
        positionText: row["postext_short"] || row["postext"] || "",
        // If position is stale, override ignition/standstill to show as parked
        ignition: isStale ? false : row["ignition"] === "1",
        standstill: isStale ? true : row["standstill"] === "1",
        odometer: parseInt(row["odometer_long"] || row["odometer"] || "0", 10),
        isStale,
      };
    });
  } catch (error: any) {
    console.error("[WebFleet] Error fetching vehicle positions:", error.message);
    throw error;
  }
}

export interface VehicleDetail {
  objectNo: string;
  objectName: string;
  objectType: string;
  licensePlate: string;
  description: string;
}

/**
 * Get vehicle details from WebFleet
 */
export async function getVehicleDetails(): Promise<VehicleDetail[]> {
  try {
    const data = await webfleetRequest("showVehicleReportExtern");
    return data.map((row) => ({
      objectNo: row["objectno"] || "",
      objectName: row["objectname"] || "",
      objectType: row["objecttype"] || "",
      licensePlate: row["licenseplate"] || "",
      description: row["description"] || "",
    }));
  } catch (error: any) {
    console.error("[WebFleet] Error fetching vehicle details:", error.message);
    throw error;
  }
}

/**
 * Check if WebFleet credentials are configured
 */
export function isWebfleetConfigured(): boolean {
  return !!(
    ENV.webfleetAccount &&
    ENV.webfleetUsername &&
    ENV.webfleetPassword &&
    ENV.webfleetApiKey
  );
}
