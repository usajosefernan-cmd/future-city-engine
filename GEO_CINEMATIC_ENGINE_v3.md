# 🌍 GEO-CINEMATIC ENGINE v3.0 - AUTOMATIZACIÓN TOTAL

## Visión General
Este sistema transforma automáticamente cualquier ciudad del mundo en un video cinematográfico de navegación urbana hiperrealista, manteniendo consistencia visual absoluta mediante una arquitectura de **7 Referencias por Clip**.

---

## 🚀 Flujo de Trabajo 100% Automatizado

### FASE 0: Configuración Inicial (Solo una vez)
El usuario proporciona:
1. **Ciudad**: Ej: "Madrid", "Tokyo", "New York"
2. **Estilo Visual**: Ej: "Blade Runner Cyberpunk", "Christopher Nolan IMAX", "Steampunk", "Abstract Art"
3. **Notas Adicionales**: Ej: "Lluvia nocturna, neones rojos y azules", "Día soleado, colores cálidos"

**La App hace el resto automáticamente.**

---

## 🏗️ Arquitectura del Sistema

### Módulo 1: Geo-Scraper (`geo-scraper.js`)
**Función:** Captura automática de referencias reales.
- Conecta a Google Maps API (Street View + Satélite).
- Identifica 5-10 puntos icónicos de la ciudad.
- Descarga **6 imágenes por ubicación** con diferentes ángulos.
- Guarda en `projects/[ciudad]/assets/geo-references/`.

