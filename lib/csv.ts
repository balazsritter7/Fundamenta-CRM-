import { fold } from "@/lib/search";

export function toCsv(rows: string[][]) {
  const escape = (value: string) => {
    if (/[",\n\r]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
    return value;
  };
  return rows.map((row) => row.map((cell) => escape(cell ?? "")).join(",")).join("\r\n");
}

export function parseCsv(input: string) {
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === ",") {
      row.push(cell);
      cell = "";
      continue;
    }
    if (char === "\n") {
      row.push(cell);
      cell = "";
      if (row.some((value) => value.trim() !== "")) rows.push(row);
      row = [];
      continue;
    }
    cell += char;
  }

  row.push(cell);
  if (row.some((value) => value.trim() !== "")) rows.push(row);
  return rows;
}

const HEADER_MAP: Record<string, string> = {
  nev: "name",
  name: "name",
  email: "email",
  telefon: "phone",
  phone: "phone",
  varos: "city",
  city: "city",
  forras: "source",
  source: "source",
  cimkek: "tags",
  tags: "tags",
  jegyzet: "notes",
  notes: "notes",
  statusz: "status",
  status: "status",
  cel: "goal",
  goal: "goal",
};

export type CsvContact = {
  name: string;
  email: string;
  phone: string;
  city: string;
  source: string;
  tags: string;
  notes: string;
  status: string;
  goal: string;
};

export function contactsFromCsv(input: string): { rows: CsvContact[]; error?: string } {
  const table = parseCsv(input);
  if (table.length < 2) {
    return { rows: [], error: "A CSV-ben legyen fejléc és legalább egy sor." };
  }
  const headers = table[0].map((header) => HEADER_MAP[fold(header.trim())] ?? "");
  if (!headers.includes("name")) {
    return { rows: [], error: "A fejlécben szerepelnie kell a Név oszlopnak." };
  }
  const rows = table.slice(1, 501).map((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((key, index) => {
      if (key) record[key] = (cells[index] ?? "").trim();
    });
    return {
      name: record.name ?? "",
      email: record.email ?? "",
      phone: record.phone ?? "",
      city: record.city ?? "",
      source: record.source ?? "",
      tags: record.tags ?? "",
      notes: record.notes ?? "",
      status: record.status ?? "uj",
      goal: record.goal ?? "",
    };
  });
  return { rows: rows.filter((row) => row.name) };
}
