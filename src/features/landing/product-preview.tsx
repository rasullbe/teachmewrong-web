import { Check, CircleDot, Code2, MessageSquareWarning } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { Badge } from '@/components/ui/surfaces';
import { stageContent } from '@/mocks/lessonContent';
import { cn } from '@/lib/utils';

const stages = [
  { key: 'introduction', label: 'lesson.stage.introduction' },
  { key: 'theory', label: 'lesson.stage.theory' },
  { key: 'syntax', label: 'lesson.stage.syntax' },
] as const;

type PreviewStage = (typeof stages)[number]['key'];

export function ProductPreview() {
  const { t, localize } = useI18n();
  const [stage, setStage] = useState<PreviewStage>('introduction');
  const [revealed, setRevealed] = useState(false);
  const content = stageContent[stage] ?? stageContent.introduction;

  return (
    <div className="overflow-hidden rounded-panel border border-line-strong bg-paper shadow-md">
      <div className="flex h-11 items-center justify-between border-b border-line bg-paper px-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-line-strong" />
          <span className="h-2 w-2 rounded-full bg-line-strong" />
          <span className="h-2 w-2 rounded-full bg-success" />
        </div>
        <span className="tmw-eyebrow">{t('hero.previewLabel')}</span>
      </div>

      <div className="grid md:grid-cols-[minmax(0,1fr)_190px] md:items-start">
        <div className="p-5 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <Badge tone="navy">{t('hero.previewLesson')}</Badge>
            <span className="text-caption font-semibold text-subtle">03 / 10</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-1 border-b border-line">
            {stages.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setStage(item.key)}
                aria-pressed={stage === item.key}
                className={cn(
                  'border-b-2 px-2.5 py-2 text-caption font-bold transition-colors',
                  stage === item.key
                    ? 'border-navy text-navy'
                    : 'border-transparent text-subtle hover:text-navy',
                )}
              >
                {t(item.label)}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            {content.paragraphs.slice(0, stage === 'theory' ? 2 : 1).map((paragraph, index) => (
              <p key={index} className="text-caption leading-relaxed text-muted">
                {localize(paragraph)}
              </p>
            ))}
            {stage === 'introduction' ? (
              <ul className="mt-3 space-y-2">
                {content.bullets?.map((bullet, index) => (
                  <li key={index} className="flex items-start gap-2 text-caption text-ink">
                    <CircleDot className="mt-0.5 h-3 w-3 shrink-0 text-navy" />
                    {localize(bullet)}
                  </li>
                ))}
              </ul>
            ) : null}
            {stage === 'syntax' && content.code ? (
              <div className="mt-4">
                <pre className="tmw-code-block overflow-x-auto border-l-2 border-navy bg-navy-soft/60 p-3 text-caption text-navy">
                  <code>{content.code}</code>
                </pre>
                <Link
                  to="/app/ide/csharp/1"
                  className="mt-3 inline-flex items-center gap-2 text-caption font-bold text-navy hover:underline"
                >
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                  {t('lesson.openIde')}
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        <aside className="hidden border-l border-line bg-paper/70 p-4 md:block">
          <div className="flex items-center gap-2 text-navy">
            <MessageSquareWarning className="h-4 w-4" />
            <span className="text-caption font-bold">{t('hero.previewExercise')}</span>
          </div>
          <div className="mt-2"><Badge tone="navy">{t('preview.localLabel')}</Badge></div>
          <p className="mt-3 text-caption leading-relaxed text-muted">{t('twm.demoClaim')}</p>
          <div className="mt-4 space-y-2">
            {['twm.step1', 'twm.step2', 'twm.step3'].map((key, index) => (
              <div key={key} className="flex items-center gap-2 text-caption text-ink">
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line text-caption font-bold text-navy">
                  {index + 1}
                </span>
                {t(key as 'twm.step1' | 'twm.step2' | 'twm.step3')}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-expanded={revealed}
            className="mt-4 w-full rounded-tight border border-navy px-3 py-2 text-caption font-bold text-navy transition-colors hover:bg-navy-soft active:bg-navy-soft/70"
          >
            {revealed ? t('common.less') : t('preview.revealFeedback')}
          </button>
          {revealed ? (
            <div className="mt-3 flex items-start gap-2 border-l-2 border-success bg-success-soft/60 p-2 text-caption leading-relaxed text-success">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('twm.demoFeedback')}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
