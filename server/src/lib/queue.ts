import PgBoss from "pg-boss";
import { processComplaintWithAi } from "./auto-resolve-ticket.js";
import { env } from "./env.js";
import { isImapConfigured, syncGmailInbox } from "./gmail-sync.js";

const QUEUES = {
  PROCESS_COMPLAINT: "process-complaint",
  GMAIL_SYNC: "gmail-sync",
} as const;

let boss: PgBoss | null = null;

export async function startQueue(): Promise<void> {
  if (boss) return;

  boss = new PgBoss({
    connectionString: env.DATABASE_URL,
  });

  boss.on("error", (err) => {
    console.error("[PgBoss] Error:", err.message);
  });

  await boss.start();

  // pg-boss v10 requires creating queues before send/work
  await boss.createQueue(QUEUES.PROCESS_COMPLAINT);
  await boss.createQueue(QUEUES.GMAIL_SYNC);

  await boss.work<{ ticketId: string }>(QUEUES.PROCESS_COMPLAINT, async (jobs) => {
    for (const job of jobs) {
      await processComplaintWithAi(job.data.ticketId);
    }
  });

  await boss.work(QUEUES.GMAIL_SYNC, async () => {
    await syncGmailInbox();
  });

  if (isImapConfigured()) {
    await boss.schedule(QUEUES.GMAIL_SYNC, "*/2 * * * *");
    console.log("[PgBoss] Gmail IMAP sync scheduled every 2 minutes.");
  }

  console.log("[PgBoss] Background job queues ready.");
}

export async function stopQueue(): Promise<void> {
  if (boss) {
    await boss.stop();
    boss = null;
  }
}

export async function enqueueComplaintProcessing(ticketId: string): Promise<void> {
  if (!boss) {
    // Fallback if queue isn't running
    await processComplaintWithAi(ticketId);
    return;
  }
  await boss.send(QUEUES.PROCESS_COMPLAINT, { ticketId });
}
