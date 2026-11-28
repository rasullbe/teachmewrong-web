import { getActiveLocale } from '@/i18n/active-locale';
import type { Locale } from '@/i18n';
import csharpEn from './roadmaps/csharp-dotnet-10/en.json';
import csharpRu from './roadmaps/csharp-dotnet-10/ru.json';
import csharpUz from './roadmaps/csharp-dotnet-10/uz.json';
import goEn from './roadmaps/go-backend/en.json';
import goRu from './roadmaps/go-backend/ru.json';
import goUz from './roadmaps/go-backend/uz.json';
import javaEn from './roadmaps/java-backend/en.json';
import javaRu from './roadmaps/java-backend/ru.json';
import javaUz from './roadmaps/java-backend/uz.json';
import javascriptEn from './roadmaps/javascript-backend/en.json';
import javascriptRu from './roadmaps/javascript-backend/ru.json';
import javascriptUz from './roadmaps/javascript-backend/uz.json';
import pythonEn from './roadmaps/python-3-14/en.json';
import pythonRu from './roadmaps/python-3-14/ru.json';
import pythonUz from './roadmaps/python-3-14/uz.json';

export interface CatalogTopic {
  order: number;
  title: string;
}

export interface CatalogModule {
  order: number;
  title: string;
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

/** One complete backend catalog snapshot per locale. Server-backed screens read the API. */
export const catalogPathsByLocale: Record<Locale, CatalogPath[]> = {
  ru: [csharpRu, pythonRu, javascriptRu, javaRu, goRu] as CatalogPath[],
  en: [csharpEn, pythonEn, javascriptEn, javaEn, goEn] as CatalogPath[],
  uz: [csharpUz, pythonUz, javascriptUz, javaUz, goUz] as CatalogPath[],
};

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

export function findPath(pathId: string, locale: Locale = getActiveLocale()): CatalogPath | undefined {
  return catalogPathsByLocale[locale].find((path) => path.id === pathId);
}

export function findDirection(directionId: string): DirectionInfo | undefined {
  return directions.find((direction) => direction.id === directionId) ??
    directions.find((direction) => direction.pathId === directionId);
}

export function flattenTopics(path: CatalogPath): Array<CatalogTopic & { module: CatalogModule; globalOrder: number }> {
  return path.modules.flatMap((module) =>
    module.topics.map((topic) => ({ ...topic, module, globalOrder: topic.order })),
  );
}

export function countTopics(path: CatalogPath): number {
  return path.modules.reduce((sum, module) => sum + module.topics.length, 0);
}
