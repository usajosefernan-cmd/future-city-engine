# Configuración Óptima para Generaciones 100% Automatizadas y Consistentes

## Problemas Identificados en la Configuración Actual

### 1. Prompts Demasiado Genéricos
- Los prompts originales carecían de especificaciones técnicas cinematográficas
- No había instrucciones explícitas sobre continuidad entre clips
- Faltaban criterios de calidad verificables

### 2. Estrategia de Continuidad Débil
- El sistema solo usaba el último frame como referencia
- No había una "biblia visual" maestra consistente
- Cada clip podía interpretar el futuro de manera diferente

### 3. Falta de Especificaciones Técnicas
- Sin requisitos de resolución, frame rate o calidad
- Sin checklist de validación de calidad
- Sin instrucciones sobre preservación de cámara

## Soluciones Implementadas (v2.0)

### ✅ Master World Prompt Mejorado

El nuevo `master-world.md` incluye:

1. **Especificaciones Cinematográficas Detalladas**
   - Preservación exacta de lente y distancia focal
   - Características de profundidad de campo
   - Perfil de estabilización de cámara
   - Motion blur consistente con el original

2. **Reglas de Color y Grading**
   - Temperatura de color y balance de blancos
   - Ratio de contraste y rango dinámico
   - Grade futurista sutil (sombras más frías, highlights limpios)
   - Prohibición de cambios dramáticos entre clips

3. **Reglas de Composición**
   - Línea de horizonte consistente
   - Puntos de fuga y líneas de perspectiva
   - Aspect ratio idéntico en todos los clips
   - Escala de plano equivalente al original

4. **Estándares de Calidad**
   - Resolución mínima 1080p, idealmente 4K
   - Frame rate natural (24fps o el del source)
   - Cero artifacts de IA visibles
   - Bordes limpios en elementos arquitectónicos
   - Física creíble para elementos móviles

5. **Requisitos de Continuidad**
   - Conexión visual entre clips adyacentes
   - Posiciones de edificios consistentes
   - Mobiliario urbano en mismo lugar
   - Vegetación con misma madurez
   - Paleta de colores y lighting mood consistentes

### ✅ Clip Prompt Template Mejorado

El nuevo `clip-template.md` incluye:

1. **Contexto Explícito de Película Continua**
   - Enfatiza que es UN segmento de una película más larga
   - Instrucciones específicas para primeros y últimos momentos
   - Prohibición de saltos editoriales visibles

2. **Tres Referencias Visuales Jerárquicas**
   - Frame final anterior (continuidad inmediata)
   - Imagen maestra futura (identidad visual a largo plazo)
   - Keyframe original (posición espacial exacta)

3. **Checklist de Calidad Obligatorio**
   - 8 puntos de verificación específicos
   - Cero tolerancia a warping, flickering, texture swimming
   - Validación de sombras y temperatura de color

4. **Recordatorio Crítico Final**
   - Refuerza el concepto de viaje continuo
   - Advierte sobre ruptura de ilusión con inconsistencias

## Configuración Recomendada para Uso

### Paso 1: Preparar Imagen Maestra Futura

```
IMPORTANTE: La imagen maestra define TODA la estética del proyecto

Requisitos:
- Resolución mínima: 1920x1080 (ideal 4K)
- Debe mostrar claramente:
  * Edificios con tecnología futura integrada
  * Techos verdes/solares
  * Movilidad eléctrica autónoma
  * Infraestructura inteligente discreta
  * Iluminación y atmósfera deseadas
- NO debe ser cyberpunk ni excesivamente futurista
- DEBE ser realista y habitable

Herramientas recomendadas para crear la maestra:
- Midjourney v6+ con seed fijo
- Stable Diffusion XL con ControlNet
- DALL-E 3 con referencias fotográficas
```

### Paso 2: Configurar Parámetros del Proyecto

En la UI de la extensión, usar estos valores:

```json
{
  "era": "20 years in the future - mature smart city conversion",
  "world": "Integrated technology, green roofs, autonomous electric mobility, climate-resilient infrastructure, subtle holographic displays, no cyberpunk aesthetic",
  "preserveCamera": true,
  "preserveGeometry": true,
  "continuity": true,
  "sceneDetect": false,
  "quality": "high",
  "segmentLength": 10
}
```

**Notas críticas:**
- `segmentLength`: 10 segundos es óptimo para Google Flow
- `sceneDetect`: false para mantener segmentos uniformes
- `quality`: high para priorizar consistencia sobre velocidad

### Paso 3: Verificar Google Flow Configurado Correctamente

Antes de iniciar la cola:

1. Abrir https://labs.google/flow
2. Iniciar sesión con cuenta de Google
3. Ir a Configuración (⚙️)
4. Activar **"Vídeos silenciosos"** (Silent Videos)
   - Esto evita errores de generación de audio
5. Verificar que el modelo seleccionado soporte vídeo de 10s
6. Mantener la pestaña visible (no minimizada)

### Paso 4: Iniciar Proceso Automatizado

```powershell
# Terminal 1: Iniciar agente local
cd C:\Users\TU_USUARIO\FutureCityEngine\local-agent
npm install  # Solo la primera vez
npm start

# Terminal 2: Verificar estado
curl http://127.0.0.1:8765/health
```

En la extensión Chrome:
1. Seleccionar archivo de vídeo fuente
2. Cargar imagen maestra futura
3. Configurar parámetros (ver Paso 2)
4. Click en "Crear Proyecto"
5. Esperar segmentación FFmpeg
6. Click en "Iniciar Cola"
7. **NO CERRAR** la pestaña de Google Flow

