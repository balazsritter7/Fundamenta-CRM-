import { prisma } from "@/lib/prisma";

export async function logActivity(input: {
  kind: string;
  body: string;
  userId: string;
  contactId?: string | null;
  offerId?: string | null;
  createdAt?: Date;
}) {
  await prisma.activity.create({
    data: {
      kind: input.kind,
      body: input.body,
      userId: input.userId,
      contactId: input.contactId || null,
      offerId: input.offerId || null,
      ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    },
  });
}
