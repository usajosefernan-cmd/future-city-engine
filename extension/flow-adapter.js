/*
 * Future City Engine — Google Flow UI adapter v0.3.0.
 *
 * Automates the signed-in Flow web UI (labs.google/flow) with:
 * - Deep Shadow DOM traversal (recursive TreeWalker)
 * - Automatic "Vídeos silenciosos" (Silent Videos / Mute Audio) detection & toggle in settings ⚙️
 * - Lit / Polymer / Material 3 event dispatching (composed: true)
 * - Robust input[type=file] detection across hidden Shadow DOM nodes
 * - Instant deep Shadow DOM error detection in waitForResult via MutationObserver
 */

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Deep Shadow DOM query selector for all elements matching selector
function querySelectorAllDeep(selector, root = document) {
  let results = Array.from(root.querySelectorAll(selector));
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, null, false);
  let node = walker.nextNode();
  while (node) {
    if (node.shadowRoot) {
      results = results.concat(querySelectorAllDeep(selector, node.shadowRoot));
    }
    node = walker.nextNode();
  }
  return results;
}

// Check element visibility (used for UI buttons and prompt boxes)
function visible(el) {
  if (!el || !el.getBoundingClientRect) return false;
  const s = getComputedStyle(el), r = el.getBoundingClientRect();
  return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0' && r.width > 0 && r.height > 0;
}

// Extract accessible text from an element across attributes
function text(el) {
  if (!el) return '';
  return (
    el.innerText ||
    el.textContent ||
    el.getAttribute('aria-label') ||
    el.getAttribute('title') ||
    el.getAttribute('placeholder') ||
    el.getAttribute('value') ||
    ''
  ).trim();
}

// Find candidates matching keywords
function candidates(words, selector = 'button, [role=button], input, textarea, [contenteditable=true], a[role=button], md-icon-button') {
  const elements = querySelectorAllDeep(selector);
  return elements
    .filter(visible)
    .map(el => ({ el, t: text(el) }))
    .filter(x => words.some(w => x.t.toLowerCase().includes(w.toLowerCase())));
}

// Perform full synthetic click on an element
async function clickElement(el) {
  if (!el) return false;
  el.focus?.();
  const opts = { bubbles: true, cancelable: true, composed: true };
  el.dispatchEvent(new MouseEvent('mousedown', opts));
  el.dispatchEvent(new MouseEvent('mouseup', opts));
  el.dispatchEvent(new MouseEvent('click', opts));
  if (typeof el.click === 'function') {
    try { el.click(); } catch (_) {}
  }
  await sleep(300);
  return true;
}

async function clickText(words, selector) {
  const c = candidates(words, selector);
  if (!c.length) return false;
  return await clickElement(c[0].el);
}

// ============================================================================
// 1. SETTINGS ⚙️ & SILENT VIDEO MODE ("Vídeos silenciosos")
// ============================================================================

