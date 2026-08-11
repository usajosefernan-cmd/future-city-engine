import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';

const projectDir = 'C:\\Users\\yo\\FutureCityEngine\\projects\\e46c9df4-7146-497d-8e10-a0127593d702';
const projectPath = path.join(projectDir, 'project.json');

async function cleanProjectFull() {
  console.log('--- 🧹 LIMPIEZA COMPLETA DE FALSOS POSITIVOS DE PROYECTO ---');
  const p = JSON.parse(await fs.readFile(projectPath, 'utf8'));
  
  p.status = 'READY';
  p.continuity = { previousFinalFrame: null };
  delete p.startedAt;
  delete p.completedAt;
  delete p.finalVideo;

  p.clips.forEach(c => {
    c.status = 'QUEUED';
    delete c.generated;
    delete c.finalFrame;
    delete c.completedAt;
    c.attempts = 0;
  });

  await fs.writeFile(projectPath, JSON.stringify(p, null, 2));

  // Eliminar concat.txt antiguo si existe
  const concatFile = path.join(projectDir, 'assembly', 'concat.txt');
  if (fsSync.existsSync(concatFile)) {
    await fs.unlink(concatFile);
  }

  console.log(`✅ Proyecto ${p.id} completamente saneado: 45 clips marcados en QUEUED, estado READY.`);
}

cleanProjectFull().catch(console.error);
