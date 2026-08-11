/**
 * GEO-CINEMATIC ENGINE v3.0 - Núcleo Principal
 * Sistema automático de generación de tours virtuales cinematográficos
 * 
 * Flujo: Ciudad + Estilo → IA investiga → Captura Street View → Genera estilo maestro → Flow genera clips
 */

const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');

class GeoCinematicCore {
  constructor(projectDir) {
    this.projectDir = projectDir;
    this.assetsDir = path.join(projectDir, 'assets');
    this.referencesDir = path.join(this.assetsDir, 'references');
    this.styleAnchorPath = path.join(this.assetsDir, 'style-anchor.png');
  }

  /**
   * Paso 1: Analizar ciudad y estilo con IA para crear mundo coherente
   * @param {string} city - Nombre de la ciudad (ej: "Madrid")
   * @param {string} style - Estilo visual (ej: "cyberpunk", "nolan", "steampunk", "abstract art")
   * @param {string} additionalNotes - Notas adicionales del usuario
   */
  async analyzeCityAndStyle(city, style, additionalNotes = '') {
    console.log(`🔍 Analizando ${city} con estilo ${style}...`);
    
    const prompt = `
Eres un director cinematográfico experto en world-building. Tu tarea es crear un mundo visual coherente para un tour virtual por ${city}.

ESTILO SOLICITADO: ${style}
NOTAS ADICIONALES: ${additionalNotes}

INSTRUCCIONES:
1. Investiga mentalmente los lugares más icónicos de ${city} (mínimo 5-7 ubicaciones)
2. Define cómo se vería cada lugar con el estilo "${style}" manteniendo la esencia arquitectónica real
3. Crea una descripción hiperdetallada del estilo visual que incluya:
   - Paleta de colores específica (hex codes si es posible)
   - Tipo de iluminación (hora del día, temperatura de color, dirección)
   - Atmósfera (niebla, lluvia, polvo, partículas)
   - Texturas predominantes (metal, cristal, piedra, neón)
   - Estado del clima y momento del día consistente
   - Estética de vehículos/personas si aparecen
   - Mood emocional (melancólico, épico, misterioso, etc.)

4. Especifica parámetros cinematográficos:
   - Tipo de cámara (ARRI Alexa 65, RED Komodo, etc.)
   - Lentes recomendadas (35mm, 50mm, 85mm prime)
   - Profundidad de campo (shallow, deep focus)
   - Motion blur (cinemático, mínimo, none)
   - Film grain o digital clean

5. Define reglas estrictas de consistencia:
   - Qué elementos NO deben aparecer (ej: "nada de plástico brillante", "sin CGI barato")
   - Qué texturas/iluminación debe mantenerse en TODOS los clips
   - Cómo debe ser la transición entre diferentes zonas de la ciudad

FORMATO DE SALIDA (JSON estricto):
{
  "worldName": "Nombre creativo del mundo",
  "city": "${city}",
  "style": "${style}",
  "iconicLocations": [
    {
      "name": "Nombre del lugar",
      "description": "Descripción breve",
      "coordinates": "lat,lng aproximados",
      "priority": "high|medium|low"
    }
  ],
  "visualStyle": {
    "colorPalette": ["#hex1", "#hex2", "#hex3"],
    "lighting": "descripción detallada",
    "atmosphere": "descripción",
    "textures": ["textura1", "textura2"],
    "timeOfDay": "amanecer/atardecer/noche/día nublado",
    "weather": "condiciones climáticas",
    "mood": "emoción principal"
  },
  "cinematography": {
    "camera": "modelo de cámara",
    "lenses": ["35mm", "50mm"],
    "depthOfField": "shallow|deep|variable",
    "motionBlur": "cinematic|minimal|none",
    "filmGrain": "light|medium|heavy|none"
  },
  "consistencyRules": [
    "regla 1",
    "regla 2",
    "regla 3"
  ],
  "negativePrompts": [
    "elemento prohibido 1",
    "elemento prohibido 2"
  ],
  "masterPrompt": "PROMPT MAESTRO HIPERDETALLADO para generar la imagen de estilo ancla. Debe incluir TODAS las especificaciones anteriores en un párrafo narrativo cinematográfico."
}
`;

    // Simular llamada a IA (en producción usar OpenAI/Claude API)
    // Aquí usamos un endpoint local que el usuario puede configurar
    const aiResponse = await this.callAIService(prompt);
    
    const analysis = JSON.parse(aiResponse);
    
    // Guardar análisis
    const analysisPath = path.join(this.projectDir, 'world-analysis.json');
    await fs.writeFile(analysisPath, JSON.stringify(analysis, null, 2));
    
    console.log(`✅ Mundo creado: ${analysis.worldName}`);
    console.log(`📍 Ubicaciones icónicas: ${analysis.iconicLocations.length}`);
    
    return analysis;
  }

