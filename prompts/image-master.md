# PROMPT MAESTRO DE IMÁGENES (Fase 0)
# Objetivo: Generar activos visuales fotorrealistas para consistencia total.
# Uso: La app inyecta este prompt en Flow para crear la imagen maestra y keyframes.

## INSTRUCCIONES DE ESTILO (STRICT MODE)
- **REALISMO ABSOLUTO**: Texturas de materiales reales (concreto envejecido, vidrio reflectante, metal oxidado, vegetación orgánica).
- **PROHIBIDO**: Looks de "plástico", "CGI barato", "render 3D liso", "piel de muñeca", "brillo artificial excesivo".
- **ILUMINACIÓN**: Cinematográfica, global illumination, raytracing natural, sombras suaves pero definidas.
- **CÁMARA**: Lentes primes reales (35mm, 50mm, 85mm), profundidad de campo natural, grano de película sutil (ISO 400-800).
- **RESOLUCIÓN**: Máxima disponible, detalle nítido en bordes.

## ESTRUCTURA DEL PROMPT A GENERAR
El usuario proporciona: "[DESCRIPCIÓN DE LA CIUDAD/ELEMENTO]"
La app construye el prompt final así:

"""
PHOTOREALISTIC MASTER SHOT, 8K RESOLUTION.
Subject: {{USER_DESCRIPTION}}
Style: Mature smart city conversion, integrated technology, organic architecture.
Texture Details: Weathered concrete, real glass reflections, detailed foliage, non-plastic surfaces, micro-imperfections.
Lighting: Natural global illumination, volumetric fog, golden hour or overcast soft light (no harsh CGI shadows).
Camera: Shot on ARRI Alexa 65, 35mm anamorphic lens, f/2.8, shallow depth of field, film grain.
Color Grading: Teal and orange cinematic look, high dynamic range, natural color science.
Negative Prompt: 3d render, cgi, plastic, doll-like, smooth surfaces, cartoon, illustration, low resolution, blurry, artifacts, oversaturated, fake lighting.
"""

## FLUJO DE TRABAJO (AUTOMATIZADO POR LA APP)
1. **Entrada**: Usuario escribe descripción detallada en la UI.
2. **Proceso**: 
   - La app abre Flow.
   - Sube referencias visuales (si las hay) o usa solo texto.
   - Inyecta el prompt construido arriba.
   - Selecciona el modelo más potente disponible (ej. "Imagen a Video" modo estático o generador de imágenes nativo).
   - Ejecuta generación.
   - Descarga la mejor variante.
3. **Salida**: Guarda como `project/assets/master_world.png` y `project/assets/character_ref.png`.
4. **Validación**: Si la imagen parece "plástica" o inconsistente, reintenta con énfasis en "texturas reales" y "grano de película".

## CRITERIOS DE ACEPTACIÓN
- [ ] La imagen parece una fotografía real o frame de película de alto presupuesto.
- [ ] No hay brillos artificiales de "plástico derretido".
- [ ] La arquitectura tiene peso y escala realista.
- [ ] La iluminación coincide con la descripción atmosférica.
