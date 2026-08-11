import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import GeoScraper from './geo-scraper.js';
import StyleAnchorGenerator from './style-anchor-generator.js';
import FlowCinematicDirector from './flow-cinematic-director.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const execFileP = promisify(execFile);
const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '50mb' }));
const upload = multer({ dest: path.join(os.tmpdir(), 'future-city-upload') });

const ROOT = path.join(os.homedir(), 'FutureCityEngine', 'projects');
await fs.mkdir(ROOT, { recursive: true });

const sh = async (cmd, args, opts = {}) => {
  try {
    return await execFileP(cmd, args, { maxBuffer: 1024 * 1024 * 50, ...opts });
  } catch (e) {
    throw new Error(`${cmd} failed: ${e.stderr || e.message}`);
  }
};
const id = () => crypto.randomUUID();

async function readProject(pid) {
  const filePath = path.join(ROOT, pid, 'project.json');
  return JSON.parse(await fs.readFile(filePath, 'utf8'));
}

async function writeProject(p) {
  const dir = path.join(ROOT, p.id);
  await fs.mkdir(dir, { recursive: true });
  const targetFile = path.join(dir, 'project.json');
  const tmpFile = path.join(dir, `project.${Date.now()}.${Math.random().toString(36).substring(2, 8)}.tmp`);
  await fs.writeFile(tmpFile, JSON.stringify(p, null, 2), 'utf8');
  await fs.rename(tmpFile, targetFile);
}

function secFmt(s) {
  return new Date(s * 1000).toISOString().substring(11, 19);
}

const MASTER = await fs.readFile(path.join(__dirname, '..', 'prompts', 'master-world.md'), 'utf8').catch(() => '');

app.get('/health', (req, res) => res.json({ ok: true, service: 'future-city-engine', version: '0.2.0' }));

app.post('/api/projects/import', upload.fields([{ name: 'video', maxCount: 1 }, { name: 'masterImage', maxCount: 1 }]), async (req, res) => {
  const pid = id(), dir = path.join(ROOT, pid);
  await fs.mkdir(dir, { recursive: true });
  for (const d of ['source', 'frames/original', 'frames/future', 'segments', 'generated', 'upscale', 'assembly', 'assets']) {
    await fs.mkdir(path.join(dir, d), { recursive: true });
  }
  const video = req.files?.video?.[0];
  if (!video) return res.status(400).json({ error: 'video required' });
  const source = path.join(dir, 'source', 'original' + path.extname(video.originalname || '.mp4'));
  await fs.rename(video.path, source);
  let masterImage = null;
  const mi = req.files?.masterImage?.[0];
  if (mi) {
    masterImage = path.join(dir, 'frames', 'future', 'master' + path.extname(mi.originalname || '.png'));
    await fs.rename(mi.path, masterImage);
  }
  const settings = JSON.parse(req.body.settings || '{}');
  const probe = await sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=width,height,r_frame_rate', '-of', 'json', source]);
  const meta = JSON.parse(probe.stdout), stream = meta.streams?.[0] || {}, duration = Number(meta.format?.duration || 0);
  const segLen = Number(settings.segmentLength || 10);
  const clips = [];
  let i = 0;
  for (let t = 0; t < duration - 0.001; t += segLen) {
    const end = Math.min(duration, t + segLen), cid = String(i).padStart(5, '0');
    const seg = path.join(dir, 'segments', `${cid}.mp4`);
    await sh('ffmpeg', ['-y', '-ss', String(t), '-i', source, '-t', String(end - t), '-map', '0:v:0?', '-map', '0:a?', '-c', 'copy', seg]);
    const frame = path.join(dir, 'frames', 'original', `${cid}.jpg`);
    await sh('ffmpeg', ['-y', '-ss', String(Math.min(t + 0.15, end - 0.05)), '-i', source, '-frames:v', '1', '-q:v', '2', frame]);
    const finalFrame = path.join(dir, 'frames', 'future', `${cid}_final.jpg`);
    clips.push({ index: i, id: cid, start: t, end, duration: end - t, segment: seg, originalFrame: frame, finalFrame, status: 'QUEUED', attempts: 0 });
    i++;
  }
  const project = {
    id: pid,
    name: req.body.projectName || 'Future City Project',
    createdAt: new Date().toISOString(),
    source,
    masterImage,
    duration,
    videoMeta: { width: stream.width, height: stream.height, fps: stream.r_frame_rate },
    settings,
    clips,
    masterPrompt: MASTER,
    continuity: { previousFinalFrame: null },
    status: 'PAUSED',
    imageGeneration: {
      completed: !!masterImage,
      prompt: settings.imagePrompt || '',
      assets: []
    }
  };
  await writeProject(project);
  await fs.writeFile(path.join(dir, 'visual-bible.md'), [
    '# VISUAL BIBLE',
    `## Era\n${settings.era || '20 years in the future'}`,
    `## World\n${settings.world || ''}`,
    `## Camera\nPreserve: ${!!settings.preserveCamera}`,
    `## Geometry\nPreserve: ${!!settings.preserveGeometry}`,
    `## Continuity\nPrevious generated frame is the immediate continuity reference.`
  ].join('\n\n'));
  res.json({ id: pid, name: project.name, duration: secFmt(duration), clipCount: clips.length, masterImage });
});

