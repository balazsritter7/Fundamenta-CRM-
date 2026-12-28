"use client";

import { Button } from "@/components/ui/button";

export default function CrmError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-16">
      <h1 className="font-display text-4xl">Nem sikerült betölteni</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Az oldal hibára futott. Ha most mentettél valamit, a többi adat ettől még a helyén lehet. Próbáld újra.
      </p>
      <Button type="button" className="mt-6 h-9" onClick={() => reset()}>
        Újrapróbálom
      </Button>
    </div>
  );
}
