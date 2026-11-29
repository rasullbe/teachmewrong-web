import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '..');
const backendRoot = resolve(repoRoot, '..', 'TeachMeWrong');
const roots = [
  resolve(backendRoot, 'src/TeachMeWrong.Api/LearningPath'),
  resolve(repoRoot, 'src/mocks/roadmaps'),
];
const locales = ['en', 'ru', 'uz'];
const expected = {
  'csharp-dotnet-10': { modules: 21, topics: 221 },
  'python-3-14': { modules: 21, topics: 291 },
  'javascript-backend': { modules: 23, topics: 364 },
  'java-backend': { modules: 24, topics: 413 },
  'go-backend': { modules: 23, topics: 380 },
};

const failures = [];

function signature(path) {
  return JSON.stringify({
    id: path.id,
    area: path.area,
    programmingLanguage: path.programmingLanguage,
    contentLanguage: path.contentLanguage,
    languageVersion: path.languageVersion,
    technologyStack: path.technologyStack,
    version: path.version,
    contentPolicy: path.contentPolicy,
    modules: path.modules.map((module) => ({
      order: module.order,
      topics: module.topics.map((topic) => topic.order),
    })),
  });
}

for (const root of roots) {
  const directories = readdirSync(root)
    .map((name) => resolve(root, name))
    .filter((entry) => statSync(entry).isDirectory() && readdirSync(entry).some((file) => file.endsWith('.json')));

  if (directories.length !== 5) failures.push(`${root}: expected 5 learning path directories, found ${directories.length}`);

  for (const directory of directories) {
    const id = directory.split(/[\\/]/).at(-1);
    const files = readdirSync(directory).filter((file) => file.endsWith('.json')).sort();
    const expectedFiles = locales.map((locale) => `${locale}.json`).sort();

    if (JSON.stringify(files) !== JSON.stringify(expectedFiles)) {
      failures.push(`${id}: expected ${expectedFiles.join(', ')}, found ${files.join(', ')}`);
      continue;
    }

    let baseline;

    for (const locale of locales) {
      let path;
      try {
        path = JSON.parse(readFileSync(resolve(directory, `${locale}.json`), 'utf8'));
      } catch (error) {
        failures.push(`${id}/${locale}: malformed JSON (${error.message})`);
        continue;
      }

      if ('nameTranslations' in path) failures.push(`${id}/${locale}: legacy nameTranslations field`);
      if (!path.name?.trim()) failures.push(`${id}/${locale}: empty path name`);
      if (path.id !== id) failures.push(`${id}/${locale}: path id mismatch`);
      if (path.modules.some((module, index) => module.order !== index + 1)) {
        failures.push(`${id}/${locale}: module order is not sequential`);
      }

      const topicCount = path.modules.reduce((sum, module) => sum + module.topics.length, 0);
      if (path.modules.length !== expected[id]?.modules || topicCount !== expected[id]?.topics) {
        failures.push(`${id}/${locale}: expected ${expected[id]?.modules} modules and ${expected[id]?.topics} topics, found ${path.modules.length} and ${topicCount}`);
      }

      const orders = path.modules.flatMap((module) => module.topics.map((topic) => topic.order));
      if (new Set(orders).size !== orders.length) failures.push(`${id}/${locale}: duplicate topic order`);
      if (orders.some((order, index) => order !== index + 1)) failures.push(`${id}/${locale}: topic order is not sequential`);

      for (const module of path.modules) {
        if (!module.title?.trim()) failures.push(`${id}/${locale}: empty module ${module.order} title`);
        for (const topic of module.topics) {
          if (!topic.title?.trim()) failures.push(`${id}/${locale}: empty topic ${topic.order} title`);
          if ('titleTranslations' in topic) failures.push(`${id}/${locale}: legacy titleTranslations field`);
          if (locale === 'uz' && /[\u0400-\u04FF]/.test(topic.title)) {
            failures.push(`${id}/${locale}: Cyrillic text in topic ${topic.order} title`);
          }
        }
      }

      if (locale === 'ru') {
        baseline = signature(path);
      } else if (baseline && signature(path) !== baseline) {
        failures.push(`${id}/${locale}: structural metadata differs from ru.json`);
      }
    }
  }
}

for (const id of Object.keys(expected)) {
  for (const locale of locales) {
    const backendFile = resolve(roots[0], id, `${locale}.json`);
    const frontendFile = resolve(roots[1], id, `${locale}.json`);
    if (readFileSync(backendFile, 'utf8') !== readFileSync(frontendFile, 'utf8')) {
      failures.push(`${id}/${locale}: frontend snapshot differs from backend catalog`);
    }
  }
}

const uz = JSON.parse(readFileSync(resolve(roots[1], 'csharp-dotnet-10/uz.json'), 'utf8'));
const csharpTopics = uz.modules.flatMap((module) => module.topics);
if (!csharpTopics.some((topic) => topic.order === 24 && topic.title === 'Abstract classlar va interfacelar')) {
  failures.push('uz: expected "Abstract classlar va interfacelar" in C# topic 24');
}
if (csharpTopics.some((topic) => topic.order === 24 && topic.title === 'Abstract classes and interfaces')) {
  failures.push('uz: C# topic 24 still uses the English title');
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  process.exit(1);
}

console.log('Curriculum validation: PASS (15 backend + 15 frontend files, 5 paths, 1669 topics per locale)');
