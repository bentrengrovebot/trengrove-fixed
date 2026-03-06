/*
 * Upload API Routes — Express routes for CSV/ZIP file uploads
 * Uses multer for multipart file handling, then parses and stores in DB
 */
import { Router } from "express";
import multer from "multer";
import AdmZip from "adm-zip";
import { parseHiTrakCSV } from "./csv-parser";
import { getDb, getAllDrivers } from "./db";
import { weeklyUploads, consignments, dailyRuns } from "../drizzle/schema";
import { storagePut } from "./storage";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

export function registerUploadRoutes(router: Router) {
  /**
   * POST /api/upload/weekly
   * Accepts: runsFile (CSV), invoiceFile (ZIP or CSV)
   * Parses, stores in DB, optionally backs up originals to S3
   */
  router.post(
    "/api/upload/weekly",
    upload.fields([
      { name: "runsFile", maxCount: 1 },
      { name: "invoiceFile", maxCount: 1 },
    ]),
    async (req, res) => {
      try {
        const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
        if (!files?.runsFile?.[0] || !files?.invoiceFile?.[0]) {
          return res.status(400).json({ error: "Both runsFile and invoiceFile are required" });
        }

        const runsFile = files.runsFile[0];
        const invoiceFile = files.invoiceFile[0];

        // Parse runs CSV
        const runsCSV = runsFile.buffer.toString("utf-8");

        // Parse invoice file(s)
        const invoiceCSVs: { filename: string; content: string }[] = [];

        if (invoiceFile.originalname.toLowerCase().endsWith(".zip")) {
          // Extract CSVs from ZIP
          const zip = new AdmZip(invoiceFile.buffer);
          const entries = zip.getEntries();
          for (const entry of entries) {
            if (entry.entryName.endsWith(".csv") && !entry.isDirectory) {
              invoiceCSVs.push({
                filename: entry.entryName,
                content: entry.getData().toString("utf-8"),
              });
            }
          }
        } else if (invoiceFile.originalname.toLowerCase().endsWith(".csv")) {
          invoiceCSVs.push({
            filename: invoiceFile.originalname,
            content: invoiceFile.buffer.toString("utf-8"),
          });
        } else {
          return res.status(400).json({ error: "Invoice file must be .zip or .csv" });
        }

        // Build driver name → hourly rate lookup from database
        const allDrivers = await getAllDrivers(true);
        const driverRateMap = new Map<string, number>();
        for (const d of allDrivers) {
          if (d.hourlyRate) {
            driverRateMap.set(d.name.toLowerCase(), d.hourlyRate);
            // Also map hiTrakName if different
            if (d.hiTrakName && d.hiTrakName.toLowerCase() !== d.name.toLowerCase()) {
              driverRateMap.set(d.hiTrakName.toLowerCase(), d.hourlyRate);
            }
          }
        }

        // Parse the data with driver-specific wage rates
        const result = await parseHiTrakCSV(runsCSV, invoiceCSVs, driverRateMap);

        if (result.errors.length > 0 && result.consignments.length === 0) {
          return res.status(400).json({ error: result.errors.join("; ") });
        }

        const db = await getDb();
        if (!db) {
          return res.status(500).json({ error: "Database not available" });
        }

        // Upload original files to S3 for backup
        let runsFileUrl: string | null = null;
        let invoiceFileUrl: string | null = null;
        try {
          const uid = nanoid(8);
          const runsResult = await storagePut(
            `uploads/${uid}/${runsFile.originalname}`,
            runsFile.buffer,
            "text/csv"
          );
          runsFileUrl = runsResult.url;

          const invoiceResult = await storagePut(
            `uploads/${uid}/${invoiceFile.originalname}`,
            invoiceFile.buffer,
            invoiceFile.mimetype || "application/octet-stream"
          );
          invoiceFileUrl = invoiceResult.url;
        } catch (e) {
          console.warn("Failed to upload files to S3:", e);
          // Continue anyway — data is still stored in DB
        }

        // Check if this week already exists (by weekStart)
        if (result.weekStart) {
          const existing = await db
            .select()
            .from(weeklyUploads)
            .where(eq(weeklyUploads.weekStart, result.weekStart))
            .limit(1);

          if (existing.length > 0) {
            // Delete old data for this week
            const oldId = existing[0].id;
            await db.delete(consignments).where(eq(consignments.weeklyUploadId, oldId));
            await db.delete(dailyRuns).where(eq(dailyRuns.weeklyUploadId, oldId));
            await db.delete(weeklyUploads).where(eq(weeklyUploads.id, oldId));
          }
        }

        // Insert weekly upload record
        const [insertResult] = await db.insert(weeklyUploads).values({
          weekLabel: result.weekLabel,
          weekStart: result.weekStart,
          weekEnd: result.weekEnd,
          totalRevenue: result.totalRevenue,
          totalCost: result.totalCost,
          grossProfit: result.grossProfit,
          margin: result.margin,
          totalConsignments: result.totalConsignments,
          totalHours: result.totalHours,
          activeTrucks: result.activeTrucks,
          activeDrivers: result.activeDrivers,
          runsFileUrl,
          invoiceFileUrl,
        });

        const weeklyUploadId = insertResult.insertId;

        // Insert consignments in batches of 100
        if (result.consignments.length > 0) {
          const batchSize = 100;
          for (let i = 0; i < result.consignments.length; i += batchSize) {
            const batch = result.consignments.slice(i, i + batchSize);
            await db.insert(consignments).values(
              batch.map((c) => ({
                weeklyUploadId,
                ref: c.ref,
                runRef: c.runRef,
                runDate: c.runDate,
                driver: c.driver,
                vehicle: c.vehicle,
                vehicleFleet: c.vehicleFleet,
                status: c.status,
                pickupName: c.pickupName,
                pickupAddress: c.pickupAddress,
                deliveryName: c.deliveryName,
                deliveryAddress: c.deliveryAddress,
                activated: c.activated,
                completed: c.completed,
                sequence: c.sequence,
                customer: c.customer,
                customerCode: c.customerCode,
                invoiceNumber: c.invoiceNumber,
                serviceType: c.serviceType,
                itemCount: c.itemCount,
                volume: c.volume,
                weight: c.weight,
                revenue: c.revenue,
              }))
            );
          }
        }

        // Insert daily runs
        if (result.dailyRuns.length > 0) {
          await db.insert(dailyRuns).values(
            result.dailyRuns.map((r) => ({
              weeklyUploadId,
              date: r.date,
              vehicle: r.vehicle,
              driver: r.driver,
              runRefs: r.runRefs,
              consignmentCount: r.consignmentCount,
              revenue: r.revenue,
              hoursWorked: r.hoursWorked,
              wageCost: r.wageCost,
              maintCost: r.maintCost,
              totalCost: r.totalCost,
              profit: r.profit,
              margin: r.margin,
              revenuePerHour: r.revenuePerHour,
              revenuePerDrop: r.revenuePerDrop,
              costPerDrop: r.costPerDrop,
            }))
          );
        }

        return res.json({
          success: true,
          weeklyUploadId,
          weekLabel: result.weekLabel,
          stats: result.stats,
          summary: {
            totalRevenue: result.totalRevenue,
            totalCost: result.totalCost,
            grossProfit: result.grossProfit,
            margin: result.margin,
            totalConsignments: result.totalConsignments,
            totalHours: result.totalHours,
            activeTrucks: result.activeTrucks,
            activeDrivers: result.activeDrivers,
          },
          errors: result.errors,
        });
      } catch (error) {
        console.error("Upload error:", error);
        return res.status(500).json({ error: `Upload failed: ${error}` });
      }
    }
  );

  /**
   * GET /api/upload/weeks
   * Returns all uploaded weeks (summary only)
   */
  router.get("/api/upload/weeks", async (_req, res) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.json({ weeks: [] });
      }
      const weeks = await db
        .select()
        .from(weeklyUploads)
        .orderBy(weeklyUploads.weekStart);
      return res.json({ weeks });
    } catch (error) {
      console.error("Error fetching weeks:", error);
      return res.status(500).json({ error: "Failed to fetch weeks" });
    }
  });

  /**
   * GET /api/upload/week/:id/consignments
   * Returns all consignments for a specific week
   */
  router.get("/api/upload/week/:id/consignments", async (req, res) => {
    try {
      const db = await getDb();
      if (!db) return res.json({ consignments: [] });

      const weekId = parseInt(req.params.id);
      const rows = await db
        .select()
        .from(consignments)
        .where(eq(consignments.weeklyUploadId, weekId));

      return res.json({ consignments: rows });
    } catch (error) {
      console.error("Error fetching consignments:", error);
      return res.status(500).json({ error: "Failed to fetch consignments" });
    }
  });

  /**
   * GET /api/upload/week/:id/runs
   * Returns all daily runs for a specific week
   */
  router.get("/api/upload/week/:id/runs", async (req, res) => {
    try {
      const db = await getDb();
      if (!db) return res.json({ runs: [] });

      const weekId = parseInt(req.params.id);
      const rows = await db
        .select()
        .from(dailyRuns)
        .where(eq(dailyRuns.weeklyUploadId, weekId));

      return res.json({ runs: rows });
    } catch (error) {
      console.error("Error fetching runs:", error);
      return res.status(500).json({ error: "Failed to fetch runs" });
    }
  });

  /**
   * DELETE /api/upload/week/:id
   * Deletes a week and all its data
   */
  router.delete("/api/upload/week/:id", async (req, res) => {
    try {
      const db = await getDb();
      if (!db) return res.status(500).json({ error: "Database not available" });

      const weekId = parseInt(req.params.id);
      await db.delete(consignments).where(eq(consignments.weeklyUploadId, weekId));
      await db.delete(dailyRuns).where(eq(dailyRuns.weeklyUploadId, weekId));
      await db.delete(weeklyUploads).where(eq(weeklyUploads.id, weekId));

      return res.json({ success: true });
    } catch (error) {
      console.error("Error deleting week:", error);
      return res.status(500).json({ error: "Failed to delete week" });
    }
  });
}
