import { saveTemplate } from "@/actions/emails";
import { EmailComposer } from "@/components/email-composer";
import { PageHeader, Panel, Pill } from "@/components/chrome";
import { Field } from "@/components/field";
import { ScopeNote } from "@/components/scope-note";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EMAIL_STATUSES, labelOf } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { mailConfigured } from "@/lib/mail";
import { placeholderValues } from "@/lib/placeholders";
import { prisma } from "@/lib/prisma";
import { getViewContext, ownerFilter } from "@/lib/session";

export const metadata = { title: "E-mailek" };

export default async function EmailsPage() {
  const ctx = await getViewContext();
  const [emails, templates, contacts, offers] = await Promise.all([
    prisma.emailMessage.findMany({
      where: ownerFilter(ctx),
      include: { contact: true, owner: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.emailTemplate.findMany({ orderBy: { name: "asc" } }),
    prisma.contact.findMany({
      where: ownerFilter(ctx),
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true },
    }),
    prisma.offer.findMany({
      where: ownerFilter(ctx),
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        contactId: true,
        title: true,
        monthlyDeposit: true,
        contractAmount: true,
        termMonths: true,
        product: true,
        expectedSavings: true,
        loanAmount: true,
        monthlyPayment: true,
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="E-mailek"
        description={
          mailConfigured()
            ? "A kimenő levelek Resend vagy SMTP kapcsolaton mennek ki."
            : "Nincs beállított Resend vagy SMTP kulcs: a küldés szimulált, a napló ettől még teljes."
        }
      />
      <ScopeNote ctx={ctx} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Panel title="Új levél">
          <EmailComposer
            templates={templates}
            contacts={contacts}
            offers={offers}
            defaults={{
              values: placeholderValues({
                contactName: "",
                advisorName: ctx.actor.name,
                advisorEmail: ctx.actor.email,
                advisorPhone: ctx.actor.phone,
              }),
            }}
          />
        </Panel>
        <Panel title="Napló">
          <ul className="divide-y">
            {emails.map((email) => (
              <li key={email.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{email.subject}</p>
                    <p className="text-sm text-muted-foreground">
                      {email.contact?.name ?? email.toName} · {email.owner.name} · {formatDateTime(email.createdAt)}
                    </p>
                  </div>
                  <Pill className={email.status === "elkuldve" ? "bg-emerald-100 text-emerald-950" : "bg-amber-100 text-amber-950"}>
                    {labelOf(EMAIL_STATUSES, email.status)}
                  </Pill>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{email.body}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {ctx.canManageTeam ? (
        <Panel title="Sablonok" description="A mentor szerkesztheti a csapat sablonjait.">
          <div className="grid gap-4 lg:grid-cols-2">
            {templates.map((template) => (
              <form key={template.id} action={saveTemplate} className="space-y-2 rounded-xl border p-3">
                <input type="hidden" name="id" value={template.id} />
                <Field label="Név"><Input name="name" defaultValue={template.name} /></Field>
                <Field label="Tárgy"><Input name="subject" defaultValue={template.subject} /></Field>
                <Field label="Szöveg"><Textarea name="body" defaultValue={template.body} rows={6} /></Field>
                <Button type="submit" variant="outline" className="h-9">Sablon mentése</Button>
              </form>
            ))}
          </div>
        </Panel>
      ) : (
        <Panel title="Sablonok" description="A mentor által közzétett sablonok.">
          <ul className="space-y-2 text-sm">
            {templates.map((template) => (
              <li key={template.id}>
                <p className="font-medium">{template.name}</p>
                <p className="text-muted-foreground">{template.subject}</p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
