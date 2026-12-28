import { saveTemplate } from "@/actions/emails";
import { EmailStudio, type StudioOffer, type StudioRecipient } from "@/components/email-studio";
import { PageHeader, Panel, Pill } from "@/components/chrome";
import { Field } from "@/components/field";
import { ScopeNote } from "@/components/scope-note";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_STATUSES, EMAIL_STATUSES, labelOf } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { mailConfigured } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import { getViewContext, ownerFilter } from "@/lib/session";

export const metadata = { title: "E-mail küldő" };

function offerBonus(snapshot: string) {
  try {
    const parsed = JSON.parse(snapshot) as { savings?: { bonus?: number; extraBonus?: number } };
    return Math.round((parsed.savings?.bonus ?? 0) + (parsed.savings?.extraBonus ?? 0));
  } catch {
    return 0;
  }
}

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
      select: { id: true, name: true, email: true, status: true, goal: true, city: true, notes: true },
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
        snapshot: true,
      },
    }),
  ]);

  const recipients: StudioRecipient[] = [
    ...contacts.map((contact) => ({
      id: contact.id,
      kind: "ugyfel" as const,
      name: contact.name,
      email: contact.email,
      status: labelOf(CONTACT_STATUSES, contact.status),
      statusId: contact.status,
      goal: contact.goal,
      city: contact.city,
      notes: contact.notes,
    })),
    ...ctx.mentees.map((mentee) => ({
      id: mentee.id,
      kind: "mentoralt" as const,
      name: mentee.name,
      email: mentee.email,
      status: "Mentorált",
      statusId: "mentoralt",
      goal: mentee.title,
      city: "",
      notes: "",
    })),
  ];

  const studioOffers: StudioOffer[] = offers.map((offer) => ({
    id: offer.id,
    contactId: offer.contactId,
    title: offer.title,
    product: offer.product,
    monthlyDeposit: offer.monthlyDeposit,
    termMonths: offer.termMonths,
    bonus: offerBonus(offer.snapshot),
    expectedSavings: offer.expectedSavings,
    contractAmount: offer.contractAmount,
    loanAmount: offer.loanAmount,
    monthlyPayment: offer.monthlyPayment,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fundamenta levelezés"
        title="E-mail küldő"
        description={
          mailConfigured()
            ? "A kimenő levelek Resend vagy SMTP kapcsolaton mennek ki. Az AI asszisztens a címzett és az ajánlat adataiból ír."
            : "Nincs beállított levélküldő kulcs: a küldés szimulált, a napló ettől még teljes. Az AI asszisztens kulcs nélkül is magyar levelet ír."
        }
      />
      <ScopeNote ctx={ctx} />

      <EmailStudio
        recipients={recipients}
        offers={studioOffers}
        advisor={{ name: ctx.actor.name, email: ctx.actor.email, phone: ctx.actor.phone }}
      />

      <Panel title="Elküldött levelek naplója" description="A sikeres és a szimulált küldések is itt maradnak.">
        {emails.length === 0 ? (
          <p className="text-sm text-muted-foreground">Még nincs elküldött levél.</p>
        ) : (
          <ul className="divide-y">
            {emails.map((email) => (
              <li key={email.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{email.subject}</p>
                    <p className="text-sm text-muted-foreground">
                      {email.contact?.name ?? email.toName} · {email.toEmail} · {email.owner.name} · {formatDateTime(email.createdAt)}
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
        )}
      </Panel>

      {ctx.canManageTeam ? (
        <Panel title="Mentett sablonok" description="A mentor szerkesztheti a csapat korábbi sablonjait.">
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
      ) : null}
    </div>
  );
}
