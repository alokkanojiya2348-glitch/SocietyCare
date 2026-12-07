export interface IssueTopicInput {
  id: string;
  subject: string;
  description?: string | null;
  status: string;
}

export interface TopIssueGroup {
  key: string;
  label: string;
  count: number;
  pendingCount: number;
  ticketIds: string[];
}

interface IssueRule {
  key: string;
  label: string;
  pattern: RegExp;
}

const ISSUE_RULES: IssueRule[] = [
  {
    key: "pipe_leak",
    label: "Pipe & Tap Leaking",
    pattern:
      /\b(pipe|tap|washbasin|sink)\b.*\b(leak|leaking|likking|leek|leakage|drip|dripping|burst|broken|clog|blocked)\b|\b(leak|leaking|likking|leek|leakage|dripping)\b.*\b(pipe|tap|washbasin|sink|bathroom|kitchen|water)\b|\bpipe\s*(leak|likking|leaking|leakage)\b/i,
  },
  {
    key: "lift_issue",
    label: "Lift / Elevator",
    pattern: /\b(lift|elevator)\b/i,
  },
  {
    key: "electrical_power",
    label: "Electrical & Power",
    pattern:
      /\b(spark|sparking|short circuit|mcb|power|blackout|meter box|switch|light|fan|generator|electric|wire|intercom)\b/i,
  },
  {
    key: "water_supply",
    label: "Water Supply / Timing",
    pattern: /\b(water|pani|paani|tank)\b|\bno water\b/i,
  },
  {
    key: "cleaning_waste",
    label: "Cleaning & Garbage",
    pattern:
      /\b(clean|cleaning|swept|sweep|sweeping|garbage|trash|waste|dustbin|corridor|dirty|pest|cockroach|housekeeping)\b/i,
  },
  {
    key: "parking_vehicle",
    label: "Parking & Vehicles",
    pattern: /\b(parking|park|parked|car|bike|vehicle|sticker)\b/i,
  },
  {
    key: "security_gate",
    label: "Security & Gate",
    pattern: /\b(cctv|camera|security|guard|gate|visitor|unauthorized)\b/i,
  },
  {
    key: "door_window_civil",
    label: "Door, Window & Civil",
    pattern:
      /\b(door|window|glass|tile|tiles|wall|ceiling|plaster|carpenter|wood|furniture|lock|handle|hinge|grill|paint|seepage|crack|cracked)\b/i,
  },
  {
    key: "billing_rules",
    label: "Billing & Society Rules",
    pattern:
      /\b(bill|billing|maintenance fee|maintenance charge|noc|rule|rules|payment|upi|receipt|shifting|renovation)\b/i,
  },
];

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "and",
  "or",
  "with",
  "from",
  "my",
  "our",
  "your",
  "this",
  "that",
  "there",
  "please",
  "need",
  "issue",
  "problem",
  "complaint",
  "complaints",
  "not",
  "working",
  "wing",
  "flat",
  "near",
  "since",
  "days",
  "kya",
  "he",
  "hai",
  "ka",
  "ki",
  "ke",
]);

function fallbackIssueTopic(subject: string): { key: string; label: string } {
  const words = subject
    .toLowerCase()
    .replace(/\b[a-d]\s*[-/]?\s*\d{2,4}\b/gi, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  const picked = words.slice(0, 2);
  if (picked.length === 0) {
    return { key: "other", label: "Other Issues" };
  }

  const key = `kw_${picked.join("_")}`;
  const label = picked
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  return { key, label };
}

export function classifyIssueTopic(
  subject: string,
  description?: string | null,
): { key: string; label: string } {
  const combined = `${subject} ${description || ""}`;
  for (const rule of ISSUE_RULES) {
    if (rule.pattern.test(combined)) {
      return { key: rule.key, label: rule.label };
    }
  }
  return fallbackIssueTopic(subject);
}

export function extractTopIssues(tickets: IssueTopicInput[]): TopIssueGroup[] {
  const groups = new Map<string, TopIssueGroup>();

  for (const t of tickets) {
    const topic = classifyIssueTopic(t.subject, t.description);
    const existing = groups.get(topic.key) || {
      key: topic.key,
      label: topic.label,
      count: 0,
      pendingCount: 0,
      ticketIds: [],
    };
    existing.count += 1;
    if (t.status === "open" || t.status === "in_progress") {
      existing.pendingCount += 1;
    }
    existing.ticketIds.push(t.id);
    groups.set(topic.key, existing);
  }

  return Array.from(groups.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (b.pendingCount !== a.pendingCount) return b.pendingCount - a.pendingCount;
    return a.label.localeCompare(b.label);
  });
}