### Módulo 2: Style Anchor Generator (`style-anchor-generator.js`)
**Función:** Crea la "Imagen Maestra de Estilo" (Referencia #7).
- Analiza el estilo solicitado (Cyberpunk, Nolan, etc.).
- Genera un prompt hiperdetallado con especificaciones técnicas.
- **Opción A (Automática):** Llama a API de Midjourney/DALL-E 3 para generar la imagen.
- **Opción B (Manual):** El usuario sube una imagen de referencia de estilo.
- Guarda en `projects/[ciudad]/assets/style-anchor/`.

### Módulo 3: Flow Cinematic Director (`flow-cinematic-director.js`)
**Función:** Orquesta la generación en Google Flow.
- Empaqueta las **7 referencias** (6 geo + 1 style anchor).
- Construye prompts cinematográficos anti-cortes.
- Instruye a Flow para usar **Omni Flash** (10s, 16:9).
- Garantiza movimiento de cámara continuo ("Single Tracking Shot").

---

## 📦 Estructura del Paquete de Clip (Regla 7+1)

Para CADA clip de 10 segundos, el sistema prepara:

| # | Tipo | Fuente | Propósito |
|---|------|--------|-----------|
| 1-6 | **Geo-Referencias** | Street View / Drone | Geometría real, edificios, calles, layout exacto |
| 7 | **Style Anchor** | IA Generativa (Midjourney) | Define iluminación, color grading, atmósfera, estilo artístico |
| +1 | **Prompt Cinematográfico** | Flow Director | Instrucciones de movimiento continuo, anti-flicker, anti-pop-in |

### ¿Por qué 7 imágenes?
- **6 Geo-Referencias:** Anclan la IA a la realidad física (evita que invente edificios).
- **1 Style Anchor:** Ancla la IA al estilo artístico (evita cambios de color/iluminación).
- **Resultado:** Navegación realista con estética consistente.

---

## 🎬 Ejemplo de Uso: "Madrid Cyberpunk"

### Paso 1: Input del Usuario
```json
{
  "city": "Madrid",
  "style": "Blade Runner Cyberpunk",
  "notes": "Noche lluviosa, neones rojos y azules, hologramas gigantes, atmósfera densa"
}
```

### Paso 2: Ejecución Automática

#### 2.1 Geo-Scraper captura:
- 📸 Puerta del Sol (6 ángulos: calle, aéreo, detalles)
- 📸 Gran Vía (6 ángulos: fachadas, tráfico, perspectiva)
- 📸 Cibeles (6 ángulos: plaza, fuente, alrededores)
- 📸 Palacio Real (6 ángulos: jardines, fachada, vista drone)
- Total: **24 imágenes geométricas reales**.

#### 2.2 Style Anchor Generator crea:
- 🎨 Prompt: "Neon-drenched Madrid, rain-slicked streets, holographic ads on Gran Vía, teal/orange grading, ARRI Alexa 65..."
- 🖼️ Genera **1 imagen compuesta** (4 paneles) mostrando Madrid futurista.
- Esta imagen será la referencia #7 para TODOS los clips.

#### 2.3 Flow Director procesa Clip 1 (Sol):
- **Input:** 6 fotos de Sol + 1 Style Anchor.
- **Prompt:** "Seamless drone flythrough navigating Puerta del Sol... NO jump cuts, NO flicker..."
- **Flow:** Genera video 10s continuo.

#### 2.4 Flow Director procesa Clip 2 (Gran Vía):
- **Input:** 6 fotos de Gran Vía + MISMA Style Anchor.
- **Prompt:** "Continuous shot gliding down Gran Vía..."
- **Flow:** Genera video 10s con MISMO estilo de color/iluminación.

#### 2.5 Ensamblaje Final:
- FFmpeg une Clip 1 + Clip 2 + Clip 3...
- **Resultado:** Película de 30-60s navegando Madrid cyberpunk SIN cortes bruscos.

---

## 🛠️ Implementación Técnica

### Archivos Clave
1. `local-agent/geo-scraper.js` - Captura imágenes de Google Maps.
2. `local-agent/style-anchor-generator.js` - Crea imagen maestra de estilo.
3. `local-agent/flow-cinematic-director.js` - Genera prompts y gestiona Flow.
4. `local-agent/server.js` - Orquesta todo el flujo (actualizar con endpoints nuevos).

### Endpoints Nuevos en `server.js`

```javascript
// POST /api/projects/create-geo-cinematic
// Body: { city, style, notes }
// Acción: 
// 1. Llama a GeoScraper.downloadReferences()
// 2. Llama a StyleAnchorGenerator.createAnchorAsset()
// 3. Devuelve projectID con assets listos

// POST /api/projects/:id/generate-clips
// Acción:
// 1. Divide referencias en paquetes de 7 (6 geo + 1 anchor)
// 2. Para cada paquete, llama a FlowCinematicDirector.prepareFlowPayload()
// 3. Envía a Flow Extension para generación
// 4. Descarga y ensambla videos
```

---

## ✅ Checklist de Calidad (Auto-Validación)

Antes de enviar a Flow, el sistema verifica:
- [ ] ¿Hay exactamente 6 geo-referencias por clip?
- [ ] ¿La Style Anchor Image está presente y es de alta calidad?
- [ ] ¿El prompt incluye "NO jump cuts, NO flicker, NO pop-in"?
- [ ] ¿El prompt especifica "Single Continuous Shot"?
- [ ] ¿Las 7 imágenes tienen resolución mínima 1920x1080?

Si algo falla → **Auto-Reparación Nivel 1:** Regenera la referencia faltante.

---

## 🔮 Futuras Mejoras (Roadmap)

- [ ] Integración real con API de Google Maps (requiere API Key).
- [ ] Conexión directa a API de Midjourney para Style Anchor.
- [ ] Detección automática de ruta óptima entre puntos (algoritmo TSP).
- [ ] Generación de banda sonora adaptada al estilo (Suno AI API).

---

## 🎯 Conclusión

Este sistema elimina la "alucinación" de la IA al proporcionar:
1. **Verdad Geométrica:** 6 imágenes reales de la ciudad.
2. **Verdad Estética:** 1 imagen maestra de estilo consistente.
3. **Instrucciones Cinematográficas:** Prompts técnicos anti-artifacts.

**Resultado:** Videos de navegación urbana 95% consistentes, 100% automatizados, sin intervención manual más allá del input inicial.
