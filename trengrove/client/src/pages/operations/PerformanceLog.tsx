/**
 * Performance Log — Admin page for tracking driver performance entries.
 * Positive, negative, neutral entries with categories and follow-ups.
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Star, ThumbsUp, ThumbsDown, Minus, Pencil } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  { value: "communication", label: "Communication" },
  { value: "freight_handling", label: "Freight Handling" },
  { value: "punctuality", label: "Punctuality" },
  { value: "procedure_compliance", label: "Procedure Compliance" },
  { value: "vehicle_care", label: "Vehicle Care" },
  { value: "customer_service", label: "Customer Service" },
  { value: "safety", label: "Safety" },
  { value: "other", label: "Other" },
];

const ENTRY_TYPES = [
  { value: "positive", label: "Positive", icon: ThumbsUp, color: "bg-green-100 text-green-800" },
  { value: "negative", label: "Negative", icon: ThumbsDown, color: "bg-red-100 text-red-800" },
  { value: "neutral", label: "Neutral", icon: Minus, color: "bg-gray-100 text-gray-800" },
];

const SEVERITY_LEVELS = [
  { value: "minor", label: "Minor" },
  { value: "moderate", label: "Moderate" },
  { value: "serious", label: "Serious" },
];

export default function PerformanceLog() {
  const [search, setSearch] = useState("");
  const [driverFilter, setDriverFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [driverId, setDriverId] = useState<string>("");
  const [category, setCategory] = useState<string>("other");
  const [entryType, setEntryType] = useState<string>("negative");
  const [severity, setSeverity] = useState<string>("moderate");
  const [actionTaken, setActionTaken] = useState("");
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [followUpCompleted, setFollowUpCompleted] = useState(false);
  const [followUpNotes, setFollowUpNotes] = useState("");

  const { data: entries, isLoading } = trpc.operations.performance.getAll.useQuery(
    driverFilter !== "all" ? { driverId: parseInt(driverFilter) } : undefined
  );
  const { data: drivers } = trpc.driver.admin.listDrivers.useQuery();
  const utils = trpc.useUtils();

  const createMutation = trpc.operations.performance.create.useMutation({
    onSuccess: () => {
      utils.operations.performance.getAll.invalidate();
      toast.success("Performance entry logged");
      resetForm();
      setDialogOpen(false);
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.operations.performance.update.useMutation({
    onSuccess: () => {
      utils.operations.performance.getAll.invalidate();
      toast.success("Entry updated");
      resetForm();
      setDialogOpen(false);
    },
    onError: (err) => toast.error(err.message),
  });

  function resetForm() {
    setTitle(""); setNotes(""); setEntryDate(new Date().toISOString().slice(0, 10));
    setDriverId(""); setCategory("other"); setEntryType("negative");
    setSeverity("moderate"); setActionTaken(""); setFollowUpRequired(false);
    setFollowUpCompleted(false); setFollowUpNotes(""); setEditingId(null);
  }

  function openEdit(item: any) {
    const e = item.entry;
    setTitle(e.title); setNotes(e.notes || ""); setEntryDate(e.entryDate);
    setDriverId(e.driverId.toString()); setCategory(e.category);
    setEntryType(e.entryType); setSeverity(e.severity);
    setActionTaken(e.actionTaken || ""); setFollowUpRequired(!!e.followUpRequired);
    setFollowUpCompleted(!!e.followUpCompleted); setFollowUpNotes(e.followUpNotes || "");
    setEditingId(e.id); setDialogOpen(true);
  }

  function handleSubmit() {
    if (!title.trim() || !driverId) {
      toast.error("Title and driver are required");
      return;
    }
    const payload: any = {
      title: title.trim(),
      notes: notes.trim() || undefined,
      entryDate,
      driverId: parseInt(driverId),
      category,
      entryType,
      severity,
      actionTaken: actionTaken.trim() || undefined,
      followUpRequired: followUpRequired ? 1 : 0,
    };

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        ...payload,
        followUpCompleted: followUpCompleted ? 1 : 0,
        followUpNotes: followUpNotes.trim() || undefined,
      });
    } else {
      createMutation.mutate(payload);
    }
  }

  const filtered = useMemo(() => {
    if (!entries) return [];
    let result = entries;
    if (categoryFilter !== "all") {
      result = result.filter((e: any) => e.entry.category === categoryFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (e: any) =>
          e.entry.title.toLowerCase().includes(q) ||
          e.driverName?.toLowerCase().includes(q) ||
          e.entry.notes?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [entries, search, categoryFilter]);

  // Summary
  const positiveCount = entries?.filter((e: any) => e.entry.entryType === "positive").length || 0;
  const negativeCount = entries?.filter((e: any) => e.entry.entryType === "negative").length || 0;
  const pendingFollowUps = entries?.filter((e: any) => e.entry.followUpRequired && !e.entry.followUpCompleted).length || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Star className="w-6 h-6 text-primary" />
            Performance Log
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track driver performance, coaching notes, and follow-ups
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" /> Log Entry
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Entry" : "Log Performance Entry"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label>Title *</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Brief summary" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Date</Label>
                  <Input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
                </div>
                <div>
                  <Label>Driver *</Label>
                  <Select value={driverId || "placeholder"} onValueChange={(v) => setDriverId(v === "placeholder" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="Select driver" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="placeholder" disabled>Select driver</SelectItem>
                      {drivers?.map((d: any) => (
                        <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Type</Label>
                  <Select value={entryType} onValueChange={setEntryType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ENTRY_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Severity</Label>
                  <Select value={severity} onValueChange={setSeverity}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SEVERITY_LEVELS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Detailed notes..." rows={3} />
              </div>
              <div>
                <Label>Action Taken</Label>
                <Textarea value={actionTaken} onChange={(e) => setActionTaken(e.target.value)} placeholder="What was done..." rows={2} />
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={followUpRequired} onChange={(e) => setFollowUpRequired(e.target.checked)} className="rounded" />
                  Follow-up required
                </label>
                {editingId && followUpRequired && (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={followUpCompleted} onChange={(e) => setFollowUpCompleted(e.target.checked)} className="rounded" />
                    Follow-up completed
                  </label>
                )}
              </div>
              {editingId && followUpRequired && (
                <div>
                  <Label>Follow-up Notes</Label>
                  <Textarea value={followUpNotes} onChange={(e) => setFollowUpNotes(e.target.value)} placeholder="Follow-up details..." rows={2} />
                </div>
              )}
              <Button onClick={handleSubmit} className="w-full" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingId ? "Update Entry" : "Log Entry"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-green-200 bg-green-50/50">
          <CardContent className="pt-4 pb-3 px-4">
            <div className="text-2xl font-bold text-green-700">{positiveCount}</div>
            <div className="text-xs text-green-600 font-medium">Positive</div>
          </CardContent>
        </Card>
        <Card className="border-red-200 bg-red-50/50">
          <CardContent className="pt-4 pb-3 px-4">
            <div className="text-2xl font-bold text-red-700">{negativeCount}</div>
            <div className="text-xs text-red-600 font-medium">Negative</div>
          </CardContent>
        </Card>
        <Card className="border-orange-200 bg-orange-50/50">
          <CardContent className="pt-4 pb-3 px-4">
            <div className="text-2xl font-bold text-orange-700">{pendingFollowUps}</div>
            <div className="text-xs text-orange-600 font-medium">Pending Follow-ups</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search entries..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={driverFilter} onValueChange={setDriverFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Drivers</SelectItem>
            {drivers?.map((d: any) => (
              <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Entry list */}
      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading entries...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Star className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No performance entries found</p>
            <p className="text-sm mt-1">Log your first entry to start tracking</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((item: any) => {
            const e = item.entry;
            const typeObj = ENTRY_TYPES.find((t) => t.value === e.entryType);
            const catObj = CATEGORIES.find((c) => c.value === e.category);
            const TypeIcon = typeObj?.icon || Minus;
            return (
              <Card key={e.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="py-3 px-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${typeObj?.color || "bg-gray-100"}`}>
                        <TypeIcon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-sm truncate">{e.title}</span>
                          <Badge variant="outline" className="text-[10px]">{catObj?.label}</Badge>
                          {e.followUpRequired && !e.followUpCompleted && (
                            <Badge variant="outline" className="text-[10px] bg-orange-100 text-orange-800">Follow-up needed</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{e.entryDate}</span>
                          <span>{item.driverName}</span>
                          <span className="capitalize">{e.severity}</span>
                        </div>
                        {e.notes && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{e.notes}</p>
                        )}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => openEdit(item)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
