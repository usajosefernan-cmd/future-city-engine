/**
 * FLOW CINEMATIC DIRECTOR v3.0
 * Orquesta la interacción con Google Flow usando el paquete de 7 referencias:
 * - 6 Imágenes Geo-Localizadas (Street View/Aéreo)
 * - 1 Style Anchor Image (Estética Global)
 * 
 * Genera prompts cinematográficos para navegación continua sin cortes.
 */

class FlowCinematicDirector {
  constructor() {
    this.modelName = 'Omni Flash'; // O el modelo más avanzado disponible
  }

  /**
   * Construye el prompt maestro para un clip de navegación continua.
   * @param {string} location - Nombre de la ubicación (ej: "Puerta del Sol")
   * @param {Array} geometryRefs - Array de 6 referencias visuales reales
   * @param {string} styleAnchorDesc - Descripción de la imagen de estilo maestro
   * @param {object} cameraMove - Tipo de movimiento de cámara deseado
   */
  buildContinuousShotPrompt(location, geometryRefs, styleAnchorDesc, cameraMove = 'drone-flythrough') {
    
    const movementDescriptions = {
      'drone-flythrough': "seamless slow drone flythrough navigating through",
      'street-walk': "continuous steadicam walking shot moving through",
      'car-chase': "smooth tracking shot from a vehicle driving through",
      'orbit': "cinematic orbital shot circling around"
    };

    const movement = movementDescriptions[cameraMove] || movementDescriptions['drone-flythrough'];

    // Extraer palabras clave de las referencias geométricas
    const landmarks = geometryRefs.map(ref => ref.description).join(', ');

    const prompt = `
CINEMATIC SHOT INSTRUCTION:
Create a ${movement} the streets of ${location}. 

VISUAL REFERENCES ANALYSIS:
The attached 6 reference images show real-world geometry and layout: ${landmarks}.
The 7th reference image (Style Anchor) defines the EXACT artistic style, lighting, and color grading to apply.

CRITICAL CONSISTENCY RULES:
1. Use the Style Anchor image as the absolute truth for colors, lighting atmosphere, and artistic style.
2. Use the 6 geo-reference images for accurate building shapes, street layout, and architectural details.
3. Maintain a SINGLE CONTINUOUS SHOT. Absolutely NO jump cuts, NO sudden scene changes.
4. Camera movement must be SMOOTH and FLUID (slow motion feel).
5. NO pop-in, NO flickering lights, NO disappearing objects.
6. Architecture must remain consistent from start to end of the 10s clip.

TECHNICAL SPECS:
- Duration: 10 seconds
- Aspect Ratio: 16:9
- Frame Rate: 24fps cinematic
- Motion Blur: Natural cinematic motion blur
- Lighting: Match Style Anchor exactly (Golden Hour / Neon Night / Overcast)

NEGATIVE PROMPT (STRICTLY AVOID):
Plastic textures, cheap CGI look, inconsistent architecture, flickering elements, pop-in objects, sudden light changes, jump cuts, shaky camera, low resolution, blurry details.

OUTPUT GOAL:
A photorealistic, continuous 10-second video clip that looks like a high-budget movie scene filmed on location in ${location}, transformed into the style defined by the anchor image.
`.trim();

    return prompt;
  }

  /**
   * Prepara el payload completo para enviar a Flow.
   * @param {object} clipPackage - Paquete del clip con refs geométricas y style anchor
   * @param {string} city - Ciudad
   * @param {string} style - Estilo artístico
   */
  prepareFlowPayload(clipPackage, city, style) {
    const prompt = this.buildContinuousShotPrompt(
      clipPackage.locationName,
      clipPackage.geometryRefs,
      style // Se asume que style incluye descripción o ruta a imagen
    );

    // Lista de archivos a subir (6 geo + 1 style anchor)
    const attachments = [
      ...clipPackage.geometryRefs.map(ref => ref.localPath),
      clipPackage.styleAnchorImagePath // Ruta a la imagen maestra de estilo
    ];

    return {
      model: this.modelName,
      duration: '10s',
      aspectRatio: '16:9',
      prompt: prompt,
      attachments: attachments,
      silentVideo: true, // Asumimos que el usuario lo activa, pero lo forzamos por seguridad
      negativePrompt: "plastic, cgi, flicker, pop-in, jump cut, inconsistent, blurry"
    };
  }

  /**
   * Valida que el paquete de clip tenga las 7 referencias necesarias.
   */
  validateClipPackage(clipPackage) {
    if (!clipPackage.geometryRefs || clipPackage.geometryRefs.length !== 6) {
      throw new Error(`Error: Se esperan 6 referencias geométricas, se encontraron ${clipPackage.geometryRefs ? clipPackage.geometryRefs.length : 0}`);
    }
    if (!clipPackage.styleAnchorImagePath) {
      throw new Error("Error: Falta la Style Anchor Image (referencia 7).");
    }
    return true;
  }
}

module.exports = FlowCinematicDirector;
