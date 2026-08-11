const $ = s => document.querySelector(s);
const AGENT_BASE = 'http://127.0.0.1:8765';

// DIRECT FETCH HELPER (Fixes FormData IPC serialization loss)
async function agentFetch(path, options = {}) {
  try {
    const r = await fetch(AGENT_BASE + path, options);
    if (!r.ok) {
      const text = await r.text();
      throw new Error(`${r.status}: ${text}`);
    }
    return r.json();
  } catch (err) {
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      throw new Error('AGENT_DISCONNECTED: El servidor local Node.js (http://127.0.0.1:8765) está apagado.');
    }
    throw err;
  }
}

// VISUAL LOG SYSTEM
function addVisualLog(msg, level = 'info') {
  const stream = $('#visualLogStream');
  if (!stream) return;
  
  const entry = document.createElement('div');
  entry.className = `log-entry ${level}`;
  
  const time = document.createElement('span');
  time.className = 'log-time';
  time.textContent = `[${new Date().toLocaleTimeString()}]`;
  
  const badge = document.createElement('span');
  badge.className = `log-badge ${level}`;
  badge.textContent = level.toUpperCase();
  
  const text = document.createElement('span');
  text.className = 'log-text';
  text.textContent = msg;
  
  entry.appendChild(time);
  entry.appendChild(badge);
  entry.appendChild(text);
  
  stream.appendChild(entry);
  stream.scrollTop = stream.scrollHeight;
}

// STEPPER PIPELINE CONTROL
const STEP_NAMES = [
  '1. Segmentación FFmpeg',
  '2. Carga en Flow (Vídeo/Frames)',
  '3. Inyección de Prompt & Biblia',
  '4. Disparo de Generación (Render)',
  '5. Renderizado & Verificación Flow',
  '6. Extracción Continuidad & Next'
];

function updateStepper(currentStepNum, state = 'running', errorText = '') {
  for (let i = 1; i <= 6; i++) {
    const stepEl = $(`#step-${i}`);
    if (!stepEl) continue;
    const statusTextEl = stepEl.querySelector('.step-status');
    
    if (i < currentStepNum) {
      stepEl.className = 'step-item done';
      if (statusTextEl) statusTextEl.textContent = 'Completado';
    } else if (i === currentStepNum) {
      stepEl.className = `step-item ${state}`;
      if (statusTextEl) {
        statusTextEl.textContent = state === 'running' ? 'En proceso...' : (state === 'error' ? '¡Error / Parado!' : 'Esperando');
      }
    } else {
      stepEl.className = 'step-item';
      if (statusTextEl) statusTextEl.textContent = 'Esperando';
    }
  }

  if (state === 'error' && errorText) {
    showErrorDiagnostic(currentStepNum, errorText);
  } else if (state === 'running' || state === 'done') {
    hideErrorDiagnostic();
  }
}

// DIAGNOSTIC ERROR CARD CONTROL
function showErrorDiagnostic(stepNum, errorMsg) {
  const card = $('#errorCard');
  if (!card) return;

  $('#errorTimestamp').textContent = new Date().toLocaleTimeString();
  $('#errorStepName').textContent = STEP_NAMES[stepNum - 1] || `Paso ${stepNum}`;
  $('#errorCauseText').textContent = errorMsg;

  let advice = 'Causa habitual: La pestaña de Google Flow no está visible, el usuario no ha iniciado sesión o el servidor local está desconectado.';
  if (errorMsg.includes('AGENT_DISCONNECTED')) {
    advice = 'El servidor local Node.js no está respondiendo. Ejecuta en tu terminal de PowerShell: cd local-agent; node server.js';
  } else if (errorMsg.includes('FLOW_PROMPT_BOX_NOT_FOUND')) {
    advice = 'No se encontró el cuadro de texto del prompt. Abre labs.google/flow e inicia un nuevo proyecto de vídeo.';
  } else if (errorMsg.includes('FLOW_GENERATE_BUTTON_NOT_FOUND')) {
    advice = 'No se encontró el botón de generar. Asegúrate de estar en la vista de edición de vídeo de Flow.';
  } else if (errorMsg.includes('FLOW_FILE_INPUT_NOT_FOUND')) {
    advice = 'No se encontró el selector de archivos. Abre la pestaña de Flow en tu navegador.';
  } else if (errorMsg.includes('FLOW_GENERATION_TIMEOUT')) {
    advice = 'Google Flow tardó más de 15 minutos en renderizar el vídeo. Verifica el estado del servidor de Google.';
  }

  $('#errorDetails').textContent = advice;
  card.classList.remove('hidden');
}

