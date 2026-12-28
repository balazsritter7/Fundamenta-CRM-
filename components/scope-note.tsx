import type { ViewContext } from "@/lib/session";

export function ScopeNote({ ctx }: { ctx: ViewContext }) {
  if (ctx.viewRole === "mentee") {
    return <p className="text-sm text-muted-foreground">Mentorált nézet: csak {ctx.actor.name} saját ügyfelei, ajánlatai és teendői.</p>;
  }
  if (ctx.scope === "sajat") {
    return <p className="text-sm text-muted-foreground">Mentor nézet: csak a saját ügyfelek.</p>;
  }
  if (ctx.scope !== "csapat") {
    const mentee = ctx.mentees.find((item) => item.id === ctx.scope);
    return <p className="text-sm text-muted-foreground">Mentor nézet: {mentee?.name ?? "kiválasztott mentorált"} állománya.</p>;
  }
  return <p className="text-sm text-muted-foreground">Mentor nézet: teljes csapat, saját és mentorált állomány együtt.</p>;
}