  /**
   * Paso 2: Capturar imágenes de Street View y vistas aéreas
   * @param {Array} locations - Lista de ubicaciones del análisis
   * @param {number} imagesPerLocation - Imágenes por ubicación (default: 7)
   */
  async captureStreetViewImages(locations, imagesPerLocation = 7) {
    console.log(`📸 Capturando imágenes de Street View para ${locations.length} ubicaciones...`);
    
    await fs.mkdir(this.referencesDir, { recursive: true });
    
    const allCaptures = [];
    
    for (const location of locations) {
      console.log(`  📍 ${location.name}...`);
      
      const locationDir = path.join(this.referencesDir, location.name.replace(/[^a-z0-9]/gi, '_'));
      await fs.mkdir(locationDir, { recursive: true });
      
      // Generar coordenadas variadas alrededor del punto central
      const [baseLat, baseLng] = location.coordinates.split(',').map(Number);
      const captures = [];
      
      for (let i = 0; i < imagesPerLocation; i++) {
        // Variar ángulo y distancia para diversidad visual
        const angle = (i / imagesPerLocation) * 2 * Math.PI;
        const distance = 0.001 + Math.random() * 0.002; // ~100-300 metros
        
        const lat = baseLat + Math.cos(angle) * distance;
        const lng = baseLng + Math.sin(angle) * distance;
        
        const imageUrl = `https://maps.googleapis.com/maps/api/streetview?size=1920x1080&location=${lat},${lng}&fov=90&heading=${Math.floor(angle * 180 / Math.PI)}&pitch=0&key=YOUR_GOOGLE_API_KEY`;
        
        const filename = `${location.name.replace(/[^a-z0-9]/gi, '_')}_${i + 1}.jpg`;
        const filepath = path.join(locationDir, filename);
        
        // Descargar imagen (en producción con API key real)
        // await this.downloadImage(imageUrl, filepath);
        
        captures.push({
          filename,
          filepath,
          url: imageUrl,
          location: location.name,
          coordinates: `${lat.toFixed(6)},${lng.toFixed(6)}`,
          type: 'streetview'
        });
      }
      
      // Añadir 1-2 vistas aéreas (simuladas con Google Earth API)
      const aerialCount = Math.min(2, imagesPerLocation);
      for (let i = 0; i < aerialCount; i++) {
        const aerialLat = baseLat + (Math.random() - 0.5) * 0.005;
        const aerialLng = baseLng + (Math.random() - 0.5) * 0.005;
        
        const aerialUrl = `https://maps.googleapis.com/maps/api/staticmap?center=${aerialLat},${aerialLng}&zoom=17&size=1920x1080&maptype=satellite&key=YOUR_GOOGLE_API_KEY`;
        
        const filename = `${location.name.replace(/[^a-z0-9]/gi, '_')}_aerial_${i + 1}.jpg`;
        const filepath = path.join(locationDir, filename);
        
        captures.push({
          filename,
          filepath,
          url: aerialUrl,
          location: location.name,
          coordinates: `${aerialLat.toFixed(6)},${aerialLng.toFixed(6)}`,
          type: 'aerial'
        });
      }
      
      allCaptures.push(...captures);
      console.log(`    ✅ ${captures.length} imágenes capturadas`);
    }
    
    // Guardar índice de capturas
    const indexPath = path.join(this.referencesDir, 'captures-index.json');
    await fs.writeFile(indexPath, JSON.stringify(allCaptures, null, 2));
    
    console.log(`✅ Total: ${allCaptures.length} imágenes capturadas`);
    return allCaptures;
  }

  /**
   * Paso 3: Generar imagen Style Anchor (patrón maestro)
   * @param {Object} analysis - Análisis de la ciudad/estilo
   * @param {Array} captures - Imágenes capturadas
   */
  async generateStyleAnchor(analysis, captures) {
    console.log('🎨 Generando imagen Style Anchor (patrón maestro)...');
    
    // Crear prompt para la imagen maestra combinando análisis + referencias
    const masterPrompt = analysis.masterPrompt;
    
    // En producción: enviar a Flow para generar la imagen maestra
    // Esta imagen contendrá múltiples paneles mostrando:
    // - Paleta de colores
    // - Ejemplos de iluminación
    // - Texturas clave
    // - Mood general
    
    // Simulación: crear archivo placeholder
    const styleAnchorData = {
      prompt: masterPrompt,
      visualStyle: analysis.visualStyle,
      cinematography: analysis.cinematography,
      consistencyRules: analysis.consistencyRules,
      negativePrompts: analysis.negativePrompts,
      referenceImages: captures.slice(0, 7).map(c => c.filepath),
      generatedAt: new Date().toISOString()
    };
    
    const styleAnchorJson = path.join(this.assetsDir, 'style-anchor-data.json');
    await fs.writeFile(styleAnchorJson, JSON.stringify(styleAnchorData, null, 2));
    
    console.log('✅ Style Anchor generado (datos guardados)');
    console.log('📝 Prompt maestro:', masterPrompt.substring(0, 200) + '...');
    
    return styleAnchorData;
  }

