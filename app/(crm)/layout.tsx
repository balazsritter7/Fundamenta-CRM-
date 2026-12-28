import { Shell } from "@/components/shell";
import { getViewContext } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getViewContext();
  return <Shell ctx={ctx}>{children}</Shell>;
}
