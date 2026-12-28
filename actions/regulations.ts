"use server";

import { parseDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { refreshCrm } from "@/lib/refresh";
import { getViewContext } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function saveRegulation(formData: FormData) {
  const ctx = await getViewContext();
  if (!ctx.canManageTeam) throw new Error("Jogszabályt a mentor rögzíthet.");
  const id = text(formData, "id");
  const effectiveDate = parseDateInput(text(formData, "effectiveDate"));
  if (!effectiveDate) throw new Error("A hatálybalépés dátuma kötelező.");
  const data = {
    title: text(formData, "title"),
    summary: text(formData, "summary"),
    body: text(formData, "body"),
    category: text(formData, "category") || "lakashitel",
    impact: text(formData, "impact") || "tajekoztato",
    sourceUrl: text(formData, "sourceUrl"),
    effectiveDate,
    published: true,
    authorId: ctx.mentor.id,
  };
  if (!data.title || !data.summary) throw new Error("A cím és az összefoglaló kötelező.");
  if (id) await prisma.regulation.update({ where: { id }, data });
  else await prisma.regulation.create({ data });
  refreshCrm();
}

export async function deleteRegulation(formData: FormData) {
  const ctx = await getViewContext();
  if (!ctx.canManageTeam) throw new Error("Jogszabályt a mentor törölhet.");
  const id = text(formData, "id");
  await prisma.regulation.delete({ where: { id } });
  refreshCrm();
}
