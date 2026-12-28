import "server-only";

import nodemailer from "nodemailer";

export type DeliveryResult = {
  status: "elkuldve" | "szimulalt" | "hiba";
  error?: string;
};

function fromAddress() {
  return (
    process.env.RESEND_FROM?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    "Fundamenta CRM <crm@localhost>"
  );
}

export async function deliverEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<DeliveryResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress(),
          to: [input.to],
          subject: input.subject,
          text: input.text,
        }),
      });
      if (!response.ok) {
        const detail = await response.text();
        return { status: "hiba", error: `Resend ${response.status}: ${detail.slice(0, 240)}` };
      }
      return { status: "elkuldve" };
    } catch (error) {
      return { status: "hiba", error: error instanceof Error ? error.message : "Resend hiba" };
    }
  }

  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (host && user && pass) {
    try {
      const port = Number(process.env.SMTP_PORT || "587");
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      await transporter.sendMail({
        from: fromAddress(),
        to: input.to,
        subject: input.subject,
        text: input.text,
      });
      return { status: "elkuldve" };
    } catch (error) {
      return { status: "hiba", error: error instanceof Error ? error.message : "SMTP hiba" };
    }
  }

  return { status: "szimulalt" };
}

export function mailConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() ||
      (process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()),
  );
}