async function findSettingsButton() {
  // Search by aria-label, title, text, or icon attributes
  const allBtns = querySelectorAllDeep('button, [role=button], md-icon-button, a[role=button]').filter(visible);
  
  // 1. Keyword search in aria-label, title, or text
  const match = allBtns.find(b => {
    const t = (text(b) + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')).toLowerCase();
    return /settings|ajustes|configuraci|opciones|preferences|gear|tune|⚙/i.test(t);
  });
  if (match) return match;

  // 2. SVG icon check inside buttons
  const svgBtns = querySelectorAllDeep('svg, md-icon').map(icon => icon.closest('button, [role=button], md-icon-button')).filter(b => b && visible(b));
  const gearSvg = svgBtns.find(b => {
    const html = b.outerHTML.toLowerCase();
    return /settings|gear|tune|cog|config/i.test(html);
  });
  return gearSvg || null;
}

function findSettingsPanel() {
  const panels = querySelectorAllDeep('[role=dialog], md-dialog, [class*="dialog"], [class*="modal"], [class*="panel"], [class*="menu"]');
  return panels.find(p => visible(p) && /settings|ajustes|configuraci|opciones|audio/i.test(text(p).toLowerCase())) || null;
}

async function ensureSilentVideoMode() {
  console.log('[FlowAdapter] Verificando modo "Vídeos silenciosos" (sin audio)...');
  
  // Step A: Look if settings panel is already open or needs to be opened
  let settingsPanel = findSettingsPanel();
  let openedByUs = false;

  if (!settingsPanel) {
    const settingsBtn = await findSettingsButton();
    if (settingsBtn) {
      console.log('[FlowAdapter] Abriendo menú de ajustes ⚙️...');
      await clickElement(settingsBtn);
      await sleep(600);
      settingsPanel = findSettingsPanel();
      openedByUs = true;
    }
  }

  // Root container to search within (panel or entire document)
  const rootSearch = settingsPanel || document;
  
  // Find silent video / audio toggle control
  const toggles = querySelectorAllDeep('input[type=checkbox], [role=switch], [role=checkbox], md-switch, md-checkbox, button[aria-checked]', rootSearch);
  
  let targetToggle = null;
  let isPositiveLabel = true; // true if label means "Silent videos" / "Mute", false if label means "Generate Audio"

  for (const t of toggles) {
    const container = t.closest('label, div, li, [class*="item"], [class*="option"], [class*="row"]') || t.parentElement || t;
    const labelText = text(container).toLowerCase();

    if (/vídeo.*silencioso|video.*silencioso|silent video|mute audio|sin audio|desactivar audio|sin sonido/i.test(labelText)) {
      targetToggle = t;
      isPositiveLabel = true;
      break;
    } else if (/generar audio|generate audio|incluir audio|con audio|audio|sound/i.test(labelText)) {
      targetToggle = t;
      isPositiveLabel = false;
      break;
    }
  }

  // Fallback: search text elements containing "Vídeos silenciosos" and find nearest switch
  if (!targetToggle) {
    const textEls = querySelectorAllDeep('span, div, label, p', rootSearch).filter(el => {
      return visible(el) && /vídeo.*silencioso|video.*silencioso|silent video|mute audio|sin audio/i.test(text(el).toLowerCase());
    });
    if (textEls.length > 0) {
      const parent = textEls[0].closest('li, div, label') || textEls[0].parentElement;
      if (parent) {
        targetToggle = querySelectorAllDeep('input[type=checkbox], [role=switch], [role=checkbox], md-switch, button', parent)[0];
        isPositiveLabel = true;
      }
    }
  }

  let stateChanged = false;

  if (targetToggle) {
    const isChecked = targetToggle.checked === true || 
                      targetToggle.getAttribute('aria-checked') === 'true' || 
                      targetToggle.hasAttribute('checked') ||
                      targetToggle.classList.contains('selected') ||
                      targetToggle.classList.contains('checked');

    // Desired state: If positive label ("Vídeos silenciosos"), we want it CHECKED (true).
    // If negative label ("Generar audio"), we want it UNCHECKED (false).
    const shouldBeChecked = isPositiveLabel;

    if (isChecked !== shouldBeChecked) {
      console.log(`[FlowAdapter] Cambiando estado de audio para forzar vídeos silenciosos... (Actual: ${isChecked}, Requerido: ${shouldBeChecked})`);
      await clickElement(targetToggle);
      stateChanged = true;
      await sleep(400);
    } else {
      console.log('[FlowAdapter] "Vídeos silenciosos" ya está activado correctamente.');
    }
  } else {
    console.warn('[FlowAdapter] No se encontró el selector de "Vídeos silenciosos" en el menú de ajustes.');
  }

  // Close settings panel if opened
  if (openedByUs || settingsPanel) {
    const closeBtn = querySelectorAllDeep('button, [role=button], md-icon-button', rootSearch).find(b => {
      const t = (text(b) + ' ' + (b.getAttribute('aria-label') || '')).toLowerCase();
      return /close|cerrar|x|done|listo|guardar/i.test(t);
    });
    if (closeBtn && visible(closeBtn)) {
      await clickElement(closeBtn);
    } else {
      // Dispatch Escape key to dismiss modal
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, composed: true }));
    }
    await sleep(300);
  }

  return stateChanged;
}

// ============================================================================
// 2. PROMPT INJECTION & SEND BUTTON IN LIT / SHADOW DOM
// ============================================================================

