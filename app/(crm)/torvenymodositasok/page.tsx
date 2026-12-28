import { deleteRegulation, saveRegulation } from "@/actions/regulations";
import { PageHeader, Panel, Pill } from "@/components/chrome";
import { Field } from "@/components/field";
import { NativeSelect } from "@/components/native-select";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { IMPACTS, REGULATION_CATEGORIES, impactTone, labelOf } from "@/lib/constants";
import { formatDate, toDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getViewContext } from "@/lib/session";
import { safeHttpUrl } from "@/lib/urls";

export const metadata = { title: "Törvénymódosítások" };

export default async function RegulationsPage() {
  const ctx = await getViewContext();
  const items = await prisma.regulation.findMany({
    where: ctx.canManageTeam ? {} : { published: true },
    orderBy: { effectiveDate: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Törvénymódosítások"
        description={
          ctx.canManageTeam
            ? "Mentor jogszabályfigyelő: kategória, hatás, forrás és hatálybalépés. A dátum megjelenik a naptárban."
            : "A mentor által közzétett változások. A mentorált nézet csak olvasható."
        }
      />

      <div className="grid gap-4">
        {items.map((item) => (
          <Panel key={item.id} title={item.title} description={item.summary}>
            <div className="mb-3 flex flex-wrap gap-2">
              <Pill className={impactTone(item.impact)}>{labelOf(IMPACTS, item.impact)}</Pill>
              <Pill className="bg-muted">{labelOf(REGULATION_CATEGORIES, item.category)}</Pill>
              <span className="text-sm text-muted-foreground">Hatálybalépés: {formatDate(item.effectiveDate)}</span>
            </div>
            <p className="text-sm leading-6">{item.body}</p>
            {safeHttpUrl(item.sourceUrl) ? (
              <a href={safeHttpUrl(item.sourceUrl) ?? undefined} className="mt-2 inline-block text-sm underline-offset-4 hover:underline" target="_blank" rel="noreferrer">
                Forrás
              </a>
            ) : null}
            {ctx.canManageTeam ? (
              <div className="mt-4 space-y-3">
                <form action={saveRegulation} className="grid gap-2 md:grid-cols-2">
                  <input type="hidden" name="id" value={item.id} />
                  <Field label="Cím"><Input name="title" defaultValue={item.title} /></Field>
                  <Field label="Hatálybalépés"><Input name="effectiveDate" type="date" defaultValue={toDateInput(item.effectiveDate)} /></Field>
                  <Field label="Kategória">
                    <NativeSelect name="category" defaultValue={item.category}>
                      {REGULATION_CATEGORIES.map((category) => (
                        <option key={category.id} value={category.id}>{category.label}</option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field label="Hatás">
                    <NativeSelect name="impact" defaultValue={item.impact}>
                      {IMPACTS.map((impact) => (
                        <option key={impact.id} value={impact.id}>{impact.label}</option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <div className="md:col-span-2">
                    <Field label="Összefoglaló"><Input name="summary" defaultValue={item.summary} /></Field>
                  </div>
                  <div className="md:col-span-2">
                    <Field label="Részletek"><Textarea name="body" defaultValue={item.body} /></Field>
                  </div>
                  <Field label="Forrás URL"><Input name="sourceUrl" defaultValue={item.sourceUrl} /></Field>
                  <Button type="submit" variant="outline" className="h-9">Mentés</Button>
                </form>
                <ConfirmButton action={deleteRegulation} fields={{ id: item.id }} label="Törlés" confirm="Törlöd ezt a tételt?" />
              </div>
            ) : null}
          </Panel>
        ))}
      </div>

      {ctx.canManageTeam ? (
        <Panel title="Új tétel">
          <form action={saveRegulation} className="grid gap-3 md:grid-cols-2">
            <Field label="Cím"><Input name="title" required /></Field>
            <Field label="Hatálybalépés"><Input name="effectiveDate" type="date" required /></Field>
            <Field label="Kategória">
              <NativeSelect name="category" defaultValue="lakashitel">
                {REGULATION_CATEGORIES.map((category) => (
                  <option key={category.id} value={category.id}>{category.label}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Hatás">
              <NativeSelect name="impact" defaultValue="fontos">
                {IMPACTS.map((impact) => (
                  <option key={impact.id} value={impact.id}>{impact.label}</option>
                ))}
              </NativeSelect>
            </Field>
            <div className="md:col-span-2">
              <Field label="Összefoglaló"><Input name="summary" required /></Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Részletek"><Textarea name="body" /></Field>
            </div>
            <Field label="Forrás URL"><Input name="sourceUrl" /></Field>
            <Button type="submit" className="h-9">Közzététel</Button>
          </form>
        </Panel>
      ) : null}
    </div>
  );
}
