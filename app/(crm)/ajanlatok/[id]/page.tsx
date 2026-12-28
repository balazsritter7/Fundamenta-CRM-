import Link from "next/link";
import { notFound } from "next/navigation";
import { updateOfferStatus } from "@/actions/offers";
import { EmailComposer } from "@/components/email-composer";
import { PageHeader, Panel, Pill } from "@/components/chrome";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { OFFER_STATUSES, PRODUCTS, labelOf, statusTone } from "@/lib/constants";
import { formatHuf, formatPercent } from "@/lib/format";
import { placeholderValues } from "@/lib/placeholders";
import { prisma } from "@/lib/prisma";
import { canAccessOwner, getViewContext } from "@/lib/session";
import type { CalculatorResult } from "@/lib/calculator";

export const metadata = { title: "Ajánlat" };

export default async function OfferDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getViewContext();
  const { id } = await params;
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: { contact: true, owner: true },
  });
  if (!offer || !canAccessOwner(ctx, offer.ownerId)) notFound();
  const templates = await prisma.emailTemplate.findMany({ orderBy: { name: "asc" } });
  const snapshot = JSON.parse(offer.snapshot) as CalculatorResult;
  const offerTemplate = templates.find((item) => item.slug === "ajanlat");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={offer.contact.name}
        title={offer.title}
        description={`${labelOf(PRODUCTS, offer.product)} · ${offer.termMonths} hónap · ${offer.owner.name}`}
        action={
          <>
            <Link href={`/ajanlatok/${offer.id}/nyomtatas`} className="inline-flex h-9 items-center rounded-lg border px-3 text-sm">
              Nyomtatható lap
            </Link>
            <Pill className={statusTone(offer.status)}>{labelOf(OFFER_STATUSES, offer.status)}</Pill>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Összesítő">
          <dl className="grid gap-2 sm:grid-cols-2">
            <Item label="Havi befizetés" value={formatHuf(offer.monthlyDeposit)} />
            <Item label="Szerződéses összeg" value={formatHuf(offer.contractAmount)} />
            <Item label="Várható megtakarítás" value={formatHuf(offer.expectedSavings)} />
            <Item label="Hitelösszeg" value={formatHuf(offer.loanAmount)} />
            <Item label="Törlesztő" value={formatHuf(offer.monthlyPayment)} />
            <Item label="THM" value={snapshot.loan ? formatPercent(snapshot.loan.thmPercent) : "—"} />
          </dl>
          <form action={updateOfferStatus} className="mt-4 flex gap-2">
            <input type="hidden" name="id" value={offer.id} />
            <NativeSelect name="status" defaultValue={offer.status}>
              {OFFER_STATUSES.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </NativeSelect>
            <Button type="submit" variant="outline" className="h-9">Státusz mentése</Button>
          </form>
        </Panel>
        <Panel title="Ajánlat küldése e-mailben">
          <EmailComposer
            templates={templates}
            contacts={[{ id: offer.contact.id, name: offer.contact.name, email: offer.contact.email }]}
            defaults={{
              contactId: offer.contact.id,
              offerId: offer.id,
              templateId: offerTemplate?.id,
              toEmail: offer.contact.email,
              toName: offer.contact.name,
              subject: offerTemplate?.subject,
              body: offerTemplate?.body,
              values: placeholderValues({
                contactName: offer.contact.name,
                advisorName: offer.owner.name,
                advisorEmail: offer.owner.email,
                advisorPhone: offer.owner.phone,
                monthlyDeposit: offer.monthlyDeposit,
                contractAmount: offer.contractAmount,
                termMonths: offer.termMonths,
                product: offer.product,
                expectedSavings: offer.expectedSavings,
                loanAmount: offer.loanAmount,
                monthlyPayment: offer.monthlyPayment,
                offerTitle: offer.title,
              }),
            }}
          />
        </Panel>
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
