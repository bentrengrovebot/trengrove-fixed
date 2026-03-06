/**
 * Email Hub — Inbox Page
 * Shows email threads with AI triage, filtering, search, and mailbox switching.
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Inbox,
  Star,
  StarOff,
  Search,
  Mail,
  MailOpen,
  Archive,
  Sparkles,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Minus,
  Send,
  Filter,
  RefreshCw,
  MessageSquare,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "quote_request", label: "Quote Requests" },
  { value: "customer_inquiry", label: "Customer Inquiries" },
  { value: "delivery_issue", label: "Delivery Issues" },
  { value: "invoice", label: "Invoices" },
  { value: "supplier", label: "Supplier" },
  { value: "internal", label: "Internal" },
  { value: "complaint", label: "Complaints" },
  { value: "other", label: "Other" },
];

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
  { value: "replied", label: "Replied" },
  { value: "archived", label: "Archived" },
];

const priorityConfig: Record<string, { icon: typeof ArrowUp; color: string; label: string }> = {
  urgent: { icon: AlertTriangle, color: "text-red-500", label: "Urgent" },
  high: { icon: ArrowUp, color: "text-orange-500", label: "High" },
  normal: { icon: Minus, color: "text-muted-foreground", label: "Normal" },
  low: { icon: ArrowDown, color: "text-blue-400", label: "Low" },
};

const categoryColors: Record<string, string> = {
  quote_request: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  customer_inquiry: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  delivery_issue: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  invoice: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  supplier: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400",
  internal: "bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400",
  complaint: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  other: "bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function EmailInbox() {
  const [selectedMailbox, setSelectedMailbox] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: mailboxes, isLoading: loadingMailboxes } = trpc.email.getMailboxes.useQuery();

  // Auto-select first mailbox
  const activeMailboxId = selectedMailbox || mailboxes?.[0]?.id || 0;

  const { data: threadsData, isLoading: loadingThreads, refetch } = trpc.email.getThreads.useQuery(
    {
      mailboxId: activeMailboxId,
      status: statusFilter !== "all" ? statusFilter : undefined,
      category: categoryFilter !== "all" ? categoryFilter : undefined,
      search: searchQuery || undefined,
    },
    { enabled: activeMailboxId > 0 }
  );

  const { data: stats } = trpc.email.getStats.useQuery(
    { mailboxId: activeMailboxId },
    { enabled: activeMailboxId > 0 }
  );

  const updateThread = trpc.email.updateThread.useMutation({
    onSuccess: () => refetch(),
  });

  const triageMutation = trpc.email.triageEmail.useMutation({
    onSuccess: () => refetch(),
  });

  const toggleStar = (threadId: number, currentStarred: number) => {
    updateThread.mutate({ threadId, isStarred: currentStarred ? 0 : 1 });
  };

  const archiveThread = (threadId: number) => {
    updateThread.mutate({ threadId, status: "archived" });
  };

  if (loadingMailboxes) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!mailboxes || mailboxes.length === 0) {
    return (
      <div className="p-6">
        <div className="text-center py-16">
          <Mail className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Mailboxes Configured</h2>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Mailboxes will appear here once the Microsoft Exchange integration is connected.
            For now, demo data is available to preview the Email Hub.
          </p>
          <Badge variant="outline" className="text-xs">
            Awaiting Azure AD credentials from IT
          </Badge>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Email Hub</h1>
          <p className="text-sm text-muted-foreground mt-1">
            AI-powered email triage and management
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/email/compose">
            <Button size="sm" className="gap-2">
              <Send className="w-4 h-4" />
              Compose
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
              <Inbox className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats?.total || 0}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20">
              <Mail className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats?.unread || 0}</p>
              <p className="text-xs text-muted-foreground">Unread</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
              <Star className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats?.starred || 0}</p>
              <p className="text-xs text-muted-foreground">Starred</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20">
              <Sparkles className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">AI</p>
              <p className="text-xs text-muted-foreground">Triage Active</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Mailbox selector + Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        {/* Mailbox tabs */}
        <div className="flex gap-2">
          {mailboxes.map((mb) => (
            <Button
              key={mb.id}
              variant={activeMailboxId === mb.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedMailbox(mb.id)}
              className="gap-2"
            >
              <Mail className="w-3.5 h-3.5" />
              {mb.displayName}
            </Button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Filters */}
        <div className="flex gap-2 items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search emails..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-48"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Thread list */}
      {loadingThreads ? (
        <div className="flex items-center justify-center h-32">
          <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : !threadsData?.threads?.length ? (
        <div className="text-center py-16">
          <MailOpen className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">No emails match your filters</p>
        </div>
      ) : (
        <div className="space-y-1">
          {threadsData.threads.map((thread) => {
            const priority = priorityConfig[thread.priority || "normal"];
            const PriorityIcon = priority.icon;
            const isUnread = thread.status === "unread";
            const participants = thread.participants as Array<{ name: string; email: string }> | null;

            return (
              <Link key={thread.id} href={`/email/thread/${thread.id}`}>
                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-all hover:bg-accent/50 cursor-pointer ${
                    isUnread ? "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200/50" : "border-transparent"
                  }`}
                >
                  {/* Star */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleStar(thread.id, thread.isStarred);
                    }}
                    className="shrink-0"
                  >
                    {thread.isStarred ? (
                      <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    ) : (
                      <StarOff className="w-4 h-4 text-muted-foreground/40 hover:text-yellow-500" />
                    )}
                  </button>

                  {/* Priority */}
                  <PriorityIcon className={`w-4 h-4 shrink-0 ${priority.color}`} />

                  {/* Sender */}
                  <div className="w-36 shrink-0 truncate">
                    <span className={`text-sm ${isUnread ? "font-semibold" : ""}`}>
                      {participants?.[0]?.name || participants?.[0]?.email || "Unknown"}
                    </span>
                  </div>

                  {/* Subject + AI summary */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm truncate ${isUnread ? "font-semibold" : ""}`}>
                        {thread.subject}
                      </span>
                      {thread.category && thread.category !== "other" && (
                        <Badge variant="secondary" className={`text-[10px] shrink-0 ${categoryColors[thread.category] || ""}`}>
                          {thread.category.replace(/_/g, " ")}
                        </Badge>
                      )}
                      {thread.aiSummary && (
                        <span className="text-xs text-muted-foreground truncate hidden xl:inline">
                          — {thread.aiSummary}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* AI triage indicator */}
                  {thread.aiSuggestedAction && (
                    <div className="hidden lg:flex items-center gap-1 shrink-0">
                      <Sparkles className="w-3 h-3 text-emerald-500" />
                      <span className="text-[10px] text-emerald-600 max-w-24 truncate">
                        {thread.aiSuggestedAction}
                      </span>
                    </div>
                  )}

                  {/* Time */}
                  <span className="text-xs text-muted-foreground shrink-0 w-20 text-right">
                    {thread.lastMessageAt
                      ? formatDistanceToNow(new Date(thread.lastMessageAt), { addSuffix: true })
                      : ""}
                  </span>

                  {/* Archive button */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      archiveThread(thread.id);
                    }}
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Archive className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                  </button>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Pagination info */}
      {threadsData && threadsData.total > 0 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing {threadsData.threads.length} of {threadsData.total} emails
          </span>
          <span className="flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            AI triage powered by Trengrove Intelligence
          </span>
        </div>
      )}
    </div>
  );
}
