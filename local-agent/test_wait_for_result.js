import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const adapterCode = fs.readFileSync(path.join(__dirname, '../extension/flow-adapter.js'), 'utf8');

(async () => {
  console.log('Launching browser with Playwright...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('\n=== TEST 1: Endpoint http://127.0.0.1:8765/health ===');
  const resHealth = await page.goto('http://127.0.0.1:8765/health');
  const bodyHealth = await resHealth.text();
  console.log('HTTP Status /health:', resHealth.status());
  console.log('Response /health:', bodyHealth);

  console.log('\n=== TEST 2: Endpoint http://127.0.0.1:8765/api/projects ===');
  const resProjects = await page.goto('http://127.0.0.1:8765/api/projects');
  const bodyProjects = await resProjects.text();
  console.log('HTTP Status /api/projects:', resProjects.status());
  console.log('Response /api/projects snippet:', bodyProjects.slice(0, 300));

  console.log('\n=== TEST 3: waitForResult ignores pre-existing media & enforces min render time ===');
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head><title>Google Flow Mock</title></head>
      <body>
        <div id="app">
          <h1>Google Flow Mock Interface</h1>
          <!-- Pre-existing videos and download links -->
          <video id="existing-video-1" src="http://example.com/preexisting_clip1.mp4" controls></video>
          <video id="existing-video-2" src="http://example.com/preexisting_clip2.mp4" controls></video>
          <a id="existing-link-1" href="http://example.com/preexisting_clip1.mp4">Download Clip 1</a>
          <a id="existing-link-2" href="http://example.com/preexisting_clip2.mp4">Download Clip 2</a>
          <div id="status-container">Idle</div>
        </div>
      </body>
    </html>
  `);

  // Strip extension-only background listener to execute standalone in page context
  const executableAdapterCode = adapterCode.replace(/chrome\.runtime\.onMessage\.addListener[\s\S]*/, '');
  await page.evaluate(executableAdapterCode);

  const testResults = await page.evaluate(async () => {
    const results = {};
    const startTime = Date.now();
    let resolvedValue = null;
    let rejectedError = null;

    const promise = waitForResult(15000).then(
      res => { resolvedValue = res; return res; },
      err => { rejectedError = err; throw err; }
    );

    // Check at t=2000ms: Must NOT resolve despite pre-existing media being present
    await new Promise(r => setTimeout(r, 2000));
    results.ignoredPreexistingMedia = (resolvedValue === null && rejectedError === null);
    results.elapsedAtCheck1 = Date.now() - startTime;

    // Inject a NEW video element at t=2500ms
    const newVideo = document.createElement('video');
    newVideo.src = 'http://example.com/newly_rendered_flow_video.mp4';
    Object.defineProperty(newVideo, 'readyState', { value: 4 });
    Object.defineProperty(newVideo, 'duration', { value: 10 });
    document.body.appendChild(newVideo);

    // Check at t=4500ms: Must NOT resolve yet because MIN_RENDER_TIME_MS (6000ms) has not passed
    await new Promise(r => setTimeout(r, 2000));
    results.heldBeforeMinRenderTime = (resolvedValue === null && rejectedError === null);
    results.elapsedAtCheck2 = Date.now() - startTime;

    // Keep triggering DOM mutations to drive MutationObserver checks
    const interval = setInterval(() => {
      const ping = document.createElement('span');
      ping.textContent = '.';
      document.body.appendChild(ping);
    }, 500);

    const result = await promise;
    clearInterval(interval);

    results.resolvedSuccessfully = !!result;
    results.resolvedResult = result;
    results.totalElapsedTime = Date.now() - startTime;

    return results;
  });

  console.log('waitForResult Test Results:', JSON.stringify(testResults, null, 2));

  console.log('\n=== TEST 4: waitForResult rejects immediately on explicit failure ===');
  await page.setContent(`<html><body><div id="app">Pre-existing content</div></body></html>`);
  await page.evaluate(executableAdapterCode);

  const failureTestResult = await page.evaluate(async () => {
    const promise = waitForResult(10000);
    setTimeout(() => {
      const errDiv = document.createElement('div');
      errDiv.innerText = "Error: Generation failed in Google Flow engine";
      document.body.appendChild(errDiv);
    }, 500);

    try {
      await promise;
      return { failedAsExpected: false };
    } catch (e) {
      return { failedAsExpected: true, errorMessage: e.message };
    }
  });

  console.log('Failure Test Result:', JSON.stringify(failureTestResult, null, 2));

  await browser.close();
  console.log('\n=== ALL PLAYWRIGHT VERIFICATIONS COMPLETED ===');
})();
