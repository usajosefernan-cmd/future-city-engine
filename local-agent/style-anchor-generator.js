/**
 * STYLE ANCHOR GENERATOR v3.0
 * Crea la "Imagen Maestra de Estilo" (Style Anchor) que define la estética global.
 * Esta imagen se usa como la 7ª referencia en cada paquete de clip para garantizar coherencia.
 */

const fs = require('fs');
const path = require('path');

class StyleAnchorGenerator {
  constructor(projectPath) {
    this.projectPath = projectPath;
    this.assetsDir = path.join(projectPath, 'assets', 'style-anchor');
    
    if (!fs.existsSync(this.assetsDir)) {
      fs.mkdirSync(this.assetsDir, { recursive: true });
    }
  }

  /**
   * Analiza la descripción del usuario y el estilo cinematográfico para generar un prompt hiperdetallado.
   * @param {string} city - Ciudad objetivo
   * @param {string} styleDescriptor - Ej: "Blade Runner cyberpunk", "Christopher Nolan IMAX", "Abstract Art"
   * @param {string} userNotes - Notas adicionales del usuario
   */
  generateStylePrompt(city, styleDescriptor, userNotes) {
    const basePrompts = {
      'cyberpunk': "Neon-drenched streets, high contrast, volumetric fog, rain-slicked surfaces, towering holographic advertisements, teal and orange color grading, Ridley Scott aesthetic, ARRI Alexa 65, anamorphic lenses, deep blacks, glowing accents.",
      'nolan': "IMAX 70mm film grain, practical effects, natural lighting, cold color palette, stark realism, Christopher Nolan directing style, massive scale architecture, minimal CGI, sharp focus, high dynamic range, desaturated tones.",
      'abstract': "Ultra-abstract architectural forms, fluid geometry, surreal lighting, dreamlike atmosphere, Salvador Dali meets Zaha Hadid, impossible physics, vibrant yet harmonious colors, digital art masterpiece, octane render, global illumination.",
      'steampunk': "Brass and copper machinery, Victorian era aesthetics, steam-powered vehicles, intricate gears, warm sepia tones, Jules Verne inspiration, detailed textures, aged metal, gaslight illumination, clockwork mechanisms.",
      'solarpunk': "Lush greenery integrated with architecture, clean white surfaces, abundant sunlight, utopian future, sustainable technology, bright and airy, Studio Ghibli inspired, nature and tech harmony, vibrant greens and blues."
    };

    // Detectar estilo clave o usar default realista
    let selectedStyle = basePrompts['realistic'];
    const styleLower = styleDescriptor.toLowerCase();
    
    if (styleLower.includes('blade') || styleLower.includes('cyber')) selectedStyle = basePrompts['cyberpunk'];
    else if (styleLower.includes('nolan')) selectedStyle = basePrompts['nolan'];
    else if (styleLower.includes('abstract') || styleLower.includes('arte')) selectedStyle = basePrompts['abstract'];
    else if (styleLower.includes('steam')) selectedStyle = basePrompts['steampunk'];
    else if (styleLower.includes('solar') || styleLower.includes('green')) selectedStyle = basePrompts['solarpunk'];
    else selectedStyle = "Hyper-realistic photography, National Geographic style, golden hour lighting, 8k resolution, highly detailed textures, natural color grading, cinematic composition.";

    const fullPrompt = `
MASTER STYLE ANCHOR IMAGE for ${city.toUpperCase()} transformation.
STYLE DIRECTIVE: ${styleDescriptor}
USER NOTES: ${userNotes || 'None'}

VISUAL SPECIFICATIONS:
${selectedStyle}

TECHNICAL REQUIREMENTS:
- Aspect Ratio: 16:9 Cinematic Widescreen
- Resolution: Equivalent to 8K
- Camera Simulation: ARRI Alexa 65 or Hasselblad X2D
- Lighting: Consistent atmospheric condition (Golden Hour or Night Neon based on style)
- Composition: Multi-panel collage showing different angles of the same cohesive world.
- Content: Must show iconic landmarks of ${city} reimagined in the specified style.

NEGATIVE PROMPT (STRICTLY AVOID):
Plastic look, cheap CGI, low resolution, inconsistent lighting, mismatched styles, blurry details, watermark, text, distorted architecture, flickering elements.

OUTPUT FORMAT:
A single composite image containing 4-6 panels showing different perspectives of the transformed city, all sharing the EXACT same color grading, lighting atmosphere, and artistic style. This image will serve as the "North Star" for visual consistency across all video clips.
`;

    return fullPrompt.trim();
  }

  /**
   * Guarda el prompt generado y crea un placeholder para la imagen maestra.
   * En producción, esto enviaría el prompt a una API de generación de imágenes (Midjourney/SDXL vía API).
   */
  async createAnchorAsset(city, style, notes) {
    console.log(`🎨 Generando Style Anchor para: ${city} (${style})...`);
    
    const prompt = this.generateStylePrompt(city, style, notes);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `style_anchor_${city.replace(/\s+/g, '_')}_${timestamp}.txt`;
    const filePath = path.join(this.assetsDir, filename);

    // Guardar el prompt en un archivo de texto
    fs.writeFileSync(filePath, prompt);

    // Simular la generación de la imagen (en prod: llamar a API de Midjourney/DALL-E 3)
    // Aquí devolvemos la ruta donde SE GUARDARÍA la imagen generada
    const imagePath = path.join(this.assetsDir, `style_anchor_${city.replace(/\s+/g, '_')}.jpg`);
    
    // Crear dummy para demo
    fs.writeFileSync(imagePath, "PLACEHOLDER FOR GENERATED STYLE ANCHOR IMAGE");

    console.log(`✅ Style Anchor Prompt guardado en: ${filePath}`);
    console.log(`✅ Style Anchor Image (simulada) en: ${imagePath}`);

    return {
      promptText: prompt,
      promptFile: filePath,
      imagePath: imagePath,
      filename: path.basename(imagePath)
    };
  }
}

module.exports = StyleAnchorGenerator;
