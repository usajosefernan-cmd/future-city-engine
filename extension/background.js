const DEFAULT_AGENT = 'http://127.0.0.1:8765';

async function agent(path, options = {}) {
  const base = (await chrome.storage.local.get({ agentUrl: DEFAULT_AGENT })).agentUrl;
  const r = await fetch(base + path, options);
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}

async function getFileBase64(filePath) {
  const base = (await chrome.storage.local.get({ agentUrl: DEFAULT_AGENT })).agentUrl;
  const r = await fetch(`${base}/api/file?path=${encodeURIComponent(filePath)}`);
  if (!r.ok) throw new Error(`Cannot read file: ${filePath}`);
  const buf = await r.arrayBuffer();
  let binary = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function findFlowTab() {
  const tabs = await chrome.tabs.query({ 
    url: [
      'https://labs.google/*', 
      'https://flow.google/*', 
      'https://aitestkitchen.withgoogle.com/*', 
      'https://*.withgoogle.com/*'
    ] 
  });
  return tabs.find(t => t.active) || tabs[0] || null;
}

async function sendToFlowTab(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch (err) {
    if (err.message?.includes('Could not establish connection') || err.message?.includes('Receiving end does not exist')) {
      console.log('[Background] Injecting flow-adapter.js into tab:', tabId);
      try {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: ['flow-adapter.js']
        });
        await new Promise(r => setTimeout(r, 600));
        return await chrome.tabs.sendMessage(tabId, message);
      } catch (injectErr) {
        throw new Error(`FLOW_CONTENT_SCRIPT_INJECTION_FAILED: ${injectErr.message}`);
      }
    }
    throw err;
  }
}

async function addBackgroundLog(msg, level = 'info') {
  try {
    console.log(`[Background ${level.toUpperCase()}] ${msg}`);
    const stored = await chrome.storage.local.get({ liveLogs: [] });
    const logs = stored.liveLogs || [];
    logs.push({ msg, level, time: new Date().toLocaleTimeString() });
    if (logs.length > 100) logs.shift();
    await chrome.storage.local.set({ liveLogs: logs, lastActiveClipMsg: msg });
  } catch (_) {}
}

let isRunnerActive = false;
const MAX_CLIP_ATTEMPTS = 3;