### Paso 5: Monitoreo y Recuperación de Errores

El sistema ahora incluye:

- **Detección automática de errores** de Google Flow
- **Reintento automático** hasta 3 veces por clip
- **Pausa automática** si un clip falla repetidamente
- **Logs visuales** en tiempo real en la UI
- **Botones de acción rápida**:
  - "Abrir Flow" para verificar estado manualmente
  - "Reintentar Clip" para fallos recuperables
  - "Omitir Clip" para problemas persistentes
  - "Parada de Emergencia" para detener todo inmediatamente

## Troubleshooting Común

### Error: "FLOW_PROMPT_BOX_NOT_FOUND"
**Causa**: La interfaz de Flow cambió o no está cargada completamente
**Solución**:
1. Recargar la pestaña de Flow
2. Esperar 10 segundos
3. Click en "Reintentar Clip"

### Error: "GOOGLE_FLOW_AUDIO_ERROR"
**Causa**: Intento de generar audio fallido
**Solución**:
- El sistema activa automáticamente "Vídeos Silenciosos"
- Si persiste, verificar manualmente en Configuración de Flow

### Error: "FLOW_GENERATION_TIMEOUT"
**Causa**: Google Flow tardó >15 minutos
**Solución**:
1. Verificar estado de servidores de Google
2. Reducir calidad/resolución si es posible
3. Reintentar en horario de menor congestión

### Inconsistencias Visuales Entre Clips
**Causa**: Imagen maestra poco definida o muy genérica
**Solución**:
1. Crear nueva imagen maestra más específica
2. Reiniciar proyecto desde clip problemático
3. Usar prompts más descriptivos en `world` setting

### Warping/Distorsión en Edificios
**Causa**: Prompt no enfatiza suficiente preservación geométrica
**Solución**:
- Los nuevos prompts ya incluyen énfasis fuerte en preservación
- Si persiste, añadir al setting `world`: "EXACT building positions must be preserved, NO warping or distortion of architecture"

## Flujo de Trabajo Óptimo

```
┌─────────────────────────────────────────────────────────────┐
│                    PREPARACIÓN (OFFLINE)                    │
├─────────────────────────────────────────────────────────────┤
│ 1. Crear imagen maestra futurista (Midjourney/SDXL/DALL-E) │
│ 2. Definir reglas del mundo en documento separado          │
│ 3. Preparar vídeo fuente (estabilizado, buena calidad)     │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                 CONFIGURACIÓN INICIAL (5 min)               │
├─────────────────────────────────────────────────────────────┤
│ 1. Iniciar agente local (node server.js)                   │
│ 2. Abrir extensión Chrome                                   │
│ 3. Cargar vídeo + imagen maestra                            │
│ 4. Configurar parámetros                                    │
│ 5. Crear proyecto                                           │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│              AUTOMATIZACIÓN COMPLETA (SIN INTERVENCIÓN)     │
├─────────────────────────────────────────────────────────────┤
│ ✓ Segmentación automática con FFmpeg                        │
│ ✓ Extracción de keyframes                                   │
│ ✓ Generación secuencial de clips en Flow                    │
│ ✓ Gestión de continuidad entre clips                        │
│ ✓ Descarga y almacenamiento local                           │
│ ✓ Extracción de frames para siguiente clip                  │
│ ✓ Reintentos automáticos ante fallos                        │
│ ✓ Ensamblaje final con FFmpeg                               │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    POST-PROCESADO OPCIONAL                  │
├─────────────────────────────────────────────────────────────┤
│ 1. Revisar vídeo ensamblado                                 │
│ 2. Identificar clips problemáticos                          │
│ 3. Regenerar solo clips defectuosos                         │
│ 4. Muxear audio original si se desea                        │
│ 5. Aplicar grade de color final (opcional)                  │
│ 6. Exportar versión final                                   │
└─────────────────────────────────────────────────────────────┘
```

## Métricas de Calidad Esperadas

Con esta configuración, deberías obtener:

| Métrica | Objetivo | Aceptable |
|---------|----------|-----------|
| Consistencia arquitectónica | 95%+ | 85%+ |
| Continuidad entre clips | 90%+ | 80%+ |
| Ausencia de artifacts | 98%+ | 90%+ |
| Preservación de cámara | 99%+ | 95%+ |
| Calidad fotorealista | 95%+ | 85%+ |

## Archivos Clave Modificados

1. `/workspace/prompts/master-world.md` - Reglas globales del mundo futuro
2. `/workspace/prompts/clip-template.md` - Instructions per-clip
3. `/workspace/CONFIGURACION_OPTIMA.md` - Esta guía

## Próximas Mejoras Recomendadas

1. **Validación Automática de Calidad**
   - Implementar detector de artifacts con ML
   - Score de continuidad entre clips adyacentes
   - Alerta temprana de degradación

2. **Biblioteca de Estilos Predefinidos**
   - Smart City Europea
   - Metrópolis Asiática
   - Ciudad Costera Sostenible
   - Centro Histórico Retrofit

3. **Control de Variación Creativa**
   - Slider de "cuánto cambiar" vs. preservar
   - Modos: Conservador / Balanceado / Transformador
   - Seed locking para reproducibilidad

4. **Exportación Multi-Formato**
   - Versión con audio original
   - Versión con música generada por IA
   - Stems separados para post-producción

---

**Nota Final**: La automatización 100% es el objetivo, pero la supervisión humana sigue siendo valiosa para proyectos críticos. Usa los logs visuales y el sistema de alertas para intervenir solo cuando sea necesario.
