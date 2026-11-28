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

export async function sendEmail(payload: SendEmailPayload): Promise<{ sent: boolean; messageId?: string }> {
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
