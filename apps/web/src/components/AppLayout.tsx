import { House, List, Plus, Settings, TrendingUp, WalletCards, type LucideIcon } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { Button } from "./ui/button";

type NavItem = { to: string; label: string; icon: LucideIcon };

const NAV: NavItem[] = [
  { to: "/", label: "Home", icon: House },
  { to: "/activity", label: "Activity", icon: List },
  { to: "/plan", label: "Plan", icon: TrendingUp },
  { to: "/wallets", label: "Wallets", icon: WalletCards },
];

/** Bottom tab bar with a central Add button on phones; sidebar on wide screens (≥ 900px). */
export function AppLayout() {
  return (
    <div className="min-h-dvh min-[900px]:grid min-[900px]:grid-cols-[240px_1fr]">
      <aside className="hidden min-[900px]:flex flex-col gap-0.5 sticky top-0 h-dvh border-r border-border bg-card px-3.5 py-5">
        <div className="px-2.5 pb-4 text-xl font-extrabold tracking-tight">mone</div>
        {NAV.map((item) => (
          <SidebarLink key={item.to} item={item} />
        ))}
        <AddExpenseButton className="mt-3 h-auto gap-2 rounded-xl px-4 py-3 text-base font-semibold">
          <Plus className="size-4.5" aria-hidden /> Add expense
        </AddExpenseButton>
        <div className="mt-auto">
          <SidebarLink item={{ to: "/settings", label: "Settings", icon: Settings }} />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-4 px-4 pb-6 pt-2 min-[900px]:px-8">
          <Outlet />
        </main>

        <nav
          aria-label="Main"
          className="sticky bottom-0 z-10 grid grid-cols-5 items-end border-t border-border bg-card/95 px-1 pb-4 pt-1.5 backdrop-blur min-[900px]:hidden"
        >
          {NAV.slice(0, 2).map((item) => (
            <TabLink key={item.to} item={item} />
          ))}
          <AddExpenseButton className="mb-1.5 size-13 justify-self-center rounded-[18px] shadow-lg shadow-primary/35">
            <Plus className="size-6.5" strokeWidth={2.4} aria-label="Add expense" />
          </AddExpenseButton>
          {NAV.slice(2).map((item) => (
            <TabLink key={item.to} item={item} />
          ))}
        </nav>
      </div>
    </div>
  );
}

function SidebarLink({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      className={({ isActive }) =>
        `flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 font-semibold ${isActive ? "bg-accent text-primary" : "text-muted-foreground hover:bg-background"}`
      }
    >
      <item.icon size={20} aria-hidden />
      {item.label}
    </NavLink>
  );
}

function TabLink({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      className={({ isActive }) =>
        `flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${isActive ? "text-primary" : "text-muted-foreground"}`
      }
    >
      <item.icon size={22} aria-hidden />
      {item.label}
    </NavLink>
  );
}

/** Placeholder until the quick-add Expense sheet exists. */
function AddExpenseButton({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <Button disabled title="Adding expenses is coming soon" className={className}>
      {children}
    </Button>
  );
}
