import fs from 'fs';
import path from 'path';

async function import25sProject() {
  console.log('--- 🚀 IMPORTANDO PROYECTO DE PRUEBA DE 25 SEGUNDOS ---');
  const file = 'C:\\Users\\yo\\FutureCityEngine\\scratch_25s.mp4';
  
  const form = new FormData();
  const blob = new Blob([fs.readFileSync(file)], { type: 'video/mp4' });
  form.append('video', blob, 'test_25s.mp4');
  form.append('projectName', 'Prueba Controlada 25s (3 clips)');
  form.append('settings', JSON.stringify({ segmentLength: 10, era: '20 years in the future' }));

  const res = await fetch('http://127.0.0.1:8765/api/projects/import', {
    method: 'POST',
    body: form
  });

  const data = await res.json();
  console.log('✔ Proyecto de 25s creado con éxito:');
  console.log(JSON.stringify(data, null, 2));
}

import25sProject().catch(console.error);
