import type { CatalogPath } from '@/mocks/roadmaps';
import { topicKey } from './utils';

type CompletedStages = Record<string, string[]>;

export function isTopicComplete(pathId: string, order: number, completedStages: CompletedStages): boolean {
  return completedStages[topicKey(`${pathId}:${order}`)]?.includes('completion') ?? false;
}

export function pathProgressCounts(path: CatalogPath, completedStages: CompletedStages) {
  const topicCount = path.modules.reduce((sum, module) => sum + module.topics.length, 0);
  let topicsDone = 0;
  const moduleDone = path.modules.map((module) => {
    const done = module.topics.filter((topic) => isTopicComplete(path.id, topic.order, completedStages)).length;
    topicsDone += done;
    return done;
  });
  return { topicCount, topicsDone, moduleDone };
}

export function nextIncompleteTopic(path: CatalogPath, completedStages: CompletedStages): number | null {
  for (const module of path.modules) {
    for (const topic of module.topics) {
      if (!isTopicComplete(path.id, topic.order, completedStages)) return topic.order;
    }
  }
  return null;
}
