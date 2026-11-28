import { ArrowRight, Check, CircleCheck, GitBranch, Layers3, Sparkles, Target } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PublicFooter } from '@/components/layout/public-footer';
import { PublicHeader } from '@/components/layout/public-header';
import { Button } from '@/components/ui/button';
import { Badge, Panel } from '@/components/ui/surfaces';
import { SectionHeading } from '@/components/ui/section';
import { useI18n, type TranslationKey } from '@/i18n';
import { directions } from '@/mocks/roadmaps';
import { projects } from '@/mocks/appData';
import { ProductPreview } from './product-preview';

const processSteps: TranslationKey[] = [
  'process.step1',
  'process.step2',
  'process.step3',
  'process.step4',
  'process.step5',
  'process.step6',
  'process.step7',
];

export function LandingPage() {
  const { t, localize } = useI18n();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) window.setTimeout(() => target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }), 60);
  }, [location.hash, reduceMotion]);

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="relative overflow-hidden border-b border-line">
        <div className="tmw-grid-lines pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="tmw-container relative grid gap-12 py-14 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-center lg:py-20"
        >
          <div>
            <div className="mb-6 inline-flex items-center gap-2 border-l-2 border-navy pl-3">
              <span className="tmw-eyebrow">{t('hero.kicker')}</span>
            </div>
            <h1 className="tmw-display text-[clamp(3.2rem,7.2vw,6.4rem)] text-navy">
              {t('hero.titleA')}
              <br />
              <em className="text-navy/80">{t('hero.titleB')}</em>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-relaxed text-muted">{t('hero.description')}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link to="/auth/sign-up">
                  {t('nav.startLearning')} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/#process">{t('nav.explorePlatform')}</Link>
              </Button>
            </div>
            <dl className="mt-12 grid grid-cols-3 gap-4 border-t border-line pt-5">
              {[
                { value: '05', label: 'hero.statPaths' as const },
                { value: '10', label: 'hero.statStages' as const },
                { value: '01', label: 'hero.statRule' as const },
              ].map((stat) => (
                <div key={stat.label}>
                  <dt className="text-xl font-bold tracking-tight text-navy">{stat.value}</dt>
                  <dd className="mt-1 text-caption leading-snug text-muted">{t(stat.label)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative">
            <ProductPreview />
          </div>
        </motion.div>
      </section>

      <section id="philosophy" className="tmw-container scroll-mt-20 border-b border-line py-12 md:py-16">
        <SectionHeading eyebrow={t('philosophy.kicker')} title={t('philosophy.title')} description={t('philosophy.intro')} />
        <div className="mt-10 grid gap-0 md:grid-cols-2">
          <div className="border border-line bg-paper p-6 md:border-r-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-tight bg-navy-soft text-navy">
              <Layers3 className="h-4 w-4" />
            </span>
            <h3 className="mt-5 text-lg font-bold text-navy">{t('philosophy.consumeTitle')}</h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">{t('philosophy.consumeBody')}</p>
          </div>
          <div className="border border-navy bg-navy p-6 text-on-navy">
            <span className="flex h-9 w-9 items-center justify-center rounded-tight border border-on-navy/30 text-on-navy">
              <Target className="h-4 w-4" />
            </span>
            <h3 className="mt-5 text-lg font-bold">{t('philosophy.proveTitle')}</h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-on-navy-muted">{t('philosophy.proveBody')}</p>
          </div>
        </div>
      </section>

      <section id="process" className="scroll-mt-20 border-b border-line bg-paper py-12 md:py-16">
        <div className="tmw-container">
          <SectionHeading eyebrow={t('process.kicker')} title={t('process.title')} description={t('process.description')} />
          <ol className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((step, index) => (
              <li key={step} className="relative bg-paper p-5">
                <span className="text-caption font-bold tabular-nums text-subtle">{String(index + 1).padStart(2, '0')}</span>
                <p className="mt-6 text-sm font-bold text-navy">{t(step)}</p>
                <span className="mt-4 block h-px w-8 bg-navy/40" aria-hidden="true" />
              </li>
            ))}
          </ol>
          <div className="mt-4 flex items-center gap-2 text-caption text-muted">
            <GitBranch className="h-4 w-4 text-navy" />
            <span>{t('ai.boundary')}</span>
          </div>
        </div>
      </section>

      <section id="directions" className="tmw-container scroll-mt-20 border-b border-line py-12 md:py-16">
        <SectionHeading eyebrow={t('directions.kicker')} title={t('directions.title')} description={t('directions.description')} />
        <div className="mt-10 border-t border-line">
          {directions.map((direction, index) => (
            <Link
              key={direction.id}
              to={`/app/paths/${direction.id}`}
              className="tmw-lift group grid gap-4 border-b border-line py-5 hover:bg-paper md:grid-cols-[48px_minmax(0,1fr)_minmax(0,1.4fr)_auto] md:items-center md:px-3"
            >
              <span className="text-caption font-bold tabular-nums text-subtle">{String(index + 1).padStart(2, '0')}</span>
              <div className="flex items-center gap-3">
                <span className="h-8 w-1" style={{ background: direction.accent }} aria-hidden="true" />
                <h3 className="text-sm font-bold text-navy md:text-base">{t(direction.translationKey)}</h3>
              </div>
              <p className="text-sm leading-relaxed text-muted">{t(direction.descriptionKey)}</p>
              <span className="flex items-center gap-2 text-caption font-bold text-navy transition-transform group-hover:translate-x-0.5">
                {t('common.viewAll')} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="ai" className="scroll-mt-20 border-y border-line bg-navy py-12 text-on-navy md:py-16">
        <div className="tmw-container">
          <SectionHeading eyebrow={t('ai.kicker')} title={t('ai.title')} className="[&_h2]:text-on-navy [&_p]:text-on-navy-muted [&_.tmw-eyebrow]:text-on-navy-muted" />
          <div className="mt-10 grid gap-8 md:grid-cols-2 md:gap-12">
            {[
              { title: t('ai.teacherTitle'), body: t('ai.teacherBody'), prompt: t('ai.teacherPrompt'), icon: Sparkles },
              { title: t('ai.examinerTitle'), body: t('ai.examinerBody'), prompt: t('ai.examinerPrompt'), icon: CircleCheck },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="border-t border-on-navy/25 pt-6">
                  <div className="flex items-center gap-3">
                    <Icon className="h-5 w-5" />
                    <h3 className="text-lg font-bold">{item.title}</h3>
                  </div>
                  <p className="mt-4 max-w-lg text-sm leading-relaxed text-on-navy-muted">{item.body}</p>
                  <p className="mt-5 inline-flex border border-on-navy/25 px-3 py-1.5 text-caption text-on-navy">“{item.prompt}”</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="twm" className="tmw-container scroll-mt-20 border-b border-line py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
          <SectionHeading eyebrow={t('twm.kicker')} title={t('twm.title')} description={t('twm.description')} />
          <Panel className="p-6">
            <div className="mb-4"><Badge tone="navy">{t('preview.localLabel')}</Badge></div>
            <p className="tmw-eyebrow">{t('twm.claimLabel')}</p>
            <blockquote className="mt-3 border-l-2 border-navy pl-4 text-sm italic leading-relaxed text-ink">
              {t('twm.demoClaim')}
            </blockquote>
            <ol className="mt-6 grid gap-3 sm:grid-cols-3">
              {(['twm.step1', 'twm.step2', 'twm.step3'] as const).map((key, index) => (
                <li key={key} className="border border-line p-3">
                  <span className="text-caption font-bold text-navy">0{index + 1}</span>
                  <p className="mt-2 text-caption font-semibold text-ink">{t(key)}</p>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex items-start gap-2 border-l-2 border-success bg-success-soft/50 p-3 text-caption leading-relaxed text-success">
              <Check className="mt-0.5 h-4 w-4 shrink-0" />
              {t('twm.demoFeedback')}
            </div>
          </Panel>
        </div>
      </section>

      <section className="tmw-container border-b border-line py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          <SectionHeading eyebrow={t('projects.kicker')} title={t('landing.projects.title')} description={t('projects.description')} />
          <Panel className="divide-y divide-line">
            <div className="flex items-center gap-2 border-b border-line px-5 py-3">
              <Badge tone="navy">{t('preview.localLabel')}</Badge>
            </div>
            <div className="p-5">
              <Badge tone="navy">{t('difficulty.medium')}</Badge>
              <h3 className="mt-3 text-base font-bold text-navy">{localize(projects[0].title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{localize(projects[0].description)}</p>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div>
                <p className="tmw-eyebrow">{t('projects.requirements')}</p>
                <p className="mt-2 text-caption leading-relaxed text-muted">{localize(projects[0].requirements[0])}</p>
              </div>
              <div>
                <p className="tmw-eyebrow">{t('projects.acceptance')}</p>
                <p className="mt-2 text-caption leading-relaxed text-muted">{localize(projects[0].acceptance[0])}</p>
              </div>
            </div>
          </Panel>
        </div>
      </section>

      <section className="border-b border-line bg-paper py-12 md:py-16">
        <div className="tmw-container grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          <SectionHeading eyebrow={t('social.kicker')} title={t('social.title')} description={t('social.description')} />
          <div>
            <div className="grid grid-cols-3 gap-px border border-line bg-line">
              {[
                { icon: Target, value: 'XP', label: 'social.xp' as const },
                { icon: GitBranch, value: '14', label: 'social.streak' as const },
                { icon: UsersRoundIcon, value: '08', label: 'social.friends' as const },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="bg-paper p-5">
                    <Icon className="h-4 w-4 text-navy" />
                    <p className="mt-4 text-xl font-bold text-navy">{item.value}</p>
                    <p className="mt-1 text-caption leading-snug text-muted">{t(item.label)}</p>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-caption text-subtle">{t('social.previewNote')}</p>
          </div>
        </div>
      </section>

      <section className="tmw-container py-12 md:py-16">
        <div className="flex flex-col gap-8 border border-navy bg-navy p-8 text-on-navy md:flex-row md:items-end md:justify-between md:p-12">
          <div className="max-w-xl">
            <p className="tmw-eyebrow text-on-navy-muted">{t('finalCta.kicker')}</p>
            <h2 className="tmw-display mt-4 text-4xl md:text-5xl">{t('finalCta.title')}</h2>
            <p className="mt-5 text-sm leading-relaxed text-on-navy-muted">{t('finalCta.description')}</p>
          </div>
          <Button asChild size="lg" variant="secondary" className="bg-cream text-navy hover:bg-paper">
            <Link to="/auth/sign-up">{t('finalCta.button')} <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

function UsersRoundIcon({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
}
