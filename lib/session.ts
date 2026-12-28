import "server-only";

import { cookies, headers } from "next/headers";
import { getIdentity } from "../cursor/identity";
import { prisma } from "@/lib/prisma";

export const VIEW_COOKIE = "fundamenta_view";
export const SCOPE_COOKIE = "fundamenta_scope";

export class CrmAccessError extends Error {
  readonly status: 401 | 403;

  constructor(status: 401 | 403, message: string) {
    super(message);
    this.name = "CrmAccessError";
    this.status = status;
  }
}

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

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function getViewer() {
  const headerStore = await headers();
  const identity = await getIdentity(headerStore);
  if (!identity.verified || identity.kind !== "person") {
    return { name: "Vendég", email: "", simulated: true, verified: false as const, sub: "", emailVerified: false };
  }
  return {
    name: identity.name || "Bejelentkezett felhasználó",
    email: identity.email,
    simulated: identity.simulated,
    verified: true as const,
    sub: identity.sub,
    emailVerified: identity.emailVerified,
  };
}

async function bindIdentity(userId: string, sub: string) {
  const taken = await prisma.user.findUnique({ where: { identitySub: sub } });
  if (taken && taken.id !== userId) return taken;
  const current = await prisma.user.findUnique({ where: { id: userId } });
  if (!current) return null;
  if (current.identitySub && current.identitySub !== sub) return null;
  if (current.identitySub === sub) return current;
  try {
    return await prisma.user.update({
      where: { id: userId },
      data: { identitySub: sub },
    });
  } catch {
    return prisma.user.findUnique({ where: { identitySub: sub } });
  }
}

async function resolveSignedInUser(sub: string, email: string, emailVerified: boolean) {
  const bySub = await prisma.user.findUnique({ where: { identitySub: sub } });
  if (bySub) return bySub;

  if (emailVerified && email) {
    const users = await prisma.user.findMany();
    const matched = users.find((user) => normalizeEmail(user.email) === normalizeEmail(email));
    if (matched) return bindIdentity(matched.id, sub);
  }

  const mentor = await prisma.user.findFirst({
    where: { OR: [{ role: "admin" }, { role: "mentor" }] },
    orderBy: { createdAt: "asc" },
  });
  if (mentor && !mentor.identitySub) {
    return bindIdentity(mentor.id, sub);
  }
  return null;
}

export async function getViewContext(): Promise<ViewContext> {
  const viewer = await getViewer();
  if (!viewer.verified) {
    throw new CrmAccessError(401, "A CRM használatához bejelentkezés szükséges.");
  }

  const jar = await cookies();
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  const mentor =
    users.find((user) => user.role === "admin" || user.role === "mentor") ?? users[0];
  if (!mentor) {
    throw new Error("Nincs mentor a rendszerben. Futtasd a seedet.");
  }
  const mentees = users.filter((user) => user.role === "mentee");

  const signedIn = viewer.simulated
    ? mentor
    : await resolveSignedInUser(viewer.sub, viewer.email, viewer.emailVerified);
  if (!signedIn) {
    throw new CrmAccessError(403, "Ehhez a fiókhoz nincs CRM szerepkör rendelve.");
  }

  const signedInIsMentor = signedIn.id === mentor.id || signedIn.role === "admin" || signedIn.role === "mentor";
  const canSwitchView = viewer.simulated || signedInIsMentor;

  let viewRole: "mentor" | "mentee" = signedInIsMentor ? "mentor" : "mentee";
  let actor = signedInIsMentor ? mentor : signedIn;

  if (canSwitchView) {
    const view = jar.get(VIEW_COOKIE)?.value ?? "mentor";
    const mentee = mentees.find((user) => user.id === view);
    if (mentee) {
      actor = mentee;
      viewRole = "mentee";
    } else {
      actor = mentor;
      viewRole = "mentor";
    }
  }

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
    canSwitchView,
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