async function findPromptBox() {
  // Query all visible potential text inputs across Shadow DOM
  const candidatesList = querySelectorAllDeep('textarea, [contenteditable=true], [role=textbox], input[type=text], md-outlined-text-field');
  const visibleInputs = candidatesList.filter(visible);
  
  if (!visibleInputs.length) return null;

  // Prefer textarea and contenteditable over simple input elements
  const prioritized = visibleInputs.sort((a, b) => {
    const isAreaA = a.tagName === 'TEXTAREA' || a.isContentEditable || a.tagName === 'MD-OUTLINED-TEXT-FIELD';
    const isAreaB = b.tagName === 'TEXTAREA' || b.isContentEditable || b.tagName === 'MD-OUTLINED-TEXT-FIELD';
    if (isAreaA && !isAreaB) return -1;
    if (!isAreaA && isAreaB) return 1;

    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    return (rb.height * rb.width) - (ra.height * ra.width);
  });

  const target = prioritized[0];

  // If the target is a custom element (e.g. <md-outlined-text-field>), check for an inner textarea in its Shadow Root
  if (target.shadowRoot) {
    const innerArea = target.shadowRoot.querySelector('textarea, [contenteditable=true]');
    if (innerArea) return innerArea;
  }

  return target;
}

async function setPrompt(promptText) {
  const el = await findPromptBox();
  if (!el) throw new Error('FLOW_PROMPT_BOX_NOT_FOUND');
  
  el.focus();
  await sleep(100);

  const opts = { bubbles: true, cancelable: true, composed: true };

  if (el.isContentEditable) {
    el.innerText = promptText;
    el.textContent = promptText;
    el.dispatchEvent(new InputEvent('beforeinput', { ...opts, inputType: 'insertText', data: promptText }));
    el.dispatchEvent(new InputEvent('input', { ...opts, inputType: 'insertText', data: promptText }));
    el.dispatchEvent(new Event('change', opts));
  } else {
    // Determine target prototype for setter
    let proto = Object.getPrototypeOf(el);
    let setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    
    if (!setter) {
      if (el instanceof HTMLTextAreaElement) proto = HTMLTextAreaElement.prototype;
      else if (el instanceof HTMLInputElement) proto = HTMLInputElement.prototype;
      setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    }

    if (setter) {
      setter.call(el, promptText);
    } else {
      el.value = promptText;
    }

    // Also update parent custom component value if nested
    const hostComponent = el.getRootNode()?.host;
    if (hostComponent && 'value' in hostComponent) {
      try { hostComponent.value = promptText; } catch (_) {}
    }

    // Dispatch full Lit-compliant event sequence crossing Shadow DOM boundaries
    el.dispatchEvent(new InputEvent('beforeinput', { ...opts, inputType: 'insertText', data: promptText }));
    el.dispatchEvent(new InputEvent('input', { ...opts, inputType: 'insertText', data: promptText }));
    el.dispatchEvent(new Event('input', opts));
    el.dispatchEvent(new Event('change', opts));
    el.dispatchEvent(new Event('blur', opts));
  }

  await sleep(300);
  return true;
}

async function startGeneration(targetSec = 10) {
  // Asegurar que se haya configurado la duración deseada a la medida del clip original (ej. 10s)
  await ensureTargetDuration(targetSec).catch(() => null);

  // 1. Text match heuristic
  let ok = await clickText(['generate', 'generar', 'create', 'crear', 'submit', 'enviar', 'run', 'ejecutar'], 'button, [role=button], md-icon-button, md-button');
  if (ok) return true;

  // 2. Aria-label / Title heuristic
  const ariaBtns = querySelectorAllDeep('button, [role=button], md-icon-button').filter(b => {
    if (!visible(b) || b.disabled || b.getAttribute('aria-disabled') === 'true') return false;
    const label = (b.getAttribute('aria-label') || b.getAttribute('title') || b.getAttribute('type') || '').toLowerCase();
    return /submit|send|enviar|generar|generate|create|crear|run|arrow|arrow-up/i.test(label);
  });
  
  if (ariaBtns.length) {
    await clickElement(ariaBtns[ariaBtns.length - 1]);
    return true;
  }

  // 3. Proximity to prompt box (SVG send arrow button)
  const promptBox = await findPromptBox();
  if (promptBox) {
    const container = promptBox.closest('form, [class*="prompt"], [class*="input"], [class*="box"], [class*="container"]') || promptBox.parentElement?.parentElement;
    if (container) {
      const containerBtns = querySelectorAllDeep('button, [role=button], md-icon-button', container).filter(b => visible(b) && !b.disabled);
      if (containerBtns.length) {
        const sendBtn = containerBtns[containerBtns.length - 1];
        await clickElement(sendBtn);
        return true;
      }
    }
  }

  // 4. SVG icon button fallback
  const svgBtns = querySelectorAllDeep('button svg, [role=button] svg, md-icon-button svg, md-icon-button md-icon')
    .map(icon => icon.closest('button, [role=button], md-icon-button'))
    .filter(b => b && visible(b) && !b.disabled);

  if (svgBtns.length) {
    await clickElement(svgBtns[svgBtns.length - 1]);
    return true;
  }

  // 5. Fallback: Keyboard Enter / Ctrl+Enter on prompt input box
  if (promptBox) {
    console.log('[FlowAdapter] Disparando envío mediante evento de teclado Ctrl+Enter...');
    const eventOpts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, ctrlKey: true, bubbles: true, cancelable: true, composed: true };
    promptBox.dispatchEvent(new KeyboardEvent('keydown', eventOpts));
    promptBox.dispatchEvent(new KeyboardEvent('keyup', eventOpts));
    await sleep(400);
    return true;
  }

  throw new Error('FLOW_GENERATE_BUTTON_NOT_FOUND');
}