  /**
   * Paso 4: Planificar ruta del tour
   * @param {Array} locations - Ubicaciones icónicas
   * @param {number} clipDuration - Duración por clip (segundos)
   */
  async planRoute(locations, clipDuration = 10) {
    console.log('🗺️ Planificando ruta del tour...');
    
    // Ordenar ubicaciones por prioridad y proximidad geográfica
    const prioritized = locations
      .filter(l => l.priority === 'high')
      .concat(locations.filter(l => l.priority !== 'high'));
    
    const route = prioritized.map((location, index) => ({
      order: index + 1,
      location: location.name,
      description: location.description,
      clipId: `clip_${index + 1}`,
      duration: clipDuration,
      references: [], // Se llenará con 7 imágenes de esta ubicación
      transition: index === 0 ? 'fade-in' : 'smooth-cut'
    }));
    
    const routePlan = {
      totalClips: route.length,
      estimatedDuration: route.length * clipDuration,
      route: route
    };
    
    const routePath = path.join(this.projectDir, 'route-plan.json');
    await fs.writeFile(routePath, JSON.stringify(routePlan, null, 2));
    
    console.log(`✅ Ruta planificada: ${route.length} clips, ~${routePlan.estimatedDuration}s total`);
    return routePlan;
  }

  /**
   * Paso 5: Preparar paquetes para Flow (por clip)
   * @param {Object} routePlan - Plan de ruta
   * @param {Array} captures - Todas las capturas
   * @param {Object} styleAnchor - Datos del style anchor
   */
  async prepareFlowPackages(routePlan, captures, styleAnchor) {
    console.log('📦 Preparando paquetes para Flow...');
    
    const packages = [];
    
    for (const clip of routePlan.route) {
      // Seleccionar 7 imágenes de esta ubicación
      const clipReferences = captures
        .filter(c => c.location === clip.location)
        .slice(0, 7);
      
      if (clipReferences.length === 0) {
        console.warn(`⚠️ No hay referencias para ${clip.location}, usando genéricas`);
        continue;
      }
      
      // Generar prompt específico para este clip
      const clipPrompt = this.generateClipPrompt(clip, styleAnchor, clipReferences);
      
      const package = {
        clipId: clip.clipId,
        location: clip.location,
        prompt: clipPrompt,
        references: [
          styleAnchor, // Style anchor como referencia principal
          ...clipReferences.map(r => r.filepath)
        ].slice(0, 8), // Máximo 8 referencias (1 style + 7 location)
        duration: clip.duration,
        aspectRatio: '16:9',
        model: 'Omni Flash'
      };
      
      packages.push(package);
      
      // Guardar paquete individual
      const packagePath = path.join(this.projectDir, `package-${clip.clipId}.json`);
      await fs.writeFile(packagePath, JSON.stringify(package, null, 2));
    }
    
    console.log(`✅ ${packages.length} paquetes preparados para Flow`);
    return packages;
  }

  /**
   * Generar prompt específico para un clip
   */
  generateClipPrompt(clip, styleAnchor, references) {
    const basePrompt = `
${styleAnchor.visualStyle.lighting} ${styleAnchor.visualStyle.atmosphere}

Ubicación: ${clip.location}
${clip.description}

Movimiento de cámara: Seamless continuous slow drone flythrough shot navigating through this area. Smoothly gliding forward with stable camera movement.

TÉCNICO:
- Cámara: ${styleAnchor.cinematography.camera}
- Lente: ${styleAnchor.cinematography.lenses[0]} prime
- Depth of field: ${styleAnchor.cinematography.depthOfField}
- Motion blur: ${styleAnchor.cinematography.motionBlur}
- Film grain: ${styleAnchor.cinematography.filmGrain}

REGLAS DE ORO:
${styleAnchor.consistencyRules.map(r => `- ${r}`).join('\n')}

PROHIBIDO:
${styleAnchor.negativePrompts.map(p => `- ${p}`).join('\n')}

Palabras clave: seamless, continuous shot, single tracking shot, smoothly gliding, absolutely no jump cuts, no sudden flickers, no pop-in, photorealistic, cinematic lighting, consistent architecture

Formato: 16:9 horizontal, 10 segundos, alta fidelidad
`.trim();

    return basePrompt;
  }

