import { useQuery } from '@tanstack/react-query';
import { curriculumApi } from '@/lib/api/services';
import type { CourseModule, LanguageTrack, Topic } from '@/types/api';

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

export function useCurriculumTrack(directionId: string) {
  const query = useQuery({
    queryKey: ['curriculum', 'tracks'],
    queryFn: () => curriculumApi.getTracks(false),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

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
