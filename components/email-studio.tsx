"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { sendEmail, sendGroupEmails } from "@/actions/emails";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { QUICK_TEMPLATES } from "@/lib/email-quick-templates";
import { formatHuf } from "@/lib/format";
import { placeholderValues } from "@/lib/placeholders";
import { fillTemplate } from "@/lib/templates";
import { cn } from "@/lib/utils";

export type StudioRecipient = {
  id: string;
  kind: "ugyfel" | "mentoralt";
  name: string;
  email: string;
  status: string;
  statusId: string;
  goal: string;
  city: string;
  notes: string;
};

export type StudioOffer = {
  id: string;
  contactId: string;
  title: string;
  product: string;
  monthlyDeposit: number;
  termMonths: number;
  bonus: number;
  expectedSavings: number;
  contractAmount: number;
  loanAmount: number;
  monthlyPayment: number;
};

type Advisor = { name: string; email: string; phone: string };

type Suggestion = { subject: string; body: string; source: string };
type Exchange = { request: string; subject: string; body: string; source: string };

const AI_ACTIONS = [
  { id: "draft", label: "Megírás az ügyfél adatai alapján" },
  { id: "shorten", label: "Rövidítsd le" },
  { id: "informal", label: "Barátságosabb (tegező)" },
  { id: "formal", label: "Hivatalosabb (magázó)" },
  { id: "cta", label: "Erősebb zárás / időpontkérés" },
  { id: "polish", label: "Stílus csiszolása" },
] as const;

function fill(text: string, values: Record<string, string>) {
  return fillTemplate(text, values).replace(/[ \t]+\n/g, "\n").trim();
}