  /**
   * Llamar a servicio de IA (placeholder para implementación real)
   */
  async callAIService(prompt) {
    // En producción: llamar a OpenAI/Claude API
    // Por ahora, retornamos un JSON de ejemplo válido
    
    return JSON.stringify({
      worldName: "Neo-Madrid Cyberpunk",
      city: "Madrid",
      style: "cyberpunk",
      iconicLocations: [
        { name: "Puerta del Sol", description: "Plaza central con neones y hologramas", coordinates: "40.4168,-3.7038", priority: "high" },
        { name: "Gran Vía", description: "Avenida principal con rascacielos futuristas", coordinates: "40.4200,-3.7050", priority: "high" },
        { name: "Plaza de Cibeles", description: "Fuente clásica con tecnología integrada", coordinates: "40.4189,-3.6936", priority: "high" },
        { name: "Retiro Park", description: "Parque natural con vegetación bioluminiscente", coordinates: "40.4153,-3.6844", priority: "medium" },
        { name: "Reina Sofía", description: "Museo con arquitectura deformada estilo Gaudí-tech", coordinates: "40.4080,-3.6926", priority: "medium" }
      ],
      visualStyle: {
        colorPalette: ["#FF00FF", "#00FFFF", "#1A1A2E", "#16213E"],
        lighting: "Noche con lluvia ligera, neones multicolores reflejándose en calles mojadas, iluminación volumétrica desde anuncios holográficos",
        atmosphere: "Niebla baja con partículas de luz flotando, humedad visible en el aire",
        textures: ["metal cepillado", "cristal inteligente", "hologramas semi-transparentes", "asfalto mojado"],
        timeOfDay: "noche",
        weather: "lluvia ligera constante",
        mood: "melancólico pero vibrante"
      },
      cinematography: {
        camera: "ARRI Alexa 65",
        lenses: ["35mm", "50mm"],
        depthOfField: "shallow",
        motionBlur: "cinematic",
        filmGrain: "light"
      },
      consistencyRules: [
        "Mantener paleta de colores neón en TODOS los clips",
        "La lluvia debe ser constante y visible en todas las tomas",
        "Los hologramas deben tener el mismo estilo de interfaz",
        "Arquitectura base madrileña preservada pero con añadidos cyberpunk"
      ],
      negativePrompts: [
        "looks de plástico",
        "CGI barato",
        "render 3D liso",
        "luces inconsistentes",
        "saltos temporales",
        "vehículos modernos no modificados"
      ],
      masterPrompt: "Hyperrealistic cyberpunk Madrid at night, light rain falling on wet streets reflecting neon pink and cyan lights from holographic billboards. ARRI Alexa 65 with 35mm prime lens, shallow depth of field, cinematic motion blur, light film grain. Iconic landmarks like Puerta del Sol and Gran Vía reimagined with futuristic technology while preserving historical architecture. Volumetric lighting through mist, bioluminescent vegetation in parks, smart glass buildings. Mood: melancholic yet vibrant. Colors: #FF00FF, #00FFFF, #1A1A2E. Absolutely no plastic look, no cheap CGI, no inconsistent lighting."
    });
  }

  /**
   * Download image helper
   */
  async downloadImage(url, filepath) {
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    await fs.writeFile(filepath, response.data);
  }

  /**
   * Ejecutar flujo completo automáticamente
   */
  async runFullPipeline(city, style, additionalNotes = '') {
    console.log('🚀 INICIANDO GEO-CINEMATIC ENGINE v3.0');
    console.log(`📍 Ciudad: ${city}`);
    console.log(`🎨 Estilo: ${style}`);
    
    try {
      // Paso 1: Analizar ciudad y estilo
      const analysis = await this.analyzeCityAndStyle(city, style, additionalNotes);
      
      // Paso 2: Capturar imágenes
      const captures = await this.captureStreetViewImages(analysis.iconicLocations, 7);
      
      // Paso 3: Generar style anchor
      const styleAnchor = await this.generateStyleAnchor(analysis, captures);
      
      // Paso 4: Planificar ruta
      const routePlan = await this.planRoute(analysis.iconicLocations, 10);
      
      // Paso 5: Preparar paquetes para Flow
      const packages = await this.prepareFlowPackages(routePlan, captures, styleAnchor);
      
      console.log('✅ PIPELINE COMPLETADO');
      console.log(`📁 Proyecto guardado en: ${this.projectDir}`);
      console.log(`🎬 Listo para enviar a Flow: ${packages.length} clips`);
      
      return {
        success: true,
        analysis,
        captures,
        styleAnchor,
        routePlan,
        packages
      };
    } catch (error) {
      console.error('❌ ERROR EN EL PIPELINE:', error.message);
      throw error;
    }
  }
}

module.exports = GeoCinematicCore;

// Ejemplo de uso:
// const core = new GeoCinematicCore('/path/to/project');
// core.runFullPipeline('Madrid', 'cyberpunk', 'Quiero que sea muy oscuro y lluvioso');
