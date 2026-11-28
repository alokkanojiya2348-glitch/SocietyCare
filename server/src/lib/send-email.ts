import nodemailer from "nodemailer";
import { env } from "./env.js";

export interface SendEmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
  inReplyTo?: string | null;
  references?: string | null;
}

const isSendGridConfigured = Boolean(
  env.SENDGRID_API_KEY && (env.SENDGRID_FROM_EMAIL || env.GMAIL_USER),
);
const isSmtpConfigured = Boolean(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: env.GMAIL_USER,
        pass: env.GMAIL_APP_PASSWORD,
      },
    })
  : null;

async function sendViaSendGrid(
  payload: SendEmailPayload,
): Promise<{ sent: boolean; messageId?: string }> {
  const fromEmail = env.SENDGRID_FROM_EMAIL || env.GMAIL_USER;
  const headers: Record<string, string> = {};
  if (payload.inReplyTo) headers["In-Reply-To"] = payload.inReplyTo;
  if (payload.references) headers["References"] = payload.references;

  const content: Array<{ type: string; value: string }> = [
    { type: "text/plain", value: payload.text },
  ];
  if (payload.html) {
    content.push({ type: "text/html", value: payload.html });
  }

  const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.SENDGRID_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: payload.to }] }],
      from: {
        email: fromEmail,
        name: `${env.SOCIETY_NAME} — SocietyCare`,
      },
      subject: payload.subject,
      content,
      ...(Object.keys(headers).length > 0 ? { headers } : {}),
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    console.warn(`[Email:SendGrid] Failed (${res.status}): ${errBody}`);
    return { sent: false };
  }

  const messageId = res.headers.get("x-message-id") || undefined;
  console.log(`[Email:SendGrid] Sent to ${payload.to} | Subject="${payload.subject}"`);
  return { sent: true, messageId };
}

export async function sendEmail(
  payload: SendEmailPayload,
): Promise<{ sent: boolean; messageId?: string }> {
  if (payload.to.toLowerCase().endsWith(".local")) {
    return { sent: false };
  }

  if (isSendGridConfigured) {
    try {
      return await sendViaSendGrid(payload);
    } catch (err) {
      console.warn("[Email:SendGrid] Error:", (err as Error).message);
      return { sent: false };
    }
  }

  if (!transporter) {
    console.log(
      `[Email:Mock] To=${payload.to} | Subject="${payload.subject}"\n${payload.text.slice(0, 220)}...`,
    );
    return { sent: false };
  }

  const info = await transporter.sendMail({
    from: `"${env.SOCIETY_NAME} — SocietyCare" <${env.GMAIL_USER}>`,
    to: payload.to,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
    ...(payload.inReplyTo ? { inReplyTo: payload.inReplyTo } : {}),
    ...(payload.references ? { references: payload.references } : {}),
  });

  return { sent: true, messageId: info.messageId };
}
