import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, FolderKanban } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { MarkdownContent } from '@/components/content/markdown';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { Badge, Panel, PanelHeader } from '@/components/ui/surfaces';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeading } from '@/components/ui/section';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/overlays';
import { useI18n, type TranslationKey } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { projectsApi } from '@/lib/api/services';
import { findModuleByOrder, useCurriculumTrack } from '@/lib/curriculum';
import { useAuthStore } from '@/store/auth';
import { useLearningStore } from '@/store/learning';
import { ProjectSubmissionStatus, type LearningProject, type ProjectSubmission } from '@/types/api';

const projectDirections = [
  { id: 'csharp', translationKey: 'direction.csharp' },
  { id: 'python', translationKey: 'direction.python' },
  { id: 'javascript', translationKey: 'direction.javascript' },
  { id: 'java', translationKey: 'direction.java' },
  { id: 'go', translationKey: 'direction.go' },
] as const satisfies ReadonlyArray<{ id: string; translationKey: TranslationKey }>;

function projectKey(id: string): string {
  return `project:${id}`;
}

/** Public HTTPS only. Loopback, private, link-local, and reserved hosts are rejected. */
function isValidRepositoryUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!host || host === 'localhost' || host.endsWith('.localhost')) return false;
    if (host === '::1' || host === '0.0.0.0' || host.endsWith('.local') || host.endsWith('.internal')) return false;

    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const [first, second, third] = ipv4.slice(1).map(Number);
      if (first === 0 || first === 10 || first >= 224) return false;
      if (first === 127 || first === 169 && second === 254 || first === 100 && second >= 64 && second <= 127) return false;
      if (first === 172 && second >= 16 && second <= 31) return false;
      if (first === 192 && second === 168) return false;
      if (third === undefined) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function submissionStatusLabel(status: ProjectSubmissionStatus): TranslationKey {
  switch (status) {
    case ProjectSubmissionStatus.Submitted:
    case ProjectSubmissionStatus.UnderReview:
      return 'status.pending';
    case ProjectSubmissionStatus.ChangesRequested:
      return 'common.inProgress';
    case ProjectSubmissionStatus.Passed:
      return 'common.completed';
    case ProjectSubmissionStatus.Rejected:
      return 'status.rejected';
    default:
      return 'api.state.unavailable';
  }
}

function sortedSubmissions(submissions: ProjectSubmission[]): ProjectSubmission[] {
  return [...submissions].sort((a, b) => Date.parse(b.SubmittedAt) - Date.parse(a.SubmittedAt));
}

