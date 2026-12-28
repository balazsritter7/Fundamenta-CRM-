import { saveEvent } from "@/actions/calendar";
import { PageHeader, Panel, Pill } from "@/components/chrome";
import { Field } from "@/components/field";
import { NativeSelect } from "@/components/native-select";
import { ScopeNote } from "@/components/scope-note";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EVENT_KINDS, labelOf } from "@/lib/constants";
import { formatDate, formatDateTime, todayInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getViewContext, ownerFilter } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Naptár" };

const KIND_TONE: Record<string, string> = {
  talalkozo: "bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100",
  konzultacio: "bg-sky-100 text-sky-950 dark:bg-sky-950 dark:text-sky-100",
  emlekezteto: "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100",
  jogszabaly: "bg-violet-100 text-violet-950 dark:bg-violet-950 dark:text-violet-100",
};

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ nezet?: string; honap?: string }>;
}) {
  const ctx = await getViewContext();
  const params = await searchParams;
  const view = params.nezet === "lista" ? "lista" : "honap";
  const today = todayInput();
  const month = params.honap && /^\d{4}-\d{2}$/.test(params.honap) ? params.honap : today.slice(0, 7);
  const where = ownerFilter(ctx);

  const [events, reminders, regulations, contacts] = await Promise.all([
    prisma.calendarEvent.findMany({ where, include: { contact: true, owner: true } }),
    prisma.reminder.findMany({ where: { ...where, completed: false }, include: { contact: true, owner: true } }),
    prisma.regulation.findMany({ where: { published: true } }),
    prisma.contact.findMany({ where, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const items = [
    ...events.map((event) => ({
      id: event.id,
      title: event.title,
      kind: event.kind,
      day: todayInput(event.startsAt),
      when: formatDateTime(event.startsAt),
      meta: event.contact?.name ?? event.owner.name,
    })),
    ...reminders.map((reminder) => ({
      id: reminder.id,
      title: reminder.title,
      kind: "emlekezteto",
      day: todayInput(reminder.dueAt),
      when: formatDate(reminder.dueAt),
      meta: reminder.contact?.name ?? reminder.owner.name,
    })),
    ...regulations.map((regulation) => ({
      id: regulation.id,
      title: regulation.title,
      kind: "jogszabaly",
      day: todayInput(regulation.effectiveDate),
      when: formatDate(regulation.effectiveDate),
      meta: "Hatálybalépés",
    })),
  ].sort((a, b) => a.day.localeCompare(b.day));

  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;
  const previousMonth = shiftMonth(month, -1);
  const nextMonth = shiftMonth(month, 1);
  const monthTitle = new Intl.DateTimeFormat("hu-HU", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, monthIndex, 1)),
  );
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const startWeekday = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells = Array.from({ length: startWeekday + daysInMonth }, (_, index) => {
    if (index < startWeekday) return null;
    const day = index - startWeekday + 1;
    const iso = `${month}-${String(day).padStart(2, "0")}`;
    return { day, iso, items: items.filter((item) => item.day === iso) };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Naptár"
        description="Találkozók, emlékeztetők és a jogszabályok hatálybalépési dátumai egy helyen."
        action={
          <>
            <a href={`/naptar?nezet=honap&honap=${month}`} className="inline-flex h-9 items-center rounded-lg border px-3 text-sm">Havi</a>
            <a href="/naptar?nezet=lista" className="inline-flex h-9 items-center rounded-lg border px-3 text-sm">Lista</a>
          </>
        }
      />
      <ScopeNote ctx={ctx} />

      {view === "lista" ? (
        <Panel title="Lista nézet">
          <ul className="divide-y">
            {items.map((item) => (
              <li key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.when} · {item.meta}</p>
                </div>
                <Pill className={KIND_TONE[item.kind]}>{labelOf(EVENT_KINDS, item.kind)}</Pill>
              </li>
            ))}
          </ul>
        </Panel>
      ) : (
        <Panel title={monthTitle}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <a href={`/naptar?nezet=honap&honap=${previousMonth}`} className="inline-flex h-9 items-center rounded-lg border px-3 text-sm">
              Előző hónap
            </a>
            <a href={`/naptar?nezet=honap&honap=${nextMonth}`} className="inline-flex h-9 items-center rounded-lg border px-3 text-sm">
              Következő hónap
            </a>
          </div>
          <div className="mb-3 grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
            {["H", "K", "Sze", "Cs", "P", "Szo", "V"].map((label) => (
              <div key={label}>{label}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, index) => (
              <div key={index} className={cn("min-h-24 rounded-lg border p-1", cell?.iso === today && "border-primary")}>
                {cell ? (
                  <>
                    <p className="text-xs font-medium">{cell.day}</p>
                    <ul className="mt-1 space-y-1">
                      {cell.items.slice(0, 3).map((item) => (
                        <li key={`${item.kind}-${item.id}`} className={cn("truncate rounded px-1 text-[10px]", KIND_TONE[item.kind])}>
                          {item.title}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Új naptáresemény">
        <form action={saveEvent} className="grid gap-3 md:grid-cols-2">
          <Field label="Cím"><Input name="title" required /></Field>
          <Field label="Típus">
            <NativeSelect name="kind" defaultValue="talalkozo">
              <option value="talalkozo">Találkozó</option>
              <option value="konzultacio">Konzultáció</option>
            </NativeSelect>
          </Field>
          <Field label="Dátum"><Input name="date" type="date" required /></Field>
          <Field label="Időpont"><Input name="time" type="time" defaultValue="09:00" /></Field>
          <Field label="Helyszín"><Input name="location" /></Field>
          <Field label="Ügyfél">
            <NativeSelect name="contactId" defaultValue="">
              <option value="">Nincs kapcsolt ügyfél</option>
              {contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>{contact.name}</option>
              ))}
            </NativeSelect>
          </Field>
          <Button type="submit" className="h-9">Mentés</Button>
        </form>
      </Panel>
    </div>
  );
}

function shiftMonth(month: string, delta: number) {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1 + delta;
  const date = new Date(Date.UTC(year, monthIndex, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
