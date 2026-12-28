export const CONTACT_STATUSES = [
  { id: "uj", label: "Új érdeklődő" },
  { id: "egyeztetes", label: "Egyeztetés" },
  { id: "ajanlat", label: "Ajánlat alatt" },
  { id: "szerzodes", label: "Szerződéskötés" },
  { id: "aktiv", label: "Aktív ügyfél" },
  { id: "lezart", label: "Lezárt" },
] as const;

export const OFFER_STATUSES = [
  { id: "tervezet", label: "Tervezet" },
  { id: "elkuldve", label: "Elküldve" },
  { id: "megtekintve", label: "Megtekintve" },
  { id: "elfogadva", label: "Elfogadva" },
  { id: "elutasitva", label: "Elutasítva" },
] as const;

export const PRODUCTS = [
  { id: "otthontervezo", label: "Otthontervező Lakásszámla" },
  { id: "jovoepito", label: "Jövőépítő Lakásszámla" },
] as const;

export const LOAN_TYPES = [
  { id: "celbaero", label: "Célbaérő Lakáskölcsön" },
  { id: "tovabblepo", label: "Továbblépő Lakáskölcsön" },
  { id: "megvalosito", label: "Megvalósító Lakáshitel" },
  { id: "banki", label: "Egyedi banki hitel" },
] as const;

export const PRIORITIES = [
  { id: "alacsony", label: "Alacsony" },
  { id: "normal", label: "Normál" },
  { id: "magas", label: "Magas" },
] as const;

export const REGULATION_CATEGORIES = [
  { id: "lakastakarek", label: "Lakástakarék" },
  { id: "lakashitel", label: "Lakáshitel" },
  { id: "allami", label: "Állami támogatás" },
  { id: "mnb", label: "MNB / JTM" },
  { id: "hirdetmeny", label: "Fundamenta hirdetmény" },
] as const;

export const IMPACTS = [
  { id: "kritikus", label: "Kritikus" },
  { id: "fontos", label: "Fontos" },
  { id: "tajekoztato", label: "Tájékoztató" },
] as const;

export const EMAIL_STATUSES = [
  { id: "elkuldve", label: "Elküldve" },
  { id: "szimulalt", label: "Szimulált" },
  { id: "hiba", label: "Hiba" },
] as const;

export const EVENT_KINDS = [
  { id: "talalkozo", label: "Találkozó" },
  { id: "konzultacio", label: "Konzultáció" },
  { id: "emlekezteto", label: "Emlékeztető" },
  { id: "jogszabaly", label: "Jogszabály" },
] as const;

export const ACTIVITY_LABELS: Record<string, string> = {
  note: "Jegyzet",
  update: "Módosítás",
  contact_created: "Ügyfél",
  contact_reassigned: "Átrendelés",
  offer_created: "Ajánlat",
  offer_status: "Ajánlat státusz",
  email_sent: "E-mail",
  reminder_created: "Emlékeztető",
  reminder_completed: "Kész",
  event_created: "Naptár",
};

export function labelOf(list: readonly { id: string; label: string }[], id: string) {
  return list.find((item) => item.id === id)?.label ?? id;
}

export function roleLabel(role: string) {
  if (role === "admin") return "Adminisztrátor";
  if (role === "mentor") return "Mentor";
  return "Mentorált";
}

export function statusTone(status: string) {
  switch (status) {
    case "uj":
    case "tervezet":
      return "bg-sky-100 text-sky-950 dark:bg-sky-950 dark:text-sky-100";
    case "egyeztetes":
    case "elkuldve":
      return "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100";
    case "ajanlat":
    case "megtekintve":
      return "bg-violet-100 text-violet-950 dark:bg-violet-950 dark:text-violet-100";
    case "szerzodes":
    case "elfogadva":
    case "aktiv":
      return "bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100";
    case "elutasitva":
    case "lezart":
      return "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-200";
    default:
      return "bg-muted text-foreground";
  }
}

export function impactTone(impact: string) {
  switch (impact) {
    case "kritikus":
      return "bg-red-100 text-red-950 dark:bg-red-950 dark:text-red-100";
    case "fontos":
      return "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100";
    default:
      return "bg-sky-100 text-sky-950 dark:bg-sky-950 dark:text-sky-100";
  }
}

export function priorityTone(priority: string) {
  switch (priority) {
    case "magas":
      return "bg-red-100 text-red-950 dark:bg-red-950 dark:text-red-100";
    case "alacsony":
      return "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-200";
    default:
      return "bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100";
  }
}
