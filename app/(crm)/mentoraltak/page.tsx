import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader, Panel, Pill } from "@/components/chrome";
import { OFFER_STATUSES, labelOf } from "@/lib/constants";
import { formatHuf } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getViewContext } from "@/lib/session";

export const metadata = { title: "Mentoráltak" };

export default async function TeamPage() {
  const ctx = await getViewContext();
  if (ctx.viewRole !== "mentor") redirect("/");

  const cards = await Promise.all(
    ctx.mentees.map(async (mentee) => {
      const [clients, offers, reminders, emails] = await Promise.all([
        prisma.contact.count({ where: { ownerId: mentee.id } }),
        prisma.offer.findMany({ where: { ownerId: mentee.id } }),
        prisma.reminder.findMany({ where: { ownerId: mentee.id, completed: false } }),
        prisma.emailMessage.findMany({ where: { ownerId: mentee.id }, orderBy: { createdAt: "desc" }, take: 3 }),
      ]);
      const now = new Date();
      return {
        mentee,
        clients,
        sent: offers.filter((item) => item.status === "elkuldve" || item.status === "megtekintve").length,
        accepted: offers.filter((item) => item.status === "elfogadva").length,
        pipeline: offers.reduce((sum, item) => sum + item.contractAmount, 0),
        overdue: reminders.filter((item) => item.dueAt < now).length,
        upcoming: reminders.filter((item) => item.dueAt >= now).length,
        emails,
        statuses: offers.reduce<Record<string, number>>((acc, item) => {
          acc[item.status] = (acc[item.status] ?? 0) + 1;
          return acc;
        }, {}),
      };
    }),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mentoráltak / Csapat"
        description="Minden mentorált pipeline-ja, ügyfélszáma, ajánlatai, emlékeztetői és friss e-mailjei."
      />
      <div className="grid gap-4 xl:grid-cols-3">
        {cards.map((card) => (
          <Panel key={card.mentee.id} title={card.mentee.name} description={card.mentee.title}>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <Item label="Ügyfelek" value={String(card.clients)} />
              <Item label="Pipeline" value={formatHuf(card.pipeline)} />
              <Item label="Kiküldött ajánlat" value={String(card.sent)} />
              <Item label="Elfogadott" value={String(card.accepted)} />
              <Item label="Lejárt teendő" value={String(card.overdue)} />
              <Item label="Közelgő" value={String(card.upcoming)} />
            </dl>
            <div className="mt-3 flex flex-wrap gap-1">
              {Object.entries(card.statuses).map(([status, count]) => (
                <Pill key={status} className="bg-muted text-foreground">
                  {labelOf(OFFER_STATUSES, status)}: {count}
                </Pill>
              ))}
            </div>
            <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
              {card.emails.map((email) => (
                <li key={email.id}>{email.subject}</li>
              ))}
            </ul>
            <Link href={`/ugyfelek?hatokor=${card.mentee.id}`} className="mt-4 inline-block text-sm underline-offset-4 hover:underline">
              Ügyfelek megnyitása
            </Link>
          </Panel>
        ))}
      </div>
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/60 px-3 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
