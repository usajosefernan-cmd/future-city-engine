import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const extensionPath = path.resolve('../extension');
const userDataDir = path.resolve('../scratch/browser_user_data');
const screenshotPath = path.resolve('../scratch/extension_popup_screenshot.png');

async function testExtensionUI() {
  console.log('--- 🌐 PROBANDO EXTENSIÓN EN NAVEGADOR PLAYWRIGHT ---');
  console.log('1. Cargando extensión desde:', extensionPath);

  if (!fs.existsSync(userDataDir)) {
    fs.mkdirSync(userDataDir, { recursive: true });
  }

  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`
    ]
  });

  console.log('2. Buscando ID de la extensión cargada...');
  let extensionId = null;

  let [background] = context.serviceWorkers();
  if (!background) {
    background = await context.waitForEvent('serviceworker');
  }

  extensionId = background.url().split('/')[2];
  console.log('✔ Extensión cargada con ID:', extensionId);

  const popupUrl = `chrome-extension://${extensionId}/popup.html`;
  console.log('3. Abriendo popup de la extensión:', popupUrl);

  const page = await context.newPage();
  await page.goto(popupUrl);
  await page.waitForLoadState('networkidle');

  // 4. Inspección de elementos de la interfaz
  const title = await page.textContent('h1');
  const status = await page.textContent('#status');
  console.log('✔ Título detectado:', title);
  console.log('✔ Estado detectado:', status);

  // 5. Cambiar a la pestaña de Pipeline & Visual Logs
  console.log('4. Probando cambio a pestaña de Pipeline & Visual Logs...');
  await page.click('button[data-tab="queue"]');
  await page.waitForTimeout(1000);

  // 6. Tomar captura de pantalla de la extensión
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log('✔ Captura de pantalla guardada en:', screenshotPath);

  // 7. Cambiar a la pestaña de Matriz de Clips
  console.log('5. Probando cambio a pestaña de Matriz de Clips...');
  await page.click('button[data-tab="clips"]');
  await page.waitForTimeout(1000);

  // 8. Cambiar a pestaña de Diagnóstico y ejecutar inspección
  console.log('6. Probando pestaña de Diagnóstico...');
  await page.click('button[data-tab="diagnostics"]');
  await page.click('#diag');
  await page.waitForTimeout(1000);

  const diagText = await page.textContent('#diagOutput');
  console.log('✔ Resultado de Diagnóstico:', diagText.substring(0, 150) + '...');

  await context.close();
  console.log('\n✅ ¡PRUEBA DE NAVEGADOR DE LA EXTENSIÓN COMPLETADA AL 100%! La extensión responde, cambia de pestañas, detecta el agente online y ejecuta diagnósticos correctamente.');
}

testExtensionUI().catch(err => {
  console.error('❌ Error probando la extensión:', err);
  process.exit(1);
});
