import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ---- Mock DB functions ----
vi.mock("./db", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    getMailboxes: vi.fn().mockResolvedValue([
      { id: 1, email: "operations@trengrovetransport.co.nz", displayName: "Operations", accessLevel: "all_management", isActive: 1 },
      { id: 2, email: "ben@trengrovetransport.co.nz", displayName: "Ben", accessLevel: "owner_only", isActive: 1 },
    ]),
    createMailbox: vi.fn().mockResolvedValue(3),
    getEmailThreads: vi.fn().mockResolvedValue([
      {
        id: 1,
        mailboxId: 1,
        subject: "Quote Request — 2 pallets Auckland to Christchurch",
        category: "quote_request",
        priority: "high",
        status: "unread",
        lastMessageAt: Date.now(),
        participants: [{ name: "Sarah Mitchell", email: "sarah@mainfreight.co.nz" }],
        aiSummary: "Quote request for 2 pallets",
        messageCount: 1,
        latestMessage: { fromName: "Sarah Mitchell", bodyText: "Could you provide a quote..." },
      },
    ]),
    getEmailThread: vi.fn().mockResolvedValue({
      id: 1,
      mailboxId: 1,
      subject: "Quote Request — 2 pallets Auckland to Christchurch",
      category: "quote_request",
      priority: "high",
      status: "unread",
      lastMessageAt: Date.now(),
      participants: [{ name: "Sarah Mitchell", email: "sarah@mainfreight.co.nz" }],
      messages: [
        {
          id: 1,
          threadId: 1,
          direction: "inbound",
          fromName: "Sarah Mitchell",
          fromEmail: "sarah@mainfreight.co.nz",
          toEmails: '["operations@trengrovetransport.co.nz"]',
          subject: "Quote Request — 2 pallets Auckland to Christchurch",
          bodyText: "Could you provide a quote for 2 pallets Auckland to Christchurch?",
          bodyHtml: "<p>Could you provide a quote...</p>",
          sentAt: Date.now(),
        },
      ],
    }),
    createEmailThread: vi.fn().mockResolvedValue(10),
    updateEmailThread: vi.fn().mockResolvedValue(undefined),
    createEmailMessage: vi.fn().mockResolvedValue(20),
    createEmailDraft: vi.fn().mockResolvedValue(5),
    updateEmailDraft: vi.fn().mockResolvedValue(undefined),
    getReplyPatterns: vi.fn().mockResolvedValue([
      {
        id: 1,
        mailboxId: 1,
        category: "quote_request",
        triggerPhrases: ["quote", "rate", "pricing"],
        replyTemplate: "Thank you for your inquiry. We'd be happy to provide a quote...",
        tone: "formal",
        usageCount: 5,
      },
    ]),
    createReplyPattern: vi.fn().mockResolvedValue(2),
    incrementReplyPatternUsage: vi.fn().mockResolvedValue(undefined),
    getSentMessages: vi.fn().mockResolvedValue([
      { id: 1, bodyText: "Hi, thanks for reaching out. We'd be happy to quote...", subject: "RE: Quote" },
      { id: 2, bodyText: "Apologies for the delay. Our driver is on the way...", subject: "RE: Delivery" },
      { id: 3, bodyText: "Thanks for your order. Delivery confirmed for Tuesday.", subject: "RE: Order Confirmation" },
      { id: 4, bodyText: "Please find attached our updated rate card.", subject: "RE: Rate Card" },
      { id: 5, bodyText: "We've investigated the issue and here are our findings.", subject: "RE: Complaint" },
      { id: 6, bodyText: "Hi, confirming receipt of your invoice.", subject: "RE: Invoice" },
    ]),
    getEmailStats: vi.fn().mockResolvedValue({
      total: 8,
      unread: 4,
      starred: 1,
      byCategory: { quote_request: 2, delivery_issue: 1, invoice: 1, supplier: 1, internal: 1, complaint: 1, customer_inquiry: 1 },
      byPriority: { urgent: 2, high: 2, normal: 3, low: 1 },
    }),
  };
});

