import {
  Award,
  BookOpenText,
  Bot,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Search,
  Settings2,
  ShieldCheck,
  Trophy,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { useMemo, useState, type ComponentType } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useI18n, type TranslationKey } from '@/i18n';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/overlays';
import { cn, initials } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { useUiStore } from '@/store/ui';
import { Wordmark } from './brand';
import { LanguageSelector } from './language-selector';

interface NavItem {
  to: string;
  label: TranslationKey;
  icon: ComponentType<{ className?: string }>;
  end?: boolean;
}

const navGroups: Array<{ title: TranslationKey; items: NavItem[] }> = [
  {
    title: 'nav.sectionLearn',
    items: [
      { to: '/app', label: 'nav.dashboard', icon: LayoutDashboard, end: true },
      { to: '/app/paths', label: 'nav.paths', icon: BookOpenText },
      { to: '/app/teacher', label: 'nav.teacher', icon: Bot },
      { to: '/app/examiner', label: 'nav.examiner', icon: GraduationCap },
      { to: '/app/projects', label: 'nav.projects', icon: FolderKanban },
    ],
  },
  {
    title: 'nav.sectionProgress',
    items: [
      { to: '/app/achievements', label: 'nav.achievements', icon: Award },
      { to: '/app/leaderboard', label: 'nav.leaderboard', icon: Trophy },
      { to: '/app/friends', label: 'nav.friends', icon: UsersRound },
    ],
  },
  {
    title: 'nav.sectionAccount',
    items: [
      { to: '/app/profile', label: 'nav.profile', icon: UserRound },
      { to: '/app/settings', label: 'nav.settings', icon: Settings2 },
      { to: '/app/admin', label: 'nav.admin', icon: ShieldCheck },
    ],
  },
];

const allNavItems = navGroups.flatMap((group) => group.items);

