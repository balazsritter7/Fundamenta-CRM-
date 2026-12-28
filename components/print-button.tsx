"use client";

import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button type="button" className="h-9" onClick={() => window.print()}>
      Nyomtatás / PDF
    </Button>
  );
}