async function runQueueLoop() {
  if (isRunnerActive) return;
  isRunnerActive = true;
  let currentProcessingClipId = null;

  try {
    const stored = await chrome.storage.local.get('activeProjectId');
    const pid = stored?.activeProjectId;
    if (!pid) return;

    const p = await agent(`/api/projects/${encodeURIComponent(pid)}`).catch(() => null);
    if (!p || p.status !== 'RUNNING') return;

    // Find next QUEUED clip that hasn't exceeded MAX_CLIP_ATTEMPTS
    const nextClip = p.clips?.find(c => c.status === 'QUEUED' && (c.attempts || 0) < MAX_CLIP_ATTEMPTS);
    if (!nextClip) {
      const failingClip = p.clips?.find(c => c.status === 'QUEUED' && (c.attempts || 0) >= MAX_CLIP_ATTEMPTS);
      if (failingClip) {
        await addBackgroundLog(`🛑 Clip #${failingClip.id} ha superado el máximo de ${MAX_CLIP_ATTEMPTS} reintentos. Pausando cola.`, 'error');
        await agent(`/api/projects/${encodeURIComponent(pid)}/clip/${failingClip.id}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'ERROR', error: 'Exceeded max retry attempts' })
        }).catch(() => null);
        await agent(`/api/projects/${encodeURIComponent(pid)}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'PAUSED' })
        }).catch(() => null);
        return;
      }

      if (p.clips?.length > 0 && p.clips.every(c => c.status === 'COMPLETE') && p.status === 'ASSEMBLY') {
        await addBackgroundLog('🎉 Todos los clips completados! Ensamblando película final 4K con FFmpeg...', 'success');
        await agent(`/api/projects/${encodeURIComponent(pid)}/assemble`, { method: 'POST' });
      }
      return;
    }

    currentProcessingClipId = nextClip.id;
    const currentAttempts = (nextClip.attempts || 0) + 1;
    await chrome.storage.local.set({ currentProcessingClipId: nextClip.id });
    
    // Synchronize clip processing status with local agent
    await agent(`/api/projects/${encodeURIComponent(pid)}/clip/${nextClip.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'PROCESSING', attempts: currentAttempts })
    }).catch(() => null);

    await addBackgroundLog(`⚡ Procesando Clip #${nextClip.id} (Intento ${currentAttempts}/${MAX_CLIP_ATTEMPTS}, ${nextClip.start.toFixed(0)}s - ${nextClip.end.toFixed(0)}s)...`, 'info');

    // 1. Locate or Open Flow Tab
    let tab = await findFlowTab();
    if (!tab) {
      await addBackgroundLog('🌐 Abriendo pestaña de Google Flow / AI Test Kitchen...', 'info');
      tab = await chrome.tabs.create({ url: 'https://labs.google/flow' });
      await new Promise(r => setTimeout(r, 4000));
    }

    // 2. Fetch clean prompt and image attachment path from local agent
    const promptData = await agent(`/api/projects/${encodeURIComponent(pid)}/clip/${nextClip.id}/prompt`);
    const prompt = promptData.prompt;
    const mediaToUpload = promptData.uploadImagePath || nextClip.segment;

    // 3. Upload Reference Image/Video File (if file exists)
    if (mediaToUpload) {
      const filename = mediaToUpload.split(/[/\\]/).pop();
      await addBackgroundLog(`📤 Subiendo archivo multimedia de referencia (${filename})...`, 'info');
      try {
        const b64 = await getFileBase64(mediaToUpload);
        const ext = mediaToUpload.endsWith('.png') ? 'png' : (mediaToUpload.endsWith('.jpg') || mediaToUpload.endsWith('.jpeg') ? 'jpg' : 'mp4');
        const mime = ext === 'mp4' ? 'video/mp4' : `image/${ext === 'jpg' ? 'jpeg' : 'png'}`;
        await sendToFlowTab(tab.id, {
          type: 'uploadFile',
          base64: b64,
          name: `ref_${nextClip.id}.${ext}`,
          mime
        });
      } catch (err) {
        await addBackgroundLog(`⚠️ Aviso al subir archivo de referencia: ${err.message}`, 'warn');
      }
    }

    // 4. Inject Clean Cinematic Prompt into Flow DOM
    await addBackgroundLog(`📝 Inyectando prompt cinemático limpio para Clip #${nextClip.id}...`, 'info');
    await sendToFlowTab(tab.id, { type: 'setPrompt', prompt });

    // 5. Trigger Generation Button with exact clip duration
    await addBackgroundLog(`⚡ Disparando botón de generación (Render) para Clip #${nextClip.id} (${nextClip.duration.toFixed(0)}s)...`, 'info');
    await sendToFlowTab(tab.id, { type: 'startGeneration', duration: nextClip.duration });

    // 6. Wait for Video Render Output
    await addBackgroundLog(`⏳ Esperando renderizado de Google Flow para Clip #${nextClip.id}...`, 'info');
    const result = await sendToFlowTab(tab.id, { type: 'waitForResult', timeoutMs: 15 * 60 * 1000 });

    // 7. Extract output URL or convert blob
    await addBackgroundLog(`✅ Clip #${nextClip.id} renderizado con éxito! Guardando fotograma de continuidad...`, 'success');
    const genPath = result.href || result.src;
    let base64Data = null;

    if (genPath && genPath.startsWith('blob:')) {
      try {
        await addBackgroundLog(`📥 Procesando blob de Google Flow en navegador...`, 'info');
        const r = await fetch(genPath);
        const buf = await r.arrayBuffer();
        let binary = '';
        const bytes = new Uint8Array(buf);
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        base64Data = btoa(binary);
      } catch (blobErr) {
        await addBackgroundLog(`⚠️ Aviso al convertir blob: ${blobErr.message}`, 'warn');
      }
    }

    // Report Clip Completion to Local Agent
    await agent(`/api/projects/${encodeURIComponent(pid)}/clip/${nextClip.id}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ generatedPath: genPath, base64Data, finalFrame: genPath })
    });

  } catch (err) {
    const clipTag = currentProcessingClipId ? `#${currentProcessingClipId}` : '?';
    await addBackgroundLog(`❌ Error en Clip ${clipTag}: ${err.message}`, 'error');
    try {
      const stored = await chrome.storage.local.get('activeProjectId');
      const pid = stored?.activeProjectId;
      if (pid) {
        if (currentProcessingClipId) {
          await agent(`/api/projects/${encodeURIComponent(pid)}/clip/${currentProcessingClipId}/status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'ERROR', error: err.message })
          }).catch(() => null);
        }
        // Pausar el proyecto ante fallos de la interfaz de Google Flow para no saturar con intentos fallidos
        await agent(`/api/projects/${encodeURIComponent(pid)}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'PAUSED' })
        }).catch(() => null);
        await addBackgroundLog('⏸️ Cola pausada automáticamente por error de Google Flow. Revisa los detalles y pulsa Reanudar o Reintentar Clip.', 'warn');
      }
    } catch (_) {}
  } finally {
    isRunnerActive = false;
  }
}

// Background Poller Alarm & Interval
setInterval(runQueueLoop, 4000);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === 'agent') {
      sendResponse(await agent(msg.path, msg.options || {}));
    } else if (msg.type === 'getState') {
      sendResponse(await agent(`/api/projects/${encodeURIComponent(msg.projectId)}`));
    } else if (msg.type === 'triggerRunner') {
      runQueueLoop();
      sendResponse({ ok: true });
    } else if (msg.type === 'stopRunner') {
      isRunnerActive = false;
      const stored = await chrome.storage.local.get('activeProjectId');
      if (stored?.activeProjectId) {
        await agent(`/api/projects/${encodeURIComponent(stored.activeProjectId)}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'STOPPED' })
        }).catch(() => null);
      }
      await chrome.storage.local.remove('currentProcessingClipId');
      await addBackgroundLog('🛑 PARADA DE EMERGENCIA EJECUTADA: Se ha detenido por completo la cola de procesamiento.', 'error');
      sendResponse({ ok: true });
    }
  })().catch(e => sendResponse({ error: e.message }));
  return true;
});