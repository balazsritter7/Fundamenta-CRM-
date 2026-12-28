"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { contactsFromCsv } from "@/lib/csv";
import { CONTACT_STATUSES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { refreshCrm } from "@/lib/refresh";
import { contactSearch } from "@/lib/search";
import { canAccessOwner, getViewContext } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function statusOf(value: string) {
  return CONTACT_STATUSES.some((item) => item.id === value) ? value : "uj";
}

export async function saveContact(formData: FormData) {
  const ctx = await getViewContext();
  const id = text(formData, "id");
  const ownerIdRaw = text(formData, "ownerId") || ctx.actor.id;
  const ownerId = ctx.canManageTeam ? ownerIdRaw : ctx.actor.id;
  if (!canAccessOwner(ctx, ownerId) && ownerId !== ctx.actor.id) {
    throw new Error("Nincs jogosultság ehhez a tanácsadóhoz.");
  }

  const data = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    phone: text(formData, "phone"),
    city: text(formData, "city"),
    source: text(formData, "source"),
    tags: text(formData, "tags"),
    notes: text(formData, "notes"),
    status: statusOf(text(formData, "status")),
    goal: text(formData, "goal"),
    monthlyIncome: Number(text(formData, "monthlyIncome") || "0") || 0,
    ownerId,
  };
  if (!data.name) throw new Error("A név kötelező.");
  const searchText = contactSearch(data);

  if (id) {
    const existing = await prisma.contact.findUnique({ where: { id } });
    if (!existing || !canAccessOwner(ctx, existing.ownerId)) throw new Error("Az ügyfél nem elérhető.");
    await prisma.contact.update({ where: { id }, data: { ...data, searchText } });
    await logActivity({ kind: "update", body: "Ügyféladatok módosítva.", userId: ctx.actor.id, contactId: id });
    refreshCrm();
    redirect(`/ugyfelek/${id}`);
  }

  const created = await prisma.contact.create({ data: { ...data, searchText } });
  await logActivity({ kind: "contact_created", body: "Új ügyfél felvéve.", userId: ctx.actor.id, contactId: created.id });
  refreshCrm();
  redirect(`/ugyfelek/${created.id}`);
}

export async function reassignContact(formData: FormData) {
  const ctx = await getViewContext();
  if (!ctx.canManageTeam) throw new Error("Csak a mentor rendelhet át ügyfelet.");
  const id = text(formData, "id");
  const ownerId = text(formData, "ownerId");
  const contact = await prisma.contact.findUnique({ where: { id } });
  if (!contact) throw new Error("Az ügyfél nem található.");
  if (!canAccessOwner(ctx, ownerId)) throw new Error("A cél tanácsadó nem a csapat tagja.");
  const owner = await prisma.user.findUnique({ where: { id: ownerId } });
  await prisma.contact.update({ where: { id }, data: { ownerId } });
  await prisma.offer.updateMany({ where: { contactId: id }, data: { ownerId } });
  await prisma.reminder.updateMany({ where: { contactId: id }, data: { ownerId } });
  await prisma.emailMessage.updateMany({ where: { contactId: id }, data: { ownerId } });
  await prisma.calendarEvent.updateMany({ where: { contactId: id }, data: { ownerId } });
  await logActivity({
    kind: "contact_reassigned",
    body: `Ügyfél átrendelve: ${owner?.name ?? ownerId}.`,
    userId: ctx.actor.id,
    contactId: id,
  });
  refreshCrm();
}

export async function addNote(formData: FormData) {
  const ctx = await getViewContext();
  const contactId = text(formData, "contactId");
  const body = text(formData, "body");
  const contact = await prisma.contact.findUnique({ where: { id: contactId } });
  if (!contact || !canAccessOwner(ctx, contact.ownerId) || !body) return;
  await logActivity({ kind: "note", body, userId: ctx.actor.id, contactId });
  refreshCrm();
}

export async function importContacts(formData: FormData) {
  const ctx = await getViewContext();
  const csv = text(formData, "csv");
  const parsed = contactsFromCsv(csv);
  if (parsed.error) throw new Error(parsed.error);
  for (const row of parsed.rows) {
    const created = await prisma.contact.create({
      data: {
        ...row,
        status: statusOf(row.status),
        ownerId: ctx.actor.id,
        monthlyIncome: 0,
        searchText: contactSearch(row),
      },
    });
    await logActivity({
      kind: "contact_created",
      body: "Ügyfél CSV importból.",
      userId: ctx.actor.id,
      contactId: created.id,
    });
  }
  revalidatePath("/ugyfelek");
  refreshCrm();
}

export async function deleteContact(formData: FormData) {
  const ctx = await getViewContext();
  const id = text(formData, "id");
  const contact = await prisma.contact.findUnique({ where: { id } });
  if (!contact || !canAccessOwner(ctx, contact.ownerId)) return;
  await prisma.contact.delete({ where: { id } });
  refreshCrm();
  redirect("/ugyfelek");
}