function hideErrorDiagnostic() {
  const card = $('#errorCard');
  if (card) card.classList.add('hidden');
}

// NAVIGATION TABS
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  const targetTab = $('#' + b.dataset.tab);
  if (targetTab) targetTab.classList.add('active');
});

// AGENT HEALTH STATUS & PROJECT PERSISTENCE
let currentActiveProjectId = null;

async function refreshStatus() {
  const statusEl = $('#status');
  try {
    const r = await agentFetch('/health');
    if (r.ok) {
      statusEl.textContent = 'Agent: Online (v0.2.0)';
      statusEl.className = 'status-badge online';
    }
  } catch (e) {
    statusEl.textContent = 'Agent: Desconectado';
    statusEl.className = 'status-badge offline';
  }
}

async function loadProjectList() {
  try {
    const projects = await agentFetch('/api/projects');
    const selector = $('#projectSelector');
    if (!selector) return;

    selector.innerHTML = '<option value="">-- Crear Nuevo Proyecto --</option>';
    projects.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.name} (${p.completedCount}/${p.clipCount} clips - ${p.status})`;
      selector.appendChild(opt);
    });

    const stored = await chrome.storage.local.get('activeProjectId');
    if (stored?.activeProjectId) {
      currentActiveProjectId = stored.activeProjectId;
      selector.value = currentActiveProjectId;
      await refreshQueue(currentActiveProjectId);
    }
  } catch (_) {}
}

$('#projectSelector').onchange = async (e) => {
  const selectedId = e.target.value;
  currentActiveProjectId = selectedId || null;
  await chrome.storage.local.set({ activeProjectId: currentActiveProjectId });
  if (selectedId) {
    addVisualLog(`Cargando proyecto persistente: ${selectedId}`, 'info');
    await refreshQueue(selectedId);
  } else {
    $('#projectInfo').classList.add('hidden');
    $('#queueSummary').textContent = 'No hay proyecto cargado.';
    renderClipMatrix([]);
  }
};

refreshStatus();
loadProjectList();
setInterval(refreshStatus, 4000);

// PROJECT IMPORT & CREATION
$('#create').onclick = async () => {
  const btn = $('#create');
  const originalText = btn.textContent;
  
  try {
    const video = $('#video').files[0];
    if (!video) throw new Error('Selecciona primero un vídeo fuente pulsando en "Seleccionar archivo".');
    const master = $('#masterImage').files[0];

    btn.disabled = true;
    btn.textContent = '⌛ Segmentando Vídeo con FFmpeg...';

    // Switch to queue tab immediately so the user sees the visual log
    document.querySelector('button[data-tab="queue"]')?.click();
    
    addVisualLog('Paso 1: Enviando vídeo fuente al motor FFmpeg local…', 'info');
    updateStepper(1, 'running');

    const form = new FormData();
    form.append('projectName', $('#projectName').value);
    form.append('video', video, video.name);
    if (master) form.append('masterImage', master, master.name);
    form.append('settings', JSON.stringify({
      era: $('#era').value,
      world: $('#world').value,
      preserveCamera: $('#preserveCamera').checked,
      preserveGeometry: $('#preserveGeometry').checked,
      continuity: $('#continuity').checked,
      sceneDetect: $('#sceneDetect').checked,
      quality: $('#quality').value,
      segmentLength: Number($('#segmentLength').value)
    }));

    const r = await agentFetch('/api/projects/import', { method: 'POST', body: form });
    currentActiveProjectId = r.id;
    await chrome.storage.local.set({ activeProjectId: r.id });

    $('#projectInfo').classList.remove('hidden');
    $('#projectInfo').textContent = JSON.stringify(r, null, 2);
    
    updateStepper(1, 'done');
    addVisualLog(`✅ ¡PROYECTO CREADO! Segmentado en disco con ID: ${r.id} (${r.clipCount} clips de 10s).`, 'success');
    await loadProjectList();
    await refreshQueue(r.id);
  } catch (e) {
    updateStepper(1, 'error', e.message);
    addVisualLog('ERROR en Segmentación: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
};

// QUEUE & CLIP MATRIX REFRESH
async function syncLiveLogs() {
  try {
    const stored = await chrome.storage.local.get(['liveLogs', 'currentProcessingClipId']);
    const logs = stored.liveLogs || [];
    const stream = $('#visualLogStream');
    if (!stream) return;

    // Check if new logs arrived
    if (logs.length > 0) {
      stream.innerHTML = '';
      logs.forEach(l => {
        const entry = document.createElement('div');
        entry.className = `log-entry ${l.level || 'info'}`;
        
        const time = document.createElement('span');
        time.className = 'log-time';
        time.textContent = `[${l.time || new Date().toLocaleTimeString()}]`;
        
        const badge = document.createElement('span');
        badge.className = `log-badge ${l.level || 'info'}`;
        badge.textContent = (l.level || 'info').toUpperCase();
        
        const text = document.createElement('span');
        text.className = 'log-text';
        text.textContent = l.msg;
        
        entry.appendChild(time);
        entry.appendChild(badge);
        entry.appendChild(text);
        stream.appendChild(entry);
      });
      stream.scrollTop = stream.scrollHeight;
    }

    if (stored.currentProcessingClipId) {
      $('#currentClipBadge').textContent = `Clip #${stored.currentProcessingClipId}`;
    }
  } catch (_) {}
}

