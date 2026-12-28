"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyButton({ text }: { text: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.success("Vágólapra másolva");
        } catch {
          toast.error("A másolás nem sikerült");
        }
      }}
    >
      Másolás
    </Button>
  );
}