app.get('/api/projects', async (req, res) => {
  try {
    const entries = await fs.readdir(ROOT, { withFileTypes: true });
    const projects = [];
    for (const e of entries) {
      if (e.isDirectory()) {
        try {
          const p = await readProject(e.name);
          projects.push({
            id: p.id,
            name: p.name,
            createdAt: p.createdAt,
            status: p.status,
            clipCount: p.clips?.length || 0,
            completedCount: p.clips?.filter(c => c.status === 'COMPLETE').length || 0
          });
        } catch (_) {}
      }
    }
    res.json(projects.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/file', async (req, res) => {
  try {
    const rawPath = req.query.path;
    if (!rawPath) return res.status(400).json({ error: 'path required' });

    const rootNormalized = path.resolve(ROOT);
    const targetNormalized = path.resolve(rawPath);

    const relative = path.relative(rootNormalized, targetNormalized);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      return res.status(403).json({ error: 'Acceso denegado fuera de la carpeta de proyectos' });
    }

    if (!fsSync.existsSync(targetNormalized)) {
      return res.status(404).json({ error: `Archivo no existe en disco: ${rawPath}` });
    }

    const data = await fs.readFile(targetNormalized);
    const lower = targetNormalized.toLowerCase();
    const mime = lower.endsWith('.png') ? 'image/png' : (lower.endsWith('.jpg') || lower.endsWith('.jpeg') ? 'image/jpeg' : 'video/mp4');
    res.setHeader('Content-Type', mime);
    res.send(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/projects/:id', async (req, res) => {
  try {
    res.json(await readProject(req.params.id));
  } catch (e) {
    res.status(404).json({ error: e.message });
  }
});

app.post('/api/projects/:id/start', async (req, res) => {
  const p = await readProject(req.params.id);
  p.status = 'RUNNING';
  p.startedAt = new Date().toISOString();
  await writeProject(p);
  res.json({ ok: true, status: p.status });
});

app.post('/api/projects/:id/pause', async (req, res) => {
  const p = await readProject(req.params.id);
  p.status = 'PAUSED';
  await writeProject(p);
  res.json({ ok: true, status: p.status });
});

app.post('/api/projects/:id/resume', async (req, res) => {
  const p = await readProject(req.params.id);
  p.status = 'RUNNING';
  await writeProject(p);
  res.json({ ok: true, status: p.status });
});

app.post('/api/projects/:id/status', async (req, res) => {
  const p = await readProject(req.params.id);
  p.status = req.body.status || 'PAUSED';
  await writeProject(p);
  res.json({ ok: true, status: p.status });
});

app.post('/api/projects/:id/clip/:clipId/status', async (req, res) => {
  const p = await readProject(req.params.id);
  const c = p.clips?.find(x => x.id === req.params.clipId);
  if (!c) return res.status(404).json({ error: 'clip not found' });

  if (req.body.status) c.status = req.body.status;
  if (typeof req.body.attempts === 'number') c.attempts = req.body.attempts;
  if (req.body.error) c.lastError = req.body.error;

  await writeProject(p);
  res.json({ ok: true, clip: c });
});

app.get('/api/projects/:id/clip/:clipId/prompt', async (req, res) => {
  const p = await readProject(req.params.id);
  const c = p.clips.find(x => x.id === req.params.clipId);
  if (!c) return res.status(404).json({ error: 'clip not found' });

  // Load templates
  const clipTemplate = await fs.readFile(path.join(__dirname, '..', 'prompts', 'clip-template.md'), 'utf8').catch(() => '');
  const masterWorld = await fs.readFile(path.join(__dirname, '..', 'prompts', 'master-world.md'), 'utf8').catch(() => '');

  const eraText = p.settings?.era || '20 years in the future';
  const worldText = p.settings?.world ? ` World environment rules: ${p.settings.world}.` : '';
  const sceneNotes = p.settings?.sceneNotes || '';

  // Build prompt from template
  let prompt = clipTemplate;
  prompt = prompt.replace(/{{clip_id}}/g, c.id);
  prompt = prompt.replace(/{{scene_id}}/g, `Segment ${c.index + 1}`);
  prompt = prompt.replace(/{{time_start}}/g, secFmt(c.start));
  prompt = prompt.replace(/{{time_end}}/g, secFmt(c.end));
  prompt = prompt.replace(/{{duration}}/g, String(Math.round(c.duration)));
  prompt = prompt.replace(/{{master_world}}/g, masterWorld || worldText);
  prompt = prompt.replace(/{{scene_notes}}/g, sceneNotes || 'No specific scene notes.');

  let uploadImagePath = p.continuity.previousFinalFrame;
  if (!uploadImagePath || uploadImagePath.startsWith('http://') || uploadImagePath.startsWith('https://')) {
    uploadImagePath = c.originalFrame || p.masterImage || null;
  }

  const out = path.join(ROOT, p.id, 'segments', `${c.id}.prompt.txt`);
  await fs.writeFile(out, prompt);

  res.json({ clip: c, prompt, uploadImagePath });
});

app.post('/api/projects/:id/clip/:clipId/complete', async (req, res) => {
  const p = await readProject(req.params.id);
  const c = p.clips.find(x => x.id === req.params.clipId);
  if (!c) return res.status(404).json({ error: 'clip not found' });

  let genPath = req.body.generatedPath || null;
  const base64Data = req.body.base64Data || null;
  const outDir = path.join(ROOT, p.id, 'generated');
  await fs.mkdir(outDir, { recursive: true });
  const localFile = path.join(outDir, `${c.id}.mp4`);

  let downloadSuccess = false;

  if (base64Data) {
    try {
      const buf = Buffer.from(base64Data, 'base64');
      await fs.writeFile(localFile, buf);
      genPath = localFile;
      downloadSuccess = true;
    } catch (b64Err) {
      console.warn('[Server] Error guardando base64 del vídeo:', b64Err.message);
    }
  } else if (genPath && (genPath.startsWith('http://') || genPath.startsWith('https://'))) {
    try {
      console.log(`[Server] Descargando vídeo generado desde ${genPath} a ${localFile}...`);
      const resp = await fetch(genPath);
      if (resp.ok) {
        const buf = Buffer.from(await resp.arrayBuffer());
        await fs.writeFile(localFile, buf);
        genPath = localFile;
        downloadSuccess = true;
      } else {
        console.warn(`[Server] Error HTTP ${resp.status} al descargar vídeo desde ${genPath}`);
      }
    } catch (dlErr) {
      console.warn('[Server] Error descargando vídeo generado:', dlErr.message);
    }
  } else if (genPath && fsSync.existsSync(genPath)) {
    try {
      if (path.resolve(genPath) !== path.resolve(localFile)) {
        await fs.copyFile(genPath, localFile);
      }
      genPath = localFile;
      downloadSuccess = true;
    } catch (cpErr) {
      console.warn('[Server] Error copiando vídeo local:', cpErr.message);
    }
  }

  // Verify file actually exists locally and has non-zero size
  if (!downloadSuccess || !fsSync.existsSync(localFile) || fsSync.statSync(localFile).size === 0) {
    c.status = 'ERROR';
    c.lastError = 'Fallo al descargar o guardar vídeo local válido en disco.';
    await writeProject(p);
    return res.status(400).json({ error: 'Fallo al guardar vídeo local válido en disco.', clip: c });
  }

  c.generated = localFile;
  if (req.body.finalFrame) {
    c.finalFrame = req.body.finalFrame;
    p.continuity.previousFinalFrame = req.body.finalFrame;
  }
  c.status = 'COMPLETE';
  c.completedAt = new Date().toISOString();

  const next = p.clips.find(x => x.status === 'QUEUED');
  if (!next) p.status = 'ASSEMBLY';
  await writeProject(p);
  res.json({ ok: true, next: next?.id || null, status: p.status, generated: localFile });
});

app.post('/api/projects/:id/assemble', async (req, res) => {
  const p = await readProject(req.params.id), dir = path.join(ROOT, p.id);
  const list = path.join(dir, 'assembly', 'concat.txt');
  const completed = p.clips.filter(c => c.status === 'COMPLETE' && c.generated && fsSync.existsSync(c.generated));
  if (!completed.length) return res.status(400).json({ error: 'no generated local video clips ready for assembly' });
  
  // Windows-safe concat formatting: replace \ with / and escape single quotes
  const concatLines = completed.map(c => {
    const normalizedPath = path.resolve(c.generated).replace(/\\/g, '/').replace(/'/g, "'\\''");
    return `file '${normalizedPath}'`;
  });

  await fs.writeFile(list, concatLines.join('\n'), 'utf8');
  const out = path.join(dir, 'final', 'future-city-4k.mp4');
  await fs.mkdir(path.dirname(out), { recursive: true });
  await sh('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out]);
  p.finalVideo = out;
  p.status = 'COMPLETE';
  await writeProject(p);
  res.json({ ok: true, finalVideo: out });
});

app.post('/api/music-brief', async (req, res) => {
  const p = req.body.project;
  if (!p) return res.status(400).json({ error: 'project payload required' });
  const events = p.clips?.filter(c => c.status === 'COMPLETE').slice(0, 30).map(c => `${secFmt(c.start)} — ${c.id}`).join('\n') || '';
  const brief = `# MUSIC BRIEF\n\nProject: ${p.name}\nDuration: ${secFmt(p.duration || 0)}\n\n## VISUAL ARC\n${events}\n\n## DIRECTION\nCreate an original cinematic score that evolves with the visual transformation from historic city to mature future city. Use recurring motifs, gradual harmonic/sonic development, restrained electronic textures blended with organic/acoustic timbres, and a clear emotional arc. Avoid generic cyberpunk music.`;
  res.json({ brief });
});

app.listen(8765, '127.0.0.1', () => console.log('Future City Engine local agent: http://127.0.0.1:8765'));


// ============================================================================
// IMAGE GENERATION API (FASE 0 - Crear activos visuales en Flow)
// ============================================================================

app.post('/api/projects/:id/generate-images', async (req, res) => {
  const p = await readProject(req.params.id);
  const imagePrompt = req.body.prompt || p.settings?.imagePrompt || '';
  
  if (!imagePrompt) {
    return res.status(400).json({ error: 'image prompt required' });
  }

  // Load image master template
  const imageTemplate = await fs.readFile(path.join(__dirname, '..', 'prompts', 'image-master.md'), 'utf8').catch(() => '');
  
  // Build final prompt from template
  let finalPrompt = imageTemplate;
  finalPrompt = finalPrompt.replace(/{{USER_DESCRIPTION}}/g, imagePrompt);

  // Save to project
  p.imageGeneration = {
    completed: false,
    prompt: imagePrompt,
    finalPrompt,
    assets: [],
    status: 'QUEUED'
  };
  await writeProject(p);

  res.json({ 
    ok: true, 
    projectId: p.id,
    prompt: finalPrompt,
    message: 'Image generation queued. Extension will process via Flow.'
  });
});

app.get('/api/projects/:id/images', async (req, res) => {
  const p = await readProject(req.params.id);
  res.json({
    imageGeneration: p.imageGeneration || { completed: false, assets: [] },
    masterImage: p.masterImage
  });
});

app.post('/api/projects/:id/images/complete', async (req, res) => {
  const p = await readProject(req.params.id);
  const assetPath = req.body.assetPath;
  const assetType = req.body.assetType || 'master';
  
  if (assetPath) {
    p.imageGeneration.assets.push({ path: assetPath, type: assetType });
    if (assetType === 'master') {
      p.masterImage = assetPath;
      p.imageGeneration.completed = true;
    }
    p.imageGeneration.status = 'COMPLETE';
    await writeProject(p);
  }
  
  res.json({ ok: true, assets: p.imageGeneration.assets });
});

/**
 * GEO-CINEMATIC ENGINE ENDPOINT
 * Crea un proyecto desde cero usando solo ciudad + estilo.
 * Automatiza: Geo-Scraper + Style Anchor + Flow Director.
 */
app.post('/api/geo-cinematic/create', async (req, res) => {
  try {
    const { city, style, notes, cameraMove = 'drone-flythrough' } = req.body;
    
    if (!city || !style) {
      return res.status(400).json({ error: 'City and style are required' });
    }

    const pid = id();
    const dir = path.join(ROOT, pid);
    await fs.mkdir(dir, { recursive: true });
    
    // Crear estructura de directorios
    for (const d of ['source', 'frames/original', 'frames/future', 'segments', 'generated', 'upscale', 'assembly', 'assets/geo-references', 'assets/style-anchor']) {
      await fs.mkdir(path.join(dir, d), { recursive: true });
    }

    console.log(`🌍 Creando proyecto Geo-Cinematic: ${city} (${style})`);

    // 1. Geo-Scraper: Capturar referencias reales
    const geoScraper = new GeoScraper(dir);
    const pois = geoScraper.getCityCoordinates(city);
    const geoRefs = await geoScraper.downloadReferences(pois, 6); // 6 imágenes por POI

    // 2. Style Anchor Generator: Crear imagen maestra de estilo
    const styleGen = new StyleAnchorGenerator(dir);
    const styleAnchor = await styleGen.createAnchorAsset(city, style, notes || '');

    // 3. Preparar paquetes de clips (7 refs cada uno: 6 geo + 1 anchor)
    const clips = [];
    const flowDirector = new FlowCinematicDirector();
    
    for (let i = 0; i < geoRefs.length; i += 6) {
      const segmentRefs = geoRefs.slice(i, i + 6);
      if (segmentRefs.length < 6) break; // Necesitamos exactamente 6

      const cid = String(clips.length).padStart(5, '0');
      const clipPackage = {
        clipId: clips.length,
        geometryRefs: segmentRefs,
        styleAnchorImagePath: styleAnchor.imagePath,
        locationName: segmentRefs[0].description
      };

      // Validar paquete
      flowDirector.validateClipPackage(clipPackage);

      // Generar prompt cinematográfico
      const payload = flowDirector.prepareFlowPayload(clipPackage, city, style);

      clips.push({
        index: clips.length,
        id: cid,
        segmentRefs: segmentRefs.map(r => r.localPath),
        styleAnchor: styleAnchor.imagePath,
        prompt: payload.prompt,
        status: 'QUEUED',
        attempts: 0,
        flowPayload: payload // Guardar para enviar a Flow
      });
    }

    // 4. Crear proyecto
    const project = {
      id: pid,
      name: `${city} - ${style}`,
      createdAt: new Date().toISOString(),
      type: 'GEO_CINEMATIC',
      city,
      style,
      notes: notes || '',
      cameraMove,
      duration: clips.length * 10, // 10s por clip
      settings: {
        era: style,
        world: `Transformed ${city} in ${style} style`,
        preserveCamera: true,
        preserveGeometry: true,
        segmentLength: 10,
        sceneDetect: false,
        quality: 'high'
      },
      clips,
      masterImage: styleAnchor.imagePath,
      masterPrompt: styleAnchor.promptText,
      geoReferences: geoRefs.map(r => r.localPath),
      continuity: { previousFinalFrame: null },
      status: 'PAUSED',
      imageGeneration: {
        completed: true,
        prompt: styleAnchor.promptText,
        assets: [styleAnchor.imagePath]
      }
    };

    await writeProject(project);

    // 5. Crear Visual Bible
    await fs.writeFile(path.join(dir, 'visual-bible.md'), [
      '# VISUAL BIBLE - GEO CINEMATIC ENGINE',
      `## City\n${city}`,
      `## Style\n${style}`,
      `## Notes\n${notes || 'None'}`,
      `## Camera Movement\n${cameraMove}`,
      `## Consistency Rules\n- Use Style Anchor as absolute truth for colors/lighting`,
      '- Use 6 geo-references for accurate architecture',
      '- NO jump cuts, NO flicker, NO pop-in',
      '- Single continuous shot per clip'
    ].join('\n\n'));

    console.log(`✅ Proyecto Geo-Cinematic creado: ${pid}`);
    res.json({ 
      id: pid, 
      name: project.name, 
      clipCount: clips.length, 
      duration: `${clips.length * 10}s`,
      masterImage: styleAnchor.imagePath,
      geoRefCount: geoRefs.length
    });

  } catch (e) {
    console.error('Error creando proyecto geo-cinematic:', e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * GEO-CINEMATIC: Generar todos los clips automáticamente
 */
app.post('/api/geo-cinematic/:id/generate-all', async (req, res) => {
  try {
    const { id: pid } = req.params;
    const p = await readProject(pid);

    if (p.type !== 'GEO_CINEMATIC') {
      return res.status(400).json({ error: 'Project is not GEO_CINEMATIC type' });
    }

    console.log(`🎬 Iniciando generación automática para ${p.name}...`);

    // Actualizar estado
    p.status = 'PROCESSING';
    await writeProject(p);

    // NOTA: Aquí se integraría con la extensión de Flow para enviar cada clip
    // Por ahora, simulamos el proceso
    
    res.json({ 
      ok: true, 
      message: 'Generación iniciada. La extensión de Flow procesará cada clip automáticamente.',
      clipCount: p.clips.length
    });

  } catch (e) {
    console.error('Error en generación geo-cinematic:', e);
    res.status(500).json({ error: e.message });
  }
});

app.listen(8765, '127.0.0.1', () => console.log('Future City Engine local agent: http://127.0.0.1:8765'));
