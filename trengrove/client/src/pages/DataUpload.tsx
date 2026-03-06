/*
  Weekly Data Upload — Upload HiTrak CSV + Invoice ZIP each week
  Parses server-side, stores in database, refreshes dashboard
*/
import { useState, useCallback, useEffect } from "react";
import {
  Upload, FileText, CheckCircle, AlertCircle, Clock, Trash2,
  Calendar, TrendingUp, Loader2, Info, Database, RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatPercent } from "@/lib/data";

interface WeeklyUpload {
  id: number;
  weekLabel: string;
  weekStart: string;
  weekEnd: string;
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  margin: number;
  totalConsignments: number;
  totalHours: number;
  activeTrucks: number;
  activeDrivers: number;
  runsFileUrl: string | null;
  invoiceFileUrl: string | null;
  createdAt: string;
}

interface UploadStats {
  totalRunRows: number;
  totalInvoiceRows: number;
  matchedConsignments: number;
  unmatchedConsignments: number;
  excludedJobs: number;
}

export default function DataUpload() {
  const [weeks, setWeeks] = useState<WeeklyUpload[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [runsFile, setRunsFile] = useState<File | null>(null);
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [lastStats, setLastStats] = useState<UploadStats | null>(null);
  const [dragging, setDragging] = useState(false);

  const fetchWeeks = useCallback(async () => {
    try {
      const res = await fetch("/api/upload/weeks");
      const data = await res.json();
      setWeeks(data.weeks || []);
    } catch (e) {
      console.error("Failed to fetch weeks:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeeks();
  }, [fetchWeeks]);

  const handleUpload = async () => {
    if (!runsFile || !invoiceFile) {
      toast.error("Please select both files", {
        description: "You need a Delivery Runs CSV and an Invoice Extract (CSV or ZIP).",
      });
      return;
    }

    setUploading(true);
    setUploadProgress("Uploading files...");

    try {
      const formData = new FormData();
      formData.append("runsFile", runsFile);
      formData.append("invoiceFile", invoiceFile);

      setUploadProgress("Parsing and processing data...");

      const res = await fetch("/api/upload/weekly", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setLastStats(data.stats);
      setRunsFile(null);
      setInvoiceFile(null);

      toast.success(`Week uploaded: ${data.weekLabel}`, {
        description: `${data.summary.totalConsignments} consignments, ${formatCurrency(data.summary.totalRevenue)} revenue`,
      });

      if (data.errors?.length > 0) {
        toast.warning("Upload completed with warnings", {
          description: data.errors.join("; "),
        });
      }

      await fetchWeeks();
    } catch (e: any) {
      toast.error("Upload failed", { description: e.message });
    } finally {
      setUploading(false);
      setUploadProgress("");
    }
  };

  const handleDelete = async (weekId: number, weekLabel: string) => {
    if (!confirm(`Delete all data for "${weekLabel}"? This cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/upload/week/${weekId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Deleted: ${weekLabel}`);
      await fetchWeeks();
    } catch (e: any) {
      toast.error("Delete failed", { description: e.message });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      const name = file.name.toLowerCase();
      if (name.includes("run") && name.endsWith(".csv")) {
        setRunsFile(file);
      } else if (name.endsWith(".zip") || (name.includes("invoice") && name.endsWith(".csv"))) {
        setInvoiceFile(file);
      } else if (name.endsWith(".csv")) {
        // Default: if it's a CSV and we don't have a runs file yet, assume it's runs
        if (!runsFile) setRunsFile(file);
        else setInvoiceFile(file);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>
          Weekly Data Upload
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Upload HiTrak Delivery Runs CSV + Invoice Extract each week to refresh the dashboard
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload zone */}
        <div className="lg:col-span-2 space-y-4">
          {/* Drop zone */}
          <div
            className={`bg-card border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">
              Drop files here or select below
            </p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Accepts HiTrak Delivery Runs CSV + Invoice Extract (ZIP or CSV)
            </p>

            {/* File selectors */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <div className="flex flex-col items-center gap-1">
                <label className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors cursor-pointer flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  {runsFile ? runsFile.name : "Select Runs CSV"}
                  <input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && setRunsFile(e.target.files[0])}
                  />
                </label>
                <span className="text-[10px] text-muted-foreground">
                  Delivery Runs export
                </span>
              </div>

              <div className="flex flex-col items-center gap-1">
                <label className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors cursor-pointer flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  {invoiceFile ? invoiceFile.name : "Select Invoice File"}
                  <input
                    type="file"
                    accept=".csv,.zip"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && setInvoiceFile(e.target.files[0])}
                  />
                </label>
                <span className="text-[10px] text-muted-foreground">
                  Invoice Extract (ZIP or CSV)
                </span>
              </div>
            </div>

            {/* Upload button */}
            {(runsFile || invoiceFile) && (
              <div className="mt-6">
                <button
                  onClick={handleUpload}
                  disabled={uploading || !runsFile || !invoiceFile}
                  className="px-6 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 mx-auto"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {uploadProgress}
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Upload & Process
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Last upload stats */}
          {lastStats && (
            <div className="bg-card border border-border rounded-lg p-4">
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-3">
                Last Upload Results
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <StatBox label="Run Rows" value={lastStats.totalRunRows.toString()} />
                <StatBox label="Invoice Records" value={lastStats.totalInvoiceRows.toString()} />
                <StatBox label="Matched" value={lastStats.matchedConsignments.toString()} color="text-green-600" />
                <StatBox label="Unmatched" value={lastStats.unmatchedConsignments.toString()} color="text-amber-600" />
                <StatBox label="Excluded" value={lastStats.excludedJobs.toString()} color="text-muted-foreground" />
              </div>
            </div>
          )}

          {/* Uploaded weeks table */}
          <div className="bg-card border border-border rounded-lg">
            <div className="px-5 py-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-muted-foreground" />
                <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                  Uploaded Weeks ({weeks.length})
                </h3>
              </div>
              <button
                onClick={fetchWeeks}
                className="text-muted-foreground hover:text-foreground transition-colors"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {loading ? (
              <div className="p-8 text-center">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                <p className="text-xs text-muted-foreground mt-2">Loading...</p>
              </div>
            ) : weeks.length === 0 ? (
              <div className="p-8 text-center">
                <Calendar className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No weeks uploaded yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">
                  Upload your first HiTrak extract above
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Week</th>
                      <th className="text-right px-4 py-2 text-xs font-medium text-muted-foreground">Revenue</th>
                      <th className="text-right px-4 py-2 text-xs font-medium text-muted-foreground">Cost</th>
                      <th className="text-right px-4 py-2 text-xs font-medium text-muted-foreground">Profit</th>
                      <th className="text-right px-4 py-2 text-xs font-medium text-muted-foreground">Margin</th>
                      <th className="text-right px-4 py-2 text-xs font-medium text-muted-foreground">Drops</th>
                      <th className="text-right px-4 py-2 text-xs font-medium text-muted-foreground">Trucks</th>
                      <th className="text-center px-4 py-2 text-xs font-medium text-muted-foreground">Uploaded</th>
                      <th className="text-center px-4 py-2 text-xs font-medium text-muted-foreground"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {weeks.map((w) => (
                      <tr key={w.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-primary" />
                            <span className="font-medium text-foreground">{w.weekLabel}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-foreground">
                          {formatCurrency(w.totalRevenue)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">
                          {formatCurrency(w.totalCost)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-green-600 font-medium">
                          {formatCurrency(w.grossProfit)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className={`font-mono font-medium ${w.margin >= 30 ? "text-green-600" : w.margin >= 15 ? "text-amber-600" : "text-red-600"}`}>
                            {formatPercent(w.margin)}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-foreground">
                          {w.totalConsignments}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-foreground">
                          {w.activeTrucks}
                        </td>
                        <td className="px-4 py-2.5 text-center text-xs text-muted-foreground">
                          {new Date(w.createdAt).toLocaleDateString("en-NZ", { day: "numeric", month: "short" })}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <button
                            onClick={() => handleDelete(w.id, w.weekLabel)}
                            className="text-muted-foreground hover:text-red-600 transition-colors"
                            title="Delete this week"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar — How to export guide */}
        <div className="space-y-4">
          {/* Quick stats */}
          {weeks.length > 0 && (
            <div className="bg-card border border-border rounded-lg p-4">
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-3">
                Data Summary
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Weeks uploaded</span>
                  <span className="font-medium">{weeks.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total consignments</span>
                  <span className="font-medium">
                    {weeks.reduce((s, w) => s + w.totalConsignments, 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total revenue</span>
                  <span className="font-medium text-green-600">
                    {formatCurrency(weeks.reduce((s, w) => s + w.totalRevenue, 0))}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Avg margin</span>
                  <span className="font-medium">
                    {formatPercent(
                      weeks.reduce((s, w) => s + w.margin, 0) / weeks.length
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* How to export guide */}
          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-3">
              How to Export from HiTrak
            </h3>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  Step 1: Delivery Runs CSV
                </p>
                <ol className="space-y-1.5 text-xs text-muted-foreground ml-5">
                  <li>1. Go to <strong className="text-foreground">Delivery → Delivery Runs</strong></li>
                  <li>2. Set date range to the week</li>
                  <li>3. Click <strong className="text-foreground">EXPORT → CSV export</strong></li>
                </ol>
              </div>
              <div>
                <p className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-green-600" />
                  Step 2: Invoice Extract
                </p>
                <ol className="space-y-1.5 text-xs text-muted-foreground ml-5">
                  <li>1. Go to <strong className="text-foreground">Finance → Invoices</strong></li>
                  <li>2. Select the week's invoices</li>
                  <li>3. Click <strong className="text-foreground">EXPORT ALL</strong> (ZIP)</li>
                  <li className="text-muted-foreground/70">Or export the Invoice Extract CSV directly</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Info box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex gap-2">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs text-blue-800">
                <p className="font-medium mb-1">How it works</p>
                <p>
                  The system matches consignment references between the Runs CSV and Invoice data
                  to calculate revenue per delivery. "Jobs to Allocate" holding runs are automatically
                  excluded from all calculations.
                </p>
                <p className="mt-2">
                  Re-uploading the same week will replace the previous data.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="text-center">
      <p className={`text-lg font-bold ${color || "text-foreground"}`}>{value}</p>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
    </div>
  );
}
