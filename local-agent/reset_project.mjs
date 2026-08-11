import fs from 'fs/promises';
import path from 'path';

const projectPath = 'C:\\Users\\yo\\FutureCityEngine\\projects\\e46c9df4-7146-497d-8e10-a0127593d702\\project.json';

async function resetFalsePositives() {
  const p = JSON.parse(await fs.readFile(projectPath, 'utf8'));
  p.status = 'READY';
  p.continuity = { previousFinalFrame: null };
  p.clips.forEach(c => {
    if (c.generated && c.generated.startsWith('http')) {
      c.status = 'QUEUED';
      delete c.generated;
      delete c.completedAt;
    }
  });
  await fs.writeFile(projectPath, JSON.stringify(p, null, 2));
  console.log(`✔ Proyecto resetear a READY. Clips reseteados a QUEUED.`);
}

resetFalsePositives();
