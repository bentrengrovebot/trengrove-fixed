import { describe, expect, it } from "vitest";
import {
  createShiftNote,
  getShiftNotes,
  deleteShiftNote,
  logGeofenceEvent,
  getLastGeofenceExit,
  getAllActiveShifts,
  getTodayCompletedShifts,
  clockIn,
  clockOut,
  getActiveShift,
  createDriver,
} from "./db";

// Helper to create a test driver
async function createTestDriver(name: string) {
  const id = await createDriver({
    name,
    phone: "021" + Math.floor(Math.random() * 10000000),
    pin: "1234",
    status: "active",
    email: `${name.toLowerCase().replace(/\s/g, "")}@test.com`,
  });
  return id;
}

describe("Shift Notes", () => {
  it("should create a shift note", async () => {
    const driverId = await createTestDriver("Note Test Driver");
    const shift = await clockIn(driverId, "TEST01");
    
    const noteId = await createShiftNote({
      shiftId: shift.id,
      driverId,
      content: "Waiting at depot for 30 minutes",
      tag: "waiting_time",
      noteTimestamp: Date.now(),
    });
    
    expect(noteId).toBeGreaterThan(0);
  });

  it("should retrieve notes for a shift", async () => {
    const driverId = await createTestDriver("Note Retrieve Driver");
    const shift = await clockIn(driverId, "TEST02");
    
    await createShiftNote({
      shiftId: shift.id,
      driverId,
      content: "Traffic delay on SH1",
      tag: "traffic_delay",
      noteTimestamp: Date.now(),
    });
    
    await createShiftNote({
      shiftId: shift.id,
      driverId,
      content: "Customer not available",
      tag: "customer_issue",
      noteTimestamp: Date.now() + 1000,
    });
    
    const notes = await getShiftNotes(shift.id);
    expect(notes.length).toBe(2);
    expect(notes[0].tag).toBe("traffic_delay");
    expect(notes[1].tag).toBe("customer_issue");
  });

  it("should delete a shift note", async () => {
    const driverId = await createTestDriver("Note Delete Driver");
    const shift = await clockIn(driverId, "TEST03");
    
    const noteId = await createShiftNote({
      shiftId: shift.id,
      driverId,
      content: "Temporary note",
      tag: "general",
      noteTimestamp: Date.now(),
    });
    
    await deleteShiftNote(noteId);
    const notes = await getShiftNotes(shift.id);
    expect(notes.length).toBe(0);
  });
});

describe("Geofence Events", () => {
  it("should log a geofence enter event", async () => {
    const driverId = await createTestDriver("Geofence Enter Driver");
    
    const eventId = await logGeofenceEvent({
      driverId,
      zoneId: 1,
      eventType: "enter",
      lat: -36.8485,
      lng: 174.7633,
      eventTimestamp: Date.now(),
    });
    
    expect(eventId).toBeGreaterThan(0);
  });

  it("should log a geofence exit event", async () => {
    const driverId = await createTestDriver("Geofence Exit Driver");
    
    const eventId = await logGeofenceEvent({
      driverId,
      zoneId: 1,
      eventType: "exit",
      lat: -36.8490,
      lng: 174.7640,
      eventTimestamp: Date.now(),
    });
    
    expect(eventId).toBeGreaterThan(0);
  });

  it("should retrieve the last geofence exit event", async () => {
    const driverId = await createTestDriver("Last Exit Driver");
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    // Log multiple exit events
    await logGeofenceEvent({
      driverId,
      zoneId: 1,
      eventType: "exit",
      lat: -36.8490,
      lng: 174.7640,
      eventTimestamp: todayStart.getTime() + 8 * 3600000, // 8am
    });
    
    await logGeofenceEvent({
      driverId,
      zoneId: 1,
      eventType: "exit",
      lat: -36.8491,
      lng: 174.7641,
      eventTimestamp: todayStart.getTime() + 16 * 3600000, // 4pm
    });
    
    const lastExit = await getLastGeofenceExit(driverId, todayStart.getTime());
    expect(lastExit).not.toBeNull();
    expect(lastExit!.eventTimestamp).toBe(todayStart.getTime() + 16 * 3600000);
  });
});

describe("Split Shifts", () => {
  it("should clock in with auto_geofence method", async () => {
    const driverId = await createTestDriver("Auto Clock Driver");
    
    const shift = await clockIn(driverId, "AUTO01", { lat: -36.8485, lng: 174.7633, zoneId: 1 }, "auto_geofence");
    
    expect(shift.id).toBeGreaterThan(0);
    expect(shift.clockIn).toBeGreaterThan(0);
    // clockIn returns { id, clockIn } — verify the method was stored by querying the shift
    const activeShift = await getActiveShift(driverId);
    expect(activeShift).toBeDefined();
    expect(activeShift!.clockInMethod).toBe("auto_geofence");
  });

  it("should create a split shift with parentShiftId", async () => {
    const driverId = await createTestDriver("Split Shift Driver");
    
    // First shift
    const shift1 = await clockIn(driverId, "SPLIT01");
    await clockOut(shift1.id, 0, "First segment done");
    
    // Resume (split shift)
    const shift2 = await clockIn(driverId, "SPLIT01", undefined, "manual", shift1.id);
    
    // clockIn returns { id, clockIn } — verify split fields by querying the shift
    const activeShift = await getActiveShift(driverId);
    expect(activeShift).toBeDefined();
    expect(activeShift!.parentShiftId).toBe(shift1.id);
    expect(activeShift!.isSegment).toBe(1); // stored as tinyint
  });

  it("should get today's completed shifts for a driver", async () => {
    const driverId = await createTestDriver("Today Shifts Driver");
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    // Create and complete a shift
    const shift = await clockIn(driverId, "TODAY01");
    await clockOut(shift.id, 0, "Done");
    
    const todayShifts = await getTodayCompletedShifts(driverId, todayStart.getTime());
    expect(todayShifts.length).toBeGreaterThanOrEqual(1);
    expect(todayShifts[0].status).toBe("completed");
  });

  it("should get all active shifts", async () => {
    const driverId = await createTestDriver("Active Shifts Driver");
    
    await clockIn(driverId, "ACTIVE01");
    
    const activeShifts = await getAllActiveShifts();
    expect(activeShifts.length).toBeGreaterThanOrEqual(1);
    
    const found = activeShifts.find(s => s.shift.driverId === driverId);
    expect(found).toBeDefined();
    expect(found!.driverName).toBeTruthy();
  });
});

describe("Auto Clock-Out", () => {
  it("should clock out with auto_geofence method and custom timestamp", async () => {
    const driverId = await createTestDriver("Auto ClockOut Driver");
    
    const shift = await clockIn(driverId, "AUTOUT01");
    const customClockOut = Date.now() - 3600000; // 1 hour ago
    
    const result = await clockOut(shift.id, 0, "Auto clock-out", undefined, "auto_geofence", customClockOut);
    
    expect(result.success).toBe(true);
    expect(result.clockOutMethod).toBe("auto_geofence");
  });

  it("should clock out with auto_cutoff method", async () => {
    const driverId = await createTestDriver("Cutoff ClockOut Driver");
    
    const shift = await clockIn(driverId, "CUTOFF01");
    
    const result = await clockOut(shift.id, 0, "Auto clock-out (cutoff)", undefined, "auto_cutoff");
    
    expect(result.success).toBe(true);
    expect(result.clockOutMethod).toBe("auto_cutoff");
  });
});