// ---- Mock LLM ----
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{
      message: {
        content: JSON.stringify({
          category: "quote_request",
          priority: "high",
          summary: "Quote request for 2 pallets Auckland to Christchurch",
          suggestedAction: "Prepare quote using standard South Island rates",
          linkedDriver: "",
          linkedCustomer: "Mainfreight",
        }),
      },
    }],
  }),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "ben@trengrovetransport.co.nz",
    name: "Ben Trengrove",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createUserContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "user-2",
    email: "lisa@trengrovetransport.co.nz",
    name: "Lisa Chen",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("Email Hub", () => {
  let adminCaller: ReturnType<typeof appRouter.createCaller>;
  let userCaller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(() => {
    vi.clearAllMocks();
    adminCaller = appRouter.createCaller(createAdminContext());
    userCaller = appRouter.createCaller(createUserContext());
  });

  // ---- Mailboxes ----
  describe("mailboxes", () => {
    it("lists mailboxes for authenticated user", async () => {
      const result = await adminCaller.email.getMailboxes();
      expect(result).toHaveLength(2);
      expect(result[0].email).toBe("operations@trengrovetransport.co.nz");
    });

    it("creates a new mailbox (admin only)", async () => {
      const result = await adminCaller.email.createMailbox({
        email: "test@trengrovetransport.co.nz",
        displayName: "Test",
        accessLevel: "all_management",
      });
      expect(result.success).toBe(true);
      expect(result.mailboxId).toBe(3);
    });
  });

  // ---- Threads ----
  describe("threads", () => {
    it("lists email threads for a mailbox", async () => {
      const result = await adminCaller.email.getThreads({
        mailboxId: 1,
        limit: 50,
        offset: 0,
      });
      expect(result).toHaveLength(1);
      expect(result[0].subject).toContain("Quote Request");
    });

    it("gets a single thread with messages", async () => {
      const result = await adminCaller.email.getThread({ threadId: 1 });
      expect(result.subject).toContain("Quote Request");
      expect(result.messages).toHaveLength(1);
      expect(result.messages[0].direction).toBe("inbound");
    });

    it("updates thread status", async () => {
      const result = await adminCaller.email.updateThread({
        threadId: 1,
        status: "read",
      });
      expect(result.success).toBe(true);
    });

    it("updates thread category and priority", async () => {
      const result = await adminCaller.email.updateThread({
        threadId: 1,
        category: "quote_request",
        priority: "urgent",
      });
      expect(result.success).toBe(true);
    });

    it("stars a thread", async () => {
      const result = await adminCaller.email.updateThread({
        threadId: 1,
        isStarred: 1,
      });
      expect(result.success).toBe(true);
    });
  });

  // ---- Stats ----
  describe("stats", () => {
    it("returns email stats for a mailbox", async () => {
      const result = await adminCaller.email.getStats({ mailboxId: 1 });
      expect(result.total).toBe(8);
      expect(result.unread).toBe(4);
      expect(result.byCategory).toBeDefined();
      expect(result.byPriority).toBeDefined();
    });
  });

  // ---- Send / Reply ----
  describe("send and reply", () => {
    it("sends a reply to a thread", async () => {
      const result = await adminCaller.email.sendReply({
        threadId: 1,
        mailboxId: 1,
        bodyHtml: "<p>Thanks for your inquiry...</p>",
        bodyText: "Thanks for your inquiry...",
        toEmails: JSON.stringify(["sarah@mainfreight.co.nz"]),
      });
      expect(result.success).toBe(true);
      expect(result.messageId).toBe(20);
    });

    it("composes a new email", async () => {
      const result = await adminCaller.email.composeNew({
        mailboxId: 1,
        toEmails: JSON.stringify(["client@example.co.nz"]),
        subject: "New delivery schedule",
        bodyHtml: "<p>Hi, here's the updated schedule...</p>",
        bodyText: "Hi, here's the updated schedule...",
      });
      expect(result.success).toBe(true);
      expect(result.threadId).toBe(10);
      expect(result.messageId).toBe(20);
    });
  });

  // ---- AI Triage ----
  describe("AI triage", () => {
    it("triages an email thread", async () => {
      const result = await adminCaller.email.triageEmail({ threadId: 1 });
      expect(result.success).toBe(true);
      expect(result.triage.category).toBe("quote_request");
      expect(result.triage.priority).toBe("high");
      expect(result.triage.summary).toBeDefined();
      expect(result.triage.suggestedAction).toBeDefined();
    });
  });

  // ---- AI Draft Reply ----
  describe("AI draft reply", () => {
    it("generates a draft reply", async () => {
      // Override the LLM mock for draft reply
      const { invokeLLM } = await import("./_core/llm");
      (invokeLLM as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              bodyText: "Hi Sarah, thanks for your inquiry. We'd be happy to quote on this...",
              bodyHtml: "<p>Hi Sarah, thanks for your inquiry...</p>",
              confidence: 85,
              replyType: "quote",
            }),
          },
        }],
      });

      const result = await adminCaller.email.generateDraftReply({
        threadId: 1,
        mailboxId: 1,
      });
      expect(result.success).toBe(true);
      expect(result.draftId).toBe(5);
      expect(result.draft.confidence).toBe(85);
      expect(result.draft.replyType).toBe("quote");
    });
  });

  // ---- Draft Management ----
  describe("draft management", () => {
    it("accepts a draft", async () => {
      const result = await adminCaller.email.reviewDraft({
        draftId: 5,
        action: "accept",
      });
      expect(result.success).toBe(true);
    });

    it("edits a draft", async () => {
      const result = await adminCaller.email.reviewDraft({
        draftId: 5,
        action: "edit",
        editedBody: "Updated reply text...",
      });
      expect(result.success).toBe(true);
    });

    it("rejects a draft", async () => {
      const result = await adminCaller.email.reviewDraft({
        draftId: 5,
        action: "reject",
      });
      expect(result.success).toBe(true);
    });
  });

  // ---- Reply Patterns ----
  describe("reply patterns", () => {
    it("lists reply patterns for a mailbox", async () => {
      const result = await adminCaller.email.getReplyPatterns({ mailboxId: 1 });
      expect(result).toHaveLength(1);
      expect(result[0].category).toBe("quote_request");
    });

    it("creates a new reply pattern (admin only)", async () => {
      const result = await adminCaller.email.createReplyPattern({
        mailboxId: 1,
        category: "delivery_issue",
        triggerPhrases: JSON.stringify(["damaged", "broken", "crushed"]),
        replyTemplate: "We take freight damage very seriously...",
        tone: "formal",
      });
      expect(result.success).toBe(true);
      expect(result.patternId).toBe(2);
    });
  });

  // ---- Smart Reply Learning ----
  describe("smart reply learning", () => {
    it("learns patterns from sent emails", async () => {
      const { invokeLLM } = await import("./_core/llm");
      (invokeLLM as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              patterns: [
                {
                  category: "quote_request",
                  triggerPhrases: ["quote", "rate", "pricing"],
                  replyTemplate: "Thanks for reaching out. We'd be happy to provide a quote...",
                  tone: "formal",
                },
              ],
            }),
          },
        }],
      });

      const result = await adminCaller.email.learnFromSentEmails({ mailboxId: 1 });
      expect(result.success).toBe(true);
      expect(result.patternsCreated).toBe(1);
    });

    it("rejects learning with too few sent emails", async () => {
      const { getSentMessages } = await import("./db");
      (getSentMessages as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
        { id: 1, bodyText: "Hi" },
      ]);

      const result = await adminCaller.email.learnFromSentEmails({ mailboxId: 1 });
      expect(result.success).toBe(false);
      expect(result.error).toContain("at least 5");
    });
  });

  // ---- Access control ----
  describe("access control", () => {
    it("regular users can list mailboxes", async () => {
      const result = await userCaller.email.getMailboxes();
      expect(result).toBeDefined();
    });

    it("regular users can view threads", async () => {
      const result = await userCaller.email.getThreads({
        mailboxId: 1,
        limit: 50,
        offset: 0,
      });
      expect(result).toBeDefined();
    });
  });
});