// ============================================================================
// 3. FILE UPLOADS VIA DATATRANSFER (DEEP SHADOW DOM SUPPORT)
// ============================================================================

function findAllFileInputs() {
  // CRITICAL FIX: Do NOT filter input[type=file] with visible(), because in modern SPAs
  // file inputs are intentionally styled as display:none / opacity:0 / zero height!
  return querySelectorAllDeep('input[type=file]');
}

async function attachUploadedAssetToPrompt(fileName) {
  await sleep(1000);
  console.log('[FlowAdapter] Buscando botón "Añadir a la petición" para el archivo subido...');

  // 1. Buscar botón explícito "Añadir a la petición" / "Add to prompt" / "Add to request"
  const addBtns = querySelectorAllDeep('button, [role=button], md-button, a[role=button]').filter(b => {
    if (!visible(b)) return false;
    const t = text(b).toLowerCase();
    return /añadir a la petición|add to prompt|añadir a la solicitud|add to request|añadir|insertar/i.test(t);
  });

  if (addBtns.length > 0) {
    console.log('[FlowAdapter] Haciendo clic en "Añadir a la petición"...');
    await clickElement(addBtns[0]);
    await sleep(500);
    return true;
  }

  // 2. Fallback: Hacer clic directamente sobre la tarjeta de imagen subida (ej: ref_00000.jpg)
  const cards = querySelectorAllDeep('[class*="card"], [class*="item"], [class*="asset"], [class*="image"], div, img').filter(el => {
    if (!visible(el)) return false;
    const t = (text(el) + ' ' + (el.getAttribute('alt') || '') + ' ' + (el.getAttribute('title') || '')).toLowerCase();
    return t.includes('ref_') || (fileName && t.includes(fileName.toLowerCase()));
  });

  if (cards.length > 0) {
    console.log('[FlowAdapter] Haciendo clic sobre la tarjeta de imagen subida...');
    await clickElement(cards[cards.length - 1]);
    await sleep(500);
    return true;
  }

  return false;
}

async function ensureTargetDuration(targetSec = 10) {
  const secStr = Math.round(targetSec) + 's';
  console.log(`[FlowAdapter] Verificando que la duración coincida exactamente con el tramo original (${secStr})...`);
  
  // Buscar botón o selector de duración actual en la interfaz
  const durationBtns = querySelectorAllDeep('button, [role=button], md-button, div[role=button], span').filter(b => {
    if (!visible(b)) return false;
    const t = text(b).toLowerCase();
    return /5s|10s|5 s|10 s|5 seg|10 seg|vídeo ·/i.test(t);
  });

  if (durationBtns.length > 0) {
    const currentText = text(durationBtns[0]).toLowerCase();
    if (currentText.includes(secStr.toLowerCase())) {
      console.log(`[FlowAdapter] La duración ya está fijada en ${secStr} exactamente.`);
      return true;
    }

    console.log(`[FlowAdapter] Cambiando selector de duración a ${secStr}...`);
    await clickElement(durationBtns[0]);
    await sleep(500);

    // Buscar la opción exacta (10s, 5s, etc.) en el desplegable
    const optionTarget = querySelectorAllDeep('button, [role=option], [role=menuitem], md-menu-item, li, span, div').find(el => {
      if (!visible(el)) return false;
      const t = text(el).toLowerCase();
      const pattern = new RegExp(`^${targetSec}s$|^${targetSec}\\s*s$|^${targetSec}\\s*seg|${targetSec}\\s*segundos|${targetSec}sec`, 'i');
      return pattern.test(t);
    });

    if (optionTarget) {
      console.log(`[FlowAdapter] Seleccionando opción ${secStr}...`);
      await clickElement(optionTarget);
      await sleep(400);
      return true;
    }
  }
  return false;
}

