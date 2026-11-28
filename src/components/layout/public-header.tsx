import { Menu } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n, type TranslationKey } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/overlays';
import { Wordmark } from './brand';
import { LanguageSelector } from './language-selector';

const sections: Array<{ href: string; label: TranslationKey }> = [
  { href: '/#philosophy', label: 'philosophy.title' },
  { href: '/#process', label: 'process.title' },
  { href: '/#directions', label: 'directions.title' },
  { href: '/#ai', label: 'ai.title' },
  { href: '/#twm', label: 'twm.title' },
];

export function PublicHeader() {
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur-sm">
      <div className="tmw-container flex h-16 items-center justify-between gap-6">
        <Wordmark />

        <nav aria-label={t('nav.platform')} className="hidden items-center gap-6 lg:flex">
          {sections.slice(0, 4).map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-caption font-semibold text-muted transition-colors hover:text-navy"
            >
              {t(item.label)}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <LanguageSelector compact />
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link to="/auth/sign-in">{t('nav.signIn')}</Link>
          </Button>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link to="/auth/sign-up">{t('nav.startLearning')}</Link>
          </Button>
          <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t('nav.openMenu')}>
                <Menu className="h-5 w-5" />
              </Button>
            </DialogTrigger>
            <DialogContent title={t('nav.menu')} className="max-w-sm">
              <nav className="flex flex-col divide-y divide-line" aria-label={t('nav.menu')}>
                {sections.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="py-3 text-sm font-semibold text-ink hover:text-navy"
                  >
                    {t(item.label)}
                  </a>
                ))}
                <Link to="/auth/sign-in" onClick={() => setMobileOpen(false)} className="py-3 text-sm font-semibold text-ink">
                  {t('nav.signIn')}
                </Link>
                <Link to="/auth/sign-up" onClick={() => setMobileOpen(false)} className="py-3 text-sm font-bold text-navy">
                  {t('nav.startLearning')}
                </Link>
              </nav>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
