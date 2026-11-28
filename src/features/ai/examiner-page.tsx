import { ArrowRight, ClipboardCheck, Info } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Field, Select, Textarea } from '@/components/ui/field';
import { Badge, Panel, PanelHeader, ProgressBar } from '@/components/ui/surfaces';
import { PageHeading } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { useI18n } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { aiExaminerApi, exercisesApi } from '@/lib/api/services';
import { useBackendTopicId } from '@/lib/curriculum';
import { directions, findPath, flattenTopics, resolveTopicTitle } from '@/mocks/roadmaps';
import { useAuthStore } from '@/store/auth';
import type { ExerciseAssessment, ExerciseAttempt } from '@/types/api';

function latestAssessment(attempt: ExerciseAttempt): ExerciseAssessment | null {
  const items = attempt.Assessments ?? [];
  if (items.length === 0) return null;
  return items.reduce((latest, item) =>
    item.ExerciseAssessmentId > latest.ExerciseAssessmentId ? item : latest,
  );
}

export function ExaminerPage() {
  const { t, locale } = useI18n();
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const real = Boolean(session && verification === 'verified');
  const checkingSession = Boolean(session && verification === 'checking');

  const [directionId, setDirectionId] = useState(directions[0].id);
  const direction = directions.find((item) => item.id === directionId) ?? directions[0];
  const path = findPath(direction.pathId);
  const topics = path ? flattenTopics(path).slice(0, 40) : [];
  const [topicOrder, setTopicOrder] = useState(topics[0]?.order ?? 1);
  const topic = topics.find((item) => item.order === topicOrder) ?? topics[0];
  const topicTitle = path && topic ? resolveTopicTitle(path, topic, locale).title : t('examiner.topic');
  const backend = useBackendTopicId(direction.id, topicOrder);
  const topicId = backend.topicId;

  const exercisesQuery = useQuery({
    queryKey: ['examiner', 'exercises', topicId],
    queryFn: () => (topicId === null ? [] : exercisesApi.getByTopic(topicId)),
    enabled: real && topicId !== null,
    retry: 1,
  });

  const exercise = useMemo(() => {
    const published = (exercisesQuery.data ?? []).filter((item) => item.IsPublished);
    published.sort((left, right) => left.Order - right.Order);
    return published[0] ?? null;
  }, [exercisesQuery.data]);

  const [answer, setAnswerText] = useState('');
  const [pending, setPending] = useState(false);
  const [assessment, setAssessment] = useState<ExerciseAssessment | null>(null);
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    setAnswerText('');
    setAssessment(null);
    setErrorText('');
  }, [exercise?.ExerciseId ?? null, real]);

  const criteria = exercise?.Rubric?.Criteria ?? [];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!real || !exercise || pending || !answer.trim()) return;
    setPending(true);
    setErrorText('');
    setAssessment(null);
    try {
      const attempt = await exercisesApi.submitAttempt(exercise.ExerciseId, answer.trim());
      let latest = latestAssessment(attempt);
      if (!latest) {
        latest = await aiExaminerApi.evaluateAttempt(attempt.ExerciseAttemptId);
      }
      setAssessment(latest);
    } catch (error) {
      setErrorText(apiErrorMessage(error, t));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={t('nav.examiner')}
        title={t('examiner.title')}
        actions={
          real ? (
            <Badge tone="navy">{t('api.state.live')}</Badge>
          ) : checkingSession ? (
            <Badge tone="neutral">{t('api.state.checking')}</Badge>
          ) : (
            <Badge tone="warning">{t('api.state.signInRequired')}</Badge>
          )
        }
      />

      {!real && !checkingSession ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-warning bg-warning-soft/40 px-4 py-3 text-[13px] leading-relaxed text-muted">
          <span>{t('api.state.aiRequired')}</span>
          <Button asChild variant="outline" size="sm">
            <Link to="/auth/sign-in">{t('nav.signIn')}</Link>
          </Button>
        </div>
      ) : null}

      <Panel>
        <PanelHeader title={t('examiner.topic')} />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label={t('profile.directions')} htmlFor="examiner-direction">
            <Select id="examiner-direction" value={directionId} onChange={(event) => {
              const next = directions.find((item) => item.id === event.target.value);
              const nextPath = next ? findPath(next.pathId) : undefined;
              const nextOrder = nextPath ? flattenTopics(nextPath)[0]?.order ?? 1 : 1;
              setDirectionId(event.target.value);
              setTopicOrder(nextOrder);
            }}>
              {directions.map((item) => <option key={item.id} value={item.id}>{t(item.translationKey)}</option>)}
            </Select>
          </Field>
          <Field label={t('teacher.topicLabel')} htmlFor="examiner-topic">
            <Select id="examiner-topic" value={topicOrder} onChange={(event) => setTopicOrder(Number(event.target.value))}>
              {topics.map((item) => <option key={item.order} value={item.order}>{path ? resolveTopicTitle(path, item, locale).title : item.title}</option>)}
            </Select>
          </Field>
        </div>
      </Panel>

      {backend.isLoading ? <LoadingState label={t('ai.exercise.loading')} /> : null}
      {backend.error ? <ErrorState message={apiErrorMessage(backend.error, t)} /> : null}
      {!backend.isLoading && topicId === null ? <EmptyState message={t('api.state.unavailable')} /> : null}
      {real && exercisesQuery.isLoading ? <LoadingState label={t('ai.exercise.loading')} /> : null}
      {exercisesQuery.error ? (
        <ErrorState
          message={apiErrorMessage(exercisesQuery.error, t)}
          onRetry={() => void exercisesQuery.refetch()}
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel>
          <PanelHeader title={t('examiner.formLabel')} />
          {checkingSession ? (
            <div className="p-5"><LoadingState label={t('api.state.checking')} /></div>
          ) : !real ? (
            <div className="space-y-4 p-5">
              <p className="flex items-start gap-2 border-l-2 border-warning bg-warning-soft/40 p-3 text-[13px] leading-relaxed text-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                {t('api.state.local')}
              </p>
              <p className="text-[13px] font-bold text-navy">{topicTitle}</p>
              <p className="text-[13px] leading-relaxed text-muted">{t('api.state.aiRequired')}</p>
            </div>
          ) : exercise ? (
            <form onSubmit={(event) => void submit(event)} className="space-y-5 p-5">
              <div className="space-y-3 border border-line bg-paper p-4">
                <p className="tmw-eyebrow">{t('examiner.exercise')}</p>
                <p className="text-base font-bold text-navy">{exercise.Title}</p>
                <p className="tmw-prose text-[13px]">{exercise.Prompt}</p>
                <p className="text-[13px] text-muted">{t('ai.result.maxScore')}: {exercise.MaximumScore}</p>
                {criteria.length > 0 ? (
                  <ul className="space-y-2 border-t border-line pt-3">
                    {criteria.map((criterion) => (
                      <li key={criterion.RubricCriterionId} className="text-[13px] leading-relaxed text-muted">
                        <span className="font-bold text-navy">{criterion.Name}</span>
                        <span className="ml-2">{criterion.Description}</span>
                        <span className="ml-2 tabular-nums">{criterion.MaxScore}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <Field label={t('examiner.answer')} htmlFor="examiner-answer" hint={t('examiner.formHint')}>
                <Textarea id="examiner-answer" value={answer} onChange={(event) => setAnswerText(event.target.value)} placeholder={t('examiner.placeholder')} className="min-h-52" />
              </Field>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={!answer.trim() || pending}>
                  {pending ? t('api.state.checking') : t('examiner.evaluate')}
                  {!pending ? <ArrowRight className="h-3.5 w-3.5" /> : null}
                </Button>
              </div>
              {errorText ? <ErrorState message={errorText} /> : null}
            </form>
          ) : (
            !exercisesQuery.isLoading ? (
              <div className="p-5">
                <EmptyState title={t('examiner.exercise')} message={t('ai.exercise.noExercise')} />
              </div>
            ) : null
          )}
        </Panel>

        <aside className="space-y-6">
          <Panel>
            <PanelHeader title={t('examiner.report')} />
            {assessment ? (
              <div className="space-y-5 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Badge tone={assessment.Passed ? 'success' : 'warning'}>
                    {t(assessment.Passed ? 'examiner.passed' : 'examiner.notPassed')}
                  </Badge>
                  <Badge tone="navy">{assessment.Score} / {exercise?.MaximumScore ?? 0}</Badge>
                </div>
                <ProgressBar
                  value={assessment.Score}
                  max={(exercise?.MaximumScore ?? 0) > 0 ? exercise?.MaximumScore ?? 1 : 1}
                  label={t('ai.result.maxScore')}
                  tone={assessment.Passed ? 'success' : 'warning'}
                />
                <p className="text-sm leading-relaxed text-ink">{assessment.Feedback || t('ai.result.noFeedback')}</p>
                {(assessment.CriterionResults ?? []).length > 0 ? (
                  <div className="space-y-3 border-t border-line pt-3">
                    {assessment.CriterionResults?.map((criterion, index) => (
                      <div key={criterion.AssessmentCriterionResultId || index}>
                        <div className="flex items-center justify-between gap-3 text-[13px] font-bold text-navy">
                          <span>{criterion.RubricCriterion?.Name ?? t('common.details')}</span>
                          <span className="tabular-nums">
                            {criterion.Score} / {criterion.RubricCriterion?.MaxScore ?? exercise?.MaximumScore ?? 0}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-muted">{criterion.Feedback}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
                <div>
                  <p className="tmw-eyebrow">{t('examiner.mistakes')}</p>
                  {(assessment.Findings ?? []).length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-muted">
                      {assessment.Findings?.map((finding, index) => (
                        <li key={finding.AssessmentFindingId || index}>{finding.Description}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[13px] text-muted">{t('examiner.noMistakes')}</p>
                  )}
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to={`/app/teacher?direction=${direction.id}&topic=${topicOrder}`}>{t('lesson.askTeacher')}</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4 p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-tight bg-navy-soft text-navy"><ClipboardCheck className="h-4 w-4" /></span>
                <p className="text-[13px] leading-relaxed text-muted">{t('examiner.pendingNote')}</p>
                <p className="text-[13px] font-bold text-navy">{topicTitle}</p>
              </div>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