export function EmailStudio({
  recipients,
  offers,
  advisor,
}: {
  recipients: StudioRecipient[];
  offers: StudioOffer[];
  advisor: Advisor;
}) {
  const [query, setQuery] = useState("");
  const [recipientId, setRecipientId] = useState(recipients[0]?.id ?? "");
  const [mode, setMode] = useState<"egyeni" | "csoportos">("egyeni");
  const [selectedIds, setSelectedIds] = useState<string[]>(recipients[0] ? [`${recipients[0].kind}:${recipients[0].id}`] : []);
  const [limit, setLimit] = useState("");
  const [draftName, setDraftName] = useState(recipients[0]?.name ?? "");
  const [manualEmail, setManualEmail] = useState("");
  const [offerId, setOfferId] = useState("");
  const [templateId, setTemplateId] = useState<string>(QUICK_TEMPLATES[0].id);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [activeRequest, setActiveRequest] = useState("");
  const [history, setHistory] = useState<Exchange[]>([]);

  const recipient = recipients.find((item) => item.id === recipientId) ?? null;
  const recipientOffers = offers.filter((offer) => recipient?.kind === "ugyfel" && offer.contactId === recipient.id);
  const offer = recipientOffers.find((item) => item.id === offerId) ?? null;
  const selectedRecipients = recipients.filter((item) => selectedIds.includes(`${item.kind}:${item.id}`));
  const limitCount = Number(limit);
  const sendList = mode === "csoportos"
    ? (Number.isFinite(limitCount) && limitCount > 0 ? selectedRecipients.slice(0, Math.floor(limitCount)) : selectedRecipients)
    : [];
  const previewRecipient = mode === "csoportos" ? (sendList[0] ?? selectedRecipients[0] ?? null) : recipient;
  const toEmail = manualEmail.trim() || recipient?.email || "";

  const values = useMemo(
    () =>
      placeholderValues({
        contactName: recipient?.name ?? "",
        advisorName: advisor.name,
        advisorEmail: advisor.email,
        advisorPhone: advisor.phone,
        monthlyDeposit: offer?.monthlyDeposit,
        contractAmount: offer?.contractAmount,
        termMonths: offer?.termMonths,
        product: offer?.product,
        expectedSavings: offer?.expectedSavings,
        loanAmount: offer?.loanAmount,
        monthlyPayment: offer?.monthlyPayment,
        offerTitle: offer?.title,
      }),
    [advisor, offer, recipient],
  );

  useEffect(() => {
    if (!subject && !body && recipient) applyTemplate(QUICK_TEMPLATES[0].id);
    // The first template is filled once, when the studio opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = recipients.filter((item) => {
    const haystack = `${item.name} ${item.email} ${item.status} ${item.city}`.toLocaleLowerCase("hu-HU");
    return haystack.includes(query.trim().toLocaleLowerCase("hu-HU"));
  });

  function applyTemplate(nextId: string, nextRecipient = recipient, nextOffer = offer) {
    const template = QUICK_TEMPLATES.find((item) => item.id === nextId) ?? QUICK_TEMPLATES[0];
    const nextValues = placeholderValues({
      contactName: nextRecipient?.name ?? "",
      advisorName: advisor.name,
      advisorEmail: advisor.email,
      advisorPhone: advisor.phone,
      monthlyDeposit: nextOffer?.monthlyDeposit,
      contractAmount: nextOffer?.contractAmount,
      termMonths: nextOffer?.termMonths,
      product: nextOffer?.product,
      expectedSavings: nextOffer?.expectedSavings,
      loanAmount: nextOffer?.loanAmount,
      monthlyPayment: nextOffer?.monthlyPayment,
      offerTitle: nextOffer?.title,
    });
    setTemplateId(template.id);
    setDraftName(nextRecipient?.name ?? "");
    setSubject(fill(template.subject, nextValues));
    setBody(fill(template.body, nextValues));
  }

  function recipientKey(item: StudioRecipient) {
    return `${item.kind}:${item.id}`;
  }

  function toggleRecipient(item: StudioRecipient) {
    const key = recipientKey(item);
    setSelectedIds((current) => (current.includes(key) ? current.filter((id) => id !== key) : [...current, key]));
  }

  function selectWhere(predicate: (item: StudioRecipient) => boolean) {
    setSelectedIds(recipients.filter(predicate).map(recipientKey));
  }

  function chooseRecipient(next: StudioRecipient) {
    const nextOffer = offers.find((item) => item.contactId === next.id) ?? null;
    setRecipientId(next.id);
    setOfferId(nextOffer?.id ?? "");
    setManualEmail("");
    applyTemplate(next.kind === "mentoralt" ? "mentoralt" : templateId, next, nextOffer);
  }

  async function askAi(action: (typeof AI_ACTIONS)[number]["id"] | "custom") {
    if (busyRef.current) return;
    busyRef.current = true;
    const requestLabel = prompt.trim() || AI_ACTIONS.find((item) => item.id === action)?.label || "Levéljavaslat";
    const rewrite = action !== "draft" && action !== "custom";
    setBusy(true);
    try {
      const response = await fetch("/api/ai-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action,
          prompt: rewrite ? "" : prompt,
          subject: rewrite ? (suggestion?.subject || subject) : subject,
          body: rewrite ? (suggestion?.body || body) : body,
          recipient: {
            name: previewRecipient?.name ?? "Ügyfelünk",
            email: mode === "csoportos" ? (previewRecipient?.email ?? "") : toEmail,
            kind: previewRecipient?.kind ?? "kezi",
            status: previewRecipient?.status ?? "",
            goal: previewRecipient?.goal ?? "",
            city: previewRecipient?.city ?? "",
            notes: previewRecipient?.notes ?? "",
          },
          offer,
          advisor,
        }),
      });
      const draft = (await response.json()) as Suggestion & { error?: string };
      if (!response.ok || !draft.subject || !draft.body) {
        throw new Error(draft.error || "Az asszisztens most nem tudott levelet írni.");
      }
      setSuggestion(draft);
      setActiveRequest(requestLabel);
      setHistory((items) => {
        const next = { request: requestLabel, subject: draft.subject, body: draft.body, source: draft.source };
        if (items[0]?.request === requestLabel && items[0]?.subject === draft.subject && items[0]?.body === draft.body) return items;
        return [next, ...items.filter((item) => item.request !== requestLabel)].slice(0, 4);
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Az asszisztens most nem elérhető.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <p className="text-xs font-medium tracking-wide text-primary uppercase">E-mail küldő</p>
          <h2 className="font-display text-2xl">Új levél</h2>
        </div>

        <form
          className="grid gap-4"
          action={async (formData) => {
            try {
              if (mode === "csoportos") {
                const result = await sendGroupEmails(formData);
                toast.success(
                  result.status === "szimulalt"
                    ? `${result.count} levél rögzítve, a kézbesítés szimulált.`
                    : `${result.count} levél elküldve.`,
                );
                return;
              }
              const result = await sendEmail(formData);
              toast.success(result.status === "szimulalt" ? "E-mail rögzítve, a kézbesítés szimulált." : "E-mail elküldve.");
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "A küldés nem sikerült.");
            }
          }}
        >
          <input type="hidden" name="contactId" value={recipient?.kind === "ugyfel" ? recipient.id : ""} />
          <input type="hidden" name="offerId" value={offer?.id ?? ""} />
          <input type="hidden" name="toName" value={recipient?.name ?? ""} />
          <input type="hidden" name="toEmail" value={toEmail} />
          <input type="hidden" name="subject" value={subject} />
          <input type="hidden" name="body" value={body} />
          <input type="hidden" name="previewName" value={draftName} />
          <input
            type="hidden"
            name="recipients"
            value={JSON.stringify(sendList.map((item) => ({ id: item.id, kind: item.kind })))}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode("egyeni")}
              className={cn("rounded-full border px-3 py-1 text-sm", mode === "egyeni" ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              Egyéni
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("csoportos");
                if (recipient) setSelectedIds([recipientKey(recipient)]);
              }}
              className={cn("rounded-full border px-3 py-1 text-sm", mode === "csoportos" ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              Csoportos
            </button>
          </div>

          {mode === "csoportos" ? (
            <div className="grid gap-3">
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rounded-full border px-3 py-1 text-xs hover:bg-muted" onClick={() => selectWhere((item) => item.kind === "ugyfel")}>Összes ügyfél</button>
                <button type="button" className="rounded-full border px-3 py-1 text-xs hover:bg-muted" onClick={() => selectWhere((item) => item.statusId === "uj" || item.statusId === "egyeztetes")}>Csak aktív érdeklődők</button>
                <button type="button" className="rounded-full border px-3 py-1 text-xs hover:bg-muted" onClick={() => selectWhere((item) => item.statusId === "ajanlat")}>Ajánlat kiküldve</button>
                <button type="button" className="rounded-full border px-3 py-1 text-xs hover:bg-muted" onClick={() => selectWhere((item) => item.kind === "mentoralt")}>Összes mentorált</button>
                <button type="button" className="rounded-full border px-3 py-1 text-xs hover:bg-muted" onClick={() => setSelectedIds([])}>Kijelölés törlése</button>
              </div>
              <label className="grid gap-1 text-sm font-medium">
                Első N címzett
                <Input
                  type="number"
                  min={1}
                  value={limit}
                  onChange={(event) => setLimit(event.target.value)}
                  placeholder="Mind"
                  className="h-9 font-normal"
                />
              </label>
              <p className="text-sm font-medium">Kijelölve: {sendList.length} címzett</p>
            </div>
          ) : null}

          <div>
            <label className="text-sm font-medium" htmlFor="recipient-search">Címzett</label>
            <Input
              id="recipient-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Keresés név, e-mail vagy státusz alapján"
              className="mt-1 h-9"
            />
            <div className="mt-2 max-h-48 overflow-auto rounded-xl border">
              {filtered.length === 0 ? (
                <p className="px-3 py-3 text-sm text-muted-foreground">Nincs találat. Megadhatsz kézi e-mail címet is.</p>
              ) : (
                filtered.map((item) => {
                  const checked = selectedIds.includes(recipientKey(item));
                  const active = mode === "csoportos" ? checked : recipientId === item.id;
                  return (
                    <button
                      key={`${item.kind}-${item.id}`}
                      type="button"
                      onClick={() => (mode === "csoportos" ? toggleRecipient(item) : chooseRecipient(item))}
                      className={cn(
                        "flex w-full items-start justify-between gap-3 border-b px-3 py-2 text-left last:border-b-0",
                        active ? "bg-accent text-accent-foreground" : "hover:bg-muted",
                      )}
                    >
                      <span className="flex items-start gap-2">
                        {mode === "csoportos" ? (
                          <input type="checkbox" readOnly checked={checked} className="mt-1" tabIndex={-1} />
                        ) : null}
                        <span>
                          <span className="block text-sm font-medium">{item.name}</span>
                          <span className="block text-xs text-muted-foreground">{item.email || "Nincs e-mail cím"}</span>
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-foreground">{item.status}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {mode === "egyeni" ? <label className="grid gap-1 text-sm font-medium">
            Kézi e-mail cím
            <Input
              value={manualEmail}
              onChange={(event) => setManualEmail(event.target.value)}
              placeholder="opcionalis@example.com"
              className="h-9 font-normal"
            />
          </label> : null}

          {mode === "egyeni" && recipient?.kind === "ugyfel" ? (
            <div>
              <p className="text-sm font-medium">Ajánlat csatolása</p>
              {recipientOffers.length === 0 ? (
                <p className="mt-1 text-sm text-muted-foreground">Ehhez az ügyfélhez még nincs mentett ajánlat.</p>
              ) : (
                <div className="mt-2 grid gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOfferId("");
                      applyTemplate(templateId, recipient, null);
                    }}
                    className={cn("rounded-xl border px-3 py-2 text-left text-sm", !offerId ? "border-primary bg-accent" : "hover:bg-muted")}
                  >
                    Ajánlat nélkül
                  </button>
                  {recipientOffers.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                        onClick={() => {
                        setOfferId(item.id);
                        applyTemplate(templateId, recipient, item);
                      }}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-left text-sm",
                        offerId === item.id ? "border-primary bg-accent" : "hover:bg-muted",
                      )}
                    >
                      <span className="font-medium">{item.title}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {formatHuf(item.monthlyDeposit)} / hó · {item.termMonths} hónap · bónusz {formatHuf(item.bonus)} · hitel {formatHuf(item.loanAmount)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          <div>
            <p className="text-sm font-medium">Gyors sablonok</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => applyTemplate(template.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs",
                    templateId === template.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                  )}
                >
                  {template.name}
                </button>
              ))}
            </div>
          </div>

          <label className="grid gap-1 text-sm font-medium">
            Tárgy
            <Input value={subject} onChange={(event) => setSubject(event.target.value)} className="h-9 font-normal" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Levél szövege
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} rows={12} className="font-normal" />
          </label>

          <Button
            type="submit"
            className="h-10"
            disabled={!subject || !body || (mode === "csoportos" ? sendList.length === 0 : !toEmail)}
          >
            {mode === "csoportos" ? `Küldés (${sendList.length} címzett)` : "Küldés"}
          </Button>
          <p className="text-xs text-muted-foreground">
            {mode === "csoportos"
              ? `A megszólítás minden címzettnél a saját nevére cserélődik. Most ${draftName || "a minta címzett"} neve szerepel a levélben.`
              : toEmail
                ? `Címzett: ${toEmail}`
                : "Válassz címzettet, vagy adj meg kézi e-mail címet."}
          </p>
        </form>
      </section>

      <section className="rounded-2xl border border-primary/20 bg-card p-4 shadow-sm sm:p-5">
        <div className="mb-4 rounded-2xl bg-sidebar px-4 py-4 text-sidebar-foreground">
          <p className="text-xs font-medium tracking-wide text-[#fee2e2] uppercase">AI e-mail asszisztens</p>
          <h2 className="font-display text-2xl">Írd meg, milyen levelet kérsz</h2>
          <p className="mt-2 text-sm text-sidebar-foreground/75">
            Az asszisztens a kiválasztott címzett és a csatolt ajánlat számait is figyelembe veszi.
          </p>
        </div>

        <label className="grid gap-1 text-sm font-medium">
          Milyen levelet szeretnél?
          <Textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={4}
            placeholder="Írj barátságos emlékeztetőt a múlt heti Otthontervező ajánlatról, kérdezz rá, jó-e csütörtök délután egy 10 perces hívás"
            className="font-normal"
          />
        </label>

        <div className="mt-3 flex flex-wrap gap-2">
          {AI_ACTIONS.map((action) => (
            <Button key={action.id} type="button" variant="outline" className="h-8" disabled={busy} onClick={() => askAi(action.id)}>
              {action.label}
            </Button>
          ))}
        </div>
        <Button type="button" className="mt-3 h-9" disabled={busy || !prompt.trim()} onClick={() => askAi("custom")}>
          {busy ? "Az asszisztens ír…" : "Levél megírása a kérés alapján"}
        </Button>

        {suggestion ? (
          <div className="mt-4 rounded-2xl border bg-accent/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">Kérés: {activeRequest}</p>
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-muted-foreground">
                {suggestion.source === "local" ? "Beépített magyar sablonmotor" : "Élő AI"}
              </span>
            </div>
            <p className="mt-3 text-xs font-medium text-primary">Javasolt tárgy</p>
            <p className="mt-1 font-medium">{suggestion.subject}</p>
            <p className="mt-3 text-xs font-medium text-primary">Javasolt szöveg</p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{suggestion.body}</p>
            <Button
              type="button"
              className="mt-4 h-9"
              onClick={() => {
                setSubject(suggestion.subject);
                setBody(suggestion.body);
                toast.success("A javaslat bekerült a levélbe.");
              }}
            >
              Beillesztés a levélbe
            </Button>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">A javasolt tárgy és szöveg itt jelenik meg, és egy kattintással átemelhető a szerkesztőbe.</p>
        )}

        {history.length > 1 ? (
          <ul className="mt-4 space-y-2">
            {history.slice(1).map((item) => (
              <li key={`${item.request}-${item.subject}`} className="rounded-xl border px-3 py-2 text-sm">
                <p className="text-xs text-muted-foreground">Kérés: {item.request}</p>
                <p className="mt-1 font-medium">{item.subject}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
