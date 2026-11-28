import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { env } from "./env.js";
import { prisma } from "./prisma.js";
import { enqueueComplaintProcessing } from "./queue.js";

export function isImapConfigured(): boolean {
  return Boolean(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);
}

export async function syncGmailInbox(): Promise<{ processed: number }> {
  if (!isImapConfigured()) {
    return { processed: 0 };
  }

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: {
      user: env.GMAIL_USER,
      pass: env.GMAIL_APP_PASSWORD,
    },
    logger: false,
  });

  let processed = 0;

  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");

    try {
      const syncState = await prisma.syncState.upsert({
        where: { id: "gmail_inbox" },
        create: { id: "gmail_inbox", lastUid: 0 },
        update: {},
      });

      const uidRange = syncState.lastUid > 0 ? `${syncState.lastUid + 1}:*` : "1:*";
      const searchUids = await client.search({ seen: false, uid: uidRange }, { uid: true });

      let maxUid = syncState.lastUid;

      for (const uid of searchUids || []) {
        if (uid <= syncState.lastUid) continue;
        if (uid > maxUid) maxUid = uid;

        const msg = await client.fetchOne(String(uid), { source: true }, { uid: true });
        if (!msg || !("source" in msg) || !msg.source) continue;

        const parsed = await simpleParser(msg.source);
        const fromAddress = parsed.from?.value?.[0]?.address?.toLowerCase();
        const fromName = parsed.from?.value?.[0]?.name || fromAddress || "Resident";
        const messageId = parsed.messageId || `uid-${uid}-${Date.now()}`;
        const subject = parsed.subject || "(No Subject)";
        const body = (parsed.text || parsed.html || "").trim();

        // Ignore emails sent by our own account or empty messages
        if (!fromAddress || fromAddress === env.GMAIL_USER.toLowerCase() || !body) {
          continue;
        }

        // Check if this is a reply to an existing complaint ([#12])
        const ticketNumMatch = subject.match(/\[#(\d+)\]/);
        if (ticketNumMatch) {
          const ticketNumber = Number(ticketNumMatch[1]);
          const existingTicket = await prisma.ticket.findUnique({
            where: { ticketNumber },
          });

          if (existingTicket) {
            const dup = await prisma.reply.findUnique({ where: { emailMessageId: messageId } });
            if (!dup) {
              await prisma.reply.create({
                data: {
                  ticketId: existingTicket.id,
                  authorType: "resident",
                  authorName: fromName,
                  body: body.slice(0, 5000),
                  emailMessageId: messageId,
                },
              });
              if (existingTicket.status === "resolved") {
                await prisma.ticket.update({
                  where: { id: existingTicket.id },
                  data: { status: "open", resolvedAt: null },
                });
              }
              processed++;
            }
            continue;
          }
        }

        const existingByMsgId = await prisma.ticket.findUnique({
          where: { emailMessageId: messageId },
        });
        if (existingByMsgId) continue;

        const ticket = await prisma.ticket.create({
          data: {
            subject: subject.slice(0, 200),
            description: body.slice(0, 5000),
            residentName: fromName.slice(0, 100),
            residentEmail: fromAddress,
            source: "email",
            emailMessageId: messageId,
            emailThreadId: parsed.references
              ? Array.isArray(parsed.references)
                ? parsed.references.join(" ")
                : parsed.references
              : messageId,
          },
        });

        await enqueueComplaintProcessing(ticket.id);
        processed++;
      }

      if (maxUid > syncState.lastUid) {
        await prisma.syncState.update({
          where: { id: "gmail_inbox" },
          data: { lastUid: maxUid },
        });
      }
    } finally {
      lock.release();
    }
  } catch (err) {
    console.warn("[Gmail Sync] Failed:", (err as Error).message);
  } finally {
    await client.logout().catch(() => {});
  }

  return { processed };
}
