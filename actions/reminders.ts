"use server";

import { addDays, parseDateInput, todayInput } from "@/lib/format";
import { logActivity } from "@/lib/activity";
import { prisma } from "@/lib/prisma";
import { refreshCrm } from "@/lib/refresh";
import { canAccessOwner, getViewContext } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function saveReminder(formData: FormData) {
  const ctx = await getViewContext();
  const contactId = text(formData, "contactId") || null;
  const offerId = text(formData, "offerId") || null;
  const ownerIdRaw = text(formData, "ownerId") || ctx.actor.id;
  const ownerId = ctx.canManageTeam ? ownerIdRaw : ctx.actor.id;
  if (!canAccessOwner(ctx, ownerId) && ownerId !== ctx.actor.id) throw new Error("Nincs jogosultság.");
  if (contactId) {
    const contact = await prisma.contact.findUnique({ where: { id: contactId } });
    if (!contact || !canAccessOwner(ctx, contact.ownerId)) throw new Error("Az ügyfél nem elérhető.");
  }
  const due = parseDateInput(text(formData, "dueDate")) ?? new Date();
  const reminder = await prisma.reminder.create({
    data: {
      title: text(formData, "title") || "Emlékeztető",
      notes: text(formData, "notes"),
      dueAt: due,
      priority: text(formData, "priority") || "normal",
      emailNotify: text(formData, "emailNotify") === "1",
      contactId,
      offerId,
      ownerId,
    },
  });
  if (contactId) {
    await logActivity({
      kind: "reminder_created",
      body: reminder.title,
      userId: ctx.actor.id,
      contactId,
      offerId,
    });
  }
  refreshCrm();
}

export async function completeReminder(formData: FormData) {
  const ctx = await getViewContext();
  const id = text(formData, "id");
  const reminder = await prisma.reminder.findUnique({ where: { id } });
  if (!reminder || !canAccessOwner(ctx, reminder.ownerId)) return;
  await prisma.reminder.update({
    where: { id },
    data: { completed: true, completedAt: new Date() },
  });
  if (reminder.contactId) {
    await logActivity({
      kind: "reminder_completed",
      body: reminder.title,
      userId: ctx.actor.id,
      contactId: reminder.contactId,
    });
  }
  refreshCrm();
}

export async function snoozeReminder(formData: FormData) {
  const ctx = await getViewContext();
  const id = text(formData, "id");
  const days = Number(text(formData, "days") || "1");
  const reminder = await prisma.reminder.findUnique({ where: { id } });
  if (!reminder || !canAccessOwner(ctx, reminder.ownerId)) return;
  const next = addDays(todayInput(reminder.dueAt), days);
  await prisma.reminder.update({
    where: { id },
    data: { dueAt: new Date(`${next}T12:00:00.000Z`), completed: false, completedAt: null },
  });
  refreshCrm();
}
