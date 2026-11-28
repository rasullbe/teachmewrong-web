import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = resolve(repoRoot, 'artifacts/scenarios');
const webUrl = process.env.TMW_WEB_URL ?? 'http://127.0.0.1:5173';
const apiUrl = (process.env.TMW_API_URL ?? 'http://127.0.0.1:5015').replace(/\/+$/, '');
const chromePath =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const secretsPath = resolve(
  process.env.TMW_API_SECRETS ??
    resolve(repoRoot, '..', 'TeachMeWrong/src/TeachMeWrong.Api/appsettings.Secrets.json'),
);
const lessonTimeoutMs = Number(process.env.TMW_LESSON_TIMEOUT_MS ?? 120_000);
const scenarioDelayMs = Number(process.env.TMW_SCENARIO_DELAY_MS ?? 3000);

const scenarios = [
  ['A', 'csharp', 1, 'ru'],
  ['B', 'csharp', 221, 'en'],
  ['C', 'python', 1, 'uz'],
  ['D', 'python', 291, 'ru'],
  ['E', 'javascript', 1, 'en'],
  ['F', 'javascript', 364, 'uz'],
  ['G', 'java', 1, 'ru'],
  ['H', 'java', 413, 'en'],
  ['I', 'go', 1, 'uz'],
  ['J', 'go', 380, 'ru'],
];

const chinese = /[\u4e00-\u9fff]/u;
const cyrillic = /[\u0400-\u04FF]/u;
const emDash = /\u2014/u;

function login() {
  const { SeedAdmin: seed } = JSON.parse(readFileSync(secretsPath, 'utf8'));
  return fetch(`${apiUrl}/api/Auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ Email: seed.Email, Password: seed.Password }),
  })
    .then((response) => response.json())
    .then((payload) => {
      const data = payload?.Data ?? payload;
      if (!data?.Token) throw new Error('Login response did not contain a token.');
      return {
        token: String(data.Token),
        user: {
          userId: Number(data.UserId),
          email: String(data.Email),
          firstName: String(data.FirstName),
          lastName: String(data.LastName),
          role: String(data.Role),
        },
      };
    });
}

async function main() {
  mkdirSync(outputDir, { recursive: true });
  const session = await login();
  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--disable-gpu', '--no-sandbox'],
  });
  const report = {
    generatedAt: new Date().toISOString(),
    lessonTimeoutMs,
    scenarios: [],
  };

  try {
    for (const [name, direction, order, locale] of scenarios) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
        locale,
      });
      await context.addInitScript((value) => {
        window.localStorage.setItem('tmw.token', value.token);
        window.localStorage.setItem('tmw.session', JSON.stringify(value));
        window.localStorage.setItem('tmw.locale', value.locale);
      }, { ...session, locale });

      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      const lessonResponsePromise = page.waitForResponse(
        (response) => response.url().includes('/api/AiTeacher/generate-lesson'),
        { timeout: lessonTimeoutMs },
      ).catch(() => null);
      const path = `/app/learn/${direction}/${order}`;

      try {
        await page.goto(`${webUrl}${path}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
        const lessonResponse = await lessonResponsePromise;
        let lesson = null;
        if (lessonResponse) {
          const payload = await lessonResponse.json().catch(() => null);
          const data = payload?.Data ?? null;
          lesson = {
            httpStatus: lessonResponse.status(),
            success: payload?.Success ?? null,
            message: payload?.Message ?? null,
            lessonMaterialId: data?.LessonMaterialId ?? null,
            status: data?.Status ?? null,
            title: data?.Title ?? null,
            contentLength: typeof data?.Content === 'string' ? data.Content.trim().length : 0,
            chinese: chinese.test(data?.Content ?? ''),
            cyrillic: cyrillic.test(data?.Content ?? ''),
            emDash: emDash.test(data?.Content ?? ''),
          };
        } else {
          lesson = { error: `No lesson response within ${lessonTimeoutMs} ms.` };
        }

        await page
          .waitForFunction(
            () => Boolean(document.querySelector('.tmw-prose') || document.querySelector('[role="alert"]')),
            undefined,
            { timeout: 15_000 },
          )
          .catch(() => null);
        const result = await page.evaluate(() => ({
          heading: document.querySelector('h1')?.textContent?.trim() ?? null,
          title: document.title,
          stageButtons: document.querySelectorAll('ol li button').length,
          markdownBlocks: document.querySelectorAll('.tmw-prose').length,
          contentPreview: (document.querySelector('.tmw-prose')?.textContent ?? '').trim().slice(0, 160),
          errorPreview: (document.querySelector('[role="alert"]')?.textContent ?? '').trim().slice(0, 160),
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        }));
        const screenshot = resolve(outputDir, `${name}-${direction}-${order}-${locale}.png`);
        await page.screenshot({ path: screenshot, fullPage: true });

        const issues = [];
        if (!result.heading) issues.push('missing heading');
        if (result.stageButtons < 10) issues.push(`stage buttons ${result.stageButtons}`);
        if (result.overflow) issues.push('horizontal overflow');
        if (lesson.error) issues.push(lesson.error);
        if (lesson.httpStatus !== 200) issues.push(`lesson HTTP ${lesson.httpStatus}`);
        if (lesson.success === false) issues.push(lesson.message ?? 'lesson API failed');
        // 0 = Draft, 1 = Ready, 2 = Failed.
        if (lesson.status !== undefined && ![0, 1].includes(lesson.status)) {
          issues.push(`lesson status ${lesson.status}`);
        }
        if (lesson.contentLength < 200) issues.push(`lesson content ${lesson.contentLength} chars`);
        if (lesson.chinese) issues.push('Chinese text in lesson');
        if (lesson.emDash) issues.push('em dash in lesson');
        if (locale !== 'ru' && lesson.cyrillic) issues.push('Cyrillic in non-Russian lesson');
        if (result.markdownBlocks === 0) issues.push('no rendered Markdown lesson');
        issues.push(...errors);

        report.scenarios.push({
          name,
          direction,
          order,
          locale,
          path,
          screenshot: screenshot.slice(repoRoot.length + 1),
          lesson,
          ...result,
          pageErrors: errors,
          issues,
        });
      } catch (error) {
        report.scenarios.push({
          name,
          direction,
          order,
          locale,
          path,
          error: String(error),
          pageErrors: errors,
          issues: [String(error), ...errors],
        });
      }
      await page.close();
      await context.close();

      if (scenarioDelayMs > 0 && scenarios.at(-1)?.[0] !== name) {
        await new Promise((resolveDelay) => setTimeout(resolveDelay, scenarioDelayMs));
      }
    }
  } finally {
    await browser.close();
  }

  writeFileSync(resolve(outputDir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
  const failed = report.scenarios.filter((item) => item.issues.length > 0);
  console.log(`Scenarios checked: ${report.scenarios.length}`);
  console.log(`Failed scenarios: ${failed.length}`);
  for (const item of failed) {
    console.log(`${item.name}: ${item.issues.join('; ')}`);
  }
  if (failed.length > 0) process.exitCode = 1;
}

void main();
