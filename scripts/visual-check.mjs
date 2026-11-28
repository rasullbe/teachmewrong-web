import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = resolve(repoRoot, 'artifacts/visual');
const webUrl = process.env.TMW_WEB_URL ?? 'http://localhost:5173';
const apiUrl = (process.env.TMW_API_URL ?? 'http://localhost:5015').replace(/\/+$/, '');
const chromePath =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const secretsPath = resolve(
  process.env.TMW_API_SECRETS ??
    resolve(repoRoot, '..', 'TeachMeWrong/src/TeachMeWrong.Api/appsettings.Secrets.json'),
);

function readSeedAdmin() {
  const config = JSON.parse(readFileSync(secretsPath, 'utf8'));
  const seed = config.SeedAdmin ?? {};
  if (!seed.Email || !seed.Password) {
    throw new Error('SeedAdmin credentials are missing from the local API secrets file.');
  }
  return { email: String(seed.Email), password: String(seed.Password) };
}

function unwrap(payload) {
  if (payload && typeof payload === 'object' && 'Data' in payload) return payload.Data;
  return payload;
}

async function login() {
  const credentials = readSeedAdmin();
  const response = await fetch(`${apiUrl}/api/Auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ Email: credentials.email, Password: credentials.password }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`Login failed with HTTP ${response.status}: ${body?.Message ?? 'unknown error'}`);
  }
  const data = unwrap(body);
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
}

const routes = [
  ['landing', '/'],
  ['sign-in', '/auth/sign-in'],
  ['sign-up', '/auth/sign-up'],
  ['forgot-password', '/auth/forgot-password'],
  ['reset-password', '/auth/reset-password'],
  ['verify-email', '/auth/verify-email'],
  ['auth-error', '/auth/error'],
  ['dashboard', '/app'],
  ['paths', '/app/paths'],
  ['path-detail', '/app/paths/csharp'],
  ['lesson', '/app/learn/csharp/1'],
  ['ide', '/app/ide/csharp/1'],
  ['teacher', '/app/teacher'],
  ['examiner', '/app/examiner'],
  ['projects', '/app/projects'],
  ['project-detail', '/app/projects/1'],
  ['achievements', '/app/achievements'],
  ['leaderboard', '/app/leaderboard'],
  ['friends', '/app/friends'],
  ['profile', '/app/profile'],
  ['settings', '/app/settings'],
  ['admin', '/app/admin'],
  ['docs', '/docs'],
  ['terms', '/legal/terms'],
  ['privacy', '/legal/privacy'],
];

const contrastScript = () => {
  const parseColor = (value) => {
    if (!value || value === 'transparent') return [0, 0, 0, 0];
    let match = value.match(/rgba?\(([^)]+)\)/i);
    if (match) {
      const parts = match[1].split(/[\s,/]+/).filter(Boolean);
      const channel = (part) =>
        part.endsWith('%') ? Math.round((parseFloat(part) / 100) * 255) : Math.round(parseFloat(part));
      return [channel(parts[0]), channel(parts[1]), channel(parts[2]), parts[3] === undefined ? 1 : parseFloat(parts[3])];
    }
    match = value.match(/color\(srgb\s+([^)]+)\)/i);
    if (match) {
      const parts = match[1].split(/[\s,/]+/).filter(Boolean);
      const channel = (part) =>
        part.endsWith('%') ? Math.round((parseFloat(part) / 100) * 255) : Math.round(parseFloat(part) * 255);
      return [channel(parts[0]), channel(parts[1]), channel(parts[2]), parts[3] === undefined ? 1 : parseFloat(parts[3])];
    }
    match = value.match(/^#([0-9a-f]{3,8})$/i);
    if (match) {
      const hex = match[1];
      if (hex.length === 3 || hex.length === 4) {
        return [
          parseInt(hex[0] + hex[0], 16),
          parseInt(hex[1] + hex[1], 16),
          parseInt(hex[2] + hex[2], 16),
          hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1,
        ];
      }
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
        hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
      ];
    }
    return null;
  };

  const composite = (foreground, background) => {
    const alpha = foreground[3];
    return [
      Math.round(foreground[0] * alpha + background[0] * (1 - alpha)),
      Math.round(foreground[1] * alpha + background[1] * (1 - alpha)),
      Math.round(foreground[2] * alpha + background[2] * (1 - alpha)),
      1,
    ];
  };

  const luminance = ([r, g, b]) => {
    const convert = (value) => {
      const channel = value / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * convert(r) + 0.7152 * convert(g) + 0.0722 * convert(b);
  };

  const contrast = (a, b) => {
    const first = luminance(a);
    const second = luminance(b);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  };

  const backgroundFor = (element) => {
    const layers = [];
    let current = element;
    while (current) {
      const color = parseColor(getComputedStyle(current).backgroundColor);
      if (color && color[3] > 0) layers.push(color);
      current = current.parentElement;
    }
    let result = [255, 255, 255, 1];
    for (let index = layers.length - 1; index >= 0; index -= 1) {
      result = composite(layers[index], result);
    }
    return result;
  };

  const opacityFor = (element) => {
    let opacity = 1;
    let current = element;
    while (current && current !== document.documentElement) {
      opacity *= parseFloat(getComputedStyle(current).opacity || '1');
      current = current.parentElement;
    }
    return opacity;
  };

  const violations = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = (node.textContent ?? '').trim();
    if (!text) continue;
    const element = node.parentElement;
    if (!element || element.closest('[aria-hidden="true"], [data-contrast-ignore]')) continue;
    if (element.closest('script, style, noscript, svg')) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    const style = getComputedStyle(element);
    if (style.visibility === 'hidden' || style.display === 'none') continue;

    const opacity = opacityFor(element);
    if (opacity <= 0) continue;
    const background = backgroundFor(element);
    let foreground = parseColor(style.color);
    if (!foreground) continue;
    if (foreground[3] < 1) foreground = composite(foreground, background);
    if (opacity < 1) foreground = composite([...foreground.slice(0, 3), opacity], background);

    const fontSize = parseFloat(style.fontSize || '16');
    const fontWeight = Number(style.fontWeight || '400');
    const largeText = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    const required = largeText ? 3 : 4.5;
    const ratio = contrast(foreground, background);
    if (ratio + 0.01 < required) {
      violations.push({
        text: text.slice(0, 70),
        selector: element.tagName.toLowerCase() + (element.className ? `.${String(element.className).split(/\s+/).slice(0, 3).join('.')}` : ''),
        color: `rgb(${foreground.slice(0, 3).join(',')})`,
        background: `rgb(${background.slice(0, 3).join(',')})`,
        ratio: Number(ratio.toFixed(2)),
        required,
      });
    }
  }

  const overflowElements = [];
  const allElements = Array.from(document.body.querySelectorAll('*'));
  for (const element of allElements) {
    if (element.closest('[aria-hidden="true"], [data-contrast-ignore], script, style, noscript, svg')) continue;
    const style = getComputedStyle(element);
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (rect.right <= window.innerWidth + 1 && rect.left >= -1) continue;
    overflowElements.push({
      selector: element.tagName.toLowerCase() + (element.className ? `.${String(element.className).split(/\s+/).slice(0, 4).join('.')}` : ''),
      left: Math.round(rect.left),
      right: Math.round(rect.right),
      width: Math.round(rect.width),
      text: (element.textContent ?? '').trim().slice(0, 70),
    });
  }

  return {
    violations,
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1
      ? { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }
      : null,
    overflowElements: overflowElements.slice(0, 20),
    title: document.title,
    heading: document.querySelector('h1, h2')?.textContent?.trim() ?? null,
  };
};

async function main() {
  mkdirSync(outputDir, { recursive: true });
  const session = await login();
  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--disable-gpu', '--no-sandbox'],
  });
  const report = { generatedAt: new Date().toISOString(), routes: [], violations: [], states: [] };
  const contexts = [
    { name: 'desktop', viewport: { width: 1440, height: 900 } },
    { name: 'mobile', viewport: { width: 390, height: 844 } },
  ];

  for (const contextInfo of contexts) {
    const context = await browser.newContext({
      viewport: contextInfo.viewport,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    await context.addInitScript((value) => {
      window.localStorage.setItem('tmw.token', value.token);
      window.localStorage.setItem('tmw.session', JSON.stringify(value));
    }, session);

    for (const [name, path] of routes) {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      try {
        await page.goto(`${webUrl}${path}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
        await page.waitForTimeout(1500);
        const result = await page.evaluate(contrastScript);
        const screenshot = resolve(outputDir, `${name}-${contextInfo.name}.png`);
        await page.screenshot({ path: screenshot, fullPage: true });
        report.routes.push({
          name,
          path,
          viewport: contextInfo.name,
          screenshot: screenshot.slice(repoRoot.length + 1),
          heading: result.heading,
          title: result.title,
          overflow: result.overflow,
          overflowElements: result.overflowElements,
          pageErrors: errors,
          violations: result.violations,
        });
        for (const violation of result.violations) {
          report.violations.push({ route: name, viewport: contextInfo.name, ...violation });
        }
      } catch (error) {
        report.routes.push({ name, path, viewport: contextInfo.name, error: String(error) });
      }
      await page.close();
    }
    await context.close();
  }

  // Reusable states: active navigation, keyboard focus, and three locales.
  // A state capture failure must never discard the route contrast report.
  try {
    const stateContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await stateContext.addInitScript((value) => {
      window.localStorage.setItem('tmw.token', value.token);
      window.localStorage.setItem('tmw.session', JSON.stringify(value));
    }, session);
    const statePage = await stateContext.newPage();
    await statePage.goto(`${webUrl}/app`, { waitUntil: 'domcontentloaded' });
    await statePage.waitForTimeout(1500);
    const captureState = async (name, page) => {
      const result = await page.evaluate(contrastScript);
      report.states.push({ name, ...result });
      for (const violation of result.violations) {
        report.violations.push({ route: name, viewport: 'state', ...violation });
      }
    };
    const dashboardLink = statePage.getByRole('link', { name: /dashboard|главная|bosh sahifa/i }).first();
    if (await dashboardLink.count()) {
      await dashboardLink.hover();
      await statePage.screenshot({ path: resolve(outputDir, 'dashboard-nav-hover.png'), fullPage: false });
      await captureState('nav-hover', statePage);
    }
    await statePage.keyboard.press('Tab');
    await statePage.screenshot({ path: resolve(outputDir, 'dashboard-focus.png'), fullPage: false });
    await captureState('keyboard-focus', statePage);

    for (const locale of ['ru', 'uz', 'en']) {
      const page = await stateContext.newPage();
      await page.addInitScript((value) => window.localStorage.setItem('tmw.locale', value), locale);
      await page.goto(`${webUrl}/app`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: resolve(outputDir, `dashboard-${locale}.png`), fullPage: false });
      await captureState(`locale-${locale}`, page);
      await page.close();
    }
    await statePage.close();
    await stateContext.close();
  } catch (error) {
    report.stateCaptureError = String(error);
  }
  await browser.close();

  const reportPath = resolve(outputDir, 'report.json');
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  const uniqueViolations = new Map();
  for (const violation of report.violations) {
    const key = `${violation.route}|${violation.color}|${violation.background}|${violation.text}`;
    if (!uniqueViolations.has(key)) uniqueViolations.set(key, violation);
  }
  const overflowRoutes = report.routes.filter((route) => route.overflow);
  const errorRoutes = report.routes.filter((route) => route.error || (route.pageErrors ?? []).length > 0);
  console.log(`Visual report: ${reportPath.slice(repoRoot.length + 1)}`);
  console.log(`Routes checked: ${report.routes.length}`);
  console.log(`States checked: ${report.states.length}`);
  console.log(`Contrast violations: ${report.violations.length} (${uniqueViolations.size} unique)`);
  console.log(`Horizontal overflow: ${overflowRoutes.length}`);
  console.log(`Failed routes: ${errorRoutes.length}`);
  for (const route of overflowRoutes) {
    console.log(`  ${route.name}/${route.viewport}: ${route.overflow.scrollWidth} > ${route.overflow.innerWidth}`);
    for (const element of route.overflowElements ?? []) {
      console.log(`    ${element.selector} [${element.left}, ${element.right}] "${element.text}"`);
    }
  }
  for (const route of errorRoutes) {
    console.log(`  ${route.name}/${route.viewport}: ${route.error ?? route.pageErrors.join(' | ')}`);
  }
  if (report.stateCaptureError) console.log(`State capture: ${report.stateCaptureError}`);
  for (const violation of [...uniqueViolations.values()].slice(0, 25)) {
    console.log(`  ${violation.route}/${violation.viewport}: ${violation.ratio} < ${violation.required} ${violation.color} on ${violation.background} "${violation.text}"`);
  }
  if (
    report.violations.length > 0 ||
    overflowRoutes.length > 0 ||
    errorRoutes.length > 0 ||
    report.stateCaptureError
  ) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
