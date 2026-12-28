"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { sendEmail } from "@/actions/emails";
import { Field } from "@/components/field";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { placeholderValues } from "@/lib/placeholders";
import { fillTemplate } from "@/lib/templates";

type Template = { id: string; name: string; subject: string; body: string };
type OfferOption = {
  id: string;
  contactId: string;
  title: string;
  monthlyDeposit: number;
  contractAmount: number;
  termMonths: number;
  product: string;
  expectedSavings: number;
  loanAmount: number;
  monthlyPayment: number;
};

function resolve(text: string, values: Record<string, string>, contactName: string) {
  const filled = fillTemplate(text, {
    ...values,
    ugyfel_nev: contactName || values.ugyfel_nev || "Ügyfelünk",
  });
  return filled.replace(/\s+[–-]\s*$/, "").trim();
}

export function EmailComposer({
  templates,
  contacts,
  offers = [],
  defaults,
}: {
  templates: Template[];
  contacts: Array<{ id: string; name: string; email: string }>;
  offers?: OfferOption[];
  defaults?: {
    contactId?: string;
    offerId?: string;
    templateId?: string;
    toEmail?: string;
    toName?: string;
    subject?: string;
    body?: string;
    values?: Record<string, string>;
  };
}) {
  const baseValues = useMemo(() => defaults?.values ?? {}, [defaults?.values]);
  const initialTemplate = templates.find((item) => item.id === defaults?.templateId) ?? templates[0];
  const initialContact = contacts.find((item) => item.id === (defaults?.contactId ?? ""));
  const initialName = initialContact?.name ?? defaults?.toName ?? "";
  const [contactId, setContactId] = useState(defaults?.contactId ?? "");
  const [offerId, setOfferId] = useState(defaults?.offerId ?? "");
  const [templateId, setTemplateId] = useState(initialTemplate?.id ?? "");
  const selectedContact = contacts.find((item) => item.id === contactId);
  const contactName = selectedContact?.name ?? defaults?.toName ?? "";
  const contactOffers = offers.filter((offer) => !contactId || offer.contactId === contactId);
  const selectedOffer = offers.find((offer) => offer.id === offerId);
  const values = useMemo(() => {
    if (!selectedOffer) return baseValues;
    return {
      ...baseValues,
      ...placeholderValues({
        contactName: contactName || baseValues.ugyfel_nev || "",
        advisorName: baseValues.tanacsado_nev ?? "",
        advisorEmail: baseValues.tanacsado_email ?? "",
        advisorPhone: baseValues.tanacsado_telefon ?? "",
        monthlyDeposit: selectedOffer.monthlyDeposit,
        contractAmount: selectedOffer.contractAmount,
        termMonths: selectedOffer.termMonths,
        product: selectedOffer.product,
        expectedSavings: selectedOffer.expectedSavings,
        loanAmount: selectedOffer.loanAmount,
        monthlyPayment: selectedOffer.monthlyPayment,
        offerTitle: selectedOffer.title,
      }),
    };
  }, [baseValues, contactName, selectedOffer]);
  const [subject, setSubject] = useState(resolve(defaults?.subject ?? initialTemplate?.subject ?? "", defaults?.values ?? {}, initialName));
  const [body, setBody] = useState(resolve(defaults?.body ?? initialTemplate?.body ?? "", defaults?.values ?? {}, initialName));
  const [edited, setEdited] = useState(false);

  function applyTemplate(nextId: string, name: string, nextValues: Record<string, string>) {
    const next = templates.find((item) => item.id === nextId);
    setTemplateId(nextId);
    if (!next) return;
    setSubject(resolve(next.subject, nextValues, name));
    setBody(resolve(next.body, nextValues, name));
    setEdited(false);
  }

  function valuesFor(nextOfferId: string, name: string) {
    const offer = offers.find((item) => item.id === nextOfferId);
    if (!offer) return baseValues;
    return {
      ...baseValues,
      ...placeholderValues({
        contactName: name || baseValues.ugyfel_nev || "",
        advisorName: baseValues.tanacsado_nev ?? "",
        advisorEmail: baseValues.tanacsado_email ?? "",
        advisorPhone: baseValues.tanacsado_telefon ?? "",
        monthlyDeposit: offer.monthlyDeposit,
        contractAmount: offer.contractAmount,
        termMonths: offer.termMonths,
        product: offer.product,
        expectedSavings: offer.expectedSavings,
        loanAmount: offer.loanAmount,
        monthlyPayment: offer.monthlyPayment,
        offerTitle: offer.title,
      }),
    };
  }

  return (
    <form
      className="grid gap-3"
      action={async (formData) => {
        try {
          const result = await sendEmail(formData);
          toast.success(result.status === "szimulalt" ? "E-mail rögzítve (szimulált kézbesítés)" : "E-mail elküldve");
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "A küldés nem sikerült");
        }
      }}
    >
      <Field label="Ügyfél">
        <NativeSelect
          name="contactId"
          value={contactId}
          onChange={(event) => {
            const nextId = event.target.value;
            const nextName = contacts.find((item) => item.id === nextId)?.name ?? "";
            const nextOffer = offers.find((offer) => offer.contactId === nextId);
            const nextOfferId = defaults?.offerId && offers.some((offer) => offer.id === defaults.offerId && offer.contactId === nextId)
              ? defaults.offerId
              : (nextOffer?.id ?? "");
            setContactId(nextId);
            setOfferId(nextOfferId);
            if (!edited) applyTemplate(templateId, nextName, valuesFor(nextOfferId, nextName));
          }}
        >
          <option value="">Nincs kapcsolt ügyfél</option>
          {contacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {offers.length > 0 && !defaults?.offerId ? (
        <Field label="Ajánlat">
          <NativeSelect
            name="offerId"
            value={offerId}
            onChange={(event) => {
              const nextOfferId = event.target.value;
              setOfferId(nextOfferId);
              if (!edited) applyTemplate(templateId, contactName, valuesFor(nextOfferId, contactName));
            }}
          >
            <option value="">Nincs kapcsolt ajánlat</option>
            {contactOffers.map((offer) => (
              <option key={offer.id} value={offer.id}>
                {offer.title}
              </option>
            ))}
          </NativeSelect>
        </Field>
      ) : null}
      <Field label="Sablon">
        <NativeSelect
          name="templateId"
          value={templateId}
          onChange={(event) => applyTemplate(event.target.value, contactName, values)}
        >
          {templates.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Címzett e-mail">
        <Input name="toEmail" defaultValue={defaults?.toEmail ?? selectedContact?.email ?? ""} key={selectedContact?.email ?? "none"} />
      </Field>
      <Field label="Tárgy">
        <Input
          name="subject"
          value={subject}
          onChange={(event) => {
            setSubject(event.target.value);
            setEdited(true);
          }}
        />
      </Field>
      <Field label="Szöveg" hint="A sablon helyőrzői a kiválasztott ügyfél és ajánlat adataival töltődnek ki.">
        <Textarea
          name="body"
          rows={8}
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
            setEdited(true);
          }}
        />
      </Field>
      {defaults?.offerId ? <input type="hidden" name="offerId" value={defaults.offerId} /> : null}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="followUp" value="1" defaultChecked />
        Utánkövető emlékeztető 3 nap múlva
      </label>
      <div className="rounded-xl bg-muted/70 p-3 text-sm">
        <p className="font-medium">{subject}</p>
        <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{body}</p>
      </div>
      <Button type="submit" className="h-9">
        Küldés
      </Button>
    </form>
  );
}
