import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Database, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { Badge, Panel, PanelHeader, Stat } from '@/components/ui/surfaces';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeading } from '@/components/ui/section';
import { Switch, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/overlays';
import { useI18n, type TranslationKey } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { adminApi, curriculumApi, usersApi } from '@/lib/api/services';
import { formatNumber } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import {
  PublicationStatus,
  PromptAgentType,
  type CreatePromptVersionDto,
} from '@/types/api';

const tabs: Array<{ value: string; label: TranslationKey }> = [
  { value: 'overview', label: 'admin.overview' },
  { value: 'users', label: 'admin.users' },
  { value: 'tracks', label: 'admin.tracks' },
  { value: 'analytics', label: 'admin.analytics' },
  { value: 'prompts', label: 'admin.prompts' },
  { value: 'audit', label: 'admin.audit' },
];

type AgentType = 0 | 1 | 2;

function agentTypeLabel(type: PromptAgentType): TranslationKey {
  switch (type) {
    case PromptAgentType.Teacher:
      return 'admin.promptAgentType.0';
    case PromptAgentType.Examiner:
      return 'admin.promptAgentType.1';
    case PromptAgentType.FinalEvaluator:
      return 'admin.promptAgentType.2';
    default:
      return 'admin.promptAgentType.unknown';
  }
}

function toPromptAgentType(type: AgentType): PromptAgentType {
  if (type === 1) return PromptAgentType.Examiner;
  if (type === 2) return PromptAgentType.FinalEvaluator;
  return PromptAgentType.Teacher;
}

function trackStatusLabel(status: PublicationStatus): TranslationKey {
  if (status === PublicationStatus.Published) return 'status.published';
  if (status === PublicationStatus.Archived) return 'status.archived';
  return 'status.draft';
}

export function AdminPage() {
  const { t, locale } = useI18n();
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('overview');
  const [filterAgentType, setFilterAgentType] = useState<AgentType>(0);
  const [promptAgentType, setPromptAgentType] = useState<AgentType>(0);
  const [instructions, setInstructions] = useState('');
  const [changeSummary, setChangeSummary] = useState('');
  const [makeActive, setMakeActive] = useState(false);

  const isAdmin = Boolean(
    session &&
    (session.user.role === 'Admin' || session.user.role === 'Owner'),
  );
  const canUseApi = isAdmin && verification === 'verified';

  const overviewQuery = useQuery({
    queryKey: ['admin-overview', session?.user.userId],
    queryFn: async () => {
      const [analytics, audit, tracks, users] = await Promise.all([
        adminApi.getAnalytics(),
        adminApi.getAuditLogs(20),
        curriculumApi.getTracks(true),
        usersApi.list(),
      ]);
      return { analytics, audit, tracks, users };
    },
    enabled: canUseApi,
    retry: 1,
  });
  const promptsQuery = useQuery({
    queryKey: ['admin-prompts', filterAgentType],
    queryFn: () => adminApi.getPrompts(filterAgentType),
    enabled: canUseApi,
    retry: 1,
  });

  const publishMutation = useMutation({
    mutationFn: (id: number) => adminApi.publishTrack(id),
    onSuccess: () => {
      toast.success(t('status.published'));
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (error: unknown) => toast.error(apiErrorMessage(error, t)),
  });
  const createPromptMutation = useMutation({
    mutationFn: (dto: CreatePromptVersionDto) => adminApi.createPrompt(dto),
    onSuccess: () => {
      setInstructions('');
      setChangeSummary('');
      setMakeActive(false);
      toast.success(t('common.completed'));
      void queryClient.invalidateQueries({ queryKey: ['admin-prompts'] });
    },
    onError: (error: unknown) => toast.error(apiErrorMessage(error, t)),
  });
  const setStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => usersApi.setStatus(id, isActive),
    onSuccess: () => {
      toast.success(t('admin.statusUpdated'));
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (error: unknown) => toast.error(apiErrorMessage(error, t)),
  });

  if (verification === 'checking') {
    return (
      <div className="space-y-8">
        <PageHeading eyebrow={t('nav.admin')} title={t('admin.title')} description={t('admin.subtitle')} />
        <LoadingState label={t('api.state.checking')} />
      </div>
    );
  }
  if (!canUseApi) {
    return (
      <div className="space-y-8">
        <PageHeading
          eyebrow={t('nav.admin')}
          title={t('admin.title')}
          description={t('admin.subtitle')}
          actions={<Badge tone="warning">{t('api.error.forbidden')}</Badge>}
        />
        <EmptyState title={t('api.error.forbidden')} message={t('api.state.signInRequired')} />
      </div>
    );
  }
  if (overviewQuery.isPending || promptsQuery.isPending) return <LoadingState />;
  if (overviewQuery.error || promptsQuery.error || !overviewQuery.data || !promptsQuery.data) {
    const error = overviewQuery.error ?? promptsQuery.error;
    return (
      <ErrorState
        message={error ? apiErrorMessage(error, t) : undefined}
        onRetry={() => {
          void overviewQuery.refetch();
          void promptsQuery.refetch();
        }}
      />
    );
  }

  const { analytics, audit, tracks, users } = overviewQuery.data;
  const chartData = analytics.TrackStats.map((item) => ({
    name: item.TrackName,
    rate: item.CompletionRate,
  }));

  const createPrompt = (event: FormEvent) => {
    event.preventDefault();
    if (!instructions.trim()) return;
    createPromptMutation.mutate({
      AgentType: toPromptAgentType(promptAgentType),
      Instructions: instructions.trim(),
      ChangeSummary: changeSummary.trim() || null,
      SetActive: makeActive,
    });
  };

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={t('nav.admin')}
        title={t('admin.title')}
        description={t('admin.subtitle')}
        actions={<Badge tone="navy">{t('api.state.live')}</Badge>}
      />
      <p className="flex items-start gap-3 border-l-2 border-line bg-paper px-4 py-3 text-caption leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
        {t('admin.publishNote')}
      </p>

      <Panel>
        <Tabs value={tab} onValueChange={setTab}>
          <div className="overflow-x-auto border-b border-line px-3 pt-2">
            <TabsList>
              {tabs.map((item) => <TabsTrigger key={item.value} value={item.value}>{t(item.label)}</TabsTrigger>)}
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-6 p-5">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label={t('admin.totalUsers')} value={formatNumber(analytics.TotalUsers, locale)} />
              <Stat label={t('admin.activeUsers')} value={formatNumber(analytics.ActiveUsers, locale)} />
              <Stat label={t('admin.tracksCount')} value={analytics.TotalTracks} />
              <Stat label={t('admin.completed')} value={formatNumber(analytics.TotalExercisesCompleted, locale)} />
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <Panel>
                <PanelHeader title={t('admin.submitted')} />
                <div className="p-5">
                  <p className="text-2xl font-bold text-navy">{formatNumber(analytics.TotalProjectsSubmitted, locale)}</p>
                  <p className="mt-2 text-caption text-muted">{analytics.ProjectPassRatePercentage}% · {t('status.approved')}</p>
                </div>
              </Panel>
              <Panel>
                <PanelHeader title={t('admin.aiOperations')} />
                <div className="p-5">
                  <p className="text-2xl font-bold text-navy">{formatNumber(analytics.TotalAiOperations, locale)}</p>
                  <p className="mt-2 text-caption text-muted">{t('admin.avgScore')}: {analytics.AverageExerciseScore}</p>
                </div>
              </Panel>
            </div>
          </TabsContent>

          <TabsContent value="users" className="space-y-4 p-5">
            <p className="flex items-start gap-3 border-l-2 border-line bg-paper px-4 py-3 text-caption leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
              {t('admin.usersNote')}
            </p>
            {users.length === 0 ? (
              <EmptyState title={t('admin.users')} message={t('state.empty.message')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-caption">
                  <thead className="border-b border-line text-caption uppercase tracking-wide text-subtle">
                    <tr>
                      <th className="py-3 font-bold">{t('profile.displayName')}</th>
                      <th className="py-3 font-bold">{t('profile.email')}</th>
                      <th className="py-3 font-bold">{t('profile.role')}</th>
                      <th className="py-3 text-right font-bold">{t('common.status')}</th>
                      <th className="py-3 text-right font-bold">{t('admin.action')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {users.map((user) => (
                      <tr key={user.UserId}>
                        <td className="py-3 font-semibold text-ink">{`${user.FirstName} ${user.LastName}`.trim()}</td>
                        <td className="py-3 text-muted">{user.Email}</td>
                        <td className="py-3 text-muted">{user.Role}</td>
                        <td className="py-3 text-right">
                          <Badge tone={user.IsActive ? 'success' : 'neutral'}>
                            {t(user.IsActive ? 'admin.promptActive' : 'common.locked')}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <Switch
                            checked={user.IsActive}
                            disabled={setStatusMutation.isPending}
                            onCheckedChange={(checked) => setStatusMutation.mutate({ id: user.UserId, isActive: checked })}
                            aria-label={`${t('common.status')}: ${user.Email}`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="tracks" className="space-y-4 overflow-x-auto p-5">
            <table className="w-full min-w-[760px] text-left text-caption">
              <thead className="border-b border-line text-caption uppercase tracking-wide text-subtle">
                <tr>
                  <th className="py-3 font-bold">{t('admin.tracks')}</th>
                  <th className="py-3 font-bold">{t('common.language')}</th>
                  <th className="py-3 text-right font-bold">{t('common.modules')}</th>
                  <th className="py-3 text-right font-bold">{t('common.topics')}</th>
                  <th className="py-3 text-right font-bold">{t('common.status')}</th>
                  <th className="py-3 text-right font-bold">{t('admin.publish')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {tracks.map((track) => {
                  const published = track.Status === PublicationStatus.Published;
                  const topicCount = (track.Modules ?? []).reduce(
                    (sum, module) => sum + (module.Topics?.length ?? 0),
                    0,
                  );
                  return (
                    <tr key={track.LanguageTrackId}>
                      <td className="py-3 font-semibold text-ink">{track.Name}</td>
                      <td className="py-3 text-muted">{track.Language}</td>
                      <td className="py-3 text-right tabular-nums text-muted">{track.Modules?.length ?? 0}</td>
                      <td className="py-3 text-right tabular-nums text-muted">{topicCount}</td>
                      <td className="py-3 text-right">
                        <Badge tone={published ? 'success' : 'warning'}>{t(trackStatusLabel(track.Status))}</Badge>
                      </td>
                      <td className="py-3 text-right">
                        {published ? (
                          <Badge tone="neutral">{t('common.completed')}</Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={publishMutation.isPending}
                            onClick={() => publishMutation.mutate(track.LanguageTrackId)}
                          >
                            {t('admin.publish')}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="text-caption leading-relaxed text-muted">{t('admin.readOnly')}</p>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6 p-5">
            <div className="h-64 border border-line bg-paper p-4">
              <p className="tmw-eyebrow mb-4">{t('admin.analytics')}</p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                  <CartesianGrid stroke="var(--tmw-line)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--tmw-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: 'var(--tmw-muted)' }} axisLine={false} tickLine={false} />
                  <ChartTooltip cursor={{ fill: 'var(--tmw-navy-soft)' }} contentStyle={{ border: '1px solid var(--tmw-line-strong)', borderRadius: 2, fontSize: 12 }} />
                  <Bar dataKey="rate" fill="var(--tmw-navy)" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-caption">
                <thead className="border-b border-line text-caption uppercase tracking-wide text-subtle">
                  <tr>
                    <th className="py-3 font-bold">{t('admin.tracks')}</th>
                    <th className="py-3 text-right font-bold">{t('gamif.learner')}</th>
                    <th className="py-3 text-right font-bold">{t('common.topics')}</th>
                    <th className="py-3 text-right font-bold">{t('common.progress')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {analytics.TrackStats.map((item) => (
                    <tr key={item.TrackName}>
                      <td className="py-3 font-semibold text-ink">{item.TrackName}</td>
                      <td className="py-3 text-right tabular-nums text-muted">{item.EnrolledUsers}</td>
                      <td className="py-3 text-right tabular-nums text-muted">{item.TotalTopics}</td>
                      <td className="py-3 text-right font-bold tabular-nums text-navy">{item.CompletionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="prompts" className="space-y-6 p-5">
            <div className="w-full sm:w-56">
              <Field label={t('admin.promptAgent')} htmlFor="prompt-filter">
                <Select
                  id="prompt-filter"
                  value={filterAgentType}
                  onChange={(event) => setFilterAgentType(Number(event.target.value) as AgentType)}
                >
                  <option value={0}>{t('admin.promptAgentType.0')}</option>
                  <option value={1}>{t('admin.promptAgentType.1')}</option>
                  <option value={2}>{t('admin.promptAgentType.2')}</option>
                </Select>
              </Field>
            </div>
            {promptsQuery.data.length === 0 ? (
              <EmptyState title={t('admin.prompts')} message={t('state.empty.message')} />
            ) : (
              <div className="space-y-4">
                {promptsQuery.data.map((prompt) => (
                  <div key={prompt.AiPromptVersionId} className="border border-line p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="navy">{t(agentTypeLabel(prompt.AgentType))}</Badge>
                      <Badge tone={prompt.IsActive ? 'success' : 'neutral'}>
                        {t('admin.promptVersion')} {prompt.Version}
                      </Badge>
                    </div>
                    <p className="mt-3 text-caption leading-relaxed text-muted">{prompt.Instructions}</p>
                    {prompt.ChangeSummary ? (
                      <p className="mt-2 text-caption text-subtle">{prompt.ChangeSummary}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
            <form onSubmit={createPrompt} className="space-y-4 border-t border-line pt-5">
              <p className="tmw-eyebrow">{t('admin.prompts')}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('admin.promptAgent')} htmlFor="prompt-agent">
                  <Select
                    id="prompt-agent"
                    value={promptAgentType}
                    onChange={(event) => setPromptAgentType(Number(event.target.value) as AgentType)}
                  >
                    <option value={0}>{t('admin.promptAgentType.0')}</option>
                    <option value={1}>{t('admin.promptAgentType.1')}</option>
                    <option value={2}>{t('admin.promptAgentType.2')}</option>
                  </Select>
                </Field>
                <Field label={t('admin.changeSummary')} htmlFor="prompt-summary" hint={t('common.optional')}>
                  <Input id="prompt-summary" value={changeSummary} onChange={(event) => setChangeSummary(event.target.value)} />
                </Field>
              </div>
              <Field label={t('admin.instructions')} htmlFor="prompt-instructions">
                <Textarea id="prompt-instructions" value={instructions} onChange={(event) => setInstructions(event.target.value)} />
              </Field>
              <label className="flex items-center justify-between gap-3 text-caption font-semibold text-ink">
                {t('admin.promptActive')}
                <Switch checked={makeActive} onCheckedChange={setMakeActive} aria-label={t('admin.promptActive')} />
              </label>
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={!instructions.trim() || createPromptMutation.isPending}>
                  {t('common.save')}
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="audit" className="p-5">
            {audit.length === 0 ? (
              <EmptyState title={t('admin.audit')} message={t('admin.auditEmpty')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-caption">
                  <thead className="border-b border-line text-caption uppercase tracking-wide text-subtle">
                    <tr>
                      <th className="py-3 font-bold">{t('admin.action')}</th>
                      <th className="py-3 font-bold">{t('admin.entity')}</th>
                      <th className="py-3 font-bold">{t('admin.time')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {audit.map((log) => (
                      <tr key={log.AdminAuditLogId}>
                        <td className="py-3 font-semibold text-ink">{log.Action}</td>
                        <td className="py-3 text-muted">{log.EntityType}</td>
                        <td className="py-3 text-muted">{new Date(log.OccurredAt).toLocaleString(locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </Panel>

      <p className="flex items-center gap-2 text-caption text-muted">
        <Database className="h-4 w-4 text-navy" />
        {t('admin.readOnly')}
      </p>
    </div>
  );
}
