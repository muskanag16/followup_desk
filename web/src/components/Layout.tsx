import clsx from 'clsx';
import { LayoutDashboard, ListChecks, Plug, Users, type LucideIcon } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useStats } from '../lib/queries';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const nav: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/leads', label: 'Leads', icon: Users },
  { to: '/follow-ups', label: 'Follow-ups', icon: ListChecks },
  { to: '/connect', label: 'Connect Claude', icon: Plug },
];

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <img src="/favicon.svg" alt="" className="size-7" />
      <span className="text-base font-semibold tracking-tight text-slate-900">FollowUpDesk</span>
    </div>
  );
}

function NavItems({ overdue, mobile = false }: { overdue: number; mobile?: boolean }) {
  return (
    <>
      {nav.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            clsx(
              'flex items-center gap-2.5 rounded-lg text-sm font-medium transition-colors',
              mobile ? 'shrink-0 px-3 py-1.5' : 'px-3 py-2',
              isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )
          }
        >
          <Icon className="size-4" />
          {label}
          {to === '/follow-ups' && overdue > 0 && (
            <span className="ml-auto rounded-full bg-rose-100 px-1.5 text-xs font-semibold text-rose-700">{overdue}</span>
          )}
        </NavLink>
      ))}
    </>
  );
}

export function Layout() {
  const { data: stats } = useStats();
  const overdue = stats?.overdueFollowUps ?? 0;

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:fixed lg:inset-y-0 lg:flex">
        <div className="px-2">
          <Logo />
        </div>
        <nav className="mt-8 flex flex-col gap-1">
          <NavItems overdue={overdue} />
        </nav>
        <div className="mt-auto flex items-center gap-2 px-2 text-xs text-slate-500">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
          Live — changes from Claude appear automatically
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur lg:hidden">
        <div className="px-4 pt-3">
          <Logo />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
          <NavItems overdue={overdue} mobile />
        </nav>
      </header>

      <main className="min-w-0 flex-1 lg:pl-60">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
