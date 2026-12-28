"use client";

import { Button } from "@/components/ui/button";

export function ConfirmButton({
  action,
  fields,
  label,
  confirm,
  pendingLabel = "Törlés…",
}: {
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  label: string;
  confirm: string;
  pendingLabel?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(confirm)) event.preventDefault();
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" variant="destructive" size="sm">
        <span className="group-disabled:hidden">{label}</span>
        <span className="hidden group-disabled:inline">{pendingLabel}</span>
      </Button>
    </form>
  );
}
