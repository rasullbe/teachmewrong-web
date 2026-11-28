import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, Code2, LockKeyhole, NotebookPen, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { MarkdownContent } from '@/components/content/markdown';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/field';
import { Badge, Panel, PanelHeader, ProgressBar } from '@/components/ui/surfaces';
import { PageHeading } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { useI18n, type TranslationKey } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { aiTeacherApi, exercisesApi } from '@/lib/api/services';
import { topicProgressById, useBackendTopicId, useMyTopicProgress } from '@/lib/curriculum';
import { cn } from '@/lib/utils';
import {
  findDirection,
  findPath,
  flattenTopics,
  type CatalogPath,
  type DirectionInfo,
} from '@/mocks/roadmaps';
import { useAuthStore } from '@/store/auth';
import { useLearningStore } from '@/store/learning';
import {
  ExerciseType,
  LearningProgressStatus,
  LessonMaterialStatus,
  type Exercise,
  type ExerciseAssessment,
  type ExerciseAttempt,
} from '@/types/api';

const stages = [
  'introduction',
  'theory',
  'syntax',
  'examples',
  'application',
  'mistakes',
  'practice',
  'twm',
  'check',
  'completion',
] as const;

type Stage = (typeof stages)[number];
type RoadmapEntry = ReturnType<typeof flattenTopics>[number];

const interactiveStages: Stage[] = ['practice', 'twm', 'check'];

const stageExerciseType: Partial<Record<Stage, ExerciseType>> = {
  practice: ExerciseType.Coding,
  twm: ExerciseType.ErrorDetection,
  check: ExerciseType.ExplainError,
};

const stageLabels: Record<Stage, TranslationKey> = {
  introduction: 'lesson.stage.introduction',
  theory: 'lesson.stage.theory',
  syntax: 'lesson.stage.syntax',
  examples: 'lesson.stage.examples',
  application: 'lesson.stage.application',
  mistakes: 'lesson.stage.mistakes',
  practice: 'lesson.stage.practice',
  twm: 'lesson.stage.twm',
  check: 'lesson.stage.check',
  completion: 'lesson.stage.completion',
};

function latestAssessment(attempt: ExerciseAttempt): ExerciseAssessment | null {
  const items = attempt.Assessments ?? [];
  if (items.length === 0) return null;
  return items.reduce((latest, item) =>
    item.ExerciseAssessmentId > latest.ExerciseAssessmentId ? item : latest,
  );
}

export function LessonPage() {
  const { pathId = '', order = '' } = useParams();
  const { t, locale } = useI18n();
  const direction = findDirection(pathId);
  const path = direction ? findPath(direction.pathId, locale) : undefined;
  const orderNumber = Number(order);
  const entry = path ? flattenTopics(path).find((item) => item.order === orderNumber) : undefined;
  const backend = useBackendTopicId(direction?.id ?? '', orderNumber);

  if (!direction || !path || !entry) {
    return (
      <div className="space-y-6">
        <PageHeading title={t('paths.title')} />
        <EmptyState title={t('state.notFound.title')} message={t('state.notFound.message')} />
      </div>
    );
  }

  return (
    <LessonTopic
      key={`${pathId}:${order}`}
      direction={direction}
      path={path}
      entry={entry}
      backend={backend}
    />
  );
}

interface LessonTopicProps {
  direction: DirectionInfo;
  path: CatalogPath;
  entry: RoadmapEntry;
  backend: ReturnType<typeof useBackendTopicId>;
}

