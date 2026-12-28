const TIME_ZONE = "Europe/Budapest";

export function parseDateInput(value: string | null | undefined) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toDateInput(value: Date | string | null | undefined) {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function todayInput(now = new Date()) {
  return toDateInput(now);
}

export function addDays(isoDate: string, days: number) {
  const date = parseDateInput(isoDate);
  if (!date) return isoDate;
  date.setUTCDate(date.getUTCDate() + days);
  return toDateInput(date);
}

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatLongDate(value: Date = new Date()) {
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: TIME_ZONE,
    dateStyle: "full",
  }).format(value);
}

export function greeting(now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("hu-HU", {
      timeZone: TIME_ZONE,
      hour: "numeric",
      hourCycle: "h23",
    }).format(now),
  );
  if (hour < 10) return "Jó reggelt";
  if (hour < 18) return "Jó napot";
  return "Jó estét";
}

export function formatHuf(value: number) {
  return new Intl.NumberFormat("hu-HU", {
    style: "currency",
    currency: "HUF",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number) {
  return `${value.toLocaleString("hu-HU", { maximumFractionDigits: 2 })} %`;
}

export function formatHufOrEmpty(value: number) {
  if (!value) return "Nincs megadva";
  return formatHuf(value);
}

export function dueLabel(value: Date | string | null | undefined, now = new Date()) {
  if (!value) return "Nincs határidő";
  const day = toDateInput(value);
  const today = todayInput(now);
  if (day < today) return `Lejárt · ${formatDate(value)}`;
  if (day === today) return "Ma";
  if (day === addDays(today, 1)) return "Holnap";
  return formatDate(value);
}

export function isOverdue(value: Date | string | null | undefined, completed = false, now = new Date()) {
  if (!value || completed) return false;
  return toDateInput(value) < todayInput(now);
}

export function websiteHref(value: string) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

export function displayHost(value: string) {
  return value.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

/** Magyar névsorrend: a keresztnév az utolsó tag. */
export function givenName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.at(-1) || name;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("hu-HU") ?? "");
  return letters.join("") || "F";
}
