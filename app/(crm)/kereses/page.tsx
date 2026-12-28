import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/chrome";
import { prisma } from "@/lib/prisma";
import { fold } from "@/lib/search";
import { getViewContext, ownerFilter } from "@/lib/session";

export const metadata = { title: "Keresés" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const ctx = await getViewContext();
  const q = (await searchParams).q?.trim() ?? "";
  const where = ownerFilter(ctx);
  const needle = fold(q);

  const [contacts, offers] = q
    ? await Promise.all([
        prisma.contact.findMany({
          where: { ...where, searchText: { contains: needle } },
          take: 20,
        }),
        prisma.offer.findMany({
          where: { ...where, title: { contains: q } },
          include: { contact: true },
          take: 20,
        }),
      ])
    : [[], []];

  return (
    <div className="space-y-6">
      <PageHeader title="Keresés" description={q ? `Találatok erre: ${q}` : "Írj be egy nevet vagy ajánlatcímet."} />
      {!q ? (
        <EmptyState title="Nincs keresőkifejezés" body="A fejléc keresőjével ügyfelek és ajánlatok között kereshetsz." />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border bg-card p-4">
            <h2 className="font-display text-xl">Ügyfelek</h2>
            <ul className="mt-3 space-y-2">
              {contacts.map((contact) => (
                <li key={contact.id}>
                  <Link href={`/ugyfelek/${contact.id}`} className="hover:underline">{contact.name}</Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border bg-card p-4">
            <h2 className="font-display text-xl">Ajánlatok</h2>
            <ul className="mt-3 space-y-2">
              {offers.map((offer) => (
                <li key={offer.id}>
                  <Link href={`/ajanlatok/${offer.id}`} className="hover:underline">{offer.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
