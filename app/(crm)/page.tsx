import Link from "next/link";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/chrome";
import { ScopeNote } from "@/components/scope-note";
import { CONTACT_STATUSES, EMAIL_STATUSES, IMPACTS, impactTone, labelOf, statusTone } from "@/lib/constants";
import { addDays, dueLabel, formatHuf, formatLongDate, givenName, greeting, isOverdue, todayInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getViewContext, ownerFilter } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Áttekintés" };

export default async function DashboardPage() {
  const ctx = await getViewContext();
  const where = ownerFilter(ctx);
  const now = new Date();
  const today = todayInput(now);
  const horizon = addDays(today, 7);

  const [contacts, offers, reminders, emails, regulations] = await Promise.all([
    prisma.contact.findMany({ where, select: { status: true } }),
    prisma.offer.findMany({ where, select: { status: true, contractAmount: true } }),
    prisma.reminder.findMany({
      where: { ...where, completed: false },
      include: { contact: true, owner: true },
      orderBy: { dueAt: "asc" },
    }),
    prisma.emailMessage.findMany({ where, orderBy: { createdAt: "desc" }, take: 5, include: { contact: true } }),
    prisma.regulation.findMany({ where: { published: true }, orderBy: { effectiveDate: "asc" } }),
  ]);

  const overdue = reminders.filter((item) => isOverdue(item.dueAt));
  const todayItems = reminders.filter((item) => todayInput(item.dueAt) === today);
  const upcoming = reminders.filter((item) => {
    const day = todayInput(item.dueAt);
    return day > today && day <= horizon;
  });
  const sent = offers.filter((item) => item.status === "elkuldve" || item.status === "megtekintve").length;
  const accepted = offers.filter((item) => item.status === "elfogadva").length;
  const pipeline = offers.reduce((sum, item) => sum + item.contractAmount, 0);
  const upcomingRegs = regulations.filter((item) => todayInput(item.effectiveDate) >= today).slice(0, 4);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={formatLongDate(now)}
        title={`${greeting(now)}, ${givenName(ctx.actor.name)}.`}
        description="Lejárt és közelgő emlékeztetők, ajánlatok, és a csapatot érintő hatálybalépések."
      />
      <ScopeNote ctx={ctx} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Ügyfelek" value={String(contacts.length)} detail={`${contacts.filter((item) => item.status !== "lezart").length} nyitott státusz`} />
        <Stat label="Ajánlati állomány" value={formatHuf(pipeline)} detail={`${sent} kiküldött · ${accepted} elfogadott`} />
        <Stat label="Lejárt emlékeztetők" value={String(overdue.length)} detail={overdue.length ? "Ezekkel érdemes kezdeni" : "Nincs lemaradás"} warn={overdue.length > 0} />
        <Stat label="Ma / 7 nap" value={`${todayItems.length} / ${upcoming.length}`} detail="Mai és következő heti teendő" />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Emlékeztetők" description="Lejárt, mai és a következő 7 nap.">
          <ReminderGroup title="Lejárt" items={overdue} empty="Nincs lejárt emlékeztető." />
          <ReminderGroup title="Mai" items={todayItems} empty="Mára nincs nyitott emlékeztető." />
          <ReminderGroup title="Következő 7 nap" items={upcoming} empty="A következő hétre nincs teendő." />
        </Panel>
        <Panel title="Pipeline" description="Ügyfélstátuszok a jelenlegi hatókörben.">
          <ul className="space-y-3">
            {CONTACT_STATUSES.map((status) => {
              const count = contacts.filter((item) => item.status === status.id).length;
              return (
                <li key={status.id} className="flex items-center justify-between text-sm">
                  <Pill className={statusTone(status.id)}>{status.label}</Pill>
                  <span>{count}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Friss e-mailek" action={<Link href="/emailek" className="text-sm underline-offset-4 hover:underline">Összes</Link>}>
          {emails.length === 0 ? (
            <EmptyState title="Még nincs e-mail" body="Az ügyfél- vagy ajánlatoldalról küldhetsz levelet." />
          ) : (
            <ul className="divide-y">
              {emails.map((email) => (
                <li key={email.id} className="py-2">
                  <p className="text-sm font-medium">{email.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    {email.contact?.name ?? email.toName} · {labelOf(EMAIL_STATUSES, email.status)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Közelgő hatálybalépések" action={<Link href="/torvenymodositasok" className="text-sm underline-offset-4 hover:underline">Jogszabályfigyelő</Link>}>
          <ul className="divide-y">
            {upcomingRegs.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 py-2">
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.summary}</p>
                </div>
                <Pill className={impactTone(item.impact)}>{labelOf(IMPACTS, item.impact)}</Pill>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function Stat({ label, value, detail, warn = false }: { label: string; value: string; detail: string; warn?: boolean }) {
  return (
    <article className="rounded-2xl border bg-card px-4 py-4 shadow-sm">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-2 font-display text-3xl tracking-tight", warn && "text-destructive")}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </article>
  );
}

function ReminderGroup({
  title,
  items,
  empty,
}: {
  title: string;
  items: Array<{ id: string; title: string; dueAt: Date; contact: { name: string } | null; owner: { name: string } }>;
  empty: string;
}) {
  return (
    <div className="mb-5 last:mb-0">
      <h3 className="text-sm font-medium">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-2 divide-y rounded-xl border">
          {items.map((item) => (
            <li key={item.id}>
              <Link href="/emlekeztetok" className="flex flex-col gap-1 px-3 py-2.5 hover:bg-muted/60 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  <span className="block text-sm font-medium">{item.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.contact?.name ?? "Nincs ügyfél"} · {item.owner.name}
                  </span>
                </span>
                <span className={cn("text-xs", isOverdue(item.dueAt) ? "font-medium text-destructive" : "text-muted-foreground")}>
                  {dueLabel(item.dueAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
