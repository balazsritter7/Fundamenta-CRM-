import Link from "next/link";
import { saveContact, importContacts } from "@/actions/contacts";
import { EmptyState, PageHeader, Pill } from "@/components/chrome";
import { Field } from "@/components/field";
import { NativeSelect } from "@/components/native-select";
import { ScopeNote } from "@/components/scope-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CONTACT_STATUSES, labelOf, statusTone } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { fold, hasTag, splitTags } from "@/lib/search";
import { getViewContext, ownerFilter } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Ügyfelek" };

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; statusz?: string; cimke?: string; hatokor?: string }>;
}) {
  const ctx = await getViewContext();
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const status = params.statusz?.trim() ?? "";
  const tag = params.cimke?.trim() ?? "";
  const where = ownerFilter(ctx, params.hatokor);

  const all = await prisma.contact.findMany({ where, select: { tags: true } });
  const tags = [...new Set(all.flatMap((item) => splitTags(item.tags)))].sort((a, b) => a.localeCompare(b, "hu"));

  let contacts = await prisma.contact.findMany({
    where: {
      ...where,
      ...(q ? { searchText: { contains: fold(q) } } : {}),
      ...(status ? { status } : {}),
    },
    include: { owner: true },
    orderBy: { updatedAt: "desc" },
  });
  if (tag) contacts = contacts.filter((contact) => hasTag(contact.tags, tag));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ügyfelek"
        description="Lakáscél, státusz, tanácsadó és idővonal. CSV export és import a Weblo CRM mintájára."
        action={
          <>
            <a className={cn(buttonVariants({ variant: "outline" }), "h-9")} href="/api/ugyfelek/export?sablon=1">
              CSV sablon
            </a>
            <a className={cn(buttonVariants({ variant: "outline" }), "h-9")} href="/api/ugyfelek/export">
              CSV export
            </a>
          </>
        }
      />
      <ScopeNote ctx={ctx} />

      <form method="get" className="grid gap-2 rounded-2xl border bg-card p-3 md:grid-cols-[minmax(0,1fr)_11rem_11rem_auto]">
        <Input name="q" defaultValue={q} placeholder="Név, e-mail, telefon, város, jegyzet" className="h-9 bg-background" />
        <NativeSelect name="statusz" defaultValue={status}>
          <option value="">Minden státusz</option>
          {CONTACT_STATUSES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect name="cimke" defaultValue={tag}>
          <option value="">Minden címke</option>
          {tags.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline" className="h-9">
          Szűrés
        </Button>
      </form>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="rounded-2xl border bg-card">
          {contacts.length === 0 ? (
            <div className="p-6">
              <EmptyState title="Nincs ügyfél" body="Vegyél fel új ügyfelet, vagy importálj CSV-t." />
            </div>
          ) : (
            <ul className="divide-y">
              {contacts.map((contact) => (
                <li key={contact.id}>
                  <Link href={`/ugyfelek/${contact.id}`} className="flex flex-col gap-2 px-4 py-3 hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between">
                    <span>
                      <span className="block font-medium">{contact.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {contact.city || "—"} · {contact.owner.name} · {formatDate(contact.updatedAt)}
                      </span>
                    </span>
                    <Pill className={statusTone(contact.status)}>{labelOf(CONTACT_STATUSES, contact.status)}</Pill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-4">
          <form action={saveContact} className="space-y-3 rounded-2xl border bg-card p-4">
            <h2 className="font-display text-xl">Új ügyfél</h2>
            <Field label="Név"><Input name="name" required /></Field>
            <Field label="E-mail"><Input name="email" type="email" /></Field>
            <Field label="Telefon"><Input name="phone" /></Field>
            <Field label="Város"><Input name="city" /></Field>
            <Field label="Lakáscél"><Input name="goal" /></Field>
            <Field label="Forrás"><Input name="source" /></Field>
            <Field label="Címkék"><Input name="tags" placeholder="vesszővel elválasztva" /></Field>
            <Field label="Státusz">
              <NativeSelect name="status" defaultValue="uj">
                {CONTACT_STATUSES.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </NativeSelect>
            </Field>
            {ctx.canManageTeam ? (
              <Field label="Tanácsadó">
                <NativeSelect name="ownerId" defaultValue={ctx.actor.id}>
                  <option value={ctx.mentor.id}>{ctx.mentor.name} (mentor)</option>
                  {ctx.mentees.map((mentee) => (
                    <option key={mentee.id} value={mentee.id}>{mentee.name}</option>
                  ))}
                </NativeSelect>
              </Field>
            ) : null}
            <Button type="submit" className="h-9">Mentés</Button>
          </form>

          <form action={importContacts} className="space-y-3 rounded-2xl border bg-card p-4">
            <h2 className="font-display text-xl">CSV import</h2>
            <textarea name="csv" rows={6} className="w-full rounded-lg border bg-background p-2 text-sm" placeholder="Név,E-mail,Telefon,..." />
            <Button type="submit" variant="outline" className="h-9">Importálás</Button>
          </form>
        </div>
      </section>
    </div>
  );
}
