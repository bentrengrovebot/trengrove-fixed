import { describe, it, expect } from "vitest";
import axios from "axios";

describe("WebFleet API Live Credential Validation", () => {
  it("should successfully authenticate and return vehicle data", async () => {
    const account = process.env.WEBFLEET_ACCOUNT;
    const username = process.env.WEBFLEET_USERNAME;
    const password = process.env.WEBFLEET_PASSWORD;
    const apikey = process.env.WEBFLEET_API_KEY;

    // Ensure all credentials are set
    expect(account).toBeTruthy();
    expect(username).toBeTruthy();
    expect(password).toBeTruthy();
    expect(apikey).toBeTruthy();

    const url = new URL("https://csv.webfleet.com/extern");
    url.searchParams.set("account", account!);
    url.searchParams.set("username", username!);
    url.searchParams.set("password", password!);
    url.searchParams.set("apikey", apikey!);
    url.searchParams.set("lang", "en");
    url.searchParams.set("action", "showObjectReportExtern");

    const response = await axios.get(url.toString(), { timeout: 30000 });
    const data = response.data as string;

    // Should NOT contain error codes
    expect(data).not.toContain("8014");
    expect(data).not.toContain("1101");
    expect(data).not.toContain("external request not allowed");
    expect(data).not.toContain("User does not exist");

    // Should contain CSV headers from the vehicle report
    expect(data).toContain("objectno");
    expect(data).toContain("objectname");
    expect(data).toContain("latitude");
    expect(data).toContain("longitude");
  }, 35000);
});
