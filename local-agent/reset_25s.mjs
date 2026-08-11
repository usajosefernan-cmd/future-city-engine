import fs from 'fs/promises';
import path from 'path';

const projectPath = 'C:\\Users\\yo\\FutureCityEngine\\projects\\e97227bb-b1a8-4fcb-b73e-87b6d771eab6\\project.json';

async function reset25sProject() {
  const p = JSON.parse(await fs.readFile(projectPath, 'utf8'));
  p.status = 'PAUSED';
  p.continuity = { previousFinalFrame: null };
  p.clips.forEach(c => {
    c.status = 'QUEUED';
    c.attempts = 0;
    delete c.generated;
    delete c.completedAt;
  });
  await fs.writeFile(projectPath, JSON.stringify(p, null, 2));
  console.log('✔ Proyecto de 25s reseteado con estado PAUSED (parado) por defecto.');
}

reset25sProject().catch(console.error);