function NavList({ collapsed, onNavigate, showAdmin }: { collapsed: boolean; onNavigate?: () => void; showAdmin: boolean }) {
  const { t } = useI18n();
  const groups = showAdmin
    ? navGroups
    : navGroups.map((group) => ({ ...group, items: group.items.filter((item) => item.to !== '/app/admin') }));
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.title}>
          {!collapsed ? <p className="tmw-eyebrow mb-2 px-3">{t(group.title)}</p> : <div className="mx-3 mb-3 border-t border-line" />}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={collapsed ? t(item.label) : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-tight px-3 py-2.5 text-sm font-semibold transition-colors',
                        collapsed ? 'justify-center' : '',
                        isActive ? 'bg-navy text-on-navy' : 'text-muted hover:bg-navy-soft hover:text-navy',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed ? <span className="truncate">{t(item.label)}</span> : null}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function SearchDialog({ open, onOpenChange, showAdmin }: { open: boolean; onOpenChange: (value: boolean) => void; showAdmin: boolean }) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const items = useMemo(
    () => (showAdmin ? allNavItems : allNavItems.filter((item) => item.to !== '/app/admin')),
    [showAdmin],
  );
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return items.slice(0, 5);
    return items.filter((item) => t(item.label).toLowerCase().includes(term));
  }, [query, t, items]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="w-9 justify-center px-0 text-muted sm:w-48 sm:justify-start sm:px-3"
          aria-label={t('shell.jumpToSection')}
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden truncate sm:inline">{t('shell.searchPlaceholder')}</span>
        </Button>
      </DialogTrigger>
      <DialogContent title={t('shell.jumpToSection')} className="max-w-xl">
        <label htmlFor="shell-search" className="sr-only">{t('shell.searchPlaceholder')}</label>
        <input
          id="shell-search"
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('shell.searchPlaceholder')}
          className="w-full rounded-tight border border-line-strong bg-surface px-3 py-2.5 text-sm focus:border-navy focus:outline-none"
        />
        <ul className="mt-4 max-h-72 divide-y divide-line overflow-y-auto">
          {results.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={() => onOpenChange(false)}
                  className="flex items-center gap-3 py-3 text-sm font-semibold text-ink hover:text-navy"
                >
                  <Icon className="h-4 w-4 text-muted" />
                  {t(item.label)}
                </Link>
              </li>
            );
          })}
          {results.length === 0 ? <li className="py-4 text-sm text-muted">{t('state.empty.title')}</li> : null}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function AppShell() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { sidebarCollapsed, toggleSidebar, mobileNavOpen, setMobileNavOpen } = useUiStore();
  const { session, verification, clearSession } = useAuthStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const user = session?.user;
  const showAdmin =
    verification === 'verified' &&
    (user?.role === 'Admin' || user?.role === 'Owner');

  const signOut = () => {
    clearSession();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-cream">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden border-r border-line bg-paper transition-[width] duration-200 lg:flex lg:flex-col',
          sidebarCollapsed ? 'w-[76px]' : 'w-[var(--tmw-sidebar)]',
        )}
      >
        <div className={cn('flex h-16 items-center border-b border-line px-4', sidebarCollapsed ? 'justify-center' : 'justify-between')}>
          {sidebarCollapsed ? <Wordmark compact /> : <Wordmark />}
        </div>
        <nav className="tmw-scrollbar flex-1 overflow-y-auto px-3 py-5" aria-label={t('nav.platform')}>
          <NavList collapsed={sidebarCollapsed} showAdmin={showAdmin} />
        </nav>
        <div className="border-t border-line p-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className={cn('w-full', sidebarCollapsed ? 'justify-center' : 'justify-start')}
            aria-label={sidebarCollapsed ? t('shell.expand') : t('shell.collapse')}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            {!sidebarCollapsed ? <span>{t('shell.collapse')}</span> : null}
          </Button>
        </div>
      </aside>

      <div className={cn('transition-[padding] duration-200', sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[var(--tmw-sidebar)]')}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-line bg-cream/95 px-3 backdrop-blur-sm sm:px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Dialog open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t('nav.openMenu')}>
                  <Menu className="h-5 w-5" />
                </Button>
              </DialogTrigger>
              <DialogContent title={t('nav.menu')} className="max-w-xs">
                <nav className="max-h-[70vh] overflow-y-auto" aria-label={t('nav.menu')}>
                  <NavList collapsed={false} showAdmin={showAdmin} onNavigate={() => setMobileNavOpen(false)} />
                </nav>
              </DialogContent>
            </Dialog>
            <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} showAdmin={showAdmin} />
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <LanguageSelector compact />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t('shell.tips.title')} title={t('shell.tips.title')}>
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-72">
                <div className="px-2.5 py-2 text-caption font-bold text-navy">{t('shell.tips.title')}</div>
                <DropdownMenuSeparator />
                <p className="px-2.5 py-2 text-caption leading-relaxed text-muted">{t('shell.tips.note')}</p>
                <DropdownMenuItem asChild>
                  <Link to="/app/paths">{t('nav.paths')}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/app/teacher">{t('nav.teacher')}</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={t('shell.accountMenu')}
                  title={t('shell.accountMenu')}
                  className="flex items-center gap-2 rounded-tight border border-line bg-paper px-2 py-1.5 text-caption font-bold text-navy hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-tight bg-navy text-caption text-on-navy">
                    {user ? initials(user.firstName, user.lastName) : t('common.initialsFallback')}
                  </span>
                  <span className="hidden max-w-28 truncate sm:inline">{user?.firstName ?? t('common.anonymous')}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <div className="px-2.5 py-2 text-caption text-muted">{user?.email}</div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link to="/app/profile">{t('nav.profile')}</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/app/settings">{t('nav.settings')}</Link></DropdownMenuItem>
                {showAdmin ? <DropdownMenuItem asChild><Link to="/app/admin">{t('nav.admin')}</Link></DropdownMenuItem> : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={signOut}>{t('nav.signOut')}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="tmw-enter mx-auto w-full max-w-[1400px] px-4 py-8 md:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
