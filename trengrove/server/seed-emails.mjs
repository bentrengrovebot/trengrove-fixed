/**
 * Seed script for Email Hub demo data.
 * Run: node server/seed-emails.mjs
 * 
 * Creates 3 mailboxes and realistic email threads for Trengrove Transport.
 */
import "dotenv/config";
import mysql from "mysql2/promise";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL not set");
  process.exit(1);
}

const conn = await mysql.createConnection(DATABASE_URL);

// Helper
const now = Date.now();
const hoursAgo = (h) => now - h * 3600_000;
const daysAgo = (d) => now - d * 86400_000;

async function seed() {
  console.log("Seeding email demo data...");

  // ---- 1. Mailboxes ----
  const [existing] = await conn.execute("SELECT COUNT(*) as cnt FROM mailboxes");
  if (existing[0].cnt > 0) {
    console.log("Mailboxes already seeded, skipping...");
    await conn.end();
    return;
  }

  await conn.execute(
    `INSERT INTO mailboxes (email, displayName, accessLevel, isActive) VALUES (?, ?, ?, ?)`,
    ["operations@trengrovetransport.co.nz", "Operations", "all_management", 1]
  );
  await conn.execute(
    `INSERT INTO mailboxes (email, displayName, accessLevel, isActive) VALUES (?, ?, ?, ?)`,
    ["ben@trengrovetransport.co.nz", "Ben (Personal)", "owner_only", 1]
  );
  await conn.execute(
    `INSERT INTO mailboxes (email, displayName, accessLevel, isActive) VALUES (?, ?, ?, ?)`,
    ["accounts@trengrovetransport.co.nz", "Accounts", "owner_only", 1]
  );

  const [mailboxRows] = await conn.execute("SELECT id, email FROM mailboxes ORDER BY id");
  const opsId = mailboxRows[0].id;
  const benId = mailboxRows[1].id;
  const accId = mailboxRows[2].id;

  console.log(`Created mailboxes: ops=${opsId}, ben=${benId}, accounts=${accId}`);

  // ---- 2. Email Threads & Messages ----
  const threads = [
    // Thread 1: Quote request (operations)
    {
      mailboxId: opsId,
      subject: "Quote Request — 2 pallets Auckland to Christchurch",
      category: "quote_request",
      priority: "high",
      status: "unread",
      lastMessageAt: hoursAgo(1),
      participants: JSON.stringify([{ name: "Sarah Mitchell", email: "sarah@mainfreight.co.nz" }]),
      aiSummary: "Mainfreight requesting quote for 2 pallets Auckland to Christchurch, delivery by Friday.",
      aiSuggestedAction: "Prepare quote using standard South Island rates. Check current capacity.",
      messages: [
        {
          direction: "inbound",
          fromName: "Sarah Mitchell",
          fromEmail: "sarah@mainfreight.co.nz",
          toEmails: JSON.stringify(["operations@trengrovetransport.co.nz"]),
          subject: "Quote Request — 2 pallets Auckland to Christchurch",
          bodyText: "Hi team,\n\nCould you please provide a quote for the following:\n\n- 2 standard pallets (1.2m x 1.0m)\n- Pickup: Penrose, Auckland\n- Delivery: Hornby, Christchurch\n- Weight: approx 800kg total\n- Required delivery: this Friday\n\nPlease confirm if you have capacity and your rate.\n\nThanks,\nSarah Mitchell\nMainfreight Auckland",
          bodyHtml: "<p>Hi team,</p><p>Could you please provide a quote for the following:</p><ul><li>2 standard pallets (1.2m x 1.0m)</li><li>Pickup: Penrose, Auckland</li><li>Delivery: Hornby, Christchurch</li><li>Weight: approx 800kg total</li><li>Required delivery: this Friday</li></ul><p>Please confirm if you have capacity and your rate.</p><p>Thanks,<br>Sarah Mitchell<br>Mainfreight Auckland</p>",
          sentAt: hoursAgo(1),
        },
      ],
    },
    // Thread 2: Delivery issue (operations)
    {
      mailboxId: opsId,
      subject: "RE: Delivery Issue — Damaged goods received (PO#4521)",
      category: "delivery_issue",
      priority: "urgent",
      status: "unread",
      lastMessageAt: hoursAgo(2),
      participants: JSON.stringify([{ name: "James Wong", email: "james.wong@countdown.co.nz" }]),
      aiSummary: "Countdown reporting damaged goods on delivery PO#4521. Requesting investigation and replacement.",
      aiSuggestedAction: "Investigate with driver. Log incident in register. Respond within 24 hours.",
      linkedCustomer: "Countdown",
      messages: [
        {
          direction: "inbound",
          fromName: "James Wong",
          fromEmail: "james.wong@countdown.co.nz",
          toEmails: JSON.stringify(["operations@trengrovetransport.co.nz"]),
          subject: "Delivery Issue — Damaged goods received (PO#4521)",
          bodyText: "Hi Trengrove team,\n\nWe received delivery PO#4521 this morning and unfortunately 3 cartons were damaged — looks like they were crushed during transit. The driver mentioned there was a tight load today.\n\nCan you please investigate and let us know:\n1. What happened during transit\n2. Whether replacement stock can be sent\n3. Your process for preventing this in future\n\nPhotos attached.\n\nRegards,\nJames Wong\nCountdown Distribution Centre",
          bodyHtml: "<p>Hi Trengrove team,</p><p>We received delivery PO#4521 this morning and unfortunately 3 cartons were damaged — looks like they were crushed during transit. The driver mentioned there was a tight load today.</p><p>Can you please investigate and let us know:</p><ol><li>What happened during transit</li><li>Whether replacement stock can be sent</li><li>Your process for preventing this in future</li></ol><p>Photos attached.</p><p>Regards,<br>James Wong<br>Countdown Distribution Centre</p>",
          sentAt: hoursAgo(3),
        },
        {
          direction: "outbound",
          fromName: "Trengrove Transport",
          fromEmail: "operations@trengrovetransport.co.nz",
          toEmails: JSON.stringify(["james.wong@countdown.co.nz"]),
          subject: "RE: Delivery Issue — Damaged goods received (PO#4521)",
          bodyText: "Hi James,\n\nThank you for letting us know. We take freight damage very seriously.\n\nI've logged this as an incident and am speaking with the driver now. We'll have a full investigation report back to you within 24 hours.\n\nIn the meantime, can you confirm the product codes of the 3 damaged cartons so we can arrange replacements?\n\nApologies for the inconvenience.\n\nKind regards,\nBen\nTrengrove Transport",
          bodyHtml: "<p>Hi James,</p><p>Thank you for letting us know. We take freight damage very seriously.</p><p>I've logged this as an incident and am speaking with the driver now. We'll have a full investigation report back to you within 24 hours.</p><p>In the meantime, can you confirm the product codes of the 3 damaged cartons so we can arrange replacements?</p><p>Apologies for the inconvenience.</p><p>Kind regards,<br>Ben<br>Trengrove Transport</p>",
          sentAt: hoursAgo(2),
        },
      ],
    },
    // Thread 3: Invoice (accounts)
    {
      mailboxId: accId,
      subject: "Invoice #INV-2024-0387 — February Transport Services",
      category: "invoice",
      priority: "normal",
      status: "unread",
      lastMessageAt: daysAgo(1),
      participants: JSON.stringify([{ name: "Accounts Payable", email: "ap@paknsave.co.nz" }]),
      aiSummary: "Pak'nSave querying February invoice total, requesting breakdown by delivery date.",
      aiSuggestedAction: "Forward to accounts. Prepare delivery date breakdown from consignment data.",
      linkedCustomer: "Pak'nSave",
      messages: [
        {
          direction: "inbound",
          fromName: "Accounts Payable",
          fromEmail: "ap@paknsave.co.nz",
          toEmails: JSON.stringify(["accounts@trengrovetransport.co.nz"]),
          subject: "Invoice #INV-2024-0387 — February Transport Services",
          bodyText: "Hi,\n\nWe've received invoice #INV-2024-0387 for $12,450.00 for February transport services.\n\nCould you please provide a breakdown by delivery date? Our system requires individual line items per delivery for reconciliation.\n\nAlso, we noticed the PO reference is missing on lines 4-7. Can you update and resend?\n\nThanks,\nAccounts Payable\nPak'nSave Distribution",
          bodyHtml: "<p>Hi,</p><p>We've received invoice #INV-2024-0387 for $12,450.00 for February transport services.</p><p>Could you please provide a breakdown by delivery date? Our system requires individual line items per delivery for reconciliation.</p><p>Also, we noticed the PO reference is missing on lines 4-7. Can you update and resend?</p><p>Thanks,<br>Accounts Payable<br>Pak'nSave Distribution</p>",
          sentAt: daysAgo(1),
        },
      ],
    },
    // Thread 4: Supplier (operations)
    {
      mailboxId: opsId,
      subject: "Tyre order confirmation — 6x Bridgestone R294 295/80R22.5",
      category: "supplier",
      priority: "normal",
      status: "read",
      lastMessageAt: daysAgo(2),
      participants: JSON.stringify([{ name: "Mike Taylor", email: "mike@tyreplus.co.nz" }]),
      aiSummary: "TyrePlus confirming tyre order for 6 Bridgestone R294s. Delivery next Tuesday.",
      aiSuggestedAction: "Acknowledge receipt. Update fleet maintenance schedule.",
      messages: [
        {
          direction: "inbound",
          fromName: "Mike Taylor",
          fromEmail: "mike@tyreplus.co.nz",
          toEmails: JSON.stringify(["operations@trengrovetransport.co.nz"]),
          subject: "Tyre order confirmation — 6x Bridgestone R294 295/80R22.5",
          bodyText: "Hi Ben,\n\nConfirming your order:\n\n6x Bridgestone R294 295/80R22.5\nUnit price: $485 + GST\nTotal: $3,346.50 incl GST\n\nDelivery: Tuesday next week, 8am-12pm to your Penrose depot.\n\nCheers,\nMike Taylor\nTyrePlus Commercial",
          bodyHtml: "<p>Hi Ben,</p><p>Confirming your order:</p><p>6x Bridgestone R294 295/80R22.5<br>Unit price: $485 + GST<br>Total: $3,346.50 incl GST</p><p>Delivery: Tuesday next week, 8am-12pm to your Penrose depot.</p><p>Cheers,<br>Mike Taylor<br>TyrePlus Commercial</p>",
          sentAt: daysAgo(2),
        },
      ],
    },
    // Thread 5: Internal (ben)
    {
      mailboxId: benId,
      subject: "Driver roster next week — need cover for Kayne",
      category: "internal",
      priority: "high",
      status: "unread",
      lastMessageAt: hoursAgo(4),
      participants: JSON.stringify([{ name: "Lisa Chen", email: "lisa@trengrovetransport.co.nz" }]),
      aiSummary: "Ops manager flagging Kayne is on leave next week. Need cover for his Auckland CBD run.",
      aiSuggestedAction: "Check availability calendar. Consider reassigning or hiring temp driver.",
      messages: [
        {
          direction: "inbound",
          fromName: "Lisa Chen",
          fromEmail: "lisa@trengrovetransport.co.nz",
          toEmails: JSON.stringify(["ben@trengrovetransport.co.nz"]),
          subject: "Driver roster next week — need cover for Kayne",
          bodyText: "Hi Ben,\n\nJust a heads up — Kayne has approved leave next Monday to Wednesday. His Auckland CBD run needs cover.\n\nOptions:\n1. Move Tama from the South Auckland run (but then who covers SA?)\n2. Get a temp driver from the agency\n3. Split Kayne's run between existing drivers\n\nWhat do you think? Need to confirm by Thursday.\n\nCheers,\nLisa",
          bodyHtml: "<p>Hi Ben,</p><p>Just a heads up — Kayne has approved leave next Monday to Wednesday. His Auckland CBD run needs cover.</p><p>Options:</p><ol><li>Move Tama from the South Auckland run (but then who covers SA?)</li><li>Get a temp driver from the agency</li><li>Split Kayne's run between existing drivers</li></ol><p>What do you think? Need to confirm by Thursday.</p><p>Cheers,<br>Lisa</p>",
          sentAt: hoursAgo(4),
        },
      ],
    },
    // Thread 6: Customer inquiry (operations)
    {
      mailboxId: opsId,
      subject: "Delivery ETA for order #TT-8834",
      category: "customer_inquiry",
      priority: "normal",
      status: "replied",
      lastMessageAt: daysAgo(1),
      participants: JSON.stringify([{ name: "Rachel Adams", email: "rachel@bunnings.co.nz" }]),
      aiSummary: "Bunnings asking for ETA on order #TT-8834 scheduled for today.",
      aiSuggestedAction: "Check driver GPS/schedule and provide ETA.",
      linkedCustomer: "Bunnings",
      messages: [
        {
          direction: "inbound",
          fromName: "Rachel Adams",
          fromEmail: "rachel@bunnings.co.nz",
          toEmails: JSON.stringify(["operations@trengrovetransport.co.nz"]),
          subject: "Delivery ETA for order #TT-8834",
          bodyText: "Hi,\n\nCould you please provide an ETA for order #TT-8834? It was scheduled for delivery today but we haven't seen the truck yet.\n\nOur receiving dock closes at 4pm.\n\nThanks,\nRachel Adams\nBunnings Warehouse Mt Wellington",
          bodyHtml: "<p>Hi,</p><p>Could you please provide an ETA for order #TT-8834? It was scheduled for delivery today but we haven't seen the truck yet.</p><p>Our receiving dock closes at 4pm.</p><p>Thanks,<br>Rachel Adams<br>Bunnings Warehouse Mt Wellington</p>",
          sentAt: daysAgo(1) + 3600_000 * 3,
        },
        {
          direction: "outbound",
          fromName: "Trengrove Transport",
          fromEmail: "operations@trengrovetransport.co.nz",
          toEmails: JSON.stringify(["rachel@bunnings.co.nz"]),
          subject: "RE: Delivery ETA for order #TT-8834",
          bodyText: "Hi Rachel,\n\nApologies for the delay. Our driver is currently at his previous stop and should be with you by approximately 2:30pm.\n\nI've asked him to call your receiving dock 15 minutes before arrival.\n\nLet me know if you need anything else.\n\nKind regards,\nTrengrove Transport",
          bodyHtml: "<p>Hi Rachel,</p><p>Apologies for the delay. Our driver is currently at his previous stop and should be with you by approximately 2:30pm.</p><p>I've asked him to call your receiving dock 15 minutes before arrival.</p><p>Let me know if you need anything else.</p><p>Kind regards,<br>Trengrove Transport</p>",
          sentAt: daysAgo(1) + 3600_000 * 4,
        },
      ],
    },
    // Thread 7: Complaint (operations)
    {
      mailboxId: opsId,
      subject: "Complaint — Driver behaviour at delivery",
      category: "complaint",
      priority: "urgent",
      status: "unread",
      lastMessageAt: hoursAgo(5),
      participants: JSON.stringify([{ name: "David Park", email: "david.park@thewarehouse.co.nz" }]),
      aiSummary: "The Warehouse reporting unprofessional driver behaviour during delivery. Requesting formal response.",
      aiSuggestedAction: "Investigate immediately. Log in performance register. Respond within 24 hours with action plan.",
      linkedCustomer: "The Warehouse",
      messages: [
        {
          direction: "inbound",
          fromName: "David Park",
          fromEmail: "david.park@thewarehouse.co.nz",
          toEmails: JSON.stringify(["operations@trengrovetransport.co.nz"]),
          subject: "Complaint — Driver behaviour at delivery",
          bodyText: "To whom it may concern,\n\nI'm writing to formally complain about the behaviour of one of your drivers during a delivery to our Sylvia Park store yesterday afternoon.\n\nThe driver was rude to our receiving staff, refused to wait for the dock to clear (despite being only 10 minutes), and left 4 pallets on the ground outside rather than placing them in the designated area.\n\nThis is not the standard we expect from our transport partners. Please investigate and provide a formal response within 48 hours.\n\nRegards,\nDavid Park\nDistribution Manager\nThe Warehouse Group",
          bodyHtml: "<p>To whom it may concern,</p><p>I'm writing to formally complain about the behaviour of one of your drivers during a delivery to our Sylvia Park store yesterday afternoon.</p><p>The driver was rude to our receiving staff, refused to wait for the dock to clear (despite being only 10 minutes), and left 4 pallets on the ground outside rather than placing them in the designated area.</p><p>This is not the standard we expect from our transport partners. Please investigate and provide a formal response within 48 hours.</p><p>Regards,<br>David Park<br>Distribution Manager<br>The Warehouse Group</p>",
          sentAt: hoursAgo(5),
        },
      ],
    },
    // Thread 8: Quote request (operations) — already replied
    {
      mailboxId: opsId,
      subject: "RE: Freight quote — weekly Hamilton run",
      category: "quote_request",
      priority: "normal",
      status: "replied",
      lastMessageAt: daysAgo(3),
      participants: JSON.stringify([{ name: "Tom Richards", email: "tom@nzpost.co.nz" }]),
      aiSummary: "NZ Post requesting weekly freight run quote Hamilton to Auckland. 10 pallets per week.",
      aiSuggestedAction: "Quote sent. Follow up if no response in 3 days.",
      linkedCustomer: "NZ Post",
      messages: [
        {
          direction: "inbound",
          fromName: "Tom Richards",
          fromEmail: "tom@nzpost.co.nz",
          toEmails: JSON.stringify(["operations@trengrovetransport.co.nz"]),
          subject: "Freight quote — weekly Hamilton run",
          bodyText: "Hi,\n\nWe're looking for a transport partner for a weekly run:\n\n- Route: Hamilton depot to Auckland CBD\n- Frequency: Every Monday\n- Volume: ~10 standard pallets\n- Weight: 5-6 tonnes\n\nCould you provide a per-trip and monthly rate?\n\nThanks,\nTom Richards\nNZ Post Logistics",
          bodyHtml: "<p>Hi,</p><p>We're looking for a transport partner for a weekly run:</p><ul><li>Route: Hamilton depot to Auckland CBD</li><li>Frequency: Every Monday</li><li>Volume: ~10 standard pallets</li><li>Weight: 5-6 tonnes</li></ul><p>Could you provide a per-trip and monthly rate?</p><p>Thanks,<br>Tom Richards<br>NZ Post Logistics</p>",
          sentAt: daysAgo(4),
        },
        {
          direction: "outbound",
          fromName: "Ben Trengrove",
          fromEmail: "operations@trengrovetransport.co.nz",
          toEmails: JSON.stringify(["tom@nzpost.co.nz"]),
          subject: "RE: Freight quote — weekly Hamilton run",
          bodyText: "Hi Tom,\n\nThanks for reaching out. We'd be happy to quote on this.\n\nBased on the details provided:\n- Per trip rate: $680 + GST\n- Monthly rate (4 trips): $2,550 + GST (saving ~6%)\n\nThis includes pickup from your Hamilton depot and delivery to Auckland CBD. Fuel surcharge applies at current rate (currently 8.5%).\n\nHappy to discuss further or arrange a trial run.\n\nKind regards,\nBen\nTrengrove Transport\n027 555 1234",
          bodyHtml: "<p>Hi Tom,</p><p>Thanks for reaching out. We'd be happy to quote on this.</p><p>Based on the details provided:</p><ul><li>Per trip rate: $680 + GST</li><li>Monthly rate (4 trips): $2,550 + GST (saving ~6%)</li></ul><p>This includes pickup from your Hamilton depot and delivery to Auckland CBD. Fuel surcharge applies at current rate (currently 8.5%).</p><p>Happy to discuss further or arrange a trial run.</p><p>Kind regards,<br>Ben<br>Trengrove Transport<br>027 555 1234</p>",
          sentAt: daysAgo(3),
        },
      ],
    },
  ];

  for (const thread of threads) {
    const { messages, ...threadData } = thread;
    const [result] = await conn.execute(
      `INSERT INTO email_threads (mailboxId, subject, category, priority, status, lastMessageAt, participants, aiSummary, aiSuggestedAction, linkedCustomer)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        threadData.mailboxId,
        threadData.subject,
        threadData.category,
        threadData.priority,
        threadData.status,
        threadData.lastMessageAt,
        threadData.participants,
        threadData.aiSummary || null,
        threadData.aiSuggestedAction || null,
        threadData.linkedCustomer || null,
      ]
    );
    const threadId = result.insertId;

    for (const msg of messages) {
      await conn.execute(
        `INSERT INTO email_messages (threadId, mailboxId, direction, fromName, fromEmail, toEmails, subject, bodyHtml, bodyText, sentAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          threadId,
          threadData.mailboxId,
          msg.direction,
          msg.fromName,
          msg.fromEmail,
          msg.toEmails,
          msg.subject,
          msg.bodyHtml,
          msg.bodyText,
          msg.sentAt,
        ]
      );
    }
    console.log(`  Created thread: "${threadData.subject}" (${messages.length} messages)`);
  }

  console.log(`\nSeeded ${threads.length} email threads across 3 mailboxes.`);
  await conn.end();
}

seed().catch(console.error);
