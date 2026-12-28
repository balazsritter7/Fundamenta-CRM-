import { CalculatorForm } from "@/components/calculator-form";
import { PageHeader } from "@/components/chrome";
import { ScopeNote } from "@/components/scope-note";
import { prisma } from "@/lib/prisma";
import { getViewContext, ownerFilter } from "@/lib/session";

export const metadata = { title: "Kalkulátor" };

export default async function CalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ ugyfel?: string }>;
}) {
  const ctx = await getViewContext();
  const params = await searchParams;
  const contacts = await prisma.contact.findMany({
    where: ownerFilter(ctx),
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kalkulátor & Ajánlatkészítő"
        description="Otthontervező és Jövőépítő Lakásszámla, kamatbónusz, díjak és a három Fundamenta hiteltípus, banki összehasonlítással."
      />
      <ScopeNote ctx={ctx} />
      <CalculatorForm contacts={contacts} initialContactId={params.ugyfel} />
    </div>
  );
}
