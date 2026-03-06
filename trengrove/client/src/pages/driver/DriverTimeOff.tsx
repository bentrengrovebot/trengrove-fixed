/**
 * DriverTimeOff — Connecteam-inspired "My Requests" page.
 * Summary stats (Pending/Declined/Approved), request list, full-width add button.
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Plus,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
} from "lucide-react";

interface Props {
  driverId: number;
}

const leaveTypes = [
  { value: "annual", label: "Annual Leave" },
  { value: "sick", label: "Sick Leave" },
  { value: "personal", label: "Personal Leave" },
  { value: "unpaid", label: "Unpaid Leave" },
  { value: "other", label: "Other" },
] as const;

const statusConfig: Record<string, { bg: string; text: string; icon: typeof Clock }> = {
  pending: { bg: "bg-yellow-50 border-yellow-100", text: "text-yellow-600", icon: Clock },
  approved: { bg: "bg-emerald-50 border-emerald-100", text: "text-emerald-600", icon: CheckCircle },
  declined: { bg: "bg-red-50 border-red-100", text: "text-red-500", icon: XCircle },
};

export default function DriverTimeOff({ driverId }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [leaveType, setLeaveType] = useState<string>("annual");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const utils = trpc.useUtils();

  const { data: requests, isLoading } = trpc.driver.getMyTimeOffRequests.useQuery(
    { driverId },
    { refetchInterval: 60000 }
  );

  const submitMutation = trpc.driver.submitTimeOff.useMutation({
    onSuccess: () => {
      utils.driver.getMyTimeOffRequests.invalidate({ driverId });
      setShowForm(false);
      setLeaveType("annual");
      setStartDate("");
      setEndDate("");
      setReason("");
    },
  });

  const handleSubmit = () => {
    if (!startDate || !endDate) return;
    submitMutation.mutate({
      driverId,
      leaveType: leaveType as "annual" | "sick" | "personal" | "unpaid" | "other",
      startDate,
      endDate,
      reason: reason || undefined,
    });
  };

  // Summary counts
  const counts = useMemo(() => {
    if (!requests) return { pending: 0, declined: 0, approved: 0 };
    return {
      pending: requests.filter((r) => r.status === "pending").length,
      declined: requests.filter((r) => r.status === "declined").length,
      approved: requests.filter((r) => r.status === "approved").length,
    };
  }, [requests]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="px-4 py-5 space-y-4 driver-page-enter">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-lg font-bold text-slate-900">My Requests</h1>
      </div>

      {/* Summary Stats */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="grid grid-cols-3 text-center py-4 divide-x divide-slate-100">
          <div>
            <p className="text-2xl font-bold text-yellow-500">
              {counts.pending || "—"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Pending</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-red-400">
              {counts.declined || "—"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Declined</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-500">
              {counts.approved || "—"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Approved</p>
          </div>
        </div>
      </div>

      {/* Request List */}
      {(!requests || requests.length === 0) ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-slate-300" />
          </div>
          <p className="text-sm text-slate-400">No requests to display</p>
          <p className="text-xs text-slate-300 mt-1">Tap the button below to request time off</p>
        </div>
      ) : (
        <div className="space-y-2">
          {requests.map((req) => {
            const config = statusConfig[req.status] || statusConfig.pending;
            const StatusIcon = config.icon;
            return (
              <div
                key={req.id}
                className={`rounded-2xl p-4 border ${config.bg} space-y-2`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    {leaveTypes.find((t) => t.value === req.leaveType)?.label || req.leaveType}
                  </span>
                  <span className={`inline-flex items-center gap-1 text-xs font-medium ${config.text}`}>
                    <StatusIcon className="w-3.5 h-3.5" />
                    {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                  </span>
                </div>
                <p className="text-sm text-slate-500">
                  {req.startDate} to {req.endDate}
                </p>
                {req.reason && (
                  <p className="text-xs text-slate-400">{req.reason}</p>
                )}
                {req.adminNotes && (
                  <p className="text-xs text-blue-500 italic">
                    Manager: {req.adminNotes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Fixed bottom Add button */}
      <div className="fixed bottom-20 left-0 right-0 px-4 pb-2 z-40">
        <div className="max-w-lg mx-auto">
          <button
            onClick={() => setShowForm(true)}
            className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl py-4 text-base font-semibold shadow-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Plus className="w-5 h-5" />
            Add a new request
          </button>
        </div>
      </div>

      {/* New Request Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg">Request Time Off</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-sm text-slate-600">Leave Type</Label>
              <Select value={leaveType} onValueChange={setLeaveType}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {leaveTypes.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-sm text-slate-600">Start Date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-slate-600">End Date</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate}
                  className="h-11 rounded-xl"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm text-slate-600">Reason (optional)</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Brief reason..."
                className="h-11 rounded-xl"
              />
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowForm(false)}
              className="flex-1 h-11 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!startDate || !endDate || submitMutation.isPending}
              className="flex-1 h-11 rounded-xl bg-blue-500 hover:bg-blue-600"
            >
              {submitMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
