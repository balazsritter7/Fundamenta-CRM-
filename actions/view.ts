"use server";

import { cookies } from "next/headers";
import { refreshCrm } from "@/lib/refresh";
import { SCOPE_COOKIE, VIEW_COOKIE, getViewContext } from "@/lib/session";

export async function setViewRole(formData: FormData) {
  const value = String(formData.get("view") ?? "mentor");
  const ctx = await getViewContext();
  const jar = await cookies();
  if (value === "mentor") {
    jar.set(VIEW_COOKIE, "mentor", { path: "/", sameSite: "lax" });
    jar.set(SCOPE_COOKIE, "csapat", { path: "/", sameSite: "lax" });
  } else if (ctx.mentees.some((item) => item.id === value)) {
    jar.set(VIEW_COOKIE, value, { path: "/", sameSite: "lax" });
    jar.set(SCOPE_COOKIE, value, { path: "/", sameSite: "lax" });
  }
  refreshCrm();
}

export async function setScope(formData: FormData) {
  const ctx = await getViewContext();
  if (ctx.viewRole !== "mentor") return;
  const scope = String(formData.get("scope") ?? "csapat");
  const allowed =
    scope === "csapat" ||
    scope === "sajat" ||
    ctx.mentees.some((item) => item.id === scope);
  if (!allowed) return;
  const jar = await cookies();
  jar.set(SCOPE_COOKIE, scope, { path: "/", sameSite: "lax" });
  refreshCrm();
}
