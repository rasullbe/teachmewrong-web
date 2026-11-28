import { ArrowRight, BookOpenText, CircleCheck, FileText, ServerCog } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PublicFooter } from '@/components/layout/public-footer';
import { PublicHeader } from '@/components/layout/public-header';
import { Button } from '@/components/ui/button';
import { Panel, PanelHeader } from '@/components/ui/surfaces';
import { useI18n } from '@/i18n';

function PublicPage({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />
      <main className="tmw-container py-14 md:py-20">{children}</main>
      <PublicFooter />
    </div>
  );
}

export function DocsPage() {
  const { t } = useI18n();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const swaggerUrl = import.meta.env.VITE_SWAGGER_URL || 'http://localhost:5015/swagger';

  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      window.setTimeout(() => target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }), 60);
    }
  }, [location.hash, reduceMotion]);

  return (
    <PublicPage>
      <div className="max-w-3xl">
        <p className="tmw-eyebrow">{t('nav.docs')}</p>
        <h1 className="tmw-display mt-4 text-4xl text-navy md:text-5xl">{t('docs.title')}</h1>
        <p className="mt-5 text-sm leading-relaxed text-muted md:text-base">{t('docs.subtitle')}</p>
      </div>
      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <Panel id="api" className="scroll-mt-20">
          <PanelHeader title={t('docs.api')} action={<ServerCog className="h-4 w-4 text-navy" />} />
          <div className="space-y-4 p-5 text-sm leading-relaxed text-muted">
            <p>{t('docs.apiBody')}</p>
            <pre className="tmw-code-block overflow-x-auto border-l-2 border-navy bg-navy-soft/60 p-3 text-caption text-navy"><code>{swaggerUrl}</code></pre>
            <p className="text-caption font-medium text-muted">{t('docs.apiNote')}</p>
          </div>
        </Panel>
        <Panel>
          <PanelHeader title={t('docs.i18n')} action={<BookOpenText className="h-4 w-4 text-navy" />} />
          <div className="p-5 text-sm leading-relaxed text-muted">{t('docs.i18nBody')}</div>
        </Panel>
        <Panel className="lg:col-span-2">
          <PanelHeader title={t('docs.capabilities')} action={<CircleCheck className="h-4 w-4 text-navy" />} />
          <div className="p-5 text-sm leading-relaxed text-muted">{t('docs.capabilitiesBody')}</div>
        </Panel>
        <Panel id="execution" className="scroll-mt-20 lg:col-span-2">
          <PanelHeader title={t('docs.execution')} action={<FileText className="h-4 w-4 text-navy" />} />
          <div className="p-5 text-sm leading-relaxed text-muted">{t('docs.executionBody')}</div>
        </Panel>
      </div>
    </PublicPage>
  );
}

export function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const { t } = useI18n();
  const title = kind === 'terms' ? t('legal.termsTitle') : t('legal.privacyTitle');
  const body = kind === 'terms' ? t('legal.termsBody') : t('legal.privacyBody');

  return (
    <PublicPage>
      <div className="max-w-3xl">
        <p className="tmw-eyebrow">{t('footer.legal')}</p>
        <h1 className="tmw-display mt-4 text-4xl text-navy md:text-5xl">{title}</h1>
        <Panel className="mt-10 p-6">
          <p className="text-sm leading-relaxed text-muted">{body}</p>
          <p className="mt-5 border-l-2 border-warning bg-warning-soft/40 px-3 py-2 text-caption leading-relaxed text-warning">
            {t('legal.placeholder')}
          </p>
        </Panel>
      </div>
    </PublicPage>
  );
}

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <PublicPage>
      <div className="mx-auto max-w-xl text-center">
        <p className="tmw-display text-7xl text-navy">404</p>
        <h1 className="mt-6 text-2xl font-bold text-navy">{t('state.notFound.title')}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t('state.notFound.message')}</p>
        <Button asChild className="mt-8">
          <Link to="/">{t('state.backHome')}<ArrowRight className="h-4 w-4" /></Link>
        </Button>
      </div>
    </PublicPage>
  );
}
