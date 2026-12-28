import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { PRODUCTS, labelOf } from "@/lib/constants";
import { formatHuf, formatLongDate, formatPercent } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canAccessOwner, getViewContext } from "@/lib/session";
import type { CalculatorResult } from "@/lib/calculator";

export const metadata = { title: "Ajánlati lap" };

export default async function OfferPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getViewContext();
  const { id } = await params;
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: { contact: true, owner: true },
  });
  if (!offer || !canAccessOwner(ctx, offer.ownerId)) notFound();
  const snapshot = JSON.parse(offer.snapshot) as CalculatorResult;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="no-print flex justify-end">
        <PrintButton />
      </div>
      <article className="print-sheet rounded-2xl border bg-card p-8 shadow-sm">
        <div className="mb-5 h-1.5 rounded-full bg-primary" />
        <p className="text-sm font-medium text-primary">Fundamenta Lakáskassza · tanácsadói ajánlat</p>
        <h1 className="mt-2 font-display text-3xl text-foreground">{offer.title}</h1>
        <p className="mt-2 text-sm">{formatLongDate(offer.createdAt)}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <p><strong>Ügyfél:</strong> {offer.contact.name}</p>
          <p><strong>Tanácsadó:</strong> {offer.owner.name}</p>
          <p><strong>Termék:</strong> {labelOf(PRODUCTS, offer.product)}</p>
          <p><strong>Futamidő:</strong> {offer.termMonths} hónap</p>
        </div>
        <table className="mt-6 w-full text-sm">
          <tbody>
            <PrintRow label="Havi befizetés" value={formatHuf(offer.monthlyDeposit)} />
            <PrintRow label="Saját befizetés összesen" value={formatHuf(snapshot.savings?.ownDeposits ?? 0)} />
            <PrintRow label="Kamatbónusz" value={formatHuf((snapshot.savings?.bonus ?? 0) + (snapshot.savings?.extraBonus ?? 0))} />
            <PrintRow label="Betéti kamat" value={formatHuf(snapshot.savings?.depositInterest ?? 0)} />
            <PrintRow label="Számlanyitási díj" value={formatHuf(snapshot.savings?.openingFee ?? 0)} />
            <PrintRow label="Számlavezetési díj" value={formatHuf(snapshot.savings?.accountFees ?? 0)} />
            <PrintRow label="Várható megtakarítás" value={formatHuf(offer.expectedSavings)} />
            <PrintRow label="Szerződéses összeg" value={formatHuf(offer.contractAmount)} />
            <PrintRow label="Igényelhető hitel" value={formatHuf(offer.loanAmount)} />
            <PrintRow label="Havi törlesztő" value={formatHuf(offer.monthlyPayment)} />
            <PrintRow label="Becsült THM" value={snapshot.loan ? formatPercent(snapshot.loan.thmPercent) : "—"} />
            <PrintRow label="Teljes visszafizetendő" value={formatHuf(snapshot.loan?.totalRepayment ?? 0)} />
          </tbody>
        </table>
        <p className="mt-8 text-xs leading-5 text-muted-foreground">
          A számítás tájékoztató jellegű. A szerződéskötéskor hatályos Fundamenta hirdetmény, üzletszabályzat és a vonatkozó jogszabályok az irányadók.
          A THM becsült érték, a hivatalos referencia THM a hirdetményben szerepel.
        </p>
      </article>
    </div>
  );
}

function PrintRow({ label, value }: { label: string; value: string }) {
  return (
    <tr className="border-b">
      <td className="py-2 text-muted-foreground">{label}</td>
      <td className="py-2 text-right font-medium">{value}</td>
    </tr>
  );
}
