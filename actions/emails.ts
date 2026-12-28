"use server";

import { addDays, todayInput } from "@/lib/format";
import { logActivity } from "@/lib/activity";
import { deliverEmail } from "@/lib/mail";
import { personalizeLetter } from "@/lib/personalize-email";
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

export async function sendGroupEmails(formData: FormData) {
  const ctx = await getViewContext();
  const subject = text(formData, "subject");
  const body = text(formData, "body");
  const previewName = text(formData, "previewName");
  const followUp = text(formData, "followUp") === "1";
  if (!subject || !body) throw new Error("A tárgy és a szöveg kötelező.");

  let selected: Array<{ id: string; kind: string }> = [];
  try {
    selected = JSON.parse(text(formData, "recipients") || "[]") as Array<{ id: string; kind: string }>;
  } catch {
    throw new Error("A címzettek listája érvénytelen.");
  }
  if (!Array.isArray(selected) || selected.length === 0) throw new Error("Jelölj ki legalább egy címzettet.");
  if (selected.length > 50) throw new Error("Egyszerre legfeljebb 50 címzettnek küldhető levél.");

  const results = [];
  for (const item of selected) {
    if (item.kind === "mentoralt") {
      const mentee = ctx.mentees.find((user) => user.id === item.id);
      if (!mentee?.email) continue;
      const personalizedSubject = personalizeLetter(subject, previewName, mentee.name);
      const personalizedBody = personalizeLetter(body, previewName, mentee.name);
      const delivery = await deliverEmail({ to: mentee.email, subject: personalizedSubject, text: personalizedBody });
      const message = await prisma.emailMessage.create({
        data: {
          toEmail: mentee.email,
          toName: mentee.name,
          subject: personalizedSubject,
          body: personalizedBody,
          status: delivery.status,
          ownerId: ctx.actor.id,
          error: delivery.error ?? "",
        },
      });
      results.push({ id: message.id, status: delivery.status });
      continue;
    }

    const contact = await prisma.contact.findUnique({ where: { id: item.id } });
    if (!contact || !canAccessOwner(ctx, contact.ownerId) || !contact.email) continue;
    const personalizedSubject = personalizeLetter(subject, previewName, contact.name);
    const personalizedBody = personalizeLetter(body, previewName, contact.name);
    const delivery = await deliverEmail({ to: contact.email, subject: personalizedSubject, text: personalizedBody });
    const message = await prisma.emailMessage.create({
      data: {
        toEmail: contact.email,
        toName: contact.name,
        subject: personalizedSubject,
        body: personalizedBody,
        status: delivery.status,
        contactId: contact.id,
        ownerId: contact.ownerId,
        error: delivery.error ?? "",
      },
    });
    await logActivity({
      kind: "email_sent",
      body: `E-mail ${delivery.status === "szimulalt" ? "szimulálva" : delivery.status === "elkuldve" ? "elküldve" : "hibával"}: ${personalizedSubject}`,
      userId: ctx.actor.id,
      contactId: contact.id,
    });
    if (followUp) {
      const due = addDays(todayInput(), 3);
      await prisma.reminder.create({
        data: {
          title: `Utánkövetés: ${personalizedSubject}`,
          dueAt: new Date(`${due}T12:00:00.000Z`),
          contactId: contact.id,
          ownerId: contact.ownerId,
          emailNotify: true,
          priority: "normal",
        },
      });
    }
    results.push({ id: message.id, status: delivery.status });
  }

  if (results.length === 0) throw new Error("Egyik kijelölt címzettnek sincs e-mail címe.");
  refreshCrm();
  return { count: results.length, status: results.every((item) => item.status === "szimulalt") ? "szimulalt" : "elkuldve" };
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