function LessonTopic({ direction, path, entry, backend }: LessonTopicProps) {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const submittingRef = useRef(false);
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const realAccount = Boolean(session && verification === 'verified');
  const topicId = backend.topicId;
  const real = realAccount && topicId !== null;
  const checkingSession = Boolean(session && verification === 'checking');

  const [stage, setStage] = useState<Stage>('introduction');
  const [furthestStage, setFurthestStage] = useState(0);
  const [answer, setAnswerText] = useState('');
  const [correction, setCorrection] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [checkAnswer, setCheckAnswer] = useState('');
  const [assessments, setAssessments] = useState<Record<number, ExerciseAssessment>>({});
  const [evaluating, setEvaluating] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const notes = useLearningStore((state) => state.notes);
  const setNote = useLearningStore((state) => state.setNote);

  const key = `tmw.topic.${path.id}:${entry.order}`;
  const topics = flattenTopics(path);
  const hasNextTopic = topics.some((item) => item.order > entry.order);
  const note = notes[key] ?? '';

  const exercisesQuery = useQuery({
    queryKey: ['lesson', 'exercises', topicId, locale],
    queryFn: () => (topicId === null ? [] : exercisesApi.getByTopic(topicId)),
    enabled: real,
    retry: 1,
  });

  const lessonQuery = useQuery({
    queryKey: ['lesson', 'material', topicId, locale],
    queryFn: () => (topicId === null ? null : aiTeacherApi.generateLesson(topicId)),
    enabled: real,
    // Generation is billable and non-idempotent. Cache per locale; never retry automatically.
    retry: false,
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
  });

  const progressQuery = useMyTopicProgress();
  const topicProgress = topicId === null ? undefined : topicProgressById(progressQuery.data).get(topicId);
  const isMastered = topicProgress?.Status === LearningProgressStatus.Mastered;
  const lessonFailed = lessonQuery.data?.Status === LessonMaterialStatus.Failed;

  const exercises = useMemo(() => {
    const published = (exercisesQuery.data ?? []).filter((item) => item.IsPublished);
    return published.sort((left, right) => left.Order - right.Order);
  }, [exercisesQuery.data]);

  const exerciseIds = exercises.map((exercise) => exercise.ExerciseId).join(',');
  const attemptsQuery = useQuery({
    queryKey: ['lesson', 'attempts', topicId, exerciseIds],
    queryFn: async (): Promise<ExerciseAttempt[]> => {
      if (topicId === null || exercises.length === 0) return [];
      const groups = await Promise.all(
        exercises.map((exercise) => exercisesApi.getMyAttempts(exercise.ExerciseId)),
      );
      return groups.flat();
    },
    enabled: real && exercises.length > 0,
    retry: 1,
    staleTime: 30 * 1000,
  });

  const exerciseByType = useMemo(() => {
    const map = new Map<ExerciseType, Exercise>();
    for (const exercise of exercises) {
      if (!map.has(exercise.Type)) map.set(exercise.Type, exercise);
    }
    return map;
  }, [exercises]);

  useEffect(() => {
    const restored: Record<number, ExerciseAssessment> = {};
    for (const attempt of attemptsQuery.data ?? []) {
      const latest = latestAssessment(attempt);
      if (!latest) continue;
      const current = restored[attempt.ExerciseId];
      if (!current || latest.ExerciseAssessmentId > current.ExerciseAssessmentId) {
        restored[attempt.ExerciseId] = latest;
      }
    }
    setAssessments(restored);
  }, [attemptsQuery.data]);

  const exerciseForStage = (item: Stage): Exercise | null => {
    const type = stageExerciseType[item];
    return type === undefined ? null : exerciseByType.get(type) ?? null;
  };

  const activeExercise = exerciseForStage(stage);
  const activeAssessment = activeExercise ? assessments[activeExercise.ExerciseId] ?? null : null;
  const stagePassed = (item: Stage): boolean => {
    const exercise = exerciseForStage(item);
    return exercise ? assessments[exercise.ExerciseId]?.Passed === true : false;
  };
  const allInteractivePassed = interactiveStages.every(stagePassed);

  const submitAnswer = async (exerciseId: number, response: string) => {
    const text = response.trim();
    if (!real || !text || submittingRef.current) return;
    submittingRef.current = true;
    setEvaluating(true);
    setSubmitError('');
    try {
      const attempt = await exercisesApi.submitAttempt(exerciseId, text);
      const latest = latestAssessment(attempt);
      if (!latest) {
        setSubmitError(t('ai.result.noFeedback'));
        return;
      }
      setAssessments((current) => ({ ...current, [exerciseId]: latest }));
      queryClient.invalidateQueries({ queryKey: ['lesson', 'attempts', topicId] });
      queryClient.invalidateQueries({ queryKey: ['curriculum', 'my-progress'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['learning-paths'] });
      queryClient.invalidateQueries({ queryKey: ['learning-path'] });
    } catch (error) {
      setSubmitError(apiErrorMessage(error, t));
    } finally {
      submittingRef.current = false;
      setEvaluating(false);
    }
  };

  const canContinue = () => {
    if (stage === 'completion') return allInteractivePassed && isMastered;
    if (stageExerciseType[stage] !== undefined) return real ? stagePassed(stage) : false;
    return true;
  };

  const goNext = () => {
    if (!canContinue()) return;
    const index = stages.indexOf(stage);
    setFurthestStage((current) => Math.max(current, index + 1));
    if (index < stages.length - 1) {
      setStage(stages[index + 1]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const loadError = backend.error ?? exercisesQuery.error ?? lessonQuery.error ?? progressQuery.error ?? attemptsQuery.error;
  const stageIndex = stages.indexOf(stage);
  const stageDone = (item: Stage, index: number) => {
    if (item === 'completion') return allInteractivePassed && isMastered;
    if (stageExerciseType[item] !== undefined) return stagePassed(item);
    return index < furthestStage;
  };
  const progress = Math.round((stages.filter(stageDone).length / stages.length) * 100);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2 text-caption text-muted">
        <Link to="/app/paths" className="hover:text-navy">{t('paths.title')}</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/app/paths/${direction.id}`} className="hover:text-navy">{t(direction.translationKey)}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{String(entry.order).padStart(2, '0')}</span>
      </div>

      <PageHeading
        eyebrow={`${t('lesson.stageProgress')} ${stageIndex + 1} / ${stages.length}`}
        title={entry.title}
        actions={
          <>
            {real ? (
              <Badge tone="navy">{t('api.state.live')}</Badge>
            ) : checkingSession ? (
              <Badge tone="neutral">{t('api.state.checking')}</Badge>
            ) : (
              <Badge tone="warning">{t('api.state.signInRequired')}</Badge>
            )}
            <Button asChild variant="outline" size="sm">
              <Link to={`/app/teacher?direction=${direction.id}&topic=${entry.order}`}><Sparkles className="h-3.5 w-3.5" />{t('lesson.askTeacher')}</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to={`/app/ide/${direction.id}/${entry.order}`}><Code2 className="h-3.5 w-3.5" />{t('lesson.openIde')}</Link>
            </Button>
          </>
        }
      />

      {!real && !checkingSession ? (
        <p className="border-l-2 border-warning bg-warning-soft/40 px-4 py-3 text-caption leading-relaxed text-muted">
          {t('api.state.aiRequired')}
        </p>
      ) : null}
      {loadError ? <ErrorState message={apiErrorMessage(loadError, t)} onRetry={() => {
        void exercisesQuery.refetch();
        void lessonQuery.refetch();
        void progressQuery.refetch();
        void attemptsQuery.refetch();
      }} /> : null}
      {real && backend.isLoading ? <LoadingState label={t('ai.exercise.loading')} /> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <Panel className="p-5 md:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge tone="navy">{t(stageLabels[stage])}</Badge>
                <span className="text-caption text-subtle">{progress}%</span>
              </div>
              <span className="text-caption text-subtle">{t(real ? 'api.state.live' : 'api.state.signInRequired')}</span>
            </div>
            <ProgressBar value={progress} className="mb-8" label={t('common.progress')} />

            {checkingSession ? (
              <LoadingState label={t('api.state.checking')} />
            ) : (
              <motion.div
                key={stage}
                initial={reduceMotion ? false : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.22, 0.8, 0.24, 1] }}
              >
                <LessonStage
                  stage={stage}
                  real={real}
                  exercise={activeExercise}
                  lessonContent={lessonFailed ? null : lessonQuery.data?.Content ?? null}
                  lessonFailed={lessonFailed}
                  onRetryLesson={() => void lessonQuery.refetch()}
                  assessment={activeAssessment}
                  evaluating={evaluating}
                  errorText={submitError}
                  exerciseLoading={exercisesQuery.isLoading}
                  lessonLoading={lessonQuery.isLoading}
                  answer={answer}
                  setAnswerText={setAnswerText}
                  correction={correction}
                  setCorrection={setCorrection}
                  reasoning={reasoning}
                  setReasoning={setReasoning}
                  checkAnswer={checkAnswer}
                  setCheckAnswer={setCheckAnswer}
                  submitAnswer={(exerciseId, text) => void submitAnswer(exerciseId, text)}
                  allInteractivePassed={allInteractivePassed}
                  isMastered={isMastered}
                  nextHref={hasNextTopic ? `/app/learn/${direction.id}/${entry.order + 1}` : `/app/paths/${direction.id}`}
                  nextLabel={hasNextTopic ? t('lesson.completion.next') : t('lesson.completion.backPath')}
                />
              </motion.div>
            )}

            <div className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              {stageIndex > 0 ? (
                <Button variant="ghost" size="sm" onClick={() => setStage(stages[stageIndex - 1])}>
                  <ArrowLeft className="h-3.5 w-3.5" />{t('common.previous')}
                </Button>
              ) : (
                <Button variant="ghost" size="sm" disabled>
                  <ArrowLeft className="h-3.5 w-3.5" />{t('common.previous')}
                </Button>
              )}
              {stage === 'completion' ? (
                <Button asChild size="sm" variant={hasNextTopic ? 'primary' : 'secondary'}>
                  <Link to={hasNextTopic ? `/app/learn/${direction.id}/${entry.order + 1}` : `/app/paths/${direction.id}`}>
                    {hasNextTopic ? t('lesson.completion.next') : t('lesson.completion.backPath')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              ) : (
                <Button size="sm" onClick={goNext} disabled={checkingSession || !canContinue()}>
                  {t('common.next')}<ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </Panel>
        </div>

        <aside className="space-y-6">
          <Panel>
            <PanelHeader title={t('lesson.stageProgress')} />
            <ol className="p-3">
              {stages.map((item, index) => {
                const isDone = stageDone(item, index);
                const active = item === stage;
                const previousInteractiveLocked =
                  (item === 'twm' && !stagePassed('practice')) ||
                  (item === 'check' && !stagePassed('twm'));
                const gated = item === 'completion' && !(allInteractivePassed && isMastered);
                const locked = gated || previousInteractiveLocked || (index > furthestStage + 1);
                return (
                  <li key={item}>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => setStage(item)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-tight px-2 py-2 text-left text-caption font-semibold transition-colors',
                        active ? 'bg-navy text-on-navy' : isDone ? 'text-navy hover:bg-navy-soft' : 'text-muted hover:bg-navy-soft/60',
                        locked ? 'cursor-not-allowed text-muted' : '',
                      )}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-caption">
                        {isDone ? <CheckCircle2 className="h-3 w-3" /> : index + 1}
                      </span>
                      <span className="flex-1">{t(stageLabels[item])}</span>
                      {locked ? <LockKeyhole className="h-3 w-3" /> : null}
                    </button>
                  </li>
                );
              })}
            </ol>
          </Panel>

          <Panel>
            <PanelHeader title={t('lesson.aiTools')} />
            <div className="space-y-4 p-4">
              <p className="text-caption leading-relaxed text-muted">{t('lesson.aiToolsNote')}</p>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to={`/app/teacher?direction=${direction.id}&topic=${entry.order}`}>
                    <Sparkles className="h-3.5 w-3.5" />{t('lesson.askTeacher')}
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to={`/app/examiner?direction=${direction.id}&topic=${entry.order}`}>
                    <ClipboardCheck className="h-3.5 w-3.5" />{t('lesson.openExaminer')}
                  </Link>
                </Button>
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={t('lesson.objective')} />
            <div className="space-y-4 p-4">
              <p className="text-caption leading-relaxed text-muted">
                {real && lessonQuery.data
                  ? lessonQuery.data.Title
                  : t('api.state.signInRequired')}
              </p>
              <label htmlFor="lesson-note" className="flex items-center gap-2 text-caption font-bold text-navy">
                <NotebookPen className="h-3.5 w-3.5" />{t('lesson.saveNote')}
              </label>
              <Textarea
                id="lesson-note"
                value={note}
                onChange={(event) => setNote(key, event.target.value)}
                placeholder={t('lesson.notesPlaceholder')}
                className="min-h-24 text-caption"
              />
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

interface StageProps {
  stage: Stage;
  real: boolean;
  exercise: Exercise | null;
  lessonContent: string | null;
  lessonFailed: boolean;
  onRetryLesson: () => void;
  assessment: ExerciseAssessment | null;
  evaluating: boolean;
  errorText: string;
  exerciseLoading: boolean;
  lessonLoading: boolean;
  answer: string;
  setAnswerText: (value: string) => void;
  correction: string;
  setCorrection: (value: string) => void;
  reasoning: string;
  setReasoning: (value: string) => void;
  checkAnswer: string;
  setCheckAnswer: (value: string) => void;
  submitAnswer: (exerciseId: number, response: string) => void;
  allInteractivePassed: boolean;
  isMastered: boolean;
  nextHref: string;
  nextLabel: string;
}

function ExerciseBrief({ exercise }: { exercise: Exercise }) {
  const { t } = useI18n();
  const criteria = exercise.Rubric?.Criteria ?? [];
  return (
    <div className="space-y-3 border border-line bg-paper p-4">
      <p className="tmw-eyebrow">{t('examiner.exercise')}</p>
      <p className="text-base font-bold text-navy">{exercise.Title}</p>
      <MarkdownContent content={exercise.Prompt} compact className="max-w-none" />
      <p className="text-caption text-muted">{t('ai.result.maxScore')}: {exercise.MaximumScore}</p>
      {criteria.length > 0 ? (
        <ul className="space-y-2 border-t border-line pt-3">
          {criteria.map((criterion) => (
            <li key={criterion.RubricCriterionId} className="text-caption leading-relaxed text-muted">
              <span className="font-bold text-navy">{criterion.Name}</span>
              <span className="ml-2">{criterion.Description}</span>
              <span className="ml-2 tabular-nums">{criterion.MaxScore}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AssessmentReport({ assessment, maximumScore }: { assessment: ExerciseAssessment; maximumScore: number }) {
  const { t } = useI18n();
  const criteria = assessment.CriterionResults ?? [];
  const findings = assessment.Findings ?? [];
  return (
    <div className="space-y-4 border border-line bg-paper p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold text-navy">{t('lesson.twm.feedback')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={assessment.Passed ? 'success' : 'warning'}>
            {t(assessment.Passed ? 'examiner.passed' : 'examiner.notPassed')}
          </Badge>
          <Badge tone="navy">{assessment.Score} / {maximumScore}</Badge>
        </div>
      </div>
      <ProgressBar
        value={assessment.Score}
        max={maximumScore > 0 ? maximumScore : 1}
        label={t('ai.result.maxScore')}
        tone={assessment.Passed ? 'success' : 'warning'}
      />
      <MarkdownContent content={assessment.Feedback || t('ai.result.noFeedback')} compact className="max-w-none text-muted" />
      {criteria.length > 0 ? (
        <div className="space-y-3 border-t border-line pt-3">
          {criteria.map((criterion, index) => (
            <div key={criterion.AssessmentCriterionResultId || index}>
              <div className="flex items-center justify-between gap-3 text-caption font-bold text-navy">
                <span>{criterion.RubricCriterion?.Name ?? t('common.details')}</span>
                <span className="tabular-nums">
                  {criterion.Score} / {criterion.RubricCriterion?.MaxScore ?? maximumScore}
                </span>
              </div>
              <MarkdownContent content={criterion.Feedback} compact className="mt-1 max-w-none text-muted" />
            </div>
          ))}
        </div>
      ) : null}
      <div>
        <p className="tmw-eyebrow">{t('examiner.mistakes')}</p>
        {findings.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-caption leading-relaxed text-muted">
            {findings.map((finding, index) => (
              <li key={finding.AssessmentFindingId || index}>
                <MarkdownContent content={finding.Description} compact className="max-w-none text-muted" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-caption text-muted">{t('examiner.noMistakes')}</p>
        )}
      </div>
    </div>
  );
}

function LessonStage(props: StageProps) {
  const { t } = useI18n();

  if (!props.real) {
    return <EmptyState title={t('api.state.signInRequired')} message={t('api.state.aiRequired')} />;
  }

  if (props.stage === 'practice') {
    return (
      <div className="space-y-5">
        {props.exerciseLoading ? <LoadingState label={t('ai.exercise.loading')} /> : null}
        {props.exercise ? (
          <ExerciseBrief exercise={props.exercise} />
        ) : (
          <EmptyState message={t('ai.exercise.noExercise')} />
        )}
        <Field label={t('lesson.practice.prompt')} htmlFor="lesson-practice-answer">
          <Textarea
            id="lesson-practice-answer"
            value={props.answer}
            onChange={(event) => props.setAnswerText(event.target.value)}
            placeholder={t('lesson.practice.placeholder')}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => props.exercise && props.submitAnswer(props.exercise.ExerciseId, props.answer)}
            disabled={!props.answer.trim() || !props.exercise || props.evaluating}
          >
            {props.evaluating ? t('lesson.practice.checking') : t('lesson.practice.run')}
          </Button>
          <span className="text-caption text-subtle">{t('examiner.scoreHelp')}</span>
        </div>
        {props.errorText ? <ErrorState message={props.errorText} /> : null}
        {props.assessment && props.exercise ? (
          <AssessmentReport assessment={props.assessment} maximumScore={props.exercise.MaximumScore} />
        ) : null}
      </div>
    );
  }

  if (props.stage === 'twm') {
    return (
      <div className="space-y-5">
        {props.exerciseLoading ? <LoadingState label={t('ai.exercise.loading')} /> : null}
        {props.exercise ? <ExerciseBrief exercise={props.exercise} /> : <EmptyState message={t('ai.exercise.noExercise')} />}
        <div className="space-y-2">
          <label htmlFor="twm-correction" className="text-caption font-bold text-navy">{t('lesson.twm.correction')}</label>
          <Textarea id="twm-correction" value={props.correction} onChange={(event) => props.setCorrection(event.target.value)} placeholder={t('lesson.twm.correctionPlaceholder')} />
        </div>
        <div className="space-y-2">
          <label htmlFor="twm-reasoning" className="text-caption font-bold text-navy">{t('lesson.twm.reasoning')}</label>
          <Textarea id="twm-reasoning" value={props.reasoning} onChange={(event) => props.setReasoning(event.target.value)} placeholder={t('lesson.twm.reasoningPlaceholder')} />
        </div>
        <Button
          onClick={() => props.exercise && props.submitAnswer(
            props.exercise.ExerciseId,
            `${props.correction}\n\n${props.reasoning}`,
          )}
          disabled={!props.correction.trim() || !props.reasoning.trim() || !props.exercise || props.evaluating}
        >
          {props.evaluating ? t('lesson.twm.evaluating') : t('lesson.twm.send')}
        </Button>
        {props.errorText ? <ErrorState message={props.errorText} /> : null}
        {props.assessment && props.exercise ? (
          <AssessmentReport assessment={props.assessment} maximumScore={props.exercise.MaximumScore} />
        ) : null}
      </div>
    );
  }

  if (props.stage === 'check') {
    return (
      <div className="space-y-5">
        {props.exerciseLoading ? <LoadingState label={t('ai.exercise.loading')} /> : null}
        {props.exercise ? <ExerciseBrief exercise={props.exercise} /> : <EmptyState message={t('ai.exercise.noExercise')} />}
        <Field label={t('lesson.check.answer')} htmlFor="lesson-check-answer">
          <Textarea
            id="lesson-check-answer"
            value={props.checkAnswer}
            onChange={(event) => props.setCheckAnswer(event.target.value)}
            placeholder={t('lesson.check.placeholder')}
          />
        </Field>
        <Button
          onClick={() => props.exercise && props.submitAnswer(props.exercise.ExerciseId, props.checkAnswer)}
          disabled={!props.checkAnswer.trim() || !props.exercise || props.evaluating}
        >
          {props.evaluating ? t('lesson.practice.checking') : t('lesson.check.send')}
        </Button>
        {props.errorText ? <ErrorState message={props.errorText} /> : null}
        {props.assessment && props.exercise ? (
          <AssessmentReport assessment={props.assessment} maximumScore={props.exercise.MaximumScore} />
        ) : (
          <EmptyState message={t('examiner.pendingNote')} />
        )}
      </div>
    );
  }

  if (props.stage === 'completion') {
    if (!props.allInteractivePassed || !props.isMastered) {
      return <EmptyState title={t('lesson.completion.title')} message={t('lesson.completion.pending')} />;
    }
    return (
      <div className="space-y-6">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">{t('lesson.completion.title')}</h2>
          <p className="tmw-prose mt-3">{t('lesson.completion.body')}</p>
          <p className="mt-2 text-caption text-subtle">{t('api.state.live')}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Badge tone="success">{t('examiner.passed')}</Badge>
          <Button asChild variant={props.nextLabel === t('lesson.completion.backPath') ? 'primary' : 'outline'} size="sm">
            <Link to={props.nextHref}>{props.nextLabel}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {props.lessonFailed ? (
        <ErrorState message={t('ai.lesson.failed')} onRetry={props.onRetryLesson} retryLabel={t('ai.lesson.retry')} />
      ) : (
        <>
          <Badge tone="navy">{t('ai.lesson.generated')}</Badge>
          {props.lessonLoading ? <LoadingState label={t('ai.lesson.generating')} /> : null}
          {props.lessonContent ? (
            <MarkdownContent content={props.lessonContent} />
          ) : (
            <EmptyState message={t('api.state.unavailable')} />
          )}
        </>
      )}
    </div>
  );
}
