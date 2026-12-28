import { formatHuf } from "@/lib/format";
import { labelOf, PRODUCTS } from "@/lib/constants";

export type AiEmailAction = "draft" | "shorten" | "informal" | "formal" | "cta" | "polish" | "custom";

export type AiRecipient = {
  name: string;
  email: string;
  kind: "ugyfel" | "mentoralt" | "kezi";
  status: string;
  goal: string;
  city: string;
  notes: string;
};

export type AiOffer = {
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

export type AiAdvisor = {
  name: string;
  email: string;
  phone: string;
};

export type AiEmailInput = {
  prompt: string;
  action: AiEmailAction;
  subject: string;
  body: string;
  recipient: AiRecipient;
  offer: AiOffer | null;
  advisor: AiAdvisor;
};

export type AiEmailDraft = {
  subject: string;
  body: string;
  source: "local" | "xai" | "openai";
};

const ACTIONS = new Set<AiEmailAction>(["draft", "shorten", "informal", "formal", "cta", "polish", "custom"]);

function clip(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function money(value: unknown) {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
}

export function parseAiEmailInput(raw: unknown): AiEmailInput {
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const recipientRaw = data.recipient && typeof data.recipient === "object" ? (data.recipient as Record<string, unknown>) : {};
  const offerRaw = data.offer && typeof data.offer === "object" ? (data.offer as Record<string, unknown>) : null;
  const advisorRaw = data.advisor && typeof data.advisor === "object" ? (data.advisor as Record<string, unknown>) : {};
  const action = ACTIONS.has(data.action as AiEmailAction) ? (data.action as AiEmailAction) : "custom";
  const kind = recipientRaw.kind === "mentoralt" || recipientRaw.kind === "kezi" ? recipientRaw.kind : "ugyfel";

  return {
    prompt: clip(data.prompt, 2000),
    action,
    subject: clip(data.subject, 300),
    body: clip(data.body, 8000),
    recipient: {
      name: clip(recipientRaw.name, 120) || "Ügyfelünk",
      email: clip(recipientRaw.email, 180),
      kind,
      status: clip(recipientRaw.status, 80),
      goal: clip(recipientRaw.goal, 240),
      city: clip(recipientRaw.city, 80),
      notes: clip(recipientRaw.notes, 500),
    },
    offer: offerRaw
      ? {
          title: clip(offerRaw.title, 180),
          product: clip(offerRaw.product, 80),
          monthlyDeposit: money(offerRaw.monthlyDeposit),
          termMonths: money(offerRaw.termMonths),
          bonus: money(offerRaw.bonus),
          expectedSavings: money(offerRaw.expectedSavings),
          contractAmount: money(offerRaw.contractAmount),
          loanAmount: money(offerRaw.loanAmount),
          monthlyPayment: money(offerRaw.monthlyPayment),
        }
      : null,
    advisor: {
      name: clip(advisorRaw.name, 120) || "Fundamenta tanácsadó",
      email: clip(advisorRaw.email, 180),
      phone: clip(advisorRaw.phone, 40),
    },
  };
}

function firstName(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0] || name;
}

function productLabel(product: string) {
  return labelOf(PRODUCTS, product) || product || "Fundamenta Lakásszámla";
}

function withArticle(label: string) {
  return /^[aáoóuúöőüű]/i.test(label) ? `az ${label}` : `a ${label}`;
}

function askedThursdayCall(prompt: string) {
  return /csütörtök/i.test(prompt) && /hívás|10 perc/i.test(prompt);
}

function offerLines(offer: AiOffer) {
  return [
    `Termék: ${productLabel(offer.product)}`,
    offer.monthlyDeposit ? `Havi befizetés: ${formatHuf(offer.monthlyDeposit)}` : "",
    offer.termMonths ? `Futamidő: ${offer.termMonths} hónap` : "",
    offer.bonus ? `Kamatbónusz: ${formatHuf(offer.bonus)}` : "",
    offer.expectedSavings ? `Várható megtakarítás: ${formatHuf(offer.expectedSavings)}` : "",
    offer.contractAmount ? `Szerződéses összeg: ${formatHuf(offer.contractAmount)}` : "",
    offer.loanAmount ? `Igényelhető hitel: ${formatHuf(offer.loanAmount)}` : "",
    offer.monthlyPayment ? `Becsült törlesztő: ${formatHuf(offer.monthlyPayment)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function signature(advisor: AiAdvisor, informal: boolean) {
  return [informal ? "Üdv," : "Üdvözlettel:", advisor.name, advisor.phone, advisor.email].filter(Boolean).join("\n");
}

function greeting(recipient: AiRecipient, informal: boolean) {
  if (recipient.kind === "mentoralt") {
    return informal ? `Szia ${firstName(recipient.name)}!` : `Kedves ${recipient.name}!`;
  }
  return informal ? `Szia ${firstName(recipient.name)}!` : `Tisztelt ${recipient.name}!`;
}

function wantsInformal(input: AiEmailInput) {
  if (input.action === "informal") return true;
  if (input.action === "formal") return false;
  return /tegez|barátságos|szia|haver/i.test(input.prompt);
}

function intentOf(input: AiEmailInput) {
  const text = `${input.prompt} ${input.subject} ${input.body}`.toLocaleLowerCase("hu-HU");
  if (input.recipient.kind === "mentoralt" || /mentorált|visszajelz/.test(text)) return "mentor";
  if (/wekerle|törvény|jogszabály|módosít/.test(text)) return "legal";
  if (/köszön/.test(text)) return "thanks";
  if (/utánkövet|emlékeztet|visszahív|hívás/.test(text)) return "follow";
  if (/ajánlat|otthontervez|jövőépít/.test(text) || input.offer) return "offer";
  return "intro";
}

function draftBody(input: AiEmailInput, informal: boolean) {
  const intent = intentOf(input);
  const name = input.recipient.name;
  const goal = input.recipient.goal ? ` A céloddal kapcsolatban ezt jegyeztem meg: ${input.recipient.goal}.` : "";
  const offerBlock = input.offer ? `\n\n${offerLines(input.offer)}\n\nA számítás tájékoztató jellegű, a szerződéskötéskor hatályos hirdetmény az irányadó.` : "";
  const callAsk = askedThursdayCall(input.prompt)
    ? informal
      ? "Jó lenne csütörtök délután egy 10 perces hívás. Írd meg, ha ez az időpont megfelel."
      : "Ha megfelel, egyeztessünk csütörtök délután egy rövid, 10 perces hívást."
    : informal
      ? "Ha kérdésed van, írj nyugodtan, és egyeztessünk egy rövid hívást."
      : "Ha kérdése van, hívjon bizalommal, és egyeztessünk egy rövid konzultációt.";

  if (intent === "mentor") {
    return `${greeting(input.recipient, informal)}

Átnéztem a legutóbbi ügyfélmunkádat. ${informal ? "Szólj, ha valamelyik ajánlatnál vagy utánkövetésnél elakadtál" : "Kérem, jelezze, ha valamelyik ajánlatnál vagy utánkövetésnél elakadt"}, és egyeztessünk egy rövid visszajelzést.

${signature(input.advisor, informal)}`;
  }

  if (intent === "legal") {
    return `${greeting(input.recipient, informal)}

${informal ? "Szeretnélek tájékoztatni" : "Szeretném tájékoztatni"}, hogy a lakástakarék- és lakáshitel-szabályokban, köztük a Wekerle Plusz feltételeiben változás lépett vagy lép hatályba. Ez érintheti ${informal ? "a megtakarításodat" : "a megtakarítását"} vagy a következő lépést.${goal}

${informal ? "Ha kéred, átbeszéljük, mit jelent ez a te esetedben." : "Ha megfelel, szívesen átbeszélem, mit jelent ez az Ön esetében."}

${signature(input.advisor, informal)}`;
  }

  if (intent === "thanks") {
    return `${greeting(input.recipient, informal)}

${informal ? "Köszönöm a türelmedet és a megkeresésedet." : "Köszönöm a türelmét és a megkeresését."} ${informal ? "Ha bármiben segíthetek a Fundamenta ügyedben, írj nyugodtan." : "Ha bármiben segíthetek a Fundamenta ügyében, keressen bizalommal."}

${signature(input.advisor, informal)}`;
  }

  if (intent === "follow") {
    const offerHint = input.offer
      ? ` ${withArticle(productLabel(input.offer.product)).replace(/^a/, "A").replace(/^az/, "Az")} ajánlatban a havi befizetés ${formatHuf(input.offer.monthlyDeposit)}, a futamidő ${input.offer.termMonths} hónap.`
      : "";
    return `${greeting(input.recipient, informal)}

${informal ? "Csak egy rövid, barátságos emlékeztető a múltkori Fundamenta egyeztetésünkről." : "Szeretném emlékeztetni a Fundamenta egyeztetésünkre."}${offerHint}

${callAsk}

${signature(input.advisor, informal)}`;
  }

  if (intent === "offer") {
    return `${greeting(input.recipient, informal)}

${informal ? "Elkészítettem a személyre szabott Fundamenta ajánlatodat." : `Az egyeztetés alapján elkészítettem a személyre szabott Fundamenta ajánlatot ${name} részére.`}${offerBlock}

${callAsk}

${signature(input.advisor, informal)}`;
  }

  return `${greeting(input.recipient, informal)}

${informal ? "Köszönöm a megkeresésed." : "Köszönöm a megkeresését."} Fundamenta tanácsadóként segítek átlátni az Otthontervező és a Jövőépítő Lakásszámla lehetőségeit.${goal}

${callAsk}

${signature(input.advisor, informal)}`;
}

function draftSubject(input: AiEmailInput) {
  const intent = intentOf(input);
  if (intent === "mentor") return `Visszajelzés – ${input.recipient.name}`;
  if (intent === "legal") return "Tájékoztató a lakástakarék-szabályok változásáról";
  if (intent === "follow") return `Emlékeztető a Fundamenta egyeztetésről – ${input.recipient.name}`;
  if (intent === "thanks") return `Köszönöm a megkeresést – ${input.recipient.name}`;
  if (intent === "offer") return input.offer?.title ? `Fundamenta ajánlat – ${input.offer.title}` : `Személyre szabott Fundamenta ajánlat – ${input.recipient.name}`;
  return `Fundamenta lakásszámla – egyeztessünk, ${input.recipient.name}`;
}

function replaceFormal(body: string, informal: boolean) {
  const pairs: Array<[RegExp, string]> = informal
    ? [
        [/Tisztelt/g, "Szia"],
        [/Önnek/g, "neked"],
        [/Önt/g, "téged"],
        [/Ön/g, "te"],
        [/kérem/gi, "kérlek"],
        [/jelezze/gi, "jelezd"],
        [/hívjon/gi, "hívj"],
        [/Szeretném emlékeztetni/g, "Szeretnélek emlékeztetni"],
        [/Üdvözlettel:?/g, "Üdv,"],
        [/megkeresését/g, "megkeresésed"],
        [/megtakarítását/g, "megtakarításod"],
      ]
    : [
        [/Szia/g, "Tisztelt"],
        [/neked/g, "Önnek"],
        [/téged/g, "Önt"],
        [/kérlek/gi, "kérem"],
        [/jelezd/gi, "jelezze"],
        [/hívj/gi, "hívjon"],
        [/Szeretnélek emlékeztetni/g, "Szeretném emlékeztetni"],
        [/^Üdv,/gm, "Üdvözlettel:"],
        [/megkeresésed/g, "megkeresését"],
        [/megtakarításod/g, "megtakarítását"],
      ];
  return pairs.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), body);
}

function shortenBody(body: string) {
  const paragraphs = body
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (paragraphs.length <= 3) {
    return paragraphs
      .map((part) => (part.length > 280 ? `${part.slice(0, 260).trim()}…` : part))
      .join("\n\n");
  }
  return [paragraphs[0], paragraphs[1], paragraphs[paragraphs.length - 1]].join("\n\n");
}

function strengthenClose(body: string, informal: boolean) {
  const cta = informal
    ? "Javaslom, egyeztessünk időpontot: írd meg, jó-e csütörtök délután egy 10 perces hívás."
    : "Javaslom, egyeztessünk időpontot: kérem, jelezze, megfelel-e csütörtök délután egy 10 perces hívás.";
  if (/csütörtök|időpont|10 perces/i.test(body)) return body;
  const parts = body.split(/\n{2,}/);
  if (parts.length < 2) return `${body.trim()}\n\n${cta}`;
  parts.splice(parts.length - 1, 0, cta);
  return parts.join("\n\n");
}

function polishBody(body: string) {
  return body
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function composeLocalEmail(input: AiEmailInput): AiEmailDraft {
  const informal = wantsInformal(input);
  const hasDraft = Boolean(input.subject || input.body);

  if (!hasDraft || input.action === "draft" || (input.action === "custom" && !input.body)) {
    return {
      subject: draftSubject(input),
      body: polishBody(draftBody(input, informal)),
      source: "local",
    };
  }

  let subject = input.subject || draftSubject(input);
  let body = input.body || draftBody(input, informal);

  if (input.action === "shorten") body = shortenBody(body);
  if (input.action === "informal" || input.action === "formal") {
    body = replaceFormal(body, input.action === "informal");
    body = body.replace(/^(Tisztelt|Kedves|Szia)[^\n]*/, greeting(input.recipient, input.action === "informal"));
  }
  if (input.action === "cta") body = strengthenClose(body, informal || /^Szia\b/.test(body));
  if (input.action === "polish" || input.action === "custom") {
    if (input.action === "custom" && input.prompt) {
      body = draftBody({ ...input, body: "" }, informal);
      subject = draftSubject(input);
    } else {
      body = polishBody(body);
    }
  }

  return { subject: subject.slice(0, 300), body: polishBody(body).slice(0, 8000), source: "local" };
}

function extractDraft(text: string): { subject: string; body: string } | null {
  const trimmed = text.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  try {
    const parsed = JSON.parse(jsonMatch[0]) as { subject?: unknown; body?: unknown };
    const subject = clip(parsed.subject, 300);
    const body = clip(parsed.body, 8000);
    if (!subject || !body) return null;
    return { subject, body };
  } catch {
    return null;
  }
}

async function callModel(url: string, apiKey: string, model: string, input: AiEmailInput) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      messages: [
        {
          role: "system",
          content:
            "Magyar Fundamenta tanácsadói e-maileket írsz. Csak JSON-t adj vissza, más szöveg nélkül: {\"subject\":\"...\",\"body\":\"...\"}. A levél legyen természetes, és használja a megadott ügyfél- és ajánlatadatokat. Ne találj ki olyan összeget, ami nincs megadva.",
        },
        {
          role: "user",
          content: JSON.stringify({
            action: input.action,
            prompt: input.prompt,
            currentSubject: input.subject,
            currentBody: input.body,
            recipient: input.recipient,
            offer: input.offer,
            advisor: input.advisor,
          }),
        },
      ],
    }),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return extractDraft(payload.choices?.[0]?.message?.content ?? "");
}

export async function composeEmail(input: AiEmailInput): Promise<AiEmailDraft> {
  const xaiKey = process.env.XAI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  try {
    if (xaiKey) {
      const draft = await callModel("https://api.x.ai/v1/chat/completions", xaiKey, process.env.XAI_MODEL?.trim() || "grok-3-mini", input);
      if (draft) return { ...draft, source: "xai" };
    } else if (openaiKey) {
      const draft = await callModel(
        "https://api.openai.com/v1/chat/completions",
        openaiKey,
        process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
        input,
      );
      if (draft) return { ...draft, source: "openai" };
    }
  } catch {
    // The local writer keeps the demo usable when the model call fails.
  }

  return composeLocalEmail(input);
}
