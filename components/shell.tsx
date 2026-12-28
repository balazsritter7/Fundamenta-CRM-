"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  Calculator,
  CalendarDays,
  LayoutDashboard,
  Mail,
  Menu,
  Scale,
  Search,
  Users,
  UsersRound,
} from "lucide-react";
import { setScope, setViewRole } from "@/actions/view";
import { ThemeToggle } from "@/components/theme-toggle";
import { NativeSelect } from "@/components/native-select";
import { roleLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ViewContext } from "@/lib/session";

const NAV = [
  { href: "/", label: "Áttekintés", icon: LayoutDashboard },
  { href: "/mentoraltak", label: "Mentoráltak", icon: UsersRound, mentorOnly: true },
  { href: "/ugyfelek", label: "Ügyfelek", icon: Users },
  { href: "/kalkulator", label: "Kalkulátor", icon: Calculator },
  { href: "/ajanlatok", label: "Ajánlatok", icon: Calculator },
  { href: "/emailek", label: "E-mailek", icon: Mail },
  { href: "/emlekeztetok", label: "Emlékeztetők", icon: Bell },
  { href: "/naptar", label: "Naptár", icon: CalendarDays },
  { href: "/torvenymodositasok", label: "Törvénymódosítások", icon: Scale },
];

export function Shell({ ctx, children }: { ctx: ViewContext; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="app-shell min-h-dvh md:grid md:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="no-print hidden bg-sidebar text-sidebar-foreground md:flex md:min-h-dvh md:flex-col">
        <SidebarBody ctx={ctx} pathname={pathname} />
      </aside>
      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur md:px-8">
          <button
            type="button"
            className="grid size-9 place-items-center rounded-lg border bg-card md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Menü megnyitása"
          >
            <Menu className="size-4" />
          </button>
          <form action="/kereses" className="relative min-w-0 flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              placeholder="Keresés ügyfelek, ajánlatok között"
              className="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              aria-label="Keresés"
            />
          </form>
          {ctx.canSwitchView ? (
            <div className="hidden items-center gap-2 lg:flex">
              <RoleSwitch key={`header-${ctx.viewRole}-${ctx.actor.id}`} ctx={ctx} selectId="view-switch-header" />
            </div>
          ) : null}
          <ThemeToggle />
        </header>
        <main className="px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
      {open ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Menü bezárása" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-sidebar text-sidebar-foreground shadow-xl">
            <SidebarBody ctx={ctx} pathname={pathname} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      ) : null}
    </div>
  );
}

function RoleSwitch({ ctx, selectId }: { ctx: ViewContext; selectId: string }) {
  return (
    <form action={setViewRole} className="flex items-center gap-2">
      <label className="text-xs text-muted-foreground" htmlFor={selectId}>
        Szerepkör / nézet
      </label>
      <NativeSelect
        id={selectId}
        name="view"
        value={ctx.viewRole === "mentor" ? "mentor" : ctx.actor.id}
        className="h-9 w-full max-w-52"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        <option value="mentor">Mentor (teljes csapat + saját)</option>
        {ctx.mentees.map((mentee) => (
          <option key={mentee.id} value={mentee.id}>
            Mentorált: {mentee.name}
          </option>
        ))}
      </NativeSelect>
    </form>
  );
}

function SidebarBody({
  ctx,
  pathname,
  onNavigate,
}: {
  ctx: ViewContext;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <>
      <Link href="/" onClick={onNavigate} className="flex items-center gap-3 px-4 py-5">
        <span className="grid size-9 place-items-center rounded-xl bg-sidebar-primary font-display text-lg text-sidebar-primary-foreground">
          F
        </span>
        <span>
          <span className="block font-display text-xl leading-none">Fundamenta</span>
          <span className="mt-1 block text-xs text-sidebar-foreground/70">Lakáskassza CRM</span>
        </span>
      </Link>
      <div className="px-3 pb-3">
        {ctx.canSwitchView ? (
          <RoleSwitch key={`sidebar-${ctx.viewRole}-${ctx.actor.id}`} ctx={ctx} selectId="view-switch-sidebar" />
        ) : null}
        {ctx.viewRole === "mentor" ? (
          <form action={setScope} className="mt-2">
            <NativeSelect
              key={ctx.scope}
              name="scope"
              value={ctx.scope}
              className="h-9 w-full bg-sidebar-accent text-sidebar-accent-foreground"
              onChange={(event) => event.currentTarget.form?.requestSubmit()}
              aria-label="Hatókör"
            >
              <option value="csapat">Teljes csapat</option>
              <option value="sajat">Csak saját</option>
              {ctx.mentees.map((mentee) => (
                <option key={mentee.id} value={mentee.id}>
                  {mentee.name}
                </option>
              ))}
            </NativeSelect>
          </form>
        ) : (
          <p className="mt-2 text-xs text-sidebar-foreground/70">Csak a saját ügyfelek látszanak.</p>
        )}
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Főmenü">
        {NAV.filter((item) => !item.mentorOnly || ctx.viewRole === "mentor").map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/80 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border p-4">
        <p className="truncate text-sm font-medium">{ctx.actor.name}</p>
        <p className="truncate text-xs text-sidebar-foreground/70">{ctx.actor.email}</p>
        <p className="mt-1 text-xs text-sidebar-foreground/60">{roleLabel(ctx.actor.role)}</p>
        {ctx.simulated ? (
          <p className="mt-2 text-[11px] leading-4 text-sidebar-foreground/55">
            Helyi előnézet: a Grok Bot néző szimulált. A nézetváltó a CRM jogosultságokat mutatja.
          </p>
        ) : (
          <p className="mt-2 text-[11px] leading-4 text-sidebar-foreground/55">Belépve: {ctx.viewerName}</p>
        )}
      </div>
    </>
  );
}
