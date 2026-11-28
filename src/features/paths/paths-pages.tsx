import { useQuery } from '@tanstack/react-query';
import { Check, ChevronRight, Clock3, PlayCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Panel, ProgressBar } from '@/components/ui/surfaces';
import { PageHeading } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { useI18n } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { learningPathsApi } from '@/lib/api/services';
import { pathProgressCounts, isTopicComplete, nextIncompleteTopic } from '@/lib/progress';
import { cn } from '@/lib/utils';
import {
  countTopics,
  directions,
  findDirection,
  resolveModuleTitle,
  resolveTopicTitle,
  type CatalogPath,
} from '@/mocks/roadmaps';
import { useLearningStore } from '@/store/learning';
import type { LearningPath } from '@/types/api';

function toCatalogPath(path: LearningPath): CatalogPath {
  return {
    id: path.Id,
    name: path.Name,
    area: path.Area,
    programmingLanguage: path.ProgrammingLanguage,
    contentLanguage: path.ContentLanguage,
    languageVersion: path.LanguageVersion,
    technologyStack: path.TechnologyStack,
    version: path.Version,
    contentPolicy: path.ContentPolicy,
    modules: (path.Modules ?? []).map((module) => ({
      order: module.Order,
      title: module.Title,
      titleTranslations: module.TitleTranslations,
      topics: (module.Topics ?? []).map((topic) => ({
        order: topic.Order,
        title: topic.Title,
        titleTranslations: topic.TitleTranslations,
      })),
    })),
  };
}

async function loadPaths(): Promise<CatalogPath[]> {
  const paths = await learningPathsApi.getAll();
  return paths.map(toCatalogPath);
}

export function PathsPage() {
  const { t } = useI18n();
  const completedStages = useLearningStore((state) => state.completedStages);
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['learning-paths'],
    queryFn: loadPaths,
  });

  const heading = (
    <PageHeading
      eyebrow={t('nav.learn')}
      title={t('paths.title')}
      description={t('paths.subtitle')}
      actions={data ? <Badge tone="navy">{t('api.state.live')}</Badge> : undefined}
    />
  );

  if (isPending) {
    return <div className="space-y-8">{heading}<LoadingState label={t('state.loading')} /></div>;
  }
  if (error || !data) {
    return (
      <div className="space-y-8">
        {heading}
        <ErrorState message={error ? apiErrorMessage(error, t) : undefined} onRetry={() => void refetch()} />
      </div>
    );
  }
  if (data.length === 0) {
    return <div className="space-y-8">{heading}<EmptyState message={t('paths.emptyCatalog')} /></div>;
  }

  return (
    <div className="space-y-8">
      {heading}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {directions.map((direction) => {
          const path = data.find((item) => item.id === direction.pathId);
          if (!path) return null;
          const topics = countTopics(path);
          return (
            <Link key={direction.id} to={`/app/paths/${direction.id}`} className="tmw-lift group border border-line bg-paper p-5 hover:bg-surface">
              <div className="flex items-start justify-between gap-4">
                <span className="h-8 w-1" style={{ background: direction.accent }} aria-hidden="true" />
                <span className="text-caption font-bold tabular-nums text-subtle">{path.languageVersion}</span>
              </div>
              <h2 className="mt-4 text-base font-bold text-navy">{t(direction.translationKey)}</h2>
              <p className="mt-2 text-caption leading-relaxed text-muted">{t(direction.descriptionKey)}</p>
              <div className="mt-6 flex items-center justify-between text-caption font-semibold text-muted">
                <span>{path.modules.length} {t('common.modules')}</span>
                <span>{topics} {t('common.topics')}</span>
              </div>
              <ProgressBar value={pathProgressCounts(path, completedStages).topicsDone} max={topics} className="mt-2" />
              <span className="mt-5 inline-flex items-center gap-2 text-caption font-bold text-navy transition-transform group-hover:translate-x-0.5">
                {t('paths.roadmap')} <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          );
        })}
      </div>
      <p className="max-w-3xl text-caption leading-relaxed text-subtle">{t('paths.sourceNote')}</p>
    </div>
  );
}

