import { useMutation, useQuery } from '@tanstack/react-query';
import { Code2, Info, RotateCcw, Save, Terminal } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/field';
import { Badge, Panel } from '@/components/ui/surfaces';
import { PageHeading } from '@/components/ui/section';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/overlays';
import { useI18n, type TranslationKey } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { codeExecutionApi } from '@/lib/api/services';
import { cn } from '@/lib/utils';
import { starterCode } from '@/mocks/lessonContent';
import { findDirection, findPath, flattenTopics, resolveTopicTitle } from '@/mocks/roadmaps';
import { useLearningStore } from '@/store/learning';
import { CodeExecutionStatus, type CodeExecutionResultDto } from '@/types/api';

const MonacoEditor = lazy(() => import('./monaco-editor'));

function fileName(language: string): string {
  switch (language) {
    case 'python': return 'main.py';
    case 'typescript': return 'index.ts';
    case 'javascript': return 'index.js';
    case 'java': return 'Main.java';
    case 'go': return 'main.go';
    default: return 'Program.cs';
  }
}

function statusKey(status: string): TranslationKey {
  switch (status) {
    case CodeExecutionStatus.Succeeded: return 'ide.status.completed';
    case CodeExecutionStatus.TimedOut: return 'ide.status.timeout';
    case CodeExecutionStatus.InfrastructureError:
    case CodeExecutionStatus.UnsupportedLanguage: return 'api.state.unavailable';
    default: return 'ide.status.failed';
  }
}

function statusTone(status: string): 'success' | 'danger' | 'warning' | 'neutral' {
  switch (status) {
    case CodeExecutionStatus.Succeeded: return 'success';
    case CodeExecutionStatus.TimedOut: return 'warning';
    case CodeExecutionStatus.InfrastructureError:
    case CodeExecutionStatus.UnsupportedLanguage: return 'warning';
    case '': return 'neutral';
    default: return 'danger';
  }
}

