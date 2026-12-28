import { Shell } from "@/components/shell";
import { CrmAccessError, getViewContext } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  try {
    const ctx = await getViewContext();
    return <Shell ctx={ctx}>{children}</Shell>;
  } catch (error) {
    if (error instanceof CrmAccessError) {
      return (
        <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6">
          <h1 className="font-display text-2xl">Nincs hozzáférés</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{error.message}</p>
        </main>
      );
    }
    throw error;
  }
}
