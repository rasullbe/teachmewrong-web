import { useQuery } from '@tanstack/react-query';
import { curriculumApi } from '@/lib/api/services';
import { useAuthStore } from '@/store/auth';
import {
  LearningProgressStatus,
  type CourseModule,
  type LanguageTrack,
  type Topic,
  type TopicProgress,
} from '@/types/api';

/**
 * Frontend catalog ids are stable slugs. Backend tracks are identified by the
 * numeric Languages enum; ids are kept only as a fallback for older databases.
 */
const LANGUAGE_BY_DIRECTION: Record<string, number> = {
  csharp: 0,
  java: 1,
  python: 2,
  javascript: 3,
  go: 4,
};

const TRACK_ID_BY_DIRECTION: Record<string, number> = {
  csharp: 1,
  go: 2,
  java: 3,
  javascript: 4,
  python: 5,
};

export function backendTrackId(directionId: string): number | null {
  return TRACK_ID_BY_DIRECTION[directionId] ?? null;
}

export function findTrack(tracks: LanguageTrack[], directionId: string): LanguageTrack | undefined {
  const language = LANGUAGE_BY_DIRECTION[directionId];
  const byLanguage =
    language === undefined
      ? undefined
      : tracks.find((track) => track.Language === language && (track.Modules?.length ?? 0) > 0);
  if (byLanguage) return byLanguage;

  const trackId = backendTrackId(directionId);
  return trackId === null ? undefined : tracks.find((track) => track.LanguageTrackId === trackId);
}

export function trackTopics(track: LanguageTrack | undefined): Topic[] {
  return (track?.Modules ?? [])
    .flatMap((module) => module.Topics ?? [])
    .sort((a, b) => a.Order - b.Order);
}

export function findTopicByOrder(track: LanguageTrack | undefined, order: number): Topic | undefined {
  return trackTopics(track).find((topic) => topic.Order === order);
}

export function findModuleByOrder(track: LanguageTrack | undefined, order: number): CourseModule | undefined {
  return (track?.Modules ?? []).find((module) => module.Order === order);
}

export function useCurriculumTracks(enabled = true) {
  return useQuery({
    queryKey: ['curriculum', 'tracks'],
    queryFn: () => curriculumApi.getTracks(false),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useCurriculumTrack(directionId: string, enabled = true) {
  const query = useCurriculumTracks(enabled);

  return {
    ...query,
    track: query.data ? findTrack(query.data, directionId) : undefined,
    topics: query.data ? trackTopics(findTrack(query.data, directionId)) : [],
  };
}

/** Resolves a roadmap order to the numeric backend TopicId required by AI and exercise endpoints. */
export function useBackendTopicId(directionId: string, order: number) {
  const curriculum = useCurriculumTrack(directionId);
  const topic = findTopicByOrder(curriculum.track, order);
  return {
    ...curriculum,
    topic,
    topicId: topic?.TopicId ?? null,
  };
}

/** Backend progress is the only completion truth for verified users. */
export function useMyTopicProgress(enabled = true) {
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const userId = session?.user.userId ?? null;

  return useQuery({
    queryKey: ['curriculum', 'my-progress', userId],
    queryFn: () => curriculumApi.getMyProgress(),
    enabled: enabled && userId !== null && verification === 'verified',
    staleTime: 30 * 1000,
    retry: 1,
  });
}

export function masteredTopicIds(progress: TopicProgress[] | undefined): Set<number> {
  return new Set(
    (progress ?? [])
      .filter((item) => item.Status === LearningProgressStatus.Mastered)
      .map((item) => item.TopicId),
  );
}

export function topicProgressById(progress: TopicProgress[] | undefined): Map<number, TopicProgress> {
  return new Map((progress ?? []).map((item) => [item.TopicId, item]));
}