async function uploadFileToFirstInput(file) {
  const inputs = findAllFileInputs();
  if (!inputs.length) throw new Error('FLOW_FILE_INPUT_NOT_FOUND');

  // Select input closest to visible prompt or upload dropzone
  const targetInput = inputs[0];

  const dt = new DataTransfer();
  dt.items.add(file);
  targetInput.files = dt.files;

  // Dispatch events with composed: true to bubble through Shadow DOM boundaries into Lit component state
  const opts = { bubbles: true, composed: true };
  targetInput.dispatchEvent(new Event('input', opts));
  targetInput.dispatchEvent(new Event('change', opts));

  // Also fire drag and drop events on parent container as fallback if standard change event isn't bound directly to input
  const dropZone = targetInput.closest('label, div[class*="upload"], div[class*="drop"], [role="button"]') || targetInput.parentElement;
  if (dropZone) {
    const dragOpts = { bubbles: true, composed: true, dataTransfer: dt };
    dropZone.dispatchEvent(new DragEvent('dragover', dragOpts));
    dropZone.dispatchEvent(new DragEvent('drop', dragOpts));
  }

  // Adjuntar el archivo recién subido a la petición activa
  await attachUploadedAssetToPrompt(file.name);

  await sleep(1000);
  return true;
}

// ============================================================================
// 4. INSTANT DEEP ERROR DETECTION & RESULT MONITORING (MUTATIONOBSERVER)
// ============================================================================

function getDeepText(root = document.body) {
  const elements = querySelectorAllDeep('*', root);
  let textContent = '';
  for (const el of elements) {
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
    if (el.shadowRoot) continue;
    const t = el.innerText || el.textContent;
    if (t) textContent += ' ' + t;
  }
  return textContent;
}

function detectErrorCards() {
  // Query all potential error elements across Shadow DOM
  const errorElements = querySelectorAllDeep('*').filter(el => {
    if (!visible(el)) return false;
    const t = (el.innerText || el.textContent || el.getAttribute('aria-label') || '').toLowerCase();
    
    // Explicit Google Flow error patterns
    const isErrorText = /no se ha podido generar|generation failed|couldn't generate|falló la generación|error al generar|generación fallida|try turning on silent videos|error al crear/i.test(t);
    const isAudioError = /no se ha podido generar el audio|audio generation failed|fallo de audio|error de audio|audio failed/i.test(t);

    return isErrorText || isAudioError;
  });

  if (!errorElements.length) return null;

  const errEl = errorElements[0];
  const fullText = (errEl.innerText || errEl.textContent || '').trim();
  const isAudioSpecific = /audio|silenci/i.test(fullText);

  return {
    element: errEl,
    message: fullText,
    isAudioError: isAudioSpecific
  };
}