function stripHtml(html) {
  if (typeof html !== 'string') return '';
  return html.replace(/<[^>]*>?/gm, '').trim();
}

async function refreshQueue(id) {
  if (!id) return;
  try {
    const p = await agentFetch('/api/projects/' + encodeURIComponent(id));
    const total = p.clips?.length || 0;
    const completedClips = p.clips?.filter(c => c.status === 'COMPLETE' && c.generated) || [];
    const completed = completedClips.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    $('#projectName').value = p.name || 'Future City Project';
    $('#projectInfo').classList.remove('hidden');
    $('#projectInfo').textContent = JSON.stringify({ id: p.id, name: p.name, duration: p.duration, clips: total, status: p.status }, null, 2);

    $('#queueSummary').textContent = `Proyecto Persistente: ${p.name}\nID: ${p.id}\nEstado General: ${p.status}\nDuración Total: ${p.duration ? (p.duration / 60).toFixed(1) + ' min' : '?'}\nClips Completados: ${completed} de ${total}`;

    const progressBox = $('#progressBox');
    if (total > 0) {
      progressBox.classList.remove('hidden');
      $('#progressTitle').textContent = `Progreso General: ${completed} / ${total} clips`;
      $('#progressPercent').textContent = `${percent}%`;
      $('#progressFill').style.width = `${percent}%`;
    }

    renderClipMatrix(p.clips || []);

    const stored = await chrome.storage.local.get('currentProcessingClipId');
    const activeClipId = stored.currentProcessingClipId || p.clips?.find(c => c.status === 'QUEUED')?.id;

    if (p.status === 'RUNNING' && activeClipId) {
      $('#currentClipBadge').textContent = `Clip #${activeClipId}`;
      updateStepper(4, 'running');
    } else if (completed === total && total > 0) {
      updateStepper(6, 'done');
    }

    await syncLiveLogs();
    return p;
  } catch (e) {
    $('#queueSummary').textContent = stripHtml(e.message);
  }
}

