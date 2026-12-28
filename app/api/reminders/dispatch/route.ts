import { requireIdentity } from "../../../../cursor/identity";
import { deliverEmail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import { getViewContext, ownerFilter } from "@/lib/session";

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const ctx = await getViewContext();
  const due = await prisma.reminder.findMany({
    where: {
      completed: false,
      emailNotify: true,
      emailSentAt: null,
      dueAt: { lte: new Date() },
      ...ownerFilter(ctx),
    },
    include: { owner: true, contact: true },
  });

  const results = [];
  for (const reminder of due) {
    const delivery = await deliverEmail({
      to: reminder.owner.email,
      subject: `Emlékeztető: ${reminder.title}`,
      text: `${reminder.title}\n${reminder.notes}\nÜgyfél: ${reminder.contact?.name ?? "—"}\nHatáridő: ${reminder.dueAt.toISOString()}`,
    });
    if (delivery.status !== "hiba") {
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { emailSentAt: new Date() },
      });
    }
    results.push({ id: reminder.id, status: delivery.status });
  }

  return Response.json({ dispatched: results.length, results }, { headers: { "cache-control": "private, no-store" } });
}
