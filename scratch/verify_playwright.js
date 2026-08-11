import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

async function run() {
  console.log('--- Playwright Verification Script ---');
  
  // 1. Launch Browser for endpoint tests
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('1. Testing /health endpoint via Playwright...');
  const healthRes = await page.goto('http://127.0.0.1:8765/health');
  const healthStatus = healthRes.status();
  const healthJson = await healthRes.json();
  console.log('Health Status:', healthStatus);
  console.log('Health JSON:', JSON.stringify(healthJson));

  console.log('2. Testing /api/projects endpoint via Playwright...');
  const projectsRes = await page.goto('http://127.0.0.1:8765/api/projects');
  const projectsStatus = projectsRes.status();
  const projectsJson = await projectsRes.json();
  console.log('Projects Status:', projectsStatus);
  console.log('Projects Count:', projectsJson.length);
  console.log('Projects Sample:', JSON.stringify(projectsJson.slice(0, 2)));

  await browser.close();

  // 3. Launch Persistent Context with extension loaded
  const extensionPath = path.resolve('c:/Obsidian/Hermes/10autoflow/extension');
  console.log(`3. Loading Chrome Extension from: ${extensionPath}...`);

  const userDataDir = path.resolve('c:/Obsidian/Hermes/10autoflow/scratch/test-user-data');
  const extContext = await chromium.launchPersistentContext(userDataDir, {
    headless: true,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
      '--headless=new'
    ]
  });

  // Get background page / service worker
  let backgroundPage = extContext.backgroundPages()[0];
  if (!backgroundPage) {
    backgroundPage = await extContext.waitForEvent('backgroundpage', { timeout: 3000 }).catch(() => null);
  }

  let serviceWorker = extContext.serviceWorkers()[0];
  if (!serviceWorker && !backgroundPage) {
    serviceWorker = await extContext.waitForEvent('serviceworker', { timeout: 3000 }).catch(() => null);
  }

  console.log('Background page found:', !!backgroundPage);
  console.log('Service worker found:', !!serviceWorker);

  const bgTarget = backgroundPage || serviceWorker;

  if (bgTarget) {
    console.log('Evaluating Queue Runner Engine in background context...');
    const runnerState = await bgTarget.evaluate(async () => {
      return {
        typeofRunQueueLoop: typeof runQueueLoop,
        typeofIsRunnerActive: typeof isRunnerActive,
        isRunnerActive: isRunnerActive,
        hasListener: chrome.runtime.onMessage.hasListeners()
      };
    });
    console.log('Background Queue Runner Engine Check:', JSON.stringify(runnerState));
  } else {
    // Check manifest version
    const manifest = JSON.parse(fs.readFileSync(path.join(extensionPath, 'manifest.json'), 'utf8'));
    console.log('Manifest Info:', manifest.name, 'v' + manifest.version, 'Manifest Version:', manifest.manifest_version);
    console.log('Manifest background script:', manifest.background);
  }

  await extContext.close();
  console.log('--- Verification Completed Successfully ---');
}

run().catch(err => {
  console.error('Error running playwright test:', err);
  process.exit(1);
});
