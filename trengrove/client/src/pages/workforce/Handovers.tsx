import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRightLeft,
  UserCheck,
  CalendarOff,
  ListTodo,
  ChevronDown,
  ChevronRight,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

type HandoverStatus = "pending" | "partial" | "complete";

const STATUS_STYLES: Record<HandoverStatus, { bg: string; label: string }> = {
  pending: {
    bg: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    label: "Needs Delegation",
  },
  partial: {
    bg: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
    label: "Partially Delegated",
  },
  complete: {
    bg: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    label: "All Delegated",
  },
};

export default function Handovers() {
  const [expandedHandovers, setExpandedHandovers] = useState<Set<number>>(
    new Set()
  );
  const [delegatingHandover, setDelegatingHandover] = useState<any>(null);
  const [selectedDelegation, setSelectedDelegation] = useState<any>(null);
  const [delegateToId, setDelegateToId] = useState("");
  const [delegateNotes, setDelegateNotes] = useState("");

  // Queries
  const handoversQuery = trpc.roles.listHandovers.useQuery({ status: "all" });
  const driversQuery = trpc.roles.availableStaff.useQuery();
  const utils = trpc.useUtils();

  // Mutations
  const delegateTask = trpc.roles.delegateTask.useMutation({
    onSuccess: () => {
      utils.roles.listHandovers.invalidate();
      setSelectedDelegation(null);
      setDelegateToId("");
      setDelegateNotes("");
      toast.success("Task delegated successfully");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const refreshStatus = trpc.roles.refreshHandoverStatus.useMutation({
    onSuccess: () => {
      utils.roles.listHandovers.invalidate();
    },
  });

  const deleteHandover = trpc.roles.deleteHandover.useMutation({
    onSuccess: () => {
      utils.roles.listHandovers.invalidate();
      toast.success("Handover removed");
    },
    onError: (e: any) => toast.error(e.message),
  });

  function toggleExpand(id: number) {
    setExpandedHandovers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const handovers = handoversQuery.data ?? [];
  const drivers = driversQuery.data ?? [];

  // Stats
  const stats = useMemo(() => {
    const total = handovers.length;
    const pending = handovers.filter((h) => h.handoverStatus === "pending").length;
    const partial = handovers.filter((h) => h.handoverStatus === "partial").length;
    const complete = handovers.filter((h) => h.handoverStatus === "complete").length;
    return { total, pending, partial, complete };
  }, [handovers]);

  // Load delegations for expanded handover
  function HandoverDetail({ handoverId, staffName }: { handoverId: number; staffName: string }) {
    const detailQuery = trpc.roles.getHandover.useQuery({ id: handoverId });
    const delegations = detailQuery.data?.delegations ?? [];

    if (detailQuery.isPending) {
      return <div className="p-3 text-sm text-muted-foreground">Loading tasks...</div>;
    }

    if (delegations.length === 0) {
      return (
        <div className="p-4 text-sm text-muted-foreground italic">
          No role tasks assigned to {staffName}. This handover has no tasks to delegate.
        </div>
      );
    }

    return (
      <div className="divide-y">
        {delegations.map((d: any) => {
          const isAssigned = d.delegationStatus === "assigned" || d.delegationStatus === "completed";
          return (
            <div key={d.id} className="flex items-center gap-3 p-3 px-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm">{d.taskTitle}</span>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded ${
                      isAssigned
                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                    }`}
                  >
                    {isAssigned ? "Delegated" : "Unassigned"}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                  {d.delegateName && (
                    <span className="text-blue-600 dark:text-blue-400">
                      → Delegated to {d.delegateName}
                    </span>
                  )}
                  {d.delegationNotes && (
                    <span className="italic">— {d.delegationNotes}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {!isAssigned && (
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDelegation(d);
                      setDelegatingHandover({ staffName, handoverId });
                    }}
                  >
                    <Send className="h-3 w-3 mr-1" />
                    Delegate
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Handovers & Delegation
          </h1>
          <p className="text-muted-foreground mt-1">
            When staff go on leave, their role tasks need covering. Manage
            delegation here.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gray-100 dark:bg-gray-900/30">
                <ListTodo className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total Handovers</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${stats.pending > 0 ? "bg-red-100 dark:bg-red-900/30" : "bg-green-100 dark:bg-green-900/30"}`}
              >
                {stats.pending > 0 ? (
                  <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                )}
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-xs text-muted-foreground">
                  Needs Delegation
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <ArrowRightLeft className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.partial}</p>
                <p className="text-xs text-muted-foreground">Partial</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                <UserCheck className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.complete}</p>
                <p className="text-xs text-muted-foreground">All Delegated</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Info Banner */}
      <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <CalendarOff className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-sm">How Handovers Work</p>
              <p className="text-sm text-muted-foreground mt-1">
                When you approve time-off for someone who has role tasks assigned, a handover is automatically created. 
                You'll see their tasks listed here with the ability to delegate each one to another team member. 
                You can also manually create handovers from the Roles & Responsibilities page.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Handover List */}
      {handoversQuery.isPending ? (
        <div className="text-center py-12 text-muted-foreground">
          Loading handovers...
        </div>
      ) : handovers.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <CheckCircle2 className="h-12 w-12 mx-auto text-green-500/40 mb-4" />
            <h3 className="text-lg font-semibold mb-2">All Clear</h3>
            <p className="text-muted-foreground mb-4 max-w-md mx-auto">
              No handovers needed right now. Handovers are created automatically when
              staff with role tasks go on approved leave.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {handovers.map((handover) => {
            const isExpanded = expandedHandovers.has(handover.id);
            const statusStyle =
              STATUS_STYLES[handover.handoverStatus as HandoverStatus] ??
              STATUS_STYLES.pending;

            return (
              <Card
                key={handover.id}
                className={`overflow-hidden ${
                  handover.handoverStatus === "pending"
                    ? "border-red-300 dark:border-red-700"
                    : handover.handoverStatus === "partial"
                    ? "border-amber-300 dark:border-amber-700"
                    : ""
                }`}
              >
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => toggleExpand(handover.id)}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-lg">
                        {handover.staffName}
                      </h3>
                      <Badge variant="outline">
                        <CalendarOff className="h-3 w-3 mr-1" />
                        {format(new Date(handover.leaveStart), "d MMM")} —{" "}
                        {format(new Date(handover.leaveEnd), "d MMM")}
                      </Badge>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${statusStyle.bg}`}
                      >
                        {statusStyle.label}
                      </span>
                    </div>
                    {handover.notes && (
                      <p className="text-sm text-muted-foreground mt-0.5 italic">
                        {handover.notes}
                      </p>
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-700"
                      onClick={() => {
                        if (confirm("Delete this handover?"))
                          deleteHandover.mutate({ id: handover.id });
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t">
                    <HandoverDetail
                      handoverId={handover.id}
                      staffName={handover.staffName}
                    />
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Delegate Task Dialog */}
      <Dialog
        open={!!selectedDelegation}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDelegation(null);
            setDelegatingHandover(null);
            setDelegateToId("");
            setDelegateNotes("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delegate Task</DialogTitle>
          </DialogHeader>
          {selectedDelegation && delegatingHandover && (
            <div className="space-y-4">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="font-medium">{selectedDelegation.taskTitle}</p>
                <p className="text-sm text-muted-foreground">
                  Normally done by {delegatingHandover.staffName}
                </p>
              </div>
              <div>
                <Label>Delegate To</Label>
                <Select value={delegateToId} onValueChange={setDelegateToId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose who covers this task..." />
                  </SelectTrigger>
                  <SelectContent>
                    {drivers
                      .filter(
                        (d) => d.name !== delegatingHandover.staffName
                      )
                      .map((d) => (
                        <SelectItem key={d.id} value={d.id.toString()}>
                          {d.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Notes (optional)</Label>
                <Textarea
                  placeholder="Any handover instructions..."
                  value={delegateNotes}
                  onChange={(e) => setDelegateNotes(e.target.value)}
                  rows={2}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedDelegation(null);
                setDelegatingHandover(null);
                setDelegateToId("");
                setDelegateNotes("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                const driver = drivers.find(
                  (d) => d.id === parseInt(delegateToId)
                );
                if (!driver || !selectedDelegation) return;
                delegateTask.mutate({
                  delegationId: selectedDelegation.id,
                  delegateDriverId: driver.id,
                  delegateName: driver.name,
                  notes: delegateNotes || undefined,
                });
                // Also refresh the parent handover status
                if (delegatingHandover) {
                  setTimeout(() => {
                    refreshStatus.mutate({
                      handoverId: delegatingHandover.handoverId,
                    });
                  }, 500);
                }
              }}
              disabled={!delegateToId || delegateTask.isPending}
            >
              {delegateTask.isPending ? "Delegating..." : "Confirm Delegation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
