/**
 * Email AI Patterns — Manage reply patterns learned from sent emails
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import {
  Sparkles,
  Plus,
  Brain,
  Loader2,
  RefreshCw,
  Zap,
  MessageSquare,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const toneLabels: Record<string, string> = {
  formal: "Formal",
  friendly: "Friendly",
  brief: "Brief",
  detailed: "Detailed",
};

const toneColors: Record<string, string> = {
  formal: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  friendly: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  brief: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  detailed: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
};

export default function EmailPatterns() {

  const [selectedMailbox, setSelectedMailbox] = useState<string>("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newPattern, setNewPattern] = useState({
    category: "",
    triggerPhrases: "",
    replyTemplate: "",
    tone: "formal" as "formal" | "friendly" | "brief" | "detailed",
  });

  const { data: mailboxes } = trpc.email.getMailboxes.useQuery();
  const activeMailboxId = selectedMailbox ? Number(selectedMailbox) : (mailboxes?.[0]?.id || 0);

  const { data: patterns, isLoading, refetch } = trpc.email.getReplyPatterns.useQuery(
    { mailboxId: activeMailboxId },
    { enabled: activeMailboxId > 0 }
  );

  const learnMutation = trpc.email.learnFromSentEmails.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`Learning complete — created ${result.patternsCreated} new patterns from sent emails.`);
        refetch();
      } else {
        toast.error(result.error || "Need more sent emails to learn from.");
      }
    },
  });

  const createPattern = trpc.email.createReplyPattern.useMutation({
    onSuccess: () => {
      toast.success("New reply pattern has been saved.");
      setShowAddDialog(false);
      setNewPattern({ category: "", triggerPhrases: "", replyTemplate: "", tone: "formal" });
      refetch();
    },
  });

  const handleCreatePattern = () => {
    if (!newPattern.category || !newPattern.replyTemplate) return;
    const phrases = newPattern.triggerPhrases.split(",").map(p => p.trim()).filter(Boolean);
    createPattern.mutate({
      mailboxId: activeMailboxId,
      category: newPattern.category,
      triggerPhrases: JSON.stringify(phrases),
      replyTemplate: newPattern.replyTemplate,
      tone: newPattern.tone,
    });
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">AI Reply Patterns</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage patterns the AI uses to draft replies. Learn from your sent emails or create custom patterns.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => learnMutation.mutate({ mailboxId: activeMailboxId })}
            disabled={learnMutation.isPending || activeMailboxId === 0}
          >
            {learnMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Brain className="w-4 h-4" />
            )}
            Learn from Sent Emails
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Pattern
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Reply Pattern</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <label className="text-sm font-medium">Category</label>
                  <Input
                    value={newPattern.category}
                    onChange={(e) => setNewPattern(p => ({ ...p, category: e.target.value }))}
                    placeholder="e.g., quote_request, delivery_update"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Trigger Phrases (comma-separated)</label>
                  <Input
                    value={newPattern.triggerPhrases}
                    onChange={(e) => setNewPattern(p => ({ ...p, triggerPhrases: e.target.value }))}
                    placeholder="e.g., quote, pricing, how much, cost"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Reply Template</label>
                  <Textarea
                    value={newPattern.replyTemplate}
                    onChange={(e) => setNewPattern(p => ({ ...p, replyTemplate: e.target.value }))}
                    placeholder="Hi [Name],&#10;&#10;Thanks for reaching out about..."
                    rows={6}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Tone</label>
                  <Select
                    value={newPattern.tone}
                    onValueChange={(v) => setNewPattern(p => ({ ...p, tone: v as any }))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="formal">Formal</SelectItem>
                      <SelectItem value="friendly">Friendly</SelectItem>
                      <SelectItem value="brief">Brief</SelectItem>
                      <SelectItem value="detailed">Detailed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  className="w-full"
                  onClick={handleCreatePattern}
                  disabled={createPattern.isPending || !newPattern.category || !newPattern.replyTemplate}
                >
                  {createPattern.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Create Pattern
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Mailbox selector */}
      {mailboxes && mailboxes.length > 1 && (
        <div className="flex gap-2">
          {mailboxes.map((mb) => (
            <Button
              key={mb.id}
              variant={activeMailboxId === mb.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedMailbox(String(mb.id))}
            >
              {mb.displayName}
            </Button>
          ))}
        </div>
      )}

      {/* How it works */}
      <Card className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20 border-purple-200/50">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-purple-600 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">How AI Reply Patterns Work</p>
            <p className="text-xs text-muted-foreground mt-1">
              When you click "Generate AI Reply" on an email, the AI uses these patterns to match the email type
              and generate a reply in your company's tone. The more patterns you have, the better the AI gets at
              drafting replies that sound like you. Click "Learn from Sent Emails" to automatically extract patterns
              from your email history.
            </p>
          </div>
        </div>
      </Card>

      {/* Patterns list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : !patterns?.length ? (
        <div className="text-center py-16">
          <Brain className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground mb-2">No reply patterns yet</p>
          <p className="text-xs text-muted-foreground">
            Click "Learn from Sent Emails" to auto-generate patterns, or add them manually.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {patterns.map((pattern) => {
            const triggers = Array.isArray(pattern.triggerPhrases) ? pattern.triggerPhrases as string[] : [];
            return (
              <Card key={pattern.id} className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="capitalize">
                      <Tag className="w-3 h-3 mr-1" />
                      {pattern.category.replace(/_/g, " ")}
                    </Badge>
                    <Badge variant="outline" className={toneColors[pattern.tone || "formal"]}>
                      {toneLabels[pattern.tone || "formal"]}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Zap className="w-3 h-3" />
                    Used {pattern.usageCount} times
                    {pattern.lastUsedAt && (
                      <span>· Last: {format(new Date(pattern.lastUsedAt), "dd MMM")}</span>
                    )}
                  </div>
                </div>

                {triggers.length > 0 && (
                  <div className="flex gap-1.5 flex-wrap mb-3">
                    {triggers.map((phrase, i) => (
                      <Badge key={i} variant="outline" className="text-[10px]">
                        {phrase}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="bg-muted/50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <MessageSquare className="w-3 h-3 text-muted-foreground" />
                    <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                      Reply Template
                    </span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{pattern.replyTemplate}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
