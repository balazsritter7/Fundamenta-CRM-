"use client";

import { useMemo, useState } from "react";
import { saveOffer } from "@/actions/offers";
import { Field } from "@/components/field";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  applyProductDefaults,
  calculate,
  defaultInput,
  extraBonusEligible,
  modalitiesFor,
  type CalculatorInput,
  type LoanTypeId,
  type ProductId,
} from "@/lib/calculator";
import { formatHuf, formatPercent } from "@/lib/format";
import { LOAN_TYPES } from "@/lib/constants";

type ContactOption = { id: string; name: string };

export function CalculatorForm({ contacts, initialContactId }: { contacts: ContactOption[]; initialContactId?: string }) {
  const [input, setInput] = useState<CalculatorInput>(defaultInput("otthontervezo"));
  const [contactId, setContactId] = useState(initialContactId ?? contacts[0]?.id ?? "");
  const result = useMemo(() => calculate(input), [input]);
  const modalities = modalitiesFor(input.product);

  function patch(partial: Partial<CalculatorInput>) {
    setInput((current) => ({ ...current, ...partial }));
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap gap-2">
          {(["otthontervezo", "jovoepito"] as ProductId[]).map((product) => (
            <Button
              key={product}
              type="button"
              variant={input.product === product ? "default" : "outline"}
              onClick={() => setInput((current) => applyProductDefaults(current, product))}
            >
              {product === "otthontervezo" ? "Otthontervező" : "Jövőépítő"}
            </Button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Havi befizetés (Ft)">
            <Input
              type="number"
              min={20000}
              max={100000}
              step={1000}
              value={input.monthlyDeposit}
              onChange={(event) => patch({ monthlyDeposit: Number(event.target.value) })}
              onBlur={() => patch({ monthlyDeposit: Math.min(100_000, Math.max(20_000, Math.round(input.monthlyDeposit) || 20_000)) })}
            />
          </Field>
          <Field label="Futamidő">
            <NativeSelect
              value={input.termMonths}
              onChange={(event) => {
                const termMonths = Number(event.target.value);
                const modality = modalities.find((item) => item.termMonths === termMonths);
                patch({ termMonths, bonusPercent: modality?.bonusPercent ?? input.bonusPercent, bridgeMonths: termMonths });
              }}
            >
              {modalities.map((item) => (
                <option key={item.termMonths} value={item.termMonths}>
                  {item.termMonths} hónap{item.modeled ? " (modellezett)" : ""}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Szerződések száma" hint="Egy szerződés max. 40–50 millió Ft, több szerződéssel növelhető.">
            <Input
              type="number"
              min={1}
              max={8}
              value={input.contractCount}
              onChange={(event) => patch({ contractCount: Number(event.target.value) })}
              onBlur={() => patch({ contractCount: Math.min(8, Math.max(1, Math.round(input.contractCount) || 1)) })}
            />
          </Field>
          <Field label="Számlanyitási díj">
            <NativeSelect
              value={String(input.openingFeePercent)}
              onChange={(event) => patch({ openingFeePercent: Number(event.target.value) })}
            >
              <option value="1">1% (alap)</option>
              <option value="0">0% (akciós)</option>
            </NativeSelect>
          </Field>
          <Field label="Kamatbónusz (%)">
            <Input
              type="number"
              step="0.1"
              value={input.bonusPercent}
              onChange={(event) => patch({ bonusPercent: Number(event.target.value) })}
            />
          </Field>
          <Field label="Betéti kamat (%)">
            <Input
              type="number"
              step="0.1"
              value={input.depositInterestPercent}
              onChange={(event) => patch({ depositInterestPercent: Number(event.target.value) })}
            />
          </Field>
          <Field label="Számlavezetési díj (Ft/hó)">
            <Input
              type="number"
              value={input.accountFee}
              onChange={(event) => patch({ accountFee: Number(event.target.value) })}
            />
          </Field>
          {input.product === "jovoepito" ? (
            <Field label="Extra Kamatbónusz">
              <label className="flex h-9 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={input.extraBonus}
                  onChange={(event) => patch({ extraBonus: event.target.checked })}
                />
                +{input.extraBonusPercent}% {extraBonusEligible(input.termMonths, input.monthlyDeposit) ? "" : "(feltétel nem teljesül)"}
              </label>
            </Field>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Hiteltípus">
            <NativeSelect
              value={input.loanType}
              onChange={(event) => patch({ loanType: event.target.value as LoanTypeId })}
            >
              {LOAN_TYPES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Lakáskölcsön kamat (%)">
            <Input
              type="number"
              step="0.01"
              value={input.loanRatePercent}
              onChange={(event) => patch({ loanRatePercent: Number(event.target.value) })}
            />
          </Field>
          <Field label="Áthidaló kamat (%)">
            <Input
              type="number"
              step="0.01"
              value={input.bridgeRatePercent}
              onChange={(event) => patch({ bridgeRatePercent: Number(event.target.value) })}
            />
          </Field>
          <Field label="Banki összehasonlító kamat (%)">
            <Input
              type="number"
              step="0.01"
              value={input.bankRatePercent}
              onChange={(event) => patch({ bankRatePercent: Number(event.target.value) })}
            />
          </Field>
          <Field label="Értékbecslés (Ft)">
            <Input type="number" value={input.appraisalFee} onChange={(event) => patch({ appraisalFee: Number(event.target.value) })} />
          </Field>
          <Field label="Folyósítás + jelzálog (Ft)">
            <Input
              type="number"
              value={input.disbursementFee + input.mortgageFee}
              onChange={(event) => patch({ disbursementFee: Number(event.target.value), mortgageFee: 0 })}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4">
        <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
          <h2 className="font-display text-xl">Számítás</h2>
          <dl className="mt-4 grid gap-2 sm:grid-cols-2">
            <Row label="Saját befizetés" value={formatHuf(result.savings.ownDeposits)} />
            <Row label="Kamatbónusz" value={formatHuf(result.savings.bonus + result.savings.extraBonus)} />
            <Row label="Betéti kamat" value={formatHuf(result.savings.depositInterest)} />
            <Row label="Számlanyitási díj" value={formatHuf(result.savings.openingFee)} />
            <Row label="Számlavezetési díj" value={formatHuf(result.savings.accountFees)} />
            <Row label="Várható megtakarítás" value={formatHuf(result.savings.expectedSavings)} emphasize />
            <Row label="Teljes szerződéses összeg" value={formatHuf(result.savings.totalContractAmount)} emphasize />
            <Row label="Igényelhető hitelösszeg" value={formatHuf(result.loan.loanAmount)} emphasize />
            <Row label="Havi törlesztőrészlet" value={formatHuf(result.loan.monthlyPayment)} emphasize />
            {result.loan.bridgeMonthlyPayment ? (
              <Row label="Áthidaló havi teher" value={formatHuf(result.loan.bridgeMonthlyPayment)} />
            ) : null}
            <Row label="Becsült THM" value={formatPercent(result.loan.thmPercent)} />
            <Row label="Teljes visszafizetendő" value={formatHuf(result.loan.totalRepayment)} />
          </dl>
          {result.savings.warnings.length ? (
            <ul className="mt-3 list-disc space-y-1 rounded-xl bg-[#fef9c3] px-5 py-2 text-xs text-[#854d0e]">
              {result.savings.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
          <h2 className="font-display text-xl">Otthontervező vs. Jövőépítő</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-2"> </th>
                  <th>Otthontervező</th>
                  <th>Jövőépítő</th>
                </tr>
              </thead>
              <tbody>
                <CompareRow label="Futamidő" a={`${result.comparison.otthontervezo.termMonths} hó`} b={`${result.comparison.jovoepito.termMonths} hó`} />
                <CompareRow label="Megtakarítás" a={formatHuf(result.comparison.otthontervezo.expectedSavings)} b={formatHuf(result.comparison.jovoepito.expectedSavings)} />
                <CompareRow label="Kamatbónusz" a={formatHuf(result.comparison.otthontervezo.bonus)} b={formatHuf(result.comparison.jovoepito.bonus + result.comparison.jovoepito.extraBonus)} />
                <CompareRow label="Hitelkeret" a={formatHuf(result.comparison.otthontervezo.loanCapacity)} b={formatHuf(result.comparison.jovoepito.loanCapacity)} />
              </tbody>
            </table>
          </div>
        </div>

        <form action={saveOffer} className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
          <h2 className="font-display text-xl">Ajánlat mentése</h2>
          <div className="mt-3 grid gap-3">
            <Field label="Ügyfél">
              <NativeSelect name="contactId" value={contactId} onChange={(event) => setContactId(event.target.value)} required>
                {contacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Ajánlat címe">
              <Input name="title" placeholder="Opcionális cím" />
            </Field>
            <input type="hidden" name="snapshot" value={JSON.stringify(input)} />
            <Button type="submit" className="h-9" disabled={!contactId}>
              Mentés ajánlatként
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function Row({ label, value, emphasize }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <div className={emphasize ? "rounded-xl bg-accent px-3 py-2" : "rounded-xl bg-muted/60 px-3 py-2"}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={emphasize ? "font-medium text-primary" : "font-medium"}>{value}</dd>
    </div>
  );
}

function CompareRow({ label, a, b }: { label: string; a: string; b: string }) {
  return (
    <tr className="border-t">
      <td className="py-2 text-muted-foreground">{label}</td>
      <td>{a}</td>
      <td>{b}</td>
    </tr>
  );
}
