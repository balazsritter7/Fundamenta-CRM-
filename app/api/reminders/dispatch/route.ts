import { deliverEmail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import { getIdentity } from "../../../../cursor/identity";

export async function POST(request: Request) {
  const identity = await getIdentity(request);
  if (!identity.verified) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: { "cache-control": "private, no-store" } });
  }

  const due = await prisma.reminder.findMany({
    where: {
      completed: false,
      emailNotify: true,
      emailSentAt: null,
      dueAt: { lte: new Date() },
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

export async function GET(request: Request) {
  return POST(request);
}
