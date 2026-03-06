/**
 * Email Compose — New email composition page
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Send,
  Loader2,
  Mail,
} from "lucide-react";

export default function EmailCompose() {
  const [, navigate] = useLocation();
  const [toEmail, setToEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [selectedMailbox, setSelectedMailbox] = useState<string>("");

  const { data: mailboxes } = trpc.email.getMailboxes.useQuery();

  const composeMutation = trpc.email.composeNew.useMutation({
    onSuccess: (result) => {
      navigate(`/email/thread/${result.threadId}`);
    },
  });

  const handleSend = () => {
    if (!toEmail.trim() || !subject.trim() || !body.trim() || !selectedMailbox) return;
    composeMutation.mutate({
      mailboxId: Number(selectedMailbox),
      toEmails: JSON.stringify([toEmail.trim()]),
      subject: subject.trim(),
      bodyHtml: `<p>${body.replace(/\n/g, "<br>")}</p>`,
      bodyText: body,
    });
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/email">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-xl font-bold">Compose Email</h1>
          <p className="text-sm text-muted-foreground">Send a new email</p>
        </div>
      </div>

      <Card className="p-6 space-y-4">
        {/* From mailbox */}
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium w-16 shrink-0">From:</label>
          <Select value={selectedMailbox} onValueChange={setSelectedMailbox}>
            <SelectTrigger>
              <SelectValue placeholder="Select mailbox" />
            </SelectTrigger>
            <SelectContent>
              {mailboxes?.map((mb) => (
                <SelectItem key={mb.id} value={String(mb.id)}>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5" />
                    {mb.displayName} ({mb.email})
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* To */}
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium w-16 shrink-0">To:</label>
          <Input
            value={toEmail}
            onChange={(e) => setToEmail(e.target.value)}
            placeholder="recipient@example.com"
            type="email"
          />
        </div>

        {/* Subject */}
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium w-16 shrink-0">Subject:</label>
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Email subject"
          />
        </div>

        {/* Body */}
        <div>
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your message..."
            rows={12}
            className="mt-2"
          />
        </div>

        {/* Actions */}
        <div className="flex justify-between items-center pt-2">
          <Button variant="outline" onClick={() => navigate("/email")}>
            Discard
          </Button>
          <Button
            className="gap-2"
            onClick={handleSend}
            disabled={composeMutation.isPending || !toEmail.trim() || !subject.trim() || !body.trim() || !selectedMailbox}
          >
            {composeMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Send Email
          </Button>
        </div>
      </Card>
    </div>
  );
}