export function ProjectsPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const directionId = params.get('direction') ?? projectDirections[0].id;
  const direction = projectDirections.find((item) => item.id === directionId) ?? projectDirections[0];
  const curriculum = useCurriculumTrack(direction.id);
  const modules = curriculum.track?.Modules ?? [];
  const requestedOrder = Number(params.get('module') ?? modules[0]?.Order ?? 0);
  const module = findModuleByOrder(curriculum.track, requestedOrder) ?? modules[0];
  const moduleId = module?.CourseModuleId ?? null;

  const projectsQuery = useQuery({
    queryKey: ['projects', 'module', moduleId],
    queryFn: () => projectsApi.getByModule(moduleId ?? 0),
    enabled: moduleId !== null,
    retry: 1,
  });

  if (curriculum.isPending) return <LoadingState />;
  if (curriculum.error) {
    return <ErrorState message={apiErrorMessage(curriculum.error, t)} onRetry={() => void curriculum.refetch()} />;
  }
  if (!curriculum.track || modules.length === 0 || moduleId === null) {
    return (
      <div className="space-y-6">
        <PageHeading eyebrow={t('nav.projects')} title={t('projects.title')} description={t('projects.subtitle')} />
        <EmptyState title={t('api.state.unavailable')} message={t('state.empty.message')} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={t('nav.projects')}
        title={t('projects.title')}
        description={t('projects.subtitle')}
        actions={<Badge tone="navy">{t('api.state.live')}</Badge>}
      />

      <div className="flex flex-wrap gap-4">
        <div className="w-full sm:w-64">
          <Field label={t('profile.directions')} htmlFor="project-direction">
            <Select
              id="project-direction"
              value={direction.id}
              onChange={(event) => setParams({ direction: event.target.value })}
            >
              {projectDirections.map((item) => (
                <option key={item.id} value={item.id}>{t(item.translationKey)}</option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="w-full sm:w-64">
          <Field label={t('dash.currentModule')} htmlFor="project-module">
            <Select
              id="project-module"
              value={String(module.Order)}
              onChange={(event) => setParams({ direction: direction.id, module: event.target.value })}
            >
              {modules.map((item) => (
                <option key={item.CourseModuleId} value={item.Order}>{item.Title}</option>
              ))}
            </Select>
          </Field>
        </div>
      </div>

      {projectsQuery.isPending ? <LoadingState /> : null}
      {projectsQuery.error ? (
        <ErrorState message={apiErrorMessage(projectsQuery.error, t)} onRetry={() => void projectsQuery.refetch()} />
      ) : null}
      {projectsQuery.data && projectsQuery.data.length === 0 ? (
        <EmptyState title={t('projects.title')} message={t('state.empty.message')} />
      ) : null}
      {projectsQuery.data && projectsQuery.data.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projectsQuery.data.map((project) => (
            <Link
              key={project.LearningProjectId}
              to={`/app/projects/${project.LearningProjectId}`}
              className="group flex flex-col border border-line bg-paper p-5 transition-colors hover:border-line-strong hover:bg-surface"
            >
              <div className="flex items-center justify-between gap-3">
                <Badge tone="navy">{t(direction.translationKey)}</Badge>
                <span className="text-caption font-bold text-subtle">{String(project.Order).padStart(2, '0')}</span>
              </div>
              <h2 className="mt-5 text-base font-bold text-navy">{project.Title}</h2>
              <p className="mt-2 line-clamp-3 flex-1 text-caption leading-relaxed text-muted">{project.Specification}</p>
              <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-caption text-muted">
                <span>{project.Requirements?.length ?? 0} {t('projects.requirements')}</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-navy transition-transform group-hover:translate-x-0.5">
                  {t('common.details')}<ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ProjectDetailPage() {
  const { projectId = '' } = useParams();
  const { t, locale } = useI18n();
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const answers = useLearningStore((state) => state.answers);
  const setAnswer = useLearningStore((state) => state.setAnswer);
  const queryClient = useQueryClient();
  const [url, setUrl] = useState(answers[projectKey(projectId)] ?? '');
  const [open, setOpen] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const numericId = Number(projectId);
  const validId = Number.isInteger(numericId) && numericId > 0;
  const canSubmit = Boolean(session && verification === 'verified');

  const projectQuery = useQuery({
    queryKey: ['projects', 'detail', numericId],
    queryFn: () => projectsApi.getById(numericId),
    enabled: validId,
    retry: 1,
  });
  const submissionsQuery = useQuery({
    queryKey: ['projects', 'submissions', numericId, session?.user.userId],
    queryFn: () => projectsApi.getMySubmissions(numericId),
    enabled: validId && canSubmit,
    retry: 1,
  });
  const submitMutation = useMutation({
    mutationFn: (repositoryUrl: string) => projectsApi.submit(numericId, repositoryUrl),
    onSuccess: async () => {
      setAnswer(projectKey(projectId), '');
      setOpen(false);
      setSubmitError('');
      toast.success(t('projects.submitted'));
      await queryClient.invalidateQueries({ queryKey: ['projects', 'submissions', numericId] });
    },
    onError: (error: unknown) => setSubmitError(apiErrorMessage(error, t)),
  });

  useEffect(() => {
    setUrl(answers[projectKey(projectId)] ?? '');
  }, [projectId, answers]);

  if (!validId) {
    return (
      <div className="space-y-6">
        <PageHeading title={t('projects.title')} />
        <EmptyState title={t('api.state.unavailable')} message={t('state.empty.message')} />
      </div>
    );
  }
  if (projectQuery.isPending) return <LoadingState />;
  if (projectQuery.error || !projectQuery.data) {
    return (
      <ErrorState
        message={projectQuery.error ? apiErrorMessage(projectQuery.error, t) : undefined}
        onRetry={() => void projectQuery.refetch()}
      />
    );
  }

  const project: LearningProject = projectQuery.data;
  const validUrl = isValidRepositoryUrl(url);
  const submissions = sortedSubmissions(submissionsQuery.data ?? []);
  const latest = submissions[0];
  const pendingReview = latest
    ? latest.Status === ProjectSubmissionStatus.Submitted || latest.Status === ProjectSubmissionStatus.UnderReview
    : false;
  const localDraft = answers[projectKey(String(project.LearningProjectId))] ?? '';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!validUrl) return;
    if (canSubmit) {
      setSubmitError('');
      submitMutation.mutate(url.trim());
      return;
    }
    setAnswer(projectKey(String(project.LearningProjectId)), url.trim());
    setOpen(false);
    toast.success(t('projects.draftSaved'));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2 text-caption text-muted">
        <Link to="/app/projects" className="hover:text-navy">{t('projects.title')}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{project.Title}</span>
      </div>
      <PageHeading
        eyebrow={t('nav.projects')}
        title={project.Title}
        description={project.Specification}
        actions={
          <>
            <Badge tone={canSubmit ? 'navy' : 'warning'}>
              {canSubmit ? t('api.state.live') : t('api.state.signInRequired')}
            </Badge>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" disabled={!canSubmit && !validUrl}>
                  <FolderKanban className="h-3.5 w-3.5" />
                  {canSubmit ? t('projects.submit') : t('common.save')}
                </Button>
              </DialogTrigger>
              <DialogContent
                title={canSubmit ? t('projects.submit') : t('projects.draftTitle')}
                description={canSubmit ? t('status.pending') : t('projects.draftSaved')}
              >
                <form onSubmit={submit} className="space-y-4">
                  <Field
                    label={t('projects.repoUrl')}
                    htmlFor="repo-url"
                    error={url && !validUrl ? t('projects.validUrl') : undefined}
                  >
                    <Input
                      id="repo-url"
                      type="url"
                      value={url}
                      onChange={(event) => setUrl(event.target.value)}
                      placeholder={t('projects.repoUrl')}
                    />
                  </Field>
                  {submitError ? <p className="text-caption font-semibold text-danger" role="alert">{submitError}</p> : null}
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" size="sm" type="button" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
                    <Button size="sm" type="submit" disabled={!validUrl || submitMutation.isPending}>
                      {canSubmit ? t('common.submit') : t('common.save')}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="space-y-6">
          {(project.Requirements ?? []).length > 0 ? (
            <Panel>
              <PanelHeader title={t('projects.requirements')} />
              <ul className="divide-y divide-line">
                {(project.Requirements ?? []).map((requirement) => (
                  <li key={requirement.ProjectRequirementId} className="space-y-1 px-5 py-4">
                    <p className="flex items-start gap-2 text-caption font-bold text-ink">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy" />{requirement.Title}
                    </p>
                    <MarkdownContent content={requirement.Description} compact className="ml-5 max-w-none text-muted" />
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
          <Panel>
            <PanelHeader title={t('projects.constraints')} />
            <MarkdownContent content={project.Constraints} compact className="max-w-none p-5" />
          </Panel>
          <Panel>
            <PanelHeader title={t('projects.acceptance')} />
            <MarkdownContent content={project.ExpectedOutcome} compact className="max-w-none p-5 text-muted" />
          </Panel>
        </div>

        <aside className="space-y-6">
          {canSubmit ? (
            <Panel>
              <PanelHeader title={t('projects.submissionStatus')} />
              <div className="space-y-4 p-5">
                {submissionsQuery.isPending ? <LoadingState /> : null}
                {submissionsQuery.error ? (
                  <ErrorState
                    message={apiErrorMessage(submissionsQuery.error, t)}
                    onRetry={() => void submissionsQuery.refetch()}
                  />
                ) : null}
                {!submissionsQuery.isPending && !submissionsQuery.error ? (
                  <>
                    <Badge
                      tone={
                        !latest
                          ? 'neutral'
                          : latest.Status === ProjectSubmissionStatus.Passed
                            ? 'success'
                            : latest.Status === ProjectSubmissionStatus.Rejected
                              ? 'danger'
                              : 'warning'
                      }
                    >
                      {latest ? t(submissionStatusLabel(latest.Status)) : t('common.notStarted')}
                    </Badge>
                    {latest ? (
                      <>
                        {latest.RepositoryUrl ? (
                          <p className="break-all text-caption text-muted">{latest.RepositoryUrl}</p>
                        ) : null}
                        <p className="text-caption text-subtle">
                          {new Date(latest.SubmittedAt).toLocaleString(locale)}
                        </p>
                        {pendingReview ? (
                          <p className="border-l-2 border-warning bg-warning-soft/40 p-3 text-caption leading-relaxed text-muted">
                            {t('projects.pendingReview')}
                          </p>
                        ) : null}
                      </>
                    ) : (
                      <p className="text-caption leading-relaxed text-muted">{t('state.empty.message')}</p>
                    )}
                  </>
                ) : null}
              </div>
            </Panel>
          ) : (
            <Panel>
              <PanelHeader title={t('projects.submissionStatus')} action={<Badge tone="warning">{t('api.state.signInRequired')}</Badge>} />
              <div className="space-y-3 p-5">
                <Badge tone={localDraft ? 'warning' : 'neutral'}>
                  {localDraft ? t('common.completed') : t('common.notStarted')}
                </Badge>
                {localDraft ? <p className="break-all text-caption text-muted">{localDraft}</p> : null}
                <p className="text-caption leading-relaxed text-subtle">{t('projects.draftSaved')}</p>
              </div>
            </Panel>
          )}

          {canSubmit && submissions.length > 0 ? (
            <Panel>
              <PanelHeader title={t('projects.review')} />
              <ul className="divide-y divide-line">
                {submissions.map((submission) => (
                  <li key={submission.ProjectSubmissionId} className="space-y-1 px-5 py-3 text-caption">
                    <p className="font-bold text-navy">#{submission.SubmissionNumber}</p>
                    <p className="text-muted">{t(submissionStatusLabel(submission.Status))}</p>
                    <p className="text-subtle">{new Date(submission.SubmittedAt).toLocaleString(locale)}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          <Panel>
            <PanelHeader title={t('projects.portfolio')} />
            <p className="p-5 text-caption leading-relaxed text-muted">
              {t(canSubmit ? 'projects.pendingReview' : 'api.state.signInRequired')}
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
