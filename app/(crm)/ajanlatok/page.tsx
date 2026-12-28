import Link from "next/link";
import { EmptyState, PageHeader, Pill } from "@/components/chrome";
import { ScopeNote } from "@/components/scope-note";
import { OFFER_STATUSES, PRODUCTS, labelOf, statusTone } from "@/lib/constants";
import { formatDate, formatHuf } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getViewContext, ownerFilter } from "@/lib/session";

export const metadata = { title: "Ajánlatok" };

export default async function OffersPage() {
  const ctx = await getViewContext();
  const offers = await prisma.offer.findMany({
    where: ownerFilter(ctx),
    include: { contact: true, owner: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ajánlatok"
        description="Mentett kalkulációk, státuszok és nyomtatható ajánlati lapok."
        action={<Link href="/kalkulator" className="inline-flex h-9 items-center rounded-lg bg-primary px-3 text-sm text-primary-foreground">Új kalkuláció</Link>}
      />
      <ScopeNote ctx={ctx} />
      {offers.length === 0 ? (
        <EmptyState title="Nincs ajánlat" body="A kalkulátorból egy kattintással menthetsz ajánlatot egy ügyfélhez." />
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {offers.map((offer) => (
            <li key={offer.id}>
              <Link href={`/ajanlatok/${offer.id}`} className="flex flex-col gap-2 px-4 py-3 hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  <span className="block font-medium">{offer.title}</span>
                  <span className="text-sm text-muted-foreground">
                    {offer.contact.name} · {offer.owner.name} · {labelOf(PRODUCTS, offer.product)} · {formatDate(offer.updatedAt)}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-sm">{formatHuf(offer.contractAmount)}</span>
                  <Pill className={statusTone(offer.status)}>{labelOf(OFFER_STATUSES, offer.status)}</Pill>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
