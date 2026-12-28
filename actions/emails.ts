"use server";

import { addDays, todayInput } from "@/lib/format";
import { logActivity } from "@/lib/activity";
import { deliverEmail } from "@/lib/mail";
import { fillTemplate } from "@/lib/templates";
import { placeholderValues } from "@/lib/placeholders";
import { prisma } from "@/lib/prisma";
import { refreshCrm } from "@/lib/refresh";
import { canAccessOwner, getViewContext } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function sendEmail(formData: FormData) {
  const ctx = await getViewContext();
  const contactId = text(formData, "contactId") || null;
  const offerId = text(formData, "offerId") || null;
  const templateId = text(formData, "templateId") || null;
  const followUp = text(formData, "followUp") === "1";

  const contact = contactId ? await prisma.contact.findUnique({ where: { id: contactId }, include: { owner: true } }) : null;
  if (contact && !canAccessOwner(ctx, contact.ownerId)) throw new Error("Az ügyfél nem elérhető.");
  const offer = offerId ? await prisma.offer.findUnique({ where: { id: offerId } }) : null;
  if (offer && !canAccessOwner(ctx, offer.ownerId)) throw new Error("Az ajánlat nem elérhető.");

  const owner = contact?.owner ?? ctx.actor;
  const values = placeholderValues({
    contactName: contact?.name ?? text(formData, "toName"),
    advisorName: owner.name,
    advisorEmail: owner.email,
    advisorPhone: owner.phone,
    monthlyDeposit: offer?.monthlyDeposit,
    contractAmount: offer?.contractAmount,
    termMonths: offer?.termMonths,
    product: offer?.product,
    expectedSavings: offer?.expectedSavings,
    loanAmount: offer?.loanAmount,
    monthlyPayment: offer?.monthlyPayment,
    offerTitle: offer?.title,
  });

  const toEmail = text(formData, "toEmail") || contact?.email || "";
  const subject = fillTemplate(text(formData, "subject"), values);
  const body = fillTemplate(text(formData, "body"), values);
  if (!toEmail || !subject || !body) throw new Error("A címzett, a tárgy és a szöveg kötelező.");

  const delivery = await deliverEmail({ to: toEmail, subject, text: body });
  const message = await prisma.emailMessage.create({
    data: {
      toEmail,
      toName: contact?.name ?? text(formData, "toName"),
      subject,
      body,
      status: delivery.status,
      templateId,
      contactId,
      offerId,
      ownerId: contact?.ownerId ?? ctx.actor.id,
      error: delivery.error ?? "",
    },
  });

  if (contact) {
    await logActivity({
      kind: "email_sent",
      body: `E-mail ${delivery.status === "szimulalt" ? "szimulálva" : delivery.status === "elkuldve" ? "elküldve" : "hibával"}: ${subject}`,
      userId: ctx.actor.id,
      contactId: contact.id,
      offerId,
    });
  }

  if (offer && offer.status === "tervezet") {
    await prisma.offer.update({
      where: { id: offer.id },
      data: { status: "elkuldve", sentAt: new Date() },
    });
  }

  if (followUp && contact) {
    const due = addDays(todayInput(), 3);
    await prisma.reminder.create({
      data: {
        title: `Utánkövetés: ${subject}`,
        dueAt: new Date(`${due}T12:00:00.000Z`),
        contactId: contact.id,
        offerId,
        ownerId: contact.ownerId,
        emailNotify: true,
        priority: "normal",
      },
    });
  }

  refreshCrm();
  return { id: message.id, status: delivery.status };
}

export async function saveTemplate(formData: FormData) {
  const ctx = await getViewContext();
  if (!ctx.canManageTeam) throw new Error("Sablont a mentor szerkeszthet.");
  const id = text(formData, "id");
  const data = {
    name: text(formData, "name"),
    subject: text(formData, "subject"),
    body: text(formData, "body"),
  };
  if (!data.name || !data.subject || !data.body) throw new Error("A sablon minden mezője kötelező.");
  if (id) {
    await prisma.emailTemplate.update({ where: { id }, data });
  } else {
    const slug = data.name
      .toLocaleLowerCase("hu-HU")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `sablon-${Date.now()}`;
    await prisma.emailTemplate.create({ data: { ...data, slug } });
  }
  refreshCrm();
}
