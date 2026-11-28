import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeading } from '@/components/ui/section';
import { Badge, Panel, PanelHeader, ProgressBar, Stat } from '@/components/ui/surfaces';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { curriculumApi, gamificationApi, learningPathsApi } from '@/lib/api/services';
import { trackTopics } from '@/lib/curriculum';
import { formatNumber } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { LearningProgressStatus } from '@/types/api';

export function DashboardPage() {
  const { t, locale } = useI18n();
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const canUseApi = Boolean(session && verification === 'verified');

  const overviewQuery = useQuery({
    queryKey: ['dashboard-overview', session?.user.userId],
    queryFn: async () => {
      const [paths, board, progress, tracks] = await Promise.all([
        learningPathsApi.getAll(),
        gamificationApi.getLeaderboard(10),
        curriculumApi.getMyProgress(),
        curriculumApi.getTracks(false),
      ]);
      return { paths, board, progress, tracks };
    },
    enabled: canUseApi,
    retry: 1,
  });

  if (verification === 'checking') {
    return (
      <div className="space-y-8">
        <PageHeading eyebrow={t('nav.dashboard')} title={t('dash.greeting')} description={t('dash.subtitle')} />
        <LoadingState label={t('api.state.checking')} />
      </div>
    );
  }

  if (!canUseApi) {
    return (
      <div className="space-y-8">
        <PageHeading
          eyebrow={t('nav.dashboard')}
          title={`${t('dash.greeting')}, ${session?.user.firstName ?? t('common.anonymous')}.`}
          description={t('dash.subtitle')}
          actions={<Badge tone="warning">{t('api.state.signInRequired')}</Badge>}
        />
        <EmptyState title={t('api.state.signInRequired')} message={t('api.state.signInRequired')} />
      </div>
    );
  }

  if (overviewQuery.isPending) return <LoadingState />;
  if (overviewQuery.error || !overviewQuery.data) {
    return (
      <ErrorState
        message={overviewQuery.error ? apiErrorMessage(overviewQuery.error, t) : undefined}
        onRetry={() => void overviewQuery.refetch()}
      />
    );
  }

  const { paths, board, progress, tracks } = overviewQuery.data;
  if (paths.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeading
          eyebrow={t('nav.dashboard')}
          title={`${t('dash.greeting')}, ${session?.user.firstName ?? t('common.anonymous')}.`}
          description={t('dash.subtitle')}
          actions={<Badge tone="navy">{t('api.state.live')}</Badge>}
        />
        <EmptyState title={t('paths.title')} message={t('state.empty.message')} />
      </div>
    );
  }

  const path = paths[0];
  const track = tracks.find((item) => item.Name === path.Name);
  const trackTopicsList = trackTopics(track);
  const trackTopicIds = new Set(trackTopicsList.map((topic) => topic.TopicId));
  const masteredIds = new Set(
    progress
      .filter((item) => item.Status === LearningProgressStatus.Mastered && trackTopicIds.has(item.TopicId))
      .map((item) => item.TopicId),
  );
  const topicsDone = masteredIds.size;
  const totalTopics = trackTopicsList.length;
  const percent = totalTopics === 0 ? 0 : Math.min(100, Math.round((topicsDone / totalTopics) * 100));
  const modulesCompleted = (track?.Modules ?? []).filter((module) => {
    const items = module.Topics ?? [];
    return items.length > 0 && items.every((topic) => masteredIds.has(topic.TopicId));
  }).length;
  const nextTopic = trackTopicsList.find((topic) => !masteredIds.has(topic.TopicId)) ?? trackTopicsList[0];

  const boardIndex = board.findIndex((entry) => entry.UserId === session?.user.userId);
  const me = boardIndex >= 0 ? board[boardIndex] : undefined;
  const rank = boardIndex >= 0 ? boardIndex + 1 : null;
  const moduleCount = track?.Modules?.length ?? 0;
  const moduleTitle = track?.Modules?.[0]?.Title ?? path.Modules[0]?.Title ?? path.Name;

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={t('nav.dashboard')}
        title={`${t('dash.greeting')}, ${session?.user.firstName ?? t('common.anonymous')}.`}
        description={t('dash.subtitle')}
        actions={<Badge tone="navy">{t('api.state.live')}</Badge>}
      />

      <section className="tmw-panel tmw-stagger grid gap-0 border border-line bg-paper lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.85fr)]">
        <div className="p-6 md:p-8">
          <p className="tmw-eyebrow">{t('dash.overview.title')}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge tone="navy">{path.ProgrammingLanguage}</Badge>
            <span className="text-caption font-semibold text-muted">· {path.LanguageVersion}</span>
          </div>
          <h2 className="mt-5 max-w-2xl text-xl font-bold leading-snug tracking-tight text-navy md:text-2xl">
            {nextTopic?.Title ?? path.Name}
          </h2>
          <p className="mt-2 text-caption leading-relaxed text-muted">
            {t('dash.currentModule')}: {moduleTitle}
          </p>
          <div className="mt-6 max-w-xl">
            <div className="flex items-center justify-between gap-4 text-caption font-bold">
              <span>{t('dash.overallProgress')}</span>
              <span className="tabular-nums text-navy">{percent}%</span>
            </div>
            <ProgressBar value={percent} label={t('dash.overallProgress')} className="mt-2 h-2" />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            {nextTopic ? (
              <Button asChild className="font-bold">
                <Link to={`/app/learn/${path.Id}/${nextTopic.Order}`}>
                  {t('dash.continue')} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : null}
            <span className="text-caption font-semibold text-muted">
              {t('dash.topicsCompleted')}: {topicsDone} / {totalTopics}
            </span>
          </div>
        </div>
        <div className="border-t border-line bg-navy p-6 text-on-navy lg:border-l lg:border-t-0 md:p-8">
          <div className="flex items-center justify-between">
            <p className="tmw-eyebrow text-on-navy-muted">{t('dash.gamification.title')}</p>
            <Trophy className="h-4 w-4 text-on-navy-muted" aria-hidden="true" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-5">
            <Stat
              tone="inverse"
              label={t('gamif.xp')}
              value={me ? formatNumber(me.TotalExperience, locale) : t('common.none')}
              hint={t('gamif.xpNote')}
            />
            <Stat
              tone="inverse"
              label={t('dash.rank')}
              value={rank === null ? t('common.none') : `#${rank}`}
              hint={`${t('dash.topicsCompleted')}: ${topicsDone} / ${totalTopics}`}
            />
          </div>
          <div className="mt-7 border-t border-on-navy/20 pt-5">
            <p className="text-caption leading-relaxed text-on-navy-muted">{t('gamif.xpNote')}</p>
            <Link
              to="/app/leaderboard"
              className="mt-3 inline-flex items-center gap-2 text-caption font-bold text-on-navy underline underline-offset-4"
            >
              {t('gamif.leaderboard')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <Panel>
        <PanelHeader
          title={t('dash.progress.title')}
          action={<Link to="/app/paths" className="text-caption font-bold text-navy">{t('common.viewAll')}</Link>}
        />
        {nextTopic ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-navy-soft/40 px-5 py-4">
            <div className="min-w-0">
              <p className="tmw-eyebrow">{t('dash.upcoming')}</p>
              <p className="mt-1 truncate text-sm font-bold text-navy">{nextTopic.Title}</p>
            </div>
            <Link
              to={`/app/learn/${path.Id}/${nextTopic.Order}`}
              className="inline-flex items-center gap-2 text-caption font-bold text-navy underline underline-offset-4"
            >
              {t('paths.openTopic')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}
        {!track ? (
          <div className="p-5">
            <EmptyState compact title={t('api.state.unavailable')} message={t('state.empty.message')} />
          </div>
        ) : (track.Modules ?? []).length > 0 ? (
          <div className="divide-y divide-line">
            {(track.Modules ?? []).map((item) => {
              const items = item.Topics ?? [];
              const done = items.filter((topic) => masteredIds.has(topic.TopicId)).length;
              const itemPercent = items.length === 0 ? 0 : Math.round((done / items.length) * 100);
              return (
                <div key={item.CourseModuleId} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(180px,220px)] sm:items-center">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{item.Title}</p>
                    <p className="mt-1 text-caption text-muted">{items.length} {t('common.topics')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <ProgressBar value={itemPercent} label={item.Title} className="flex-1" tone={itemPercent === 100 ? 'success' : 'navy'} />
                    <span className="w-9 text-right text-caption font-bold tabular-nums text-navy">{itemPercent}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-5">
            <EmptyState compact title={t('paths.emptyPath')} message={t('state.empty.message')} />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4 text-caption text-muted">
          <span>{t('dash.modulesCompleted')}: {modulesCompleted} / {moduleCount}</span>
          <span>{t('dash.topicsCompleted')}: {topicsDone} / {totalTopics}</span>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={t('gamif.leaderboard')} action={<Link to="/app/leaderboard" className="text-caption font-bold text-navy">{t('common.viewAll')}</Link>} />
        {board.length === 0 ? (
          <div className="p-5">
            <EmptyState compact title={t('gamif.leaderboard')} message={t('state.empty.message')} />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {board.slice(0, 5).map((entry, index) => (
              <li key={entry.UserId} className="flex items-center gap-3 px-5 py-3 text-caption">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-tight bg-navy-soft font-bold tabular-nums text-navy">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold text-ink">
                  {`${entry.FirstName} ${entry.LastName}`.trim()}
                  {entry.UserId === session?.user.userId ? (
                    <Badge tone="navy" className="ml-2">{t('teacher.you')}</Badge>
                  ) : null}
                </span>
                <span className="shrink-0 font-bold tabular-nums text-navy">{formatNumber(entry.TotalExperience, locale)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
