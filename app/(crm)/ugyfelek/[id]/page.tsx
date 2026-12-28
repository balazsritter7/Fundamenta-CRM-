import Link from "next/link";
import { notFound } from "next/navigation";
import { addNote, deleteContact, reassignContact, saveContact } from "@/actions/contacts";
import { saveReminder } from "@/actions/reminders";
import { EmailComposer } from "@/components/email-composer";
import { PageHeader, Panel, Pill } from "@/components/chrome";
import { Field } from "@/components/field";
import { NativeSelect } from "@/components/native-select";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ACTIVITY_LABELS, CONTACT_STATUSES, EMAIL_STATUSES, OFFER_STATUSES, labelOf, statusTone } from "@/lib/constants";
import { formatDateTime, formatHuf } from "@/lib/format";
import { placeholderValues } from "@/lib/placeholders";
import { prisma } from "@/lib/prisma";
import { canAccessOwner, getViewContext } from "@/lib/session";

export const metadata = { title: "Ügyfél" };

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getViewContext();
  const { id } = await params;
  const contact = await prisma.contact.findUnique({
    where: { id },
    include: {
      owner: true,
      offers: { orderBy: { createdAt: "desc" } },
      emails: { orderBy: { createdAt: "desc" }, take: 8 },
      reminders: { orderBy: { dueAt: "asc" } },
      activities: { orderBy: { createdAt: "desc" }, include: { user: true } },
    },
  });
  if (!contact || !canAccessOwner(ctx, contact.ownerId)) notFound();
  const templates = await prisma.emailTemplate.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={contact.owner.name}
        title={contact.name}
        description={contact.goal || "Lakáscél még nincs megadva."}
        action={
          <>
            <Link href={`/kalkulator?ugyfel=${contact.id}`} className="inline-flex h-9 items-center rounded-lg bg-primary px-3 text-sm text-primary-foreground">
              Kalkuláció
            </Link>
            <ConfirmButton action={deleteContact} fields={{ id: contact.id }} label="Törlés" confirm="Biztosan törlöd az ügyfelet?" />
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="space-y-6">
          <Panel title="Adatok">
            <form action={saveContact} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="id" value={contact.id} />
              <Field label="Név"><Input name="name" defaultValue={contact.name} required /></Field>
              <Field label="E-mail"><Input name="email" defaultValue={contact.email} /></Field>
              <Field label="Telefon"><Input name="phone" defaultValue={contact.phone} /></Field>
              <Field label="Város"><Input name="city" defaultValue={contact.city} /></Field>
              <Field label="Lakáscél"><Input name="goal" defaultValue={contact.goal} /></Field>
              <Field label="Havi nettó jövedelem"><Input name="monthlyIncome" type="number" defaultValue={contact.monthlyIncome} /></Field>
              <Field label="Forrás"><Input name="source" defaultValue={contact.source} /></Field>
              <Field label="Címkék"><Input name="tags" defaultValue={contact.tags} /></Field>
              <Field label="Státusz">
                <NativeSelect name="status" defaultValue={contact.status}>
                  {CONTACT_STATUSES.map((item) => (
                    <option key={item.id} value={item.id}>{item.label}</option>
                  ))}
                </NativeSelect>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Jegyzet"><Textarea name="notes" defaultValue={contact.notes} /></Field>
              </div>
              <input type="hidden" name="ownerId" value={contact.ownerId} />
              <Button type="submit" className="h-9">Mentés</Button>
            </form>
          </Panel>

          {ctx.canManageTeam ? (
            <Panel title="Átrendelés" description="A mentor átadhatja az ügyfelet egy mentoráltnak, az ajánlatokkal és teendőkkel együtt.">
              <form action={reassignContact} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={contact.id} />
                <NativeSelect name="ownerId" defaultValue={contact.ownerId} className="max-w-xs">
                  <option value={ctx.mentor.id}>{ctx.mentor.name}</option>
                  {ctx.mentees.map((mentee) => (
                    <option key={mentee.id} value={mentee.id}>{mentee.name}</option>
                  ))}
                </NativeSelect>
                <Button type="submit" variant="outline" className="h-9">Átrendelés</Button>
              </form>
            </Panel>
          ) : null}

          <Panel title="Ajánlatok">
            {contact.offers.length === 0 ? (
              <p className="text-sm text-muted-foreground">Még nincs ajánlat.</p>
            ) : (
              <ul className="divide-y">
                {contact.offers.map((offer) => (
                  <li key={offer.id} className="flex items-center justify-between py-2">
                    <Link href={`/ajanlatok/${offer.id}`} className="font-medium hover:underline">{offer.title}</Link>
                    <span className="flex items-center gap-2 text-sm">
                      {formatHuf(offer.contractAmount)}
                      <Pill className={statusTone(offer.status)}>{labelOf(OFFER_STATUSES, offer.status)}</Pill>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Idővonal">
            <form action={addNote} className="mb-4 flex gap-2">
              <input type="hidden" name="contactId" value={contact.id} />
              <Input name="body" placeholder="Jegyzet vagy megjegyzés a mentoráltnak" />
              <Button type="submit" className="h-9">Hozzáadás</Button>
            </form>
            <ul className="space-y-3">
              {contact.activities.map((item) => (
                <li key={item.id} className="rounded-xl bg-muted/50 px-3 py-2">
                  <p className="text-xs text-muted-foreground">
                    {ACTIVITY_LABELS[item.kind] ?? item.kind} · {item.user?.name ?? "Rendszer"} · {formatDateTime(item.createdAt)}
                  </p>
                  <p className="text-sm">{item.body}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="E-mail küldése">
            <EmailComposer
              templates={templates}
              contacts={[{ id: contact.id, name: contact.name, email: contact.email }]}
              defaults={{
                contactId: contact.id,
                toEmail: contact.email,
                toName: contact.name,
                values: placeholderValues({
                  contactName: contact.name,
                  advisorName: contact.owner.name,
                  advisorEmail: contact.owner.email,
                  advisorPhone: contact.owner.phone,
                }),
              }}
            />
          </Panel>
          <Panel title="Emlékeztető">
            <form action={saveReminder} className="grid gap-3">
              <input type="hidden" name="contactId" value={contact.id} />
              <input type="hidden" name="ownerId" value={contact.ownerId} />
              <Field label="Cím"><Input name="title" required /></Field>
              <Field label="Határidő"><Input name="dueDate" type="date" required /></Field>
              <Field label="Prioritás">
                <NativeSelect name="priority" defaultValue="normal">
                  <option value="alacsony">Alacsony</option>
                  <option value="normal">Normál</option>
                  <option value="magas">Magas</option>
                </NativeSelect>
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="emailNotify" value="1" />
                E-mail emlékeztető
              </label>
              <Button type="submit" className="h-9">Emlékeztető mentése</Button>
            </form>
            <ul className="mt-4 space-y-2 text-sm">
              {contact.reminders.map((item) => (
                <li key={item.id} className={item.completed ? "text-muted-foreground line-through" : ""}>
                  {item.title}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="E-mailek">
            <ul className="space-y-2 text-sm">
              {contact.emails.map((email) => (
                <li key={email.id}>
                  <p className="font-medium">{email.subject}</p>
                  <p className="text-xs text-muted-foreground">{labelOf(EMAIL_STATUSES, email.status)}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
