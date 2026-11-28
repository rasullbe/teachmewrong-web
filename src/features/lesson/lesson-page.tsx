import { ArrowLeft, ArrowRight, CheckCircle2, Code2, LockKeyhole, NotebookPen, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/field';
import { Badge, Panel, PanelHeader, ProgressBar } from '@/components/ui/surfaces';
import { PageHeading } from '@/components/ui/section';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { useI18n, type TranslationKey } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { aiExaminerApi, aiTeacherApi, exercisesApi } from '@/lib/api/services';
import { useBackendTopicId } from '@/lib/curriculum';
import { cn, topicKey } from '@/lib/utils';
import { knowledgeCheck, practiceExercise, stageContent, teachMeWrongChallenge } from '@/mocks/lessonContent';
import {
  findDirection,
  findPath,
  flattenTopics,
  resolveTopicTitle,
  type CatalogPath,
  type DirectionInfo,
} from '@/mocks/roadmaps';
import { useAuthStore } from '@/store/auth';
import { useLearningStore } from '@/store/learning';
import type { Exercise, ExerciseAssessment, ExerciseAttempt } from '@/types/api';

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
  const { t } = useI18n();
  const direction = findDirection(pathId);
  const path = direction ? findPath(direction.pathId) : undefined;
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
  const { t, locale, localize } = useI18n();
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const realAccount = Boolean(session && verification === 'verified');
  const topicId = backend.topicId;
  const real = realAccount && topicId !== null;
  const checkingSession = Boolean(session && verification === 'checking');

  const [stage, setStage] = useState<Stage>('introduction');
  const [answer, setAnswerText] = useState('');
  const [correction, setCorrection] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [assessment, setAssessment] = useState<ExerciseAssessment | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [checkChoice, setCheckChoice] = useState<number | null>(null);

  const completedStages = useLearningStore((state) => state.completedStages);
  const notes = useLearningStore((state) => state.notes);
  const completeStage = useLearningStore((state) => state.completeStage);
  const setNote = useLearningStore((state) => state.setNote);
  const setAnswer = useLearningStore((state) => state.setAnswer);

  const key = topicKey(`${path.id}:${entry.order}`);
  const topics = flattenTopics(path);
  const hasNextTopic = topics.some((item) => item.order > entry.order);
  const resolvedTopic = resolveTopicTitle(path, entry, locale);
  const done = completedStages[key] ?? [];
  const stageIndex = stages.indexOf(stage);
  const progress = Math.round((done.length / stages.length) * 100);
  const note = notes[key] ?? '';

  const exercisesQuery = useQuery({
    queryKey: ['lesson', 'exercises', topicId],
    queryFn: () => (topicId === null ? [] : exercisesApi.getByTopic(topicId)),
    enabled: real,
    retry: 1,
  });

  const lessonQuery = useQuery({
    queryKey: ['lesson', 'material', topicId],
    queryFn: () => (topicId === null ? null : aiTeacherApi.generateLesson(topicId)),
    enabled: real,
    retry: 1,
  });

  const exercise = useMemo(() => {
    const published = (exercisesQuery.data ?? []).filter((item) => item.IsPublished);
    published.sort((left, right) => left.Order - right.Order);
    return published[0] ?? null;
  }, [exercisesQuery.data]);

  useEffect(() => {
    setAnswerText('');
    setCorrection('');
    setReasoning('');
    setAssessment(null);
    setSubmitError('');
    setCheckChoice(null);
  }, [exercise?.ExerciseId ?? null, real]);

  const hasServerPass = real && assessment !== null && assessment.Passed === true;

  const submitAnswer = async (response: string) => {
    const text = response.trim();
    if (!real || !exercise || !text || evaluating) return;
    setEvaluating(true);
    setSubmitError('');
    setAssessment(null);
    try {
      const attempt = await exercisesApi.submitAttempt(exercise.ExerciseId, text);
      let latest = latestAssessment(attempt);
      if (!latest) {
        latest = await aiExaminerApi.evaluateAttempt(attempt.ExerciseAttemptId);
      }
      setAssessment(latest);
      setAnswer(`${key}:answer`, text);
    } catch (error) {
      setSubmitError(apiErrorMessage(error, t));
    } finally {
      setEvaluating(false);
    }
  };

  const canContinue = () => {
    if (stage === 'practice') return real ? hasServerPass : answer.trim().length > 0;
    if (stage === 'twm') {
      return real ? hasServerPass : correction.trim().length > 0 && reasoning.trim().length > 0;
    }
    if (stage === 'check') return real ? hasServerPass : checkChoice !== null;
    return true;
  };

  const goNext = () => {
    if (!canContinue()) return;
    completeStage(key, stage);
    if (stageIndex < stages.length - 1) {
      setStage(stages[stageIndex + 1]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const loadError = backend.error ?? exercisesQuery.error ?? lessonQuery.error;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
        <Link to="/app/paths" className="hover:text-navy">{t('paths.title')}</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/app/paths/${direction.id}`} className="hover:text-navy">{t(direction.translationKey)}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{String(entry.order).padStart(2, '0')}</span>
      </div>

      <PageHeading
        eyebrow={`${t('lesson.stageProgress')} ${stageIndex + 1} / ${stages.length}`}
        title={resolvedTopic.title}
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
        <p className="border-l-2 border-warning bg-warning-soft/40 px-4 py-3 text-[13px] leading-relaxed text-muted">
          {t('api.state.aiRequired')}
        </p>
      ) : null}
      {loadError ? <ErrorState message={apiErrorMessage(loadError, t)} onRetry={() => {
        void exercisesQuery.refetch();
        void lessonQuery.refetch();
      }} /> : null}
      {real && backend.isLoading ? <LoadingState label={t('ai.exercise.loading')} /> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-6">
          <Panel className="p-5 md:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge tone="navy">{t(stageLabels[stage])}</Badge>
                <span className="text-[13px] text-subtle">{progress}%</span>
              </div>
              <span className="text-[13px] text-subtle">{t(real ? 'api.state.live' : 'api.state.local')}</span>
            </div>
            <ProgressBar value={progress} className="mb-8" label={t('common.progress')} />

            {checkingSession ? (
              <LoadingState label={t('api.state.checking')} />
            ) : (
              <LessonStage
                stage={stage}
                real={real}
                hasServerPass={hasServerPass}
                exercise={exercise}
                lessonContent={lessonQuery.data?.Content ?? null}
                assessment={assessment}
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
                checkChoice={checkChoice}
                setCheckChoice={setCheckChoice}
                submitAnswer={(text) => void submitAnswer(text)}
                nextHref={hasNextTopic ? `/app/learn/${direction.id}/${entry.order + 1}` : `/app/paths/${direction.id}`}
                nextLabel={hasNextTopic ? t('lesson.completion.next') : t('lesson.completion.backPath')}
              />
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
                const isDone = done.includes(item);
                const active = item === stage;
                const gated = item === 'completion' && real && !hasServerPass;
                const locked = gated || (index > stageIndex && !isDone);
                return (
                  <li key={item}>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => setStage(item)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-tight px-2 py-2 text-left text-[13px] font-semibold transition-colors',
                        active ? 'bg-navy text-cream' : isDone ? 'text-navy hover:bg-navy-soft' : 'text-muted hover:bg-navy-soft/60',
                        locked ? 'cursor-not-allowed text-muted' : '',
                      )}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[13px]">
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
            <PanelHeader title={t('lesson.objective')} />
            <div className="space-y-4 p-4">
              <p className="text-[13px] leading-relaxed text-muted">
                {real && lessonQuery.data
                  ? lessonQuery.data.Title
                  : localize(stageContent.introduction.paragraphs[1])}
              </p>
              <label htmlFor="lesson-note" className="flex items-center gap-2 text-[13px] font-bold text-navy">
                <NotebookPen className="h-3.5 w-3.5" />{t('lesson.saveNote')}
              </label>
              <Textarea
                id="lesson-note"
                value={note}
                onChange={(event) => setNote(key, event.target.value)}
                placeholder={t('lesson.notesPlaceholder')}
                className="min-h-24 text-[13px]"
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
  hasServerPass: boolean;
  exercise: Exercise | null;
  lessonContent: string | null;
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
  checkChoice: number | null;
  setCheckChoice: (value: number) => void;
  submitAnswer: (text: string) => void;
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
      <p className="text-[13px] leading-relaxed text-muted">{assessment.Feedback || t('ai.result.noFeedback')}</p>
      {criteria.length > 0 ? (
        <div className="space-y-3 border-t border-line pt-3">
          {criteria.map((criterion, index) => (
            <div key={criterion.AssessmentCriterionResultId || index}>
              <div className="flex items-center justify-between gap-3 text-[13px] font-bold text-navy">
                <span>{criterion.RubricCriterion?.Name ?? t('common.details')}</span>
                <span className="tabular-nums">
                  {criterion.Score} / {criterion.RubricCriterion?.MaxScore ?? maximumScore}
                </span>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{criterion.Feedback}</p>
            </div>
          ))}
        </div>
      ) : null}
      <div>
        <p className="tmw-eyebrow">{t('examiner.mistakes')}</p>
        {findings.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-muted">
            {findings.map((finding, index) => (
              <li key={finding.AssessmentFindingId || index}>{finding.Description}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[13px] text-muted">{t('examiner.noMistakes')}</p>
        )}
      </div>
    </div>
  );
}

function LessonStage(props: StageProps) {
  const { t, localize } = useI18n();

  if (props.stage === 'practice') {
    if (props.real) {
      return (
        <div className="space-y-5">
          {props.exerciseLoading ? <LoadingState label={t('ai.exercise.loading')} /> : null}
          {props.exercise ? (
            <ExerciseBrief exercise={props.exercise} />
          ) : (
            <EmptyState message={t('ai.exercise.noExercise')} />
          )}
          <Field label={t('examiner.answer')} htmlFor="lesson-practice-answer">
            <Textarea
              id="lesson-practice-answer"
              value={props.answer}
              onChange={(event) => props.setAnswerText(event.target.value)}
              placeholder={t('examiner.placeholder')}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={() => props.submitAnswer(props.answer)}
              disabled={!props.answer.trim() || !props.exercise || props.evaluating}
            >
              {props.evaluating ? t('api.state.checking') : t('examiner.evaluate')}
            </Button>
            <span className="text-[13px] text-subtle">{t('examiner.scoreHelp')}</span>
          </div>
          {props.errorText ? <ErrorState message={props.errorText} /> : null}
          {props.assessment && props.exercise ? (
            <AssessmentReport assessment={props.assessment} maximumScore={props.exercise.MaximumScore} />
          ) : null}
        </div>
      );
    }
    return (
      <div className="space-y-5">
        <p className="text-[13px] text-subtle">{t('api.state.local')}</p>
        <div>
          <p className="tmw-eyebrow">{t('lesson.practice.prompt')}</p>
          <p className="tmw-prose mt-3">{localize(practiceExercise.prompt)}</p>
        </div>
        <Field label={t('examiner.answer')} htmlFor="lesson-local-answer">
          <Textarea
            id="lesson-local-answer"
            value={props.answer}
            onChange={(event) => props.setAnswerText(event.target.value)}
            placeholder={t('lesson.practice.placeholder')}
          />
        </Field>
        <p className="text-[13px] leading-relaxed text-muted">
          {t('ai.exercise.local')} {t('lesson.practice.hint')}: {localize(practiceExercise.hint)}
        </p>
      </div>
    );
  }

  if (props.stage === 'twm') {
    if (props.real) {
      return (
        <div className="space-y-5">
          {props.exercise ? <ExerciseBrief exercise={props.exercise} /> : <EmptyState message={t('ai.exercise.noExercise')} />}
          <div className="space-y-2">
            <label htmlFor="twm-correction" className="text-[13px] font-bold text-navy">{t('lesson.twm.correction')}</label>
            <Textarea id="twm-correction" value={props.correction} onChange={(event) => props.setCorrection(event.target.value)} placeholder={t('lesson.twm.correctionPlaceholder')} />
          </div>
          <div className="space-y-2">
            <label htmlFor="twm-reasoning" className="text-[13px] font-bold text-navy">{t('lesson.twm.reasoning')}</label>
            <Textarea id="twm-reasoning" value={props.reasoning} onChange={(event) => props.setReasoning(event.target.value)} placeholder={t('lesson.twm.reasoningPlaceholder')} />
          </div>
          <Button
            onClick={() => props.submitAnswer(`${props.correction}\n\n${props.reasoning}`)}
            disabled={!props.correction.trim() || !props.reasoning.trim() || !props.exercise || props.evaluating}
          >
            {props.evaluating ? t('api.state.checking') : t('lesson.twm.send')}
          </Button>
          {props.errorText ? <ErrorState message={props.errorText} /> : null}
          {props.assessment && props.exercise ? (
            <AssessmentReport assessment={props.assessment} maximumScore={props.exercise.MaximumScore} />
          ) : null}
        </div>
      );
    }
    return (
      <div className="space-y-5">
        <p className="text-[13px] text-subtle">{t('api.state.local')}</p>
        <p className="tmw-prose">{t('lesson.twm.intro')}</p>
        <div className="border-l-2 border-warning bg-warning-soft/35 p-4">
          <p className="tmw-eyebrow">{t('lesson.twm.claim')}</p>
          <p className="mt-2 text-sm italic leading-relaxed text-ink">{localize(teachMeWrongChallenge.claim)}</p>
        </div>
        <div className="space-y-2">
          <label htmlFor="twm-correction" className="text-[13px] font-bold text-navy">{t('lesson.twm.correction')}</label>
          <Textarea id="twm-correction" value={props.correction} onChange={(event) => props.setCorrection(event.target.value)} placeholder={t('lesson.twm.correctionPlaceholder')} />
        </div>
        <div className="space-y-2">
          <label htmlFor="twm-reasoning" className="text-[13px] font-bold text-navy">{t('lesson.twm.reasoning')}</label>
          <Textarea id="twm-reasoning" value={props.reasoning} onChange={(event) => props.setReasoning(event.target.value)} placeholder={t('lesson.twm.reasoningPlaceholder')} />
        </div>
        {!props.correction.trim() || !props.reasoning.trim() ? (
          <p className="text-[13px] text-subtle">{t('lesson.correctionRequired')}</p>
        ) : null}
        <p className="border-l-2 border-warning bg-warning-soft/40 p-3 text-[13px] leading-relaxed text-muted">{t('ai.exercise.local')}</p>
      </div>
    );
  }

  if (props.stage === 'check') {
    if (props.real) {
      return (
        <div className="space-y-5">
          <Badge tone="navy">{t('api.state.live')}</Badge>
          {props.assessment && props.exercise ? (
            <AssessmentReport assessment={props.assessment} maximumScore={props.exercise.MaximumScore} />
          ) : (
            <EmptyState message={t('examiner.pendingNote')} />
          )}
        </div>
      );
    }
    return (
      <div className="space-y-5">
        <p className="text-[13px] text-subtle">{t('api.state.local')}</p>
        <p className="tmw-eyebrow">{t('lesson.check.question')}</p>
        <p className="text-base font-bold text-navy">{localize(knowledgeCheck.question)}</p>
        <fieldset className="space-y-2">
          {knowledgeCheck.options.map((option, index) => (
            <label key={index} className="flex cursor-pointer items-start gap-3 border border-line p-3 text-sm hover:border-line-strong">
              <input type="radio" name="check-answer" checked={props.checkChoice === index} onChange={() => props.setCheckChoice(index)} className="mt-1 accent-navy" />
              <span>{localize(option)}</span>
            </label>
          ))}
        </fieldset>
        {props.checkChoice !== null ? (
          props.checkChoice === knowledgeCheck.correct ? (
            <div className="border-l-2 border-success bg-success-soft/60 p-3 text-[13px] text-success">
              <p className="font-bold">{t('common.completed')}</p>
              <p className="mt-2 leading-relaxed text-muted">{localize(knowledgeCheck.explanation)}</p>
            </div>
          ) : (
            <p className="border-l-2 border-danger bg-danger-soft/60 p-3 text-[13px] text-danger">{t('lesson.check.incorrect')}</p>
          )
        ) : (
          <p className="text-[13px] text-subtle">{t('lesson.check.select')}</p>
        )}
        <p className="text-[13px] text-subtle">{t('ai.exercise.local')}</p>
      </div>
    );
  }

  if (props.stage === 'completion') {
    if (props.real && !props.hasServerPass) {
      return <EmptyState title={t('examiner.report')} message={t('examiner.notPassed')} />;
    }
    return (
      <div className="space-y-6">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">
            {t(props.real ? 'lesson.completion.title' : 'common.completed')}
          </h2>
          <p className="tmw-prose mt-3">{t(props.real ? 'lesson.completion.body' : 'ai.exercise.local')}</p>
          <p className="mt-2 text-[13px] text-subtle">{t(props.real ? 'api.state.live' : 'api.state.local')}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Badge tone={props.real ? 'success' : 'warning'}>
            {t(props.real ? 'examiner.passed' : 'api.state.local')}
          </Badge>
          {props.real && props.assessment && props.exercise ? (
            <Badge tone="navy">{props.assessment.Score} / {props.exercise.MaximumScore}</Badge>
          ) : null}
          <Button asChild variant={props.nextLabel === t('lesson.completion.backPath') ? 'primary' : 'outline'} size="sm">
            <Link to={props.nextHref}>{props.nextLabel}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (props.real) {
    return (
      <div className="space-y-4">
        <Badge tone="navy">{t('ai.lesson.generated')}</Badge>
        {props.lessonLoading ? <LoadingState label={t('ai.lesson.generating')} /> : null}
        {props.lessonContent ? (
          <MarkdownLesson content={props.lessonContent} />
        ) : (
          <EmptyState message={t('api.state.unavailable')} />
        )}
      </div>
    );
  }

  const content = stageContent[props.stage];
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-subtle">{t('ai.lesson.static')}</p>
      <div className="tmw-prose">
        {content.paragraphs.map((paragraph, index) => <p key={index}>{localize(paragraph)}</p>)}
        {content.bullets ? <ul>{content.bullets.map((bullet, index) => <li key={index}>{localize(bullet)}</li>)}</ul> : null}
        {content.code ? (
          <div className="mt-5">
            {content.codeCaption ? <p className="tmw-eyebrow mb-2">{localize(content.codeCaption)}</p> : null}
            <pre className="tmw-code-block overflow-x-auto border-l-2 border-navy bg-navy-soft/60 p-4"><code>{content.code}</code></pre>
          </div>
        ) : null}
      </div>
    </div>
  );
}

type LessonBlock =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'code'; text: string };

function parseLessonMarkdown(content: string): LessonBlock[] {
  const blocks: LessonBlock[] = [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', text: paragraph.join(' ').trim() });
      paragraph = [];
    }
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      flushParagraph();
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !(lines[index] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[index] ?? '');
        index += 1;
      }
      blocks.push({ kind: 'code', text: codeLines.join('\n') });
      continue;
    }
    if (!trimmed) {
      flushParagraph();
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (heading) {
      flushParagraph();
      const level = Math.min(3, (heading[1] ?? '').length) as 1 | 2 | 3;
      blocks.push({ kind: 'heading', level, text: heading[2] ?? '' });
      continue;
    }
    const unordered = /^[-*]\s+(.+)$/.exec(trimmed);
    const ordered = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (unordered || ordered) {
      flushParagraph();
      const isOrdered = Boolean(ordered);
      const items: string[] = [];
      while (index < lines.length) {
        const current = (lines[index] ?? '').trim();
        const match = isOrdered ? /^\d+\.\s+(.+)$/.exec(current) : /^[-*]\s+(.+)$/.exec(current);
        if (!match) break;
        items.push(match[1] ?? '');
        index += 1;
      }
      index -= 1;
      blocks.push({ kind: 'list', ordered: isOrdered, items });
      continue;
    }
    paragraph.push(trimmed);
  }
  flushParagraph();
  return blocks;
}

function MarkdownLesson({ content }: { content: string }) {
  const blocks = useMemo(() => parseLessonMarkdown(content), [content]);
  return (
    <div className="tmw-prose space-y-4">
      {blocks.map((block, index) => {
        if (block.kind === 'heading') {
          const Tag = `h${block.level + 1}` as 'h2' | 'h3' | 'h4';
          return <Tag key={index}>{block.text}</Tag>;
        }
        if (block.kind === 'paragraph') return <p key={index}>{block.text}</p>;
        if (block.kind === 'list') {
          return block.ordered ? (
            <ol key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ol>
          ) : (
            <ul key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ul>
          );
        }
        return (
          <pre key={index} className="tmw-code-block overflow-x-auto border-l-2 border-navy bg-navy-soft/60 p-4">
            <code>{block.text}</code>
          </pre>
        );
      })}
    </div>
  );
}
