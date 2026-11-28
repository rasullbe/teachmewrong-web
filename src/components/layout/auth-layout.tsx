import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { BrandMark } from './brand';
import { LanguageSelector } from './language-selector';

export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <div className="flex min-h-screen flex-col px-5 py-6 md:px-12 lg:px-20">
        <div className="flex items-center justify-between">
          <BrandMark />
          <LanguageSelector compact />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
        <p className="text-center text-sm text-subtle">
          © {new Date().getFullYear()} TEACH ME WRONG
        </p>
      </div>
      <aside className="relative hidden overflow-hidden border-l border-on-navy/20 bg-navy p-12 text-on-navy lg:flex lg:flex-col lg:justify-between">
        <div className="tmw-grid-lines absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative">
          <span className="tmw-eyebrow text-on-navy-muted">{t('brand.name')}</span>
        </div>
        <div className="relative max-w-md">
          <p className="tmw-display text-5xl">{t('auth.brandSideTitle')}</p>
          <p className="mt-6 text-sm leading-relaxed text-on-navy-muted">{t('auth.brandSideBody')}</p>
        </div>
        <div className="relative flex items-center gap-3 border-t border-on-navy/20 pt-6 text-sm text-on-navy-muted">
          <Link to="/docs" className="hover:text-on-navy">{t('nav.docs')}</Link>
          <span aria-hidden="true">·</span>
          <Link to="/legal/privacy" className="hover:text-on-navy">{t('footer.privacy')}</Link>
        </div>
      </aside>
    </div>
  );
}