setInterval(() => {
  if (currentActiveProjectId) refreshQueue(currentActiveProjectId);
  syncLiveLogs();
}, 2000);

// RENDER CLIP MATRIX GRID
function renderClipMatrix(clips) {
  const container = $('#clipMatrixGrid');
  if (!container) return;

  if (!clips.length) {
    container.innerHTML = '<div class="matrix-empty">No hay clips cargados aún. Importa un proyecto.</div>';
    return;
  }

  container.innerHTML = '';
  clips.forEach(c => {
    const item = document.createElement('div');
    let statusClass = '';
    let statusText = c.status;

    if (c.status === 'COMPLETE') {
      statusClass = 'complete';
      statusText = '✓ OK';
    } else if (c.status === 'RUNNING' || c.status === 'UPLOADING' || c.status === 'GENERATING') {
      statusClass = 'running';
      statusText = '⚡ Render';
    } else if (c.status === 'NEEDS_FLOW_REVIEW' || c.status === 'ERROR') {
      statusClass = 'error';
      statusText = '🛑 Parado';
    }

    item.className = `clip-matrix-item ${statusClass}`;
    item.innerHTML = `
      <div class="clip-matrix-id">#${c.id}</div>
      <div class="clip-matrix-status">${statusText}</div>
    `;

    item.onclick = () => {
      addVisualLog(`Clip #${c.id}: Estado = ${c.status}, Inicio = ${c.start.toFixed(1)}s, Intentos = ${c.attempts || 0}`, 'info');
      if (c.status === 'NEEDS_FLOW_REVIEW' || c.status === 'ERROR') {
        showErrorDiagnostic(4, `Clip #${c.id} falló durante el proceso de renderizado.`);
      }
    };

    container.appendChild(item);
  });
}

const btnGenImage = $('#btnGenerateMasterImage');
if (btnGenImage) {
  btnGenImage.onclick = async () => {
    if (!currentActiveProjectId) return addVisualLog('Selecciona o crea un proyecto primero para asociar la imagen maestra.', 'warn');
    const promptText = $('#imagePrompt').value.trim();
    if (!promptText) return addVisualLog('Escribe una descripción/prompt para la imagen maestra.', 'warn');
    try {
      addVisualLog('🎨 Encolando generación de imagen maestra en Flow (Fase 0)...', 'info');
      const res = await agentFetch(`/api/projects/${encodeURIComponent(currentActiveProjectId)}/generate-images`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptText })
      });
      addVisualLog('✔ Generación de imagen maestra encolada con éxito! Abriendo Google Flow...', 'success');
      chrome.tabs.create({ url: 'https://labs.google/flow' });
    } catch (e) {
      addVisualLog('Error al encolar generación de imagen: ' + e.message, 'error');
    }
  };
}

// QUEUE CONTROL BUTTONS
$('#start').onclick = async () => {
  if (!currentActiveProjectId) return addVisualLog('Selecciona o crea un proyecto primero.', 'warn');
  try {
    await agentFetch(`/api/projects/${encodeURIComponent(currentActiveProjectId)}/start`, { method: 'POST' });
    addVisualLog('Cola iniciada. Abriendo pestaña de Google Flow…', 'info');
    updateStepper(2, 'running');
    chrome.tabs.create({ url: 'https://labs.google/flow' });
  } catch (e) {
    updateStepper(2, 'error', e.message);
    addVisualLog('ERROR al iniciar cola: ' + e.message, 'error');
  }
};

$('#pause').onclick = async () => {
  if (!currentActiveProjectId) return;
  await agentFetch(`/api/projects/${encodeURIComponent(currentActiveProjectId)}/pause`, { method: 'POST' });
  addVisualLog('Cola pausada por el usuario.', 'warn');
};

