import { toCsv } from "@/lib/csv";
import { prisma } from "@/lib/prisma";
import { getViewContext, ownerFilter } from "@/lib/session";
import { getIdentity } from "../../../../cursor/identity";

export async function GET(request: Request) {
  const identity = await getIdentity(request);
  if (!identity.verified) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: { "cache-control": "private, no-store" } });
  }
  const ctx = await getViewContext();
  const url = new URL(request.url);
  if (url.searchParams.get("sablon") === "1") {
    const csv = toCsv([["Név", "E-mail", "Telefon", "Város", "Forrás", "Címkék", "Jegyzet", "Státusz", "Cél"]]);
    return new Response(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": "attachment; filename=ugyfelek-sablon.csv",
        "cache-control": "private, no-store",
      },
    });
  }
  const contacts = await prisma.contact.findMany({
    where: ownerFilter(ctx),
    include: { owner: true },
    orderBy: { name: "asc" },
  });
  const csv = toCsv([
    ["Név", "E-mail", "Telefon", "Város", "Forrás", "Címkék", "Jegyzet", "Státusz", "Cél", "Tanácsadó"],
    ...contacts.map((item) => [
      item.name,
      item.email,
      item.phone,
      item.city,
      item.source,
      item.tags,
      item.notes,
      item.status,
      item.goal,
      item.owner.name,
    ]),
  ]);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": "attachment; filename=ugyfelek.csv",
      "cache-control": "private, no-store",
    },
  });
}
