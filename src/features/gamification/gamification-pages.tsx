import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Bug, Crown, ShieldCheck, Star, Target, Trash2, Trophy } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { Badge, Panel, PanelHeader, Stat } from '@/components/ui/surfaces';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeading } from '@/components/ui/section';
import { useI18n } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { curriculumApi, friendsApi, gamificationApi, type FriendDto, type FriendRequestDto } from '@/lib/api/services';
import { formatNumber } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { LearningProgressStatus } from '@/types/api';

const achievementIcons: Record<string, typeof Target> = {
  target: Target,
  bug: Bug,
  'shield-check': ShieldCheck,
  crown: Crown,
  star: Star,
};

function useRealGamificationAccess() {
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  return {
    session,
    verification,
    canUseApi: Boolean(session && verification === 'verified'),
  };
}

function friendName(entry: FriendDto | FriendRequestDto): string {
  const fullName = `${entry.FirstName ?? ''} ${entry.LastName ?? ''}`.trim();
  return fullName || ('Email' in entry && entry.Email) || `#${entry.UserId}`;
}

export function AchievementsPage() {
  const { t, locale } = useI18n();
  const { session, verification, canUseApi } = useRealGamificationAccess();

  const overviewQuery = useQuery({
    queryKey: ['gamification', 'achievements', session?.user.userId],
    queryFn: async () => {
      const [definitions, mine, board, progress] = await Promise.all([
        gamificationApi.getAchievements(),
        gamificationApi.getMyAchievements(),
        gamificationApi.getLeaderboard(10),
        curriculumApi.getMyProgress(),
      ]);
      return { definitions, mine, board, progress };
    },
    enabled: canUseApi,
    retry: 1,
  });

  if (verification === 'checking') {
    return (
      <div className="space-y-8">
        <PageHeading eyebrow={t('nav.achievements')} title={t('gamif.achievements')} description={t('gamif.xpNote')} />
        <LoadingState label={t('api.state.checking')} />
      </div>
    );
  }
  if (!canUseApi) {
    return (
      <div className="space-y-8">
        <PageHeading
          eyebrow={t('nav.achievements')}
          title={t('gamif.achievements')}
          description={t('gamif.xpNote')}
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

  const { definitions, mine, board, progress } = overviewQuery.data;
  const earnedIds = new Set(mine.map((item) => item.AchievementId));
  const boardIndex = board.findIndex((entry) => entry.UserId === session?.user.userId);
  const xp = boardIndex >= 0 ? board[boardIndex].TotalExperience : null;
  const mastered = progress.filter((item) => item.Status === LearningProgressStatus.Mastered).length;

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={t('nav.achievements')}
        title={t('gamif.achievements')}
        description={t('gamif.xpNote')}
        actions={<Badge tone="navy">{t('api.state.live')}</Badge>}
      />
      <section className="grid gap-0 border border-line bg-paper sm:grid-cols-3">
        <div className="border-b border-line p-6 sm:border-b-0 sm:border-r">
          <Stat label={t('gamif.xp')} value={xp === null ? t('common.none') : formatNumber(xp, locale)} hint={t('gamif.xpNote')} />
        </div>
        <div className="border-b border-line p-6 sm:border-b-0 sm:border-r">
          <Stat label={t('gamif.topicsDone')} value={formatNumber(mastered, locale)} />
        </div>
        <div className="p-6">
          <Stat label={t('gamif.achievements')} value={formatNumber(earnedIds.size, locale)} />
        </div>
      </section>

      {definitions.length === 0 ? (
        <EmptyState title={t('gamif.achievements')} message={t('state.empty.message')} />
      ) : (
        <div className="tmw-stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {definitions.map((achievement) => {
            const Icon = achievementIcons[achievement.IconKey ?? ''] ?? Award;
            const unlocked = earnedIds.has(achievement.AchievementId);
            return (
              <Panel key={achievement.AchievementId} className={`p-5 ${unlocked ? 'border-success/30' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-tight ${unlocked ? 'bg-success-soft text-success' : 'bg-navy-soft text-muted'}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <Badge tone={unlocked ? 'success' : 'neutral'}>
                    {t(unlocked ? 'gamif.unlocked' : 'gamif.locked')}
                  </Badge>
                </div>
                <h3 className="mt-5 text-sm font-bold text-navy">{achievement.Name}</h3>
                <p className="mt-2 text-caption leading-relaxed text-muted">{achievement.Description}</p>
                <p className="mt-4 border-t border-line pt-3 text-caption font-bold text-navy">
                  {t('gamif.reward')}: {formatNumber(achievement.ExperienceReward, locale)} {t('common.xp')}
                </p>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function LeaderboardPage() {
  const { t, locale } = useI18n();
  const { session, verification, canUseApi } = useRealGamificationAccess();

  const leaderboardQuery = useQuery({
    queryKey: ['gamification', 'leaderboard', session?.user.userId],
    queryFn: () => gamificationApi.getLeaderboard(50),
    enabled: canUseApi,
    retry: 1,
  });

  if (verification === 'checking') {
    return (
      <div className="space-y-8">
        <PageHeading eyebrow={t('nav.leaderboard')} title={t('gamif.leaderboard')} description={t('gamif.xpNote')} />
        <LoadingState label={t('api.state.checking')} />
      </div>
    );
  }
  if (!canUseApi) {
    return (
      <div className="space-y-8">
        <PageHeading
          eyebrow={t('nav.leaderboard')}
          title={t('gamif.leaderboard')}
          description={t('gamif.xpNote')}
          actions={<Badge tone="warning">{t('api.state.signInRequired')}</Badge>}
        />
        <EmptyState title={t('api.state.signInRequired')} message={t('api.state.signInRequired')} />
      </div>
    );
  }
  if (leaderboardQuery.isPending) return <LoadingState />;
  if (leaderboardQuery.error || !leaderboardQuery.data) {
    return (
      <ErrorState
        message={leaderboardQuery.error ? apiErrorMessage(leaderboardQuery.error, t) : undefined}
        onRetry={() => void leaderboardQuery.refetch()}
      />
    );
  }

  const rows = leaderboardQuery.data;

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={t('nav.leaderboard')}
        title={t('gamif.leaderboard')}
        description={t('gamif.xpNote')}
        actions={<Badge tone="navy">{t('api.state.live')}</Badge>}
      />
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title={t('gamif.leaderboard')} message={t('state.empty.message')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-caption">
              <thead className="border-b border-line bg-paper/70 text-caption uppercase tracking-wide text-subtle">
                <tr>
                  <th className="px-5 py-3 font-bold">{t('gamif.rank')}</th>
                  <th className="px-5 py-3 font-bold">{t('gamif.learner')}</th>
                  <th className="px-5 py-3 text-right font-bold">{t('gamif.topicsDone')}</th>
                  <th className="px-5 py-3 text-right font-bold">{t('gamif.achievements')}</th>
                  <th className="px-5 py-3 text-right font-bold">{t('gamif.xp')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row, index) => (
                  <tr key={row.UserId} className={row.UserId === session?.user.userId ? 'bg-navy-soft/50' : ''}>
                    <td className="px-5 py-4 font-bold tabular-nums text-navy">#{index + 1}</td>
                    <td className="px-5 py-4">
                      <span className="flex items-center gap-2 font-semibold text-ink">
                        {index < 3 ? <Trophy className="h-4 w-4 text-warning" /> : <span className="h-4 w-4" />}
                        {`${row.FirstName} ${row.LastName}`.trim()}
                        {row.UserId === session?.user.userId ? <Badge tone="navy">{t('teacher.you')}</Badge> : null}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums text-muted">{row.TopicsCompleted}</td>
                    <td className="px-5 py-4 text-right tabular-nums text-muted">{row.AchievementsCount}</td>
                    <td className="px-5 py-4 text-right font-bold tabular-nums text-navy">{formatNumber(row.TotalExperience, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

export function FriendsPage() {
  const { t } = useI18n();
  const { verification, canUseApi } = useRealGamificationAccess();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');

  const friendId = (friend: FriendDto) => friend.FriendshipId;
  const requestId = (request: FriendRequestDto) => request.FriendshipId;
  const requestEmail = (request: FriendRequestDto) => {
    const value = (request as { Email?: unknown }).Email;
    return typeof value === 'string' && value.trim() ? value : null;
  };

  const invalidateFriends = () => {
    void queryClient.invalidateQueries({ queryKey: ['friends'] });
  };

  const friendsQuery = useQuery({
    queryKey: ['friends', 'list'],
    queryFn: () => friendsApi.list(),
    enabled: canUseApi,
    retry: 1,
  });
  const requestsQuery = useQuery({
    queryKey: ['friends', 'requests'],
    queryFn: () => friendsApi.requests(),
    enabled: canUseApi,
    retry: 1,
  });

  const reportError = (error: unknown) => toast.error(apiErrorMessage(error, t));
  const addMutation = useMutation({
    mutationFn: (value: string) => friendsApi.add({ Email: value }),
    onSuccess: () => {
      setEmail('');
      toast.success(t('gamif.added'));
      invalidateFriends();
    },
    onError: reportError,
  });
  const acceptMutation = useMutation({
    mutationFn: (id: number) => friendsApi.acceptRequest(id),
    onSuccess: () => {
      toast.success(t('gamif.accepted'));
      invalidateFriends();
    },
    onError: reportError,
  });
  const declineMutation = useMutation({
    mutationFn: (id: number) => friendsApi.declineRequest(id),
    onSuccess: () => {
      toast.success(t('gamif.declined'));
      invalidateFriends();
    },
    onError: reportError,
  });
  const removeMutation = useMutation({
    mutationFn: (id: number) => friendsApi.remove(id),
    onSuccess: () => {
      toast.success(t('gamif.removed'));
      invalidateFriends();
    },
    onError: reportError,
  });

  const heading = (
    <PageHeading
      eyebrow={t('nav.friends')}
      title={t('gamif.friends')}
      description={t('gamif.socialNote')}
      actions={<Badge tone={canUseApi ? 'navy' : 'warning'}>{t(canUseApi ? 'api.state.live' : 'api.state.signInRequired')}</Badge>}
    />
  );

  if (verification === 'checking') {
    return <div className="space-y-8">{heading}<LoadingState label={t('api.state.checking')} /></div>;
  }
  if (!canUseApi) {
    return (
      <div className="space-y-8">
        {heading}
        <EmptyState title={t('api.state.signInRequired')} message={t('api.state.signInRequired')} />
      </div>
    );
  }
  if (friendsQuery.isPending || requestsQuery.isPending) {
    return <div className="space-y-8">{heading}<LoadingState /></div>;
  }
  const queryError = friendsQuery.error ?? requestsQuery.error;
  if (queryError) {
    return (
      <div className="space-y-8">
        {heading}
        <ErrorState message={apiErrorMessage(queryError, t)} onRetry={() => {
          void friendsQuery.refetch();
          void requestsQuery.refetch();
        }} />
      </div>
    );
  }

  const friends = friendsQuery.data ?? [];
  const requests = requestsQuery.data ?? [];
  const busy = addMutation.isPending || acceptMutation.isPending || declineMutation.isPending || removeMutation.isPending;

  const addFriend = (event: FormEvent) => {
    event.preventDefault();
    const value = email.trim();
    if (!value) return;
    addMutation.mutate(value);
  };

  return (
    <div className="space-y-8">
      {heading}
      <Panel>
        <PanelHeader title={t('gamif.searchFriends')} />
        <form onSubmit={addFriend} className="flex flex-col gap-3 p-5 sm:flex-row">
          <Input
            type="text"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t('gamif.friendEmailPlaceholder')}
            aria-label={t('gamif.friendEmailPlaceholder')}
            className="sm:flex-1"
          />
          <Button type="submit" disabled={busy || !email.trim()}>
            {t('gamif.addFriend')}
          </Button>
        </form>
      </Panel>

      <Panel>
        <PanelHeader title={t('gamif.friendRequests')} action={<Badge tone="navy">{requests.length}</Badge>} />
        {requests.length === 0 ? (
          <EmptyState title={t('gamif.friendRequests')} message={t('gamif.requestsEmpty')} />
        ) : (
          <ul className="divide-y divide-line">
            {requests.map((request) => (
              <li key={requestId(request)} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-navy">{friendName(request)}</p>
                  {requestEmail(request) ? <p className="mt-1 truncate text-caption text-muted">{requestEmail(request)}</p> : null}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => acceptMutation.mutate(requestId(request))}
                  >
                    {t('gamif.accept')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => declineMutation.mutate(requestId(request))}
                  >
                    {t('gamif.reject')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <PanelHeader title={t('gamif.friends')} action={<Badge tone="navy">{friends.length}</Badge>} />
        {friends.length === 0 ? (
          <EmptyState title={t('gamif.friends')} message={t('gamif.friendsEmpty')} />
        ) : (
          <ul className="divide-y divide-line">
            {friends.map((friend) => (
              <li key={friendId(friend)} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-navy">{friendName(friend)}</p>
                  {friend.Email ? <p className="mt-1 truncate text-caption text-muted">{friend.Email}</p> : null}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={busy}
                  onClick={() => removeMutation.mutate(friendId(friend))}
                  aria-label={t('gamif.remove')}
                  title={t('gamif.remove')}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}