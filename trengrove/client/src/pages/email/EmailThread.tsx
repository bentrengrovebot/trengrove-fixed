/**
 * Email Thread — Conversation View
 * Shows full thread with messages, AI triage info, draft reply generation, and reply interface.
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  Star,
  StarOff,
  Sparkles,
  Send,
  RefreshCw,
  Mail,
  MailOpen,
  Archive,
  Check,
  X,
  Edit3,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Minus,
  Copy,
  Loader2,
  Bot,
  User,
} from "lucide-react";
import { format } from "date-fns";

const priorityConfig: Record<string, { icon: typeof ArrowUp; color: string; bg: string; label: string }> = {
  urgent: { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50 dark:bg-red-950/30", label: "Urgent" },
  high: { icon: ArrowUp, color: "text-orange-600", bg: "bg-orange-50 dark:bg-orange-950/30", label: "High" },
  normal: { icon: Minus, color: "text-gray-500", bg: "bg-gray-50 dark:bg-gray-900/30", label: "Normal" },
  low: { icon: ArrowDown, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/30", label: "Low" },
};

const categoryLabels: Record<string, string> = {
  quote_request: "Quote Request",
  customer_inquiry: "Customer Inquiry",
  delivery_issue: "Delivery Issue",
  invoice: "Invoice",
  supplier: "Supplier",
  internal: "Internal",
  complaint: "Complaint",
  other: "Other",
};

export default function EmailThread() {
  const [, params] = useRoute("/email/thread/:id");
  const threadId = Number(params?.id);

  const [replyText, setReplyText] = useState("");
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [editingDraft, setEditingDraft] = useState(false);
  const [editedDraftText, setEditedDraftText] = useState("");

  const { data: thread, isLoading, refetch } = trpc.email.getThread.useQuery(
    { threadId },
    { enabled: threadId > 0 }
  );

  const updateThread = trpc.email.updateThread.useMutation({ onSuccess: () => refetch() });
  const triageMutation = trpc.email.triageEmail.useMutation({ onSuccess: () => refetch() });
  const generateDraft = trpc.email.generateDraftReply.useMutation({ onSuccess: () => refetch() });
  const reviewDraft = trpc.email.reviewDraft.useMutation({ onSuccess: () => refetch() });
  const sendReply = trpc.email.sendReply.useMutation({
    onSuccess: () => {
      setReplyText("");
      setShowReplyBox(false);
      refetch();
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Thread not found</p>
        <Link href="/email"><Button variant="outline" className="mt-4">Back to Inbox</Button></Link>
      </div>
    );
  }

  const priority = priorityConfig[thread.priority || "normal"];
  const PriorityIcon = priority.icon;
  const lastInboundMsg = [...thread.messages].reverse().find(m => m.direction === "inbound");

  const handleSendReply = () => {
    if (!replyText.trim()) return;
    const toEmails = lastInboundMsg
      ? JSON.stringify([lastInboundMsg.fromEmail])
      : JSON.stringify([]);
    sendReply.mutate({
      threadId: thread.id,
      mailboxId: thread.mailboxId,
      bodyHtml: `<p>${replyText.replace(/\n/g, "<br>")}</p>`,
      bodyText: replyText,
      toEmails,
    });
  };

  const handleAcceptDraft = () => {
    if (!thread.pendingDraft) return;
    reviewDraft.mutate({ draftId: thread.pendingDraft.id, action: "accept" });
    setReplyText(thread.pendingDraft.bodyText);
    setShowReplyBox(true);
  };

  const handleEditDraft = () => {
    if (!thread.pendingDraft) return;
    setEditingDraft(true);
    setEditedDraftText(thread.pendingDraft.bodyText);
  };

  const handleSaveEditedDraft = () => {
    if (!thread.pendingDraft) return;
    reviewDraft.mutate({
      draftId: thread.pendingDraft.id,
      action: "edit",
      editedBody: editedDraftText,
    });
    setReplyText(editedDraftText);
    setShowReplyBox(true);
    setEditingDraft(false);
  };

  const handleRejectDraft = () => {
    if (!thread.pendingDraft) return;
    reviewDraft.mutate({ draftId: thread.pendingDraft.id, action: "reject" });
  };

  // Mark as read on view
  if (thread.status === "unread") {
    updateThread.mutate({ threadId: thread.id, status: "read" });
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link href="/email">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold">{thread.subject}</h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <Badge variant="outline" className={`${priority.bg} ${priority.color} border-0`}>
              <PriorityIcon className="w-3 h-3 mr-1" />
              {priority.label}
            </Badge>
            {thread.category && (
              <Badge variant="secondary">
                {categoryLabels[thread.category] || thread.category}
              </Badge>
            )}
            {thread.linkedCustomer && (
              <Badge variant="outline" className="text-xs">
                Customer: {thread.linkedCustomer}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => updateThread.mutate({ threadId: thread.id, isStarred: thread.isStarred ? 0 : 1 })}
          >
            {thread.isStarred ? (
              <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
            ) : (
              <StarOff className="w-5 h-5 text-muted-foreground" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => updateThread.mutate({ threadId: thread.id, status: "archived" })}
          >
            <Archive className="w-5 h-5 text-muted-foreground" />
          </Button>
        </div>
      </div>

      {/* AI Triage Panel */}
      {(thread.aiSummary || thread.aiSuggestedAction) ? (
        <Card className="p-4 border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
              <Sparkles className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">AI Triage</p>
              {thread.aiSummary && (
                <p className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">{thread.aiSummary}</p>
              )}
              {thread.aiSuggestedAction && (
                <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-2">
                  <span className="font-medium">Suggested action:</span> {thread.aiSuggestedAction}
                </p>
              )}
            </div>
          </div>
        </Card>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => triageMutation.mutate({ threadId: thread.id })}
          disabled={triageMutation.isPending}
        >
          {triageMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          Run AI Triage
        </Button>
      )}

      {/* Messages */}
      <div className="space-y-4">
        {thread.messages.map((msg) => {
          const isOutbound = msg.direction === "outbound";
          return (
            <Card key={msg.id} className={`p-4 ${isOutbound ? "ml-8 border-blue-200 dark:border-blue-800" : "mr-8"}`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`p-1.5 rounded-full ${isOutbound ? "bg-blue-100 dark:bg-blue-900/40" : "bg-gray-100 dark:bg-gray-800"}`}>
                  {isOutbound ? (
                    <Send className="w-3.5 h-3.5 text-blue-600" />
                  ) : (
                    <User className="w-3.5 h-3.5 text-gray-600" />
                  )}
                </div>
                <div className="flex-1">
                  <span className="text-sm font-medium">{msg.fromName || msg.fromEmail}</span>
                  <span className="text-xs text-muted-foreground ml-2">
                    {msg.sentAt ? format(new Date(msg.sentAt), "dd MMM yyyy, h:mm a") : ""}
                  </span>
                </div>
                {isOutbound && (
                  <Badge variant="outline" className="text-[10px]">Sent</Badge>
                )}
              </div>
              {msg.bodyHtml ? (
                <div
                  className="text-sm prose prose-sm max-w-none dark:prose-invert"
                  dangerouslySetInnerHTML={{ __html: msg.bodyHtml }}
                />
              ) : (
                <p className="text-sm whitespace-pre-wrap">{msg.bodyText}</p>
              )}
              {(() => {
                const atts = msg.attachments as Array<{name: string; size: number; url: string}> | null;
                if (!atts || !Array.isArray(atts) || atts.length === 0) return null;
                return (
                  <div className="mt-3 flex gap-2 flex-wrap">
                    {atts.map((att, i) => (
                      <Badge key={i} variant="outline" className="gap-1">
                        {att.name} ({Math.round(att.size / 1024)}KB)
                      </Badge>
                    ))}
                  </div>
                );
              })()}
            </Card>
          );
        })}
      </div>

      {/* AI Draft Reply */}
      {thread.pendingDraft && !editingDraft && (
        <Card className="p-4 border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/20">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/40">
              <Bot className="w-5 h-5 text-purple-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-sm font-semibold text-purple-800 dark:text-purple-300">AI Draft Reply</p>
                {thread.pendingDraft.confidence && (
                  <Badge variant="outline" className="text-[10px]">
                    {thread.pendingDraft.confidence}% confidence
                  </Badge>
                )}
                {thread.pendingDraft.replyType && (
                  <Badge variant="secondary" className="text-[10px]">
                    {thread.pendingDraft.replyType}
                  </Badge>
                )}
              </div>
              <div className="text-sm bg-white dark:bg-gray-900 rounded-lg p-3 border">
                <p className="whitespace-pre-wrap">{thread.pendingDraft.bodyText}</p>
              </div>
              <div className="flex gap-2 mt-3">
                <Button size="sm" className="gap-1" onClick={handleAcceptDraft}>
                  <Check className="w-3.5 h-3.5" />
                  Use This Reply
                </Button>
                <Button size="sm" variant="outline" className="gap-1" onClick={handleEditDraft}>
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </Button>
                <Button size="sm" variant="ghost" className="gap-1 text-red-600" onClick={handleRejectDraft}>
                  <X className="w-3.5 h-3.5" />
                  Reject
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1"
                  onClick={() => {
                    navigator.clipboard.writeText(thread.pendingDraft?.bodyText || "");
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Editing draft */}
      {editingDraft && (
        <Card className="p-4 border-purple-200 dark:border-purple-800">
          <p className="text-sm font-semibold mb-2">Edit AI Draft</p>
          <Textarea
            value={editedDraftText}
            onChange={(e) => setEditedDraftText(e.target.value)}
            rows={6}
            className="mb-3"
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={handleSaveEditedDraft}>Save & Use</Button>
            <Button size="sm" variant="outline" onClick={() => setEditingDraft(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        {!showReplyBox && (
          <>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => setShowReplyBox(true)}
            >
              <Send className="w-4 h-4" />
              Reply
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => generateDraft.mutate({ threadId: thread.id, mailboxId: thread.mailboxId })}
              disabled={generateDraft.isPending}
            >
              {generateDraft.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              Generate AI Reply
            </Button>
          </>
        )}
      </div>

      {/* Reply box */}
      {showReplyBox && (
        <Card className="p-4">
          <p className="text-sm font-medium mb-2">
            Reply to {lastInboundMsg?.fromName || lastInboundMsg?.fromEmail || "sender"}
          </p>
          <Textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Type your reply..."
            rows={6}
            className="mb-3"
          />
          <div className="flex gap-2">
            <Button
              className="gap-2"
              onClick={handleSendReply}
              disabled={sendReply.isPending || !replyText.trim()}
            >
              {sendReply.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Send Reply
            </Button>
            <Button variant="outline" onClick={() => { setShowReplyBox(false); setReplyText(""); }}>
              Cancel
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
