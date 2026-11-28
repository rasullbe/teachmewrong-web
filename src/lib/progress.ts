import type { CatalogPath } from '@/mocks/roadmaps';

export type TopicCompletionCheck = (order: number) => boolean;

export function pathProgressCounts(path: CatalogPath, isComplete: TopicCompletionCheck) {
  const topicCount = path.modules.reduce((sum, module) => sum + module.topics.length, 0);
  let topicsDone = 0;
  const moduleDone = path.modules.map((module) => {
    const done = module.topics.filter((topic) => isComplete(topic.order)).length;
    topicsDone += done;
    return done;
  });
  return { topicCount, topicsDone, moduleDone };
}

export function nextIncompleteTopic(path: CatalogPath, isComplete: TopicCompletionCheck): number | null {
  for (const module of path.modules) {
    for (const topic of module.topics) {
      if (!isComplete(topic.order)) return topic.order;
    }
  }
  return null;
}
