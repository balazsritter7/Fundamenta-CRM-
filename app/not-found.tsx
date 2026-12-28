import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-start justify-center px-6">
      <p className="text-sm text-muted-foreground">404</p>
      <h1 className="mt-2 font-display text-4xl">Ez az oldal nincs meg</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        A keresett ügyfél, ajánlat vagy cím nem található, vagy a jelenlegi nézetben nincs jogosultságod hozzá.
      </p>
      <Link href="/" className={cn(buttonVariants(), "mt-6 h-9")}>
        Vissza az áttekintéshez
      </Link>
    </main>
  );
}
