import type { Locale } from '@/i18n';
import csharp from './roadmaps/csharp-dotnet-10.json';
import go from './roadmaps/go-backend.json';
import java from './roadmaps/java-backend.json';
import javascript from './roadmaps/javascript-backend.json';
import python from './roadmaps/python-3-14.json';
import { englishModuleTitles, englishTopicTitles } from './titleTranslations';

export interface CatalogTopic {
  order: number;
  title: string;
  titleTranslations?: Record<string, string>;
}

export interface CatalogModule {
  order: number;
  title: string;
  titleTranslations?: Record<string, string>;
  topics: CatalogTopic[];
}

export interface CatalogPath {
  id: string;
  name: string;
  area: string;
  programmingLanguage: string;
  contentLanguage: string;
  languageVersion: string;
  technologyStack: string[];
  version: number;
  contentPolicy: string[];
  modules: CatalogModule[];
}

/** Reference snapshot of the backend catalog for labels and public examples. Server-backed screens read the API; order is never changed here. */
export const catalogPaths: CatalogPath[] = [
  csharp as CatalogPath,
  python as CatalogPath,
  javascript as CatalogPath,
  java as CatalogPath,
  go as CatalogPath,
];

export interface DirectionInfo {
  id: string;
  pathId: string;
  translationKey: 'direction.csharp' | 'direction.python' | 'direction.javascript' | 'direction.java' | 'direction.go';
  descriptionKey:
    | 'directions.csharp'
    | 'directions.python'
    | 'directions.javascript'
    | 'directions.java'
    | 'directions.go';
  language: string;
  monacoLanguage: string;
  version: string;
  stack: string[];
  accent: string;
}

export const directions: DirectionInfo[] = [
  {
    id: 'csharp',
    pathId: 'csharp-dotnet-10',
    translationKey: 'direction.csharp',
    descriptionKey: 'directions.csharp',
    language: 'C#',
    monacoLanguage: 'csharp',
    version: 'C# 14',
    stack: ['.NET 10'],
    accent: '#003049',
  },
  {
    id: 'python',
    pathId: 'python-3-14',
    translationKey: 'direction.python',
    descriptionKey: 'directions.python',
    language: 'Python',
    monacoLanguage: 'python',
    version: 'Python 3.14',
    stack: ['FastAPI', 'Django', 'PostgreSQL'],
    accent: '#1E7A56',
  },
  {
    id: 'javascript',
    pathId: 'javascript-backend',
    translationKey: 'direction.javascript',
    descriptionKey: 'directions.javascript',
    language: 'JavaScript / TypeScript',
    monacoLanguage: 'typescript',
    version: 'Node.js 26 LTS',
    stack: ['Node.js', 'TypeScript', 'NestJS'],
    accent: '#8A5A00',
  },
  {
    id: 'java',
    pathId: 'java-backend',
    translationKey: 'direction.java',
    descriptionKey: 'directions.java',
    language: 'Java',
    monacoLanguage: 'java',
    version: 'Java 25',
    stack: ['Spring Boot 4.2', 'PostgreSQL'],
    accent: '#4A453D',
  },
  {
    id: 'go',
    pathId: 'go-backend',
    translationKey: 'direction.go',
    descriptionKey: 'directions.go',
    language: 'Go',
    monacoLanguage: 'go',
    version: 'Go 1.27',
    stack: ['Chi', 'PostgreSQL', 'sqlc'],
    accent: '#0B4059',
  },
];

export function findPath(pathId: string): CatalogPath | undefined {
  return catalogPaths.find((path) => path.id === pathId);
}

export function findDirection(directionId: string): DirectionInfo | undefined {
  return directions.find((direction) => direction.id === directionId) ??
    directions.find((direction) => direction.pathId === directionId);
}

function resolveFromTranslations(
  translations: Record<string, string> | undefined,
  sourceLanguage: string,
  locale: Locale,
): string | undefined {
  // Technical titles stay English in the Uzbek interface. Never accept a
  // Russian translation for Uzbek; use the authoritative English value.
  if (locale === 'uz') return translations?.en;
  return (
    translations?.[locale] ??
    translations?.[locale.slice(0, 2)] ??
    translations?.[sourceLanguage] ??
    translations?.en
  );
}

export function resolveTopicTitle(
  path: CatalogPath,
  topic: CatalogTopic,
  locale: Locale,
): { title: string; isSourceLanguage: boolean } {
  const fromApi = resolveFromTranslations(topic.titleTranslations, path.contentLanguage, locale);
  if (fromApi) return { title: fromApi, isSourceLanguage: false };

  if (locale === 'ru') return { title: topic.title, isSourceLanguage: false };

  // Technical titles remain English in the Uzbek interface.
  const curated = englishTopicTitles[`${path.id}:${topic.order}`];
  if (curated) return { title: curated, isSourceLanguage: false };
  return { title: topic.title, isSourceLanguage: true };
}

export function resolveModuleTitle(
  path: CatalogPath,
  module: CatalogModule,
  locale: Locale,
): { title: string; isSourceLanguage: boolean } {
  const fromApi = resolveFromTranslations(module.titleTranslations, path.contentLanguage, locale);
  if (fromApi) return { title: fromApi, isSourceLanguage: false };
  if (locale === 'ru') return { title: module.title, isSourceLanguage: false };
  const curated = englishModuleTitles[`${path.id}:${module.order}`];
  if (curated) return { title: curated, isSourceLanguage: false };
  return { title: module.title, isSourceLanguage: true };
}

export function flattenTopics(path: CatalogPath): Array<CatalogTopic & { module: CatalogModule; globalOrder: number }> {
  return path.modules.flatMap((module) =>
    module.topics.map((topic) => ({ ...topic, module, globalOrder: topic.order })),
  );
}

export function countTopics(path: CatalogPath): number {
  return path.modules.reduce((sum, module) => sum + module.topics.length, 0);
}
