/**
 * GEO-SCRAPER MODULE v3.0
 * Encargado de obtener referencias visuales reales (Street View, Aerial) 
 * basadas en una ciudad y una ruta definida.
 * 
 * NOTA: En un entorno real, esto conectaría con Google Maps Static API o Mapbox.
 * Aquí simulamos la lógica de selección de coordenadas para el prototipo.
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

class GeoScraper {
  constructor(projectPath) {
    this.projectPath = projectPath;
    this.assetsDir = path.join(projectPath, 'assets', 'geo-references');
    
    // Crear directorio si no existe
    if (!fs.existsSync(this.assetsDir)) {
      fs.mkdirSync(this.assetsDir, { recursive: true });
    }
  }

  /**
   * Define puntos de interés (POIs) para una ciudad dada.
   * En producción, esto usaría una API de lugares (Google Places).
   */
  getCityCoordinates(city) {
    const cities = {
      'madrid': [
        { name: 'Puerta del Sol', lat: 40.4168, lng: -3.7038, type: 'street' },
        { name: 'Gran Vía', lat: 40.4200, lng: -3.7050, type: 'street' },
        { name: 'Plaza de Cibeles', lat: 40.4190, lng: -3.6930, type: 'landmark' },
        { name: 'Palacio Real', lat: 40.4180, lng: -3.7140, type: 'aerial' },
        { name: 'Barrio de Salamanca', lat: 40.4250, lng: -3.6800, type: 'street' }
      ],
      'tokyo': [
        { name: 'Shibuya Crossing', lat: 35.6595, lng: 139.7004, type: 'street' },
        { name: 'Tokyo Tower', lat: 35.6586, lng: 139.7454, type: 'landmark' },
        { name: 'Shinjuku', lat: 35.6896, lng: 139.6917, type: 'street' }
      ],
      'new york': [
        { name: 'Times Square', lat: 40.7580, lng: -73.9855, type: 'street' },
        { name: 'Central Park', lat: 40.7829, lng: -73.9654, type: 'aerial' },
        { name: 'Brooklyn Bridge', lat: 40.7061, lng: -73.9969, type: 'landmark' }
      ]
    };

    return cities[city.toLowerCase()] || cities['madrid']; // Default a Madrid si no se encuentra
  }

  /**
   * Genera URLs simuladas de Street View y Mapas Aéreos.
   * En producción: Usar API Key real de Google Maps Static.
   */
  generateImageUrls(poi, count) {
    const urls = [];
    const apiKey = 'DEMO_KEY'; // Reemplazar con API KEY real
    
    for (let i = 0; i < count; i++) {
      // Variar ligeramente el heading (dirección) para tener perspectivas diferentes
      const heading = (i * 45) % 360; 
      
      // URL Street View (Simulada)
      const streetUrl = `https://maps.googleapis.com/maps/api/streetview?size=1920x1080&location=${poi.lat},${poi.lng}&heading=${heading}&fov=90&key=${apiKey}`;
      
      // URL Satélite/Aéreo (Simulada)
      const aerialUrl = `https://maps.googleapis.com/maps/api/staticmap?center=${poi.lat},${poi.lng}&zoom=16&size=1920x1080&maptype=satellite&key=${apiKey}`;

      urls.push({
        type: i === count - 1 ? 'aerial' : 'street',
        url: i % 2 === 0 ? streetUrl : aerialUrl,
        filename: `${poi.name.replace(/\s+/g, '_')}_ref_${i}.jpg`,
        description: `${poi.type} view of ${poi.name}`
      });
    }
    return urls;
  }

  /**
   * Descarga las imágenes (Simulado con write de placeholder para demo)
   */
  async downloadReferences(pois, imagesPerPoi = 6) {
    console.log(`🌍 Iniciando Geo-Scraper para ${pois.length} ubicaciones...`);
    const allRefs = [];

    for (const poi of pois) {
      console.log(`📸 Capturando referencias para: ${poi.name}`);
      const urls = this.generateImageUrls(poi, imagesPerPoi);
      
      // Simular descarga y guardado
      for (const img of urls) {
        const filePath = path.join(this.assetsDir, img.filename);
        
        // En producción: await axios.get(img.url, { responseType: 'stream' })...
        // Aquí creamos un archivo dummy para que el flujo no se rompa en demo
        fs.writeFileSync(filePath, `SIMULATED IMAGE DATA: ${img.description}\nURL: ${img.url}`);
        
        allRefs.push({
          ...img,
          localPath: filePath
        });
      }
    }

    console.log(`✅ ${allRefs.length} referencias geo-localizadas guardadas en ${this.assetsDir}`);
    return allRefs;
  }

  /**
   * Prepara el paquete de 7 imágenes para un clip específico:
   * - 6 Imágenes geométricas de la zona
   * - 1 Hueco reservado para la "Style Anchor Image" (que se genera aparte)
   */
  prepareClipPackage(clipIndex, allRefs) {
    const refsPerClip = 6;
    const startIdx = clipIndex * refsPerClip;
    const segmentRefs = allRefs.slice(startIdx, startIdx + refsPerClip);

    if (segmentRefs.length === 0) return null;

    return {
      clipId: clipIndex,
      geometryRefs: segmentRefs, // Las 6 imágenes de street view/aéreo
      styleAnchorSlot: 'PENDING_GENERATION', // Se llenará con la imagen maestra artística
      locationName: segmentRefs[0].filename.split('_ref_')[0].replace(/_/g, ' ')
    };
  }
}

module.exports = GeoScraper;