async function waitForResult(timeoutMs = 15 * 60 * 1000) {
  const start = Date.now();
  const MIN_RENDER_TIME_MS = 5000;
  let stableCount = 0;

  // Initial snapshot of pre-existing video elements and download links
  const initialUrls = new Set();
  querySelectorAllDeep('video').forEach(v => {
    const src = v.currentSrc || v.src;
    if (src) initialUrls.add(src);
  });
  querySelectorAllDeep('a').forEach(a => {
    if (a.href && /\.(mp4|webm)(\?|$)/i.test(a.href)) initialUrls.add(a.href);
  });

  console.log(`[FlowAdapter] Snapshot inicial de medios: ${initialUrls.size} URLs preexistentes ignoradas.`);

  return new Promise((resolve, reject) => {
    let checkInterval = null;
    let isFinished = false;

    const checkState = async () => {
      if (isFinished) return;
      try {
        const elapsed = Date.now() - start;

        // 1. INSTANT DEEP ERROR CHECK (Shadow DOM aware)
        const errorCard = detectErrorCards();
        if (errorCard) {
          isFinished = true;
          cleanup();
          console.warn(`[FlowAdapter] Card de error detectado en DOM profundo: "${errorCard.message}"`);

          if (errorCard.isAudioError) {
            console.log('[FlowAdapter] Error de audio detectado. Intentando activar automáticamente "Vídeos silenciosos"...');
            await ensureSilentVideoMode().catch(e => console.error('[FlowAdapter] Error al forzar vídeos silenciosos:', e));
            return reject(new Error(`GOOGLE_FLOW_AUDIO_ERROR: ${errorCard.message}. Se ha intentado activar la opción de Vídeos Silenciosos en Ajustes.`));
          }

          return reject(new Error(`GOOGLE_FLOW_GENERATION_ERROR: ${errorCard.message}`));
        }

        // 2. SEARCH FOR NEW DOWNLOAD LINKS AND VIDEO ELEMENTS
        const newLinks = querySelectorAllDeep('a').filter(a => {
          if (!visible(a) || !/\.(mp4|webm)(\?|$)/i.test(a.href)) return false;
          return !initialUrls.has(a.href);
        });

        const newVideos = querySelectorAllDeep('video').filter(v => {
          if (!visible(v)) return false;
          const src = v.currentSrc || v.src;
          return src && !initialUrls.has(src);
        });

        if (elapsed >= MIN_RENDER_TIME_MS) {
          if (newLinks.length) {
            isFinished = true;
            cleanup();
            const finalUrl = newLinks[newLinks.length - 1].href;
            console.log(`[FlowAdapter] ¡NUEVO vídeo detectado vía enlace!: ${finalUrl}`);
            return resolve({ type: 'link', href: finalUrl });
          }

          if (newVideos.length) {
            const v = newVideos[newVideos.length - 1];
            if (v.readyState >= 2 && (v.duration > 1 || !isFinite(v.duration))) {
              stableCount++;
              if (stableCount >= 2) {
                isFinished = true;
                cleanup();
                const videoSrc = v.currentSrc || v.src;
                console.log(`[FlowAdapter] ¡NUEVO vídeo renderizado detectado!: ${videoSrc}`);
                return resolve({ type: 'video', src: videoSrc, duration: v.duration });
              }
            }
          }
        }

        // 3. TIMEOUT SAFETY CHECK
        if (elapsed > timeoutMs) {
          isFinished = true;
          cleanup();
          return reject(new Error('FLOW_GENERATION_TIMEOUT: Se superó el tiempo máximo de espera sin detectar resultado.'));
        }
      } catch (err) {
        isFinished = true;
        cleanup();
        reject(err);
      }
    };

    const observer = new MutationObserver(() => {
      checkState();
    });

    const cleanup = () => {
      if (checkInterval) clearInterval(checkInterval);
      observer.disconnect();
    };

    observer.observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true });
    checkInterval = setInterval(checkState, 1500);
    checkState();
  });
}

// ============================================================================
// 5. DIAGNOSTICS & CHROME EXTENSION IPC LISTENER
// ============================================================================

async function diagnostics() {
  const words = ['generate', 'generar', 'create', 'crear', 'edit', 'editar', 'upload', 'subir', 'download', 'descargar', 'settings', 'ajustes', 'video'];
  const foundBtns = candidates(words).slice(0, 80).map(x => x.t);
  const shadowCount = querySelectorAllDeep('*').filter(el => el.shadowRoot).length;
  
  return {
    url: location.href,
    title: document.title,
    shadowRootsDetected: shadowCount,
    buttonsFound: foundBtns,
    fileInputsCount: findAllFileInputs().length,
    videosCount: querySelectorAllDeep('video').filter(visible).length,
    mediaLinks: querySelectorAllDeep('a').filter(a => visible(a) && /download|descargar|mp4|webm/i.test(a.href + ' ' + text(a))).slice(0, 30).map(a => ({ text: text(a), href: a.href })),
    settingsBtnDetected: !!(await findSettingsButton()),
    statusTextSnippet: getDeepText().slice(0, 2000)
  };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === 'diagnostics') {
      sendResponse(await diagnostics());
    } else if (msg.type === 'setPrompt') {
      sendResponse({ ok: await setPrompt(msg.prompt) });
    } else if (msg.type === 'startGeneration') {
      sendResponse({ ok: await startGeneration(msg.duration || 10) });
    } else if (msg.type === 'waitForResult') {
      sendResponse(await waitForResult(msg.timeoutMs));
    } else if (msg.type === 'ensureSilentVideo') {
      sendResponse({ ok: true, changed: await ensureSilentVideoMode() });
    } else if (msg.type === 'uploadFile') {
      const b64 = msg.base64;
      const bin = atob(b64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const file = new File([arr], msg.name, { type: msg.mime || 'video/mp4' });
      sendResponse({ ok: await uploadFileToFirstInput(file) });
    }
  })().catch(e => sendResponse({ error: e.message }));
  return true;
});