export function PathDetailPage() {
  const { directionId = '' } = useParams();
  const { t, locale } = useI18n();
  const completedStages = useLearningStore((state) => state.completedStages);
  const direction = findDirection(directionId);
  const pathId = direction?.pathId ?? directionId;

  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['learning-path', pathId],
    enabled: pathId.length > 0,
    queryFn: async (): Promise<CatalogPath> => {
      const path = await learningPathsApi.getById(pathId);
      return toCatalogPath(path);
    },
  });

  if (!pathId) {
    return (
      <div className="space-y-6">
        <PageHeading title={t('nav.paths')} />
        <EmptyState />
      </div>
    );
  }
  if (isPending) return <LoadingState label={t('state.loading')} />;
  if (error || !data) {
    return <ErrorState message={error ? apiErrorMessage(error, t) : undefined} onRetry={() => void refetch()} />;
  }
  if (data.modules.length === 0) {
    return <EmptyState message={t('paths.emptyPath')} />;
  }

  const path = data;
  const topicCount = countTopics(path);
  const counts = pathProgressCounts(path, completedStages);
  const progress = topicCount === 0 ? 0 : Math.round((counts.topicsDone / topicCount) * 100);
  const currentOrder = nextIncompleteTopic(path, completedStages);

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={t('nav.paths')}
        title={
          direction
            ? t(direction.translationKey)
            : <span className="break-words" title={path.name}>{path.name}</span>
        }
        description={direction ? t(direction.descriptionKey) : t('paths.sourceNote')}
        actions={<Badge tone="navy">{t('api.state.live')}</Badge>}
      />

      <Panel className="p-6">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <p className="tmw-eyebrow">{t('dash.overallProgress')}</p>
            <div className="mt-3 flex items-end gap-3">
              <span className="text-3xl font-bold tracking-tight text-navy">{progress}%</span>
              <span className="pb-1 text-caption text-muted">{counts.topicsDone} / {topicCount} {t('common.topics')}</span>
            </div>
            <ProgressBar value={progress} className="mt-4 max-w-2xl" label={t('dash.overallProgress')} />
          </div>
          <div className="flex flex-wrap gap-2">
            {path.technologyStack.map((tech) => <Badge key={tech} tone="navy">{tech}</Badge>)}
          </div>
        </div>
      </Panel>

      <div>
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold tracking-tight text-navy">{t('paths.roadmap')}</h2>
          <span className="text-caption text-muted">{path.modules.length} {t('common.modules')}</span>
        </div>
        <div className="space-y-5">
          {path.modules.map((module) => {
            const moduleTitle = resolveModuleTitle(path, module, locale);
            const completedCount = module.topics.filter((topic) => isTopicComplete(path.id, topic.order, completedStages)).length;
            return (
              <Panel key={module.order}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-tight bg-navy-soft text-caption font-bold text-navy">
                      {String(module.order).padStart(2, '0')}
                    </span>
                    <div>
                      <h3 className="break-words text-sm font-bold text-navy" title={moduleTitle.title}>{moduleTitle.title}</h3>
                      {moduleTitle.isSourceLanguage ? <p className="text-caption text-subtle">{path.contentLanguage.toUpperCase()} · {t('paths.sourceTitle')}</p> : null}
                    </div>
                  </div>
                  <span className="text-caption text-muted">{completedCount} / {module.topics.length} {t('common.topics')}</span>
                </div>
                <ol className="relative divide-y divide-line">
                  {module.topics.map((topic, index) => {
                    const resolved = resolveTopicTitle(path, topic, locale);
                    const done = isTopicComplete(path.id, topic.order, completedStages);
                    const current = topic.order === currentOrder;
                    const content = (
                      <div
                        className={cn(
                          'grid gap-3 px-5 py-4 sm:grid-cols-[32px_minmax(0,1fr)_auto] sm:items-center',
                          current ? 'bg-navy-soft/45' : '',
                        )}
                      >
                        <span className="relative flex h-8 w-8 items-center justify-center rounded-full border border-line-strong bg-paper text-caption font-bold tabular-nums text-navy">
                          {done ? <Check className="h-4 w-4 text-success" /> : topic.order}
                          {index < module.topics.length - 1 ? (
                            <span className="absolute -bottom-5 left-1/2 h-5 w-px -translate-x-1/2 bg-line" aria-hidden="true" />
                          ) : null}
                        </span>
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold text-ink" title={resolved.title}>{resolved.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-caption text-muted">
                            <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />45 {t('common.minutes')}</span>
                            {current ? <Badge tone="navy">{t('paths.current')}</Badge> : null}
                            {resolved.isSourceLanguage ? <span className="text-subtle">{path.contentLanguage.toUpperCase()} · {t('paths.sourceTitle')}</span> : null}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-caption font-bold text-navy">
                          <PlayCircle className="h-4 w-4" /> {done ? t('common.retry') : t('paths.openTopic')}
                        </span>
                      </div>
                    );

                    return (
                      <li key={topic.order}>
                        <Link to={`/app/learn/${path.id}/${topic.order}`} className="block transition-colors hover:bg-paper/70">
                          {content}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </Panel>
            );
          })}
        </div>
      </div>
      <p className="max-w-3xl text-caption leading-relaxed text-subtle">{t('paths.sourceNote')}</p>
    </div>
  );
}
