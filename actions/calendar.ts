"use server";

import { parseDateInput } from "@/lib/format";
import { logActivity } from "@/lib/activity";
import { prisma } from "@/lib/prisma";
import { refreshCrm } from "@/lib/refresh";
import { canAccessOwner, getViewContext } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function saveEvent(formData: FormData) {
  const ctx = await getViewContext();
  const contactId = text(formData, "contactId") || null;
  if (contactId) {
    const contact = await prisma.contact.findUnique({ where: { id: contactId } });
    if (!contact || !canAccessOwner(ctx, contact.ownerId)) throw new Error("Az ügyfél nem elérhető.");
  }
  const date = parseDateInput(text(formData, "date"));
  if (!date) throw new Error("A dátum kötelező.");
  const time = text(formData, "time") || "09:00";
  const startsAt = new Date(`${text(formData, "date")}T${time}:00`);
  const event = await prisma.calendarEvent.create({
    data: {
      title: text(formData, "title") || "Esemény",
      kind: text(formData, "kind") || "talalkozo",
      startsAt: Number.isNaN(startsAt.getTime()) ? date : startsAt,
      location: text(formData, "location"),
      notes: text(formData, "notes"),
      contactId,
      ownerId: ctx.actor.id,
    },
  });
  if (contactId) {
    await logActivity({
      kind: "event_created",
      body: event.title,
      userId: ctx.actor.id,
      contactId,
    });
  }
  refreshCrm();
}
