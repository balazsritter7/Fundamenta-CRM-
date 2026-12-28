import "server-only";

import { cookies, headers } from "next/headers";
import { getIdentity } from "../cursor/identity";
import { prisma } from "@/lib/prisma";

export const VIEW_COOKIE = "fundamenta_view";
export const SCOPE_COOKIE = "fundamenta_scope";

export type CrmUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  managerId: string | null;
  phone: string;
  title: string;
};

export type ViewContext = {
  viewerName: string;
  viewerEmail: string;
  simulated: boolean;
  actor: CrmUser;
  mentor: CrmUser;
  mentees: CrmUser[];
  viewRole: "mentor" | "mentee";
  canManageTeam: boolean;
  canSwitchView: boolean;
  scope: string;
};

function toUser(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  managerId: string | null;
  phone: string;
  title: string;
}): CrmUser {
  return user;
}

export async function getViewer() {
  const headerStore = await headers();
  const identity = await getIdentity(headerStore);
  if (!identity.verified || identity.kind !== "person") {
    return { name: "Vendég", email: "", simulated: true };
  }
  return {
    name: identity.name || "Bejelentkezett felhasználó",
    email: identity.email,
    simulated: identity.simulated,
  };
}

export async function getViewContext(): Promise<ViewContext> {
  const viewer = await getViewer();
  const jar = await cookies();
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  const mentor =
    users.find((user) => user.role === "admin" || user.role === "mentor") ?? users[0];
  if (!mentor) {
    throw new Error("Nincs mentor a rendszerben. Futtasd a seedet.");
  }
  const mentees = users.filter((user) => user.role === "mentee");
  const view = jar.get(VIEW_COOKIE)?.value ?? "mentor";
  const mentee = mentees.find((user) => user.id === view);
  const actor = mentee ?? mentor;
  const viewRole = mentee ? "mentee" : "mentor";
  const scope = viewRole === "mentor" ? (jar.get(SCOPE_COOKIE)?.value ?? "csapat") : actor.id;

  return {
    viewerName: viewer.name,
    viewerEmail: viewer.email,
    simulated: viewer.simulated,
    actor: toUser(actor),
    mentor: toUser(mentor),
    mentees: mentees.map(toUser),
    viewRole,
    canManageTeam: viewRole === "mentor",
    canSwitchView: true,
    scope,
  };
}

export function ownerFilter(ctx: ViewContext, requestedScope?: string) {
  if (ctx.viewRole === "mentee") {
    return { ownerId: ctx.actor.id };
  }
  const scope = requestedScope || ctx.scope || "csapat";
  if (scope === "sajat") return { ownerId: ctx.mentor.id };
  if (scope !== "csapat") {
    const allowed = ctx.mentees.some((item) => item.id === scope) || scope === ctx.mentor.id;
    if (allowed) return { ownerId: scope };
  }
  const ids = [ctx.mentor.id, ...ctx.mentees.map((item) => item.id)];
  return { ownerId: { in: ids } };
}

export function canAccessOwner(ctx: ViewContext, ownerId: string) {
  if (ctx.viewRole === "mentee") return ownerId === ctx.actor.id;
  return ownerId === ctx.mentor.id || ctx.mentees.some((item) => item.id === ownerId);
}
