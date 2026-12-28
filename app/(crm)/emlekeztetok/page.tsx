import { completeReminder, saveReminder, snoozeReminder } from "@/actions/reminders";
import { PageHeader, Panel, Pill } from "@/components/chrome";
import { Field } from "@/components/field";
import { NativeSelect } from "@/components/native-select";
import { ScopeNote } from "@/components/scope-note";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PRIORITIES, labelOf, priorityTone } from "@/lib/constants";
import { addDays, dueLabel, isOverdue, todayInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getViewContext, ownerFilter } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Emlékeztetők" };

export default async function RemindersPage() {
  const ctx = await getViewContext();
  const where = ownerFilter(ctx);
  const [reminders, contacts] = await Promise.all([
    prisma.reminder.findMany({
      where,
      include: { contact: true, owner: true, offer: true },
      orderBy: [{ completed: "asc" }, { dueAt: "asc" }],
    }),
    prisma.contact.findMany({ where, orderBy: { name: "asc" }, select: { id: true, name: true, ownerId: true } }),
  ]);
  const today = todayInput();
  const horizon = addDays(today, 7);
  const open = reminders.filter((item) => !item.completed);
  const overdue = open.filter((item) => isOverdue(item.dueAt));
  const todayItems = open.filter((item) => todayInput(item.dueAt) === today);
  const upcoming = open.filter((item) => {
    const day = todayInput(item.dueAt);
    return day > today && day <= horizon;
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Emlékeztetők" description="Lejárt, mai és következő 7 nap. Teljesítés, szundi és e-mail jelző." />
      <ScopeNote ctx={ctx} />
      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Lejárt" value={overdue.length} warn={overdue.length > 0} />
        <Stat label="Mai" value={todayItems.length} />
        <Stat label="Következő 7 nap" value={upcoming.length} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Panel title="Nyitott és lezárt tételek">
          <ul className="divide-y">
            {reminders.map((item) => (
              <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className={cn("font-medium", item.completed && "text-muted-foreground line-through")}>{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.contact?.name ?? "Nincs ügyfél"} · {item.owner.name} · {dueLabel(item.dueAt)}
                    {item.emailNotify ? " · e-mail" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill className={priorityTone(item.priority)}>{labelOf(PRIORITIES, item.priority)}</Pill>
                  {!item.completed ? (
                    <>
                      <form action={completeReminder}>
                        <input type="hidden" name="id" value={item.id} />
                        <Button type="submit" size="sm">Kész</Button>
                      </form>
                      {[1, 3, 7].map((days) => (
                        <form key={days} action={snoozeReminder}>
                          <input type="hidden" name="id" value={item.id} />
                          <input type="hidden" name="days" value={days} />
                          <Button type="submit" size="sm" variant="outline">
                            +{days === 7 ? "1 hét" : `${days} nap`}
                          </Button>
                        </form>
                      ))}
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Új emlékeztető">
          <form action={saveReminder} className="grid gap-3">
            <Field label="Cím"><Input name="title" required /></Field>
            <Field label="Határidő"><Input name="dueDate" type="date" required /></Field>
            <Field label="Ügyfél">
              <NativeSelect name="contactId" defaultValue="">
                <option value="">Nincs kapcsolt ügyfél</option>
                {contacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>{contact.name}</option>
                ))}
              </NativeSelect>
            </Field>
            {ctx.canManageTeam ? (
              <Field label="Felelős">
                <NativeSelect name="ownerId" defaultValue={ctx.actor.id}>
                  <option value={ctx.mentor.id}>{ctx.mentor.name}</option>
                  {ctx.mentees.map((mentee) => (
                    <option key={mentee.id} value={mentee.id}>{mentee.name}</option>
                  ))}
                </NativeSelect>
              </Field>
            ) : null}
            <Field label="Prioritás">
              <NativeSelect name="priority" defaultValue="normal">
                {PRIORITIES.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </NativeSelect>
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="emailNotify" value="1" />
              E-mail emlékeztető
            </label>
            <Button type="submit" className="h-9">Mentés</Button>
          </form>
        </Panel>
      </div>
    </div>
  );
}

function Stat({ label, value, warn = false }: { label: string; value: number; warn?: boolean }) {
  return (
    <article className="rounded-2xl border bg-card px-4 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-2 font-display text-3xl", warn && "text-destructive")}>{value}</p>
    </article>
  );
}
