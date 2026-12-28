"use server";

import { cookies } from "next/headers";
import { refreshCrm } from "@/lib/refresh";
import { SCOPE_COOKIE, VIEW_COOKIE, getViewContext } from "@/lib/session";

const cookieOptions = {
  path: "/",
  sameSite: "lax" as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};

export async function setViewRole(formData: FormData) {
  const ctx = await getViewContext();
  if (!ctx.canSwitchView) return;
  const value = String(formData.get("view") ?? "mentor");
  const jar = await cookies();
  if (value === "mentor") {
    jar.set(VIEW_COOKIE, "mentor", cookieOptions);
    jar.set(SCOPE_COOKIE, "csapat", cookieOptions);
  } else if (ctx.mentees.some((item) => item.id === value)) {
    jar.set(VIEW_COOKIE, value, cookieOptions);
    jar.set(SCOPE_COOKIE, value, cookieOptions);
  }
  refreshCrm();
}

export async function setScope(formData: FormData) {
  const ctx = await getViewContext();
  if (!ctx.canSwitchView || ctx.viewRole !== "mentor") return;
  const scope = String(formData.get("scope") ?? "csapat");
  const allowed =
    scope === "csapat" ||
    scope === "sajat" ||
    ctx.mentees.some((item) => item.id === scope);
  if (!allowed) return;
  const jar = await cookies();
  jar.set(SCOPE_COOKIE, scope, cookieOptions);
  refreshCrm();
}
