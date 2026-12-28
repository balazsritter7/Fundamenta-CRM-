"use server";

import { redirect } from "next/navigation";
import { calculate, type CalculatorInput } from "@/lib/calculator";
import { logActivity } from "@/lib/activity";
import { OFFER_STATUSES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { refreshCrm } from "@/lib/refresh";
import { canAccessOwner, getViewContext } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function saveOffer(formData: FormData) {
  const ctx = await getViewContext();
  const contactId = text(formData, "contactId");
  const contact = await prisma.contact.findUnique({ where: { id: contactId } });
  if (!contact || !canAccessOwner(ctx, contact.ownerId)) throw new Error("Az ügyfél nem elérhető.");

  const snapshotRaw = text(formData, "snapshot");
  const input = JSON.parse(snapshotRaw) as CalculatorInput;
  const result = calculate(input);
  const title =
    text(formData, "title") ||
    `${result.savings.product === "otthontervezo" ? "Otthontervező" : "Jövőépítő"} ${result.savings.termMonths} hó – ${contact.name}`;

  const offer = await prisma.offer.create({
    data: {
      title,
      status: "tervezet",
      product: result.savings.product,
      contactId,
      ownerId: contact.ownerId,
      monthlyDeposit: result.savings.monthlyDeposit,
      termMonths: result.savings.termMonths,
      contractCount: result.savings.contractCount,
      contractAmount: result.savings.totalContractAmount,
      expectedSavings: result.savings.expectedSavings,
      loanAmount: result.loan.loanAmount,
      monthlyPayment: result.loan.monthlyPayment,
      snapshot: JSON.stringify(result),
      notes: text(formData, "notes"),
    },
  });
  await prisma.contact.update({
    where: { id: contactId },
    data: { status: contact.status === "uj" || contact.status === "egyeztetes" ? "ajanlat" : contact.status },
  });
  await logActivity({
    kind: "offer_created",
    body: `Ajánlat mentve: ${offer.title}.`,
    userId: ctx.actor.id,
    contactId,
    offerId: offer.id,
  });
  refreshCrm();
  redirect(`/ajanlatok/${offer.id}`);
}

export async function updateOfferStatus(formData: FormData) {
  const ctx = await getViewContext();
  const id = text(formData, "id");
  const status = text(formData, "status");
  if (!OFFER_STATUSES.some((item) => item.id === status)) return;
  const offer = await prisma.offer.findUnique({ where: { id } });
  if (!offer || !canAccessOwner(ctx, offer.ownerId)) return;
  await prisma.offer.update({
    where: { id },
    data: { status, sentAt: status === "elkuldve" ? new Date() : offer.sentAt },
  });
  await logActivity({
    kind: "offer_status",
    body: `Ajánlat státusza: ${status}.`,
    userId: ctx.actor.id,
    contactId: offer.contactId,
    offerId: offer.id,
  });
  refreshCrm();
}