$('#resume').onclick = async () => {
  if (!currentActiveProjectId) return;
  await agentFetch(`/api/projects/${encodeURIComponent(currentActiveProjectId)}/resume`, { method: 'POST' });
  addVisualLog('Cola reanudada.', 'info');
};

$('#stopAll').onclick = async () => {
  if (!currentActiveProjectId) return;
  try {
    await agentFetch(`/api/projects/${encodeURIComponent(currentActiveProjectId)}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'STOPPED' })
    });
    chrome.runtime.sendMessage({ type: 'stopRunner' });
    addVisualLog('🛑 PARADA DE EMERGENCIA: Cola y ejecutor detenidos por completo.', 'error');
    await refreshQueue(currentActiveProjectId);
  } catch (e) {
    addVisualLog('Error al detener: ' + e.message, 'error');
  }
};

$('#openFlow').onclick = () => chrome.tabs.create({ url: 'https://labs.google/flow' });

// ERROR CARD ACTION HANDLERS
$('#btnErrorFixFlow').onclick = () => chrome.tabs.create({ url: 'https://labs.google/flow' });

$('#btnErrorRetryClip').onclick = async () => {
  if (!currentActiveProjectId) return;
  try {
    const stored = await chrome.storage.local.get('currentProcessingClipId');
    const clipId = stored.currentProcessingClipId;
    addVisualLog(`Reintentando Clip ${clipId ? '#' + clipId : 'actual'}...`, 'info');
    hideErrorDiagnostic();
    updateStepper(4, 'running');

    if (clipId) {
      await agentFetch(`/api/projects/${encodeURIComponent(currentActiveProjectId)}/clip/${clipId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'QUEUED', attempts: 0 })
      });
    }

    await agentFetch(`/api/projects/${encodeURIComponent(currentActiveProjectId)}/resume`, { method: 'POST' });
    chrome.runtime.sendMessage({ type: 'triggerRunner' });
  } catch (e) {
    addVisualLog('Error al reintentar clip: ' + e.message, 'error');
  }
};

$('#btnErrorSkipClip').onclick = async () => {
  if (!currentActiveProjectId) return;
  try {
    const stored = await chrome.storage.local.get('currentProcessingClipId');
    const clipId = stored.currentProcessingClipId;
    addVisualLog(`Omitiendo Clip ${clipId ? '#' + clipId : 'actual'} por orden del usuario.`, 'warn');
    hideErrorDiagnostic();

    if (clipId) {
      await agentFetch(`/api/projects/${encodeURIComponent(currentActiveProjectId)}/clip/${clipId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'SKIPPED' })
      });
    }

    await agentFetch(`/api/projects/${encodeURIComponent(currentActiveProjectId)}/resume`, { method: 'POST' });
    chrome.runtime.sendMessage({ type: 'triggerRunner' });
  } catch (e) {
    addVisualLog('Error al omitir clip: ' + e.message, 'error');
  }
};

$('#btnClearLogs').onclick = () => {
  const stream = $('#visualLogStream');
  if (stream) stream.innerHTML = '';
};

// DIAGNOSTICS BUTTON
$('#diag').onclick = async () => {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    if (!tab?.url?.includes('google')) {
      return $('#diagOutput').textContent = 'Abre primero la pestaña de Google Flow (labs.google/flow).';
    }
    const r = await chrome.tabs.sendMessage(tab.id, { type: 'diagnostics' });
    $('#diagOutput').textContent = JSON.stringify(r, null, 2);
    addVisualLog(`Diagnóstico ejecutado en ${tab.url}. Botones detectados: ${r.buttonsFound?.length || 0}.`, 'info');
  } catch (e) {
    $('#diagOutput').textContent = 'Error ejecutando diagnóstico: ' + e.message;
    addVisualLog('Error en diagnóstico: ' + e.message, 'error');
  }
};