export function IdePage() {
  const { directionId = '', order = '' } = useParams();
  const { t, locale } = useI18n();
  const direction = findDirection(directionId);
  const path = direction ? findPath(direction.pathId) : undefined;
  const orderNumber = Number(order);
  const topic = path ? flattenTopics(path).find((item) => item.order === orderNumber) : undefined;
  const language = direction?.monacoLanguage ?? 'csharp';
  const codeKey = `ide:${directionId}:${order}`;

  const answers = useLearningStore((state) => state.answers);
  const setAnswer = useLearningStore((state) => state.setAnswer);
  const [code, setCode] = useState(answers[codeKey] ?? starterCode(language));
  const [stdin, setStdin] = useState('');
  const [expectedOutput, setExpectedOutput] = useState('');
  const [testResult, setTestResult] = useState<'passed' | 'failed' | null>(null);
  const [result, setResult] = useState<CodeExecutionResultDto | null>(null);
  const [tab, setTab] = useState('output');
  const [confirmReset, setConfirmReset] = useState(false);
  const [runError, setRunError] = useState('');

  const languagesQuery = useQuery({
    queryKey: ['code-execution-languages'],
    queryFn: codeExecutionApi.languages,
    staleTime: 300_000,
    retry: false,
  });

  const runMutation = useMutation({
    mutationFn: () => codeExecutionApi.execute(language, code, stdin),
    onSuccess: (data) => {
      setResult(data);
      setRunError('');
      setTestResult(null);
      setTab('output');
      if (data.Status === CodeExecutionStatus.InfrastructureError ||
          data.Status === CodeExecutionStatus.UnsupportedLanguage) {
        toast.warning(t(statusKey(data.Status)), { description: data.Details });
      }
    },
    onError: (error) => {
      const message = apiErrorMessage(error, t);
      setRunError(message);
      setResult(null);
      toast.error(message);
    },
  });

  useEffect(() => {
    setCode(answers[codeKey] ?? starterCode(language));
    setResult(null);
    setConfirmReset(false);
  }, [codeKey, language]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        if (!runMutation.isPending) runMutation.mutate();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [runMutation, code, stdin, language]);

  if (!direction || !path || !topic) {
    return (
      <div className="space-y-6">
        <PageHeading title={t('ide.title')} />
        <EmptyState
          title={t('state.notFound.title')}
          message={t('state.notFound.message')}
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/app">{t('state.backHome')}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const topicTitle = resolveTopicTitle(path, topic, locale).title;
  const languageInfo = languagesQuery.data?.find((item) => item.Name.toLowerCase() === language);
  const runnerAvailable = languageInfo?.Available ?? false;

  const resetCode = () => {
    const starter = starterCode(language);
    setCode(starter);
    setAnswer(codeKey, starter);
    setResult(null);
    setConfirmReset(false);
  };

  const saveCode = () => {
    setAnswer(codeKey, code);
    toast.success(t('ide.saved'), { description: t('ide.submitNote') });
  };

  const compareOutput = () => {
    if (!result || result.Status !== CodeExecutionStatus.Succeeded) {
      setTestResult(null);
      return;
    }
    const normalize = (value: string) => value.replace(/\r\n/g, '\n').trimEnd();
    setTestResult(normalize(result.Stdout) === normalize(expectedOutput) ? 'passed' : 'failed');
  };

  const problems = result
    ? [result.Details, result.Stderr].map((item) => item.trim()).filter(Boolean)
    : runError ? [runError] : [];

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={`${t('ide.title')} · ${t('common.language')}: ${direction.language}`}
        title={topicTitle}
        description={t('ide.sandboxNote')}
        actions={
          <>
            <Badge tone={statusTone(result?.Status ?? '')}>
              {result ? t(statusKey(result.Status)) : t('ide.status.idle')}
            </Badge>
            <Button asChild variant="outline" size="sm">
              <Link to={`/app/learn/${direction.id}/${topic.order}`}>{t('ide.backToLesson')}</Link>
            </Button>
          </>
        }
      />

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-navy" />
            <span className="text-caption font-bold text-navy">{fileName(language)}</span>
            <Badge tone="navy">{direction.version}</Badge>
            {languageInfo && !runnerAvailable ? (
              <Badge tone="warning">{languageInfo.UnavailableReason ?? t('api.state.unavailable')}</Badge>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {result ? (
              <span className="text-caption text-muted">
                {t('ide.runner')}: {result.Runner || '-'} · {t('ide.duration')}: {result.DurationMs} ms
              </span>
            ) : null}
            {confirmReset ? (
              <div className="flex flex-wrap items-center gap-2 border border-line px-2 py-1">
                <span className="text-caption font-bold text-navy">{t('ide.reset')}</span>
                <Button variant="secondary" size="sm" onClick={resetCode}>{t('common.confirm')}</Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>{t('common.cancel')}</Button>
              </div>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
                <RotateCcw className="h-3.5 w-3.5" />{t('ide.reset')}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={saveCode}>
              <Save className="h-3.5 w-3.5" />{t('common.save')}
            </Button>
            <Button
              size="sm"
              onClick={() => runMutation.mutate()}
              disabled={runMutation.isPending || !runnerAvailable}
              title="Ctrl+Enter"
            >
              <Terminal className="h-3.5 w-3.5" />
              {runMutation.isPending ? t('ide.running') : t('ide.run')}
            </Button>
          </div>
        </div>
        <div className="grid items-start lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 border-b border-line lg:border-b-0 lg:border-r">
            <Suspense fallback={<LoadingState />}>
              <MonacoEditor value={code} language={language} onChange={setCode} />
            </Suspense>
          </div>
          <div className="min-w-0">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="px-3">
                <TabsTrigger value="output">{t('ide.output')}</TabsTrigger>
                <TabsTrigger value="problems">{t('ide.problems')}</TabsTrigger>
                <TabsTrigger value="tests">{t('ide.tests')}</TabsTrigger>
              </TabsList>
              <TabsContent value="output" className="space-y-3 p-4">
                <Field label={t('ide.stdin')} htmlFor="ide-stdin">
                  <Textarea
                    id="ide-stdin"
                    rows={3}
                    value={stdin}
                    onChange={(event) => setStdin(event.target.value)}
                    placeholder={t('ide.stdinPlaceholder')}
                    className="tmw-code-block font-mono text-caption"
                  />
                </Field>
                <div className={cn('tmw-code-block rounded-tight bg-navy-deep p-3 text-on-navy', result && 'min-h-32')}>
                  {result ? (
                    result.Stdout ? (
                      <pre className="whitespace-pre-wrap break-words font-mono text-caption">{result.Stdout}</pre>
                    ) : (
                      <p className="text-on-navy-muted">{t('ide.noOutput')}</p>
                    )
                  ) : (
                    <p className="text-on-navy-muted">{t('ide.noOutput')}</p>
                  )}
                </div>
              </TabsContent>
              <TabsContent value="problems" className="p-4">
                {problems.length === 0 ? (
                  <div className="flex items-start gap-2 border-l-2 border-success bg-success-soft/40 p-3 text-caption leading-relaxed text-muted">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span>{t('ide.noProblems')}</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {problems.map((problem, index) => (
                      <pre key={index} className="tmw-code-block whitespace-pre-wrap break-words rounded-tight bg-danger-soft/40 p-3 font-mono text-caption text-danger">
                        {problem}
                      </pre>
                    ))}
                  </div>
                )}
              </TabsContent>
              <TabsContent value="tests" className="space-y-3 p-4">
                <p className="text-caption leading-relaxed text-muted">{t('ide.testsNote')}</p>
                <Field label={t('ide.expectedOutput')} htmlFor="expected-output">
                  <Textarea
                    id="expected-output"
                    rows={4}
                    value={expectedOutput}
                    onChange={(event) => {
                      setExpectedOutput(event.target.value);
                      setTestResult(null);
                    }}
                    className="tmw-code-block font-mono text-caption"
                  />
                </Field>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={compareOutput}
                  disabled={!result || result.Status !== CodeExecutionStatus.Succeeded}
                >
                  {t('ide.checkOutput')}
                </Button>
                {testResult ? (
                  <p className={`text-caption font-bold ${testResult === 'passed' ? 'text-success' : 'text-danger'}`}>
                    {t(testResult === 'passed' ? 'ide.testPassed' : 'ide.testFailed')}
                  </p>
                ) : null}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </Panel>
    </div>
  );
}
