import { ArrowUp, Bot, KeyRound, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Field, Select, Textarea } from '@/components/ui/field';
import { Badge, Panel, PanelHeader } from '@/components/ui/surfaces';
import { PageHeading } from '@/components/ui/section';
import { useI18n } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { aiTeacherApi } from '@/lib/api/services';
import { useBackendTopicId } from '@/lib/curriculum';
import { directions, findPath, flattenTopics, resolveTopicTitle } from '@/mocks/roadmaps';
import { useAuthStore } from '@/store/auth';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  text: string;
}

export function TeacherPage() {
  const { t, locale } = useI18n();
  const [params, setParams] = useSearchParams();
  const session = useAuthStore((state) => state.session);
  const canUseAi = Boolean(session);

  const directionParam = params.get('direction') ?? '';
  const topicParam = params.get('topic') ?? '';
  const initialDirection = directions.find((item) => item.id === directionParam) ?? directions[0];
  const [directionId, setDirectionId] = useState(initialDirection.id);
  const direction = directions.find((item) => item.id === directionId) ?? directions[0];
  const path = findPath(direction.pathId);
  const catalogTopics = path ? flattenTopics(path) : [];
  const initialTopic = catalogTopics.find((item) => String(item.order) === topicParam)?.order ?? catalogTopics[0]?.order ?? 1;
  const [topicOrder, setTopicOrder] = useState(initialTopic);
  const topic = catalogTopics.find((item) => item.order === topicOrder);
  const topicTitle = path && topic ? resolveTopicTitle(path, topic, locale).title : t('teacher.title');
  const backend = useBackendTopicId(direction.id, topicOrder);

  const [messages, setMessages] = useState<Message[]>([
    { id: 0, role: 'assistant', text: t('teacher.welcome') },
  ]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollTo({ top: node.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [messages, pending]);

  const suggestions = [t('teacher.suggestion1'), t('teacher.suggestion2'), t('teacher.suggestion3')];

  const updateContext = (nextDirectionId: string, nextOrder: number) => {
    setDirectionId(nextDirectionId);
    setTopicOrder(nextOrder);
    setParams({ direction: nextDirectionId, topic: String(nextOrder) });
    setError('');
  };

  const ask = async (text: string) => {
    const query = text.trim();
    if (!query || pending) return;
    if (!canUseAi) {
      setError(t('api.state.aiRequired'));
      return;
    }
    if (backend.topicId === null) {
      setError(backend.error ? apiErrorMessage(backend.error, t) : t('ai.exercise.noExercise'));
      return;
    }
    setError('');
    setMessages((current) => [...current, { id: Date.now(), role: 'user', text: query }]);
    setInput('');
    setPending(true);
    try {
      const reply = await aiTeacherApi.explain(backend.topicId, query);
      setMessages((current) => [...current, { id: Date.now() + 1, role: 'assistant', text: reply }]);
    } catch (apiError) {
      setError(apiErrorMessage(apiError, t));
    } finally {
      setPending(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void ask(input);
  };

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={t('nav.teacher')}
        title={t('teacher.title')}
        description={t('teacher.subtitle')}
        actions={<Badge tone={canUseAi ? 'navy' : 'warning'}>{t(canUseAi ? 'api.state.live' : 'api.state.signInRequired')}</Badge>}
      />

      {!canUseAi ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-warning bg-warning-soft/40 px-4 py-3 text-caption leading-relaxed text-muted">
          <span>{t('api.state.aiRequired')}</span>
          <Button asChild variant="outline" size="sm">
            <Link to="/auth/sign-in"><KeyRound className="h-3.5 w-3.5" />{t('nav.signIn')}</Link>
          </Button>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <Panel className="flex flex-col">
          <PanelHeader
            title={t('teacher.conversation')}
            action={<span className="flex items-center gap-1.5 text-caption text-muted"><Bot className="h-3.5 w-3.5" />{topicTitle}</span>}
          />
          <div ref={scrollRef} className="tmw-scrollbar max-h-[620px] min-h-[220px] flex-1 space-y-5 overflow-y-auto p-5">
            {messages.map((message) => (
              <article
                key={message.id}
                className={message.role === 'user'
                  ? 'max-w-[85%] border border-line bg-navy-soft/50 p-4'
                  : 'max-w-[92%] border-l-2 border-navy bg-paper p-4'}
              >
                <p className="tmw-eyebrow mb-2">{message.role === 'user' ? t('teacher.you') : t('teacher.assistant')}</p>
                <MessageBody text={message.text} />
              </article>
            ))}
            {pending ? (
              <p className="flex items-center gap-2 text-caption text-muted" role="status">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-navy" />{t('teacher.thinking')}
              </p>
            ) : null}
            {error ? <p className="border-l-2 border-danger bg-danger-soft/50 p-3 text-caption text-danger" role="alert">{error}</p> : null}
          </div>
          <form onSubmit={onSubmit} className="border-t border-line p-4">
            <label htmlFor="teacher-message" className="sr-only">{t('teacher.placeholder')}</label>
            <Textarea
              id="teacher-message"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t('teacher.placeholder')}
              className="min-h-20"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-caption text-subtle">{canUseAi ? t('teacher.context') : t('api.state.aiRequired')}</p>
              <Button type="submit" size="sm" disabled={!input.trim() || pending || !canUseAi || backend.topicId === null}>
                {t('teacher.send')}<ArrowUp className="h-3.5 w-3.5" />
              </Button>
            </div>
          </form>
        </Panel>

        <aside className="space-y-6">
          <Panel>
            <PanelHeader title={t('teacher.context')} />
            <div className="space-y-4 p-4">
              <Field label={t('profile.directions')} htmlFor="teacher-direction">
                <Select
                  id="teacher-direction"
                  value={directionId}
                  onChange={(event) => {
                    const next = directions.find((item) => item.id === event.target.value);
                    const nextPath = next ? findPath(next.pathId) : undefined;
                    updateContext(event.target.value, nextPath ? flattenTopics(nextPath)[0]?.order ?? 1 : 1);
                  }}
                >
                  {directions.map((item) => <option key={item.id} value={item.id}>{t(item.translationKey)}</option>)}
                </Select>
              </Field>
              <Field label={t('teacher.topicLabel')} htmlFor="teacher-topic">
                <Select id="teacher-topic" value={topicOrder} onChange={(event) => updateContext(directionId, Number(event.target.value))}>
                  {catalogTopics.map((item) => (
                    <option key={item.order} value={item.order}>
                      {path ? resolveTopicTitle(path, item, locale).title : item.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <Badge tone="navy">{topicTitle}</Badge>
              {backend.isLoading ? <p className="text-caption text-muted">{t('common.loading')}</p> : null}
            </div>
          </Panel>
          <Panel>
            <PanelHeader title={t('teacher.suggestions')} />
            <div className="flex flex-wrap gap-2 p-4">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void ask(suggestion)}
                  className="border border-line px-3 py-2 text-left text-caption font-semibold text-navy transition-colors hover:border-line-strong hover:bg-navy-soft/50 disabled:cursor-not-allowed disabled:text-muted"
                  disabled={pending || !canUseAi || backend.topicId === null}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function MessageBody({ text }: { text: string }) {
  const parts = text.split(/```/);
  return (
    <div className="space-y-3 text-sm leading-relaxed text-ink">
      {parts.map((part, index) => index % 2 === 1 ? (
        <pre key={index} className="tmw-code-block overflow-x-auto border-l-2 border-navy bg-navy-soft/60 p-3"><code>{part.replace(/^\w+\n/, '')}</code></pre>
      ) : (
        <p key={index} className="whitespace-pre-line">{part.trim()}</p>
      ))}
    </div>
  );
}
