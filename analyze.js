/**
 * analyze.js — Análise de foto para nível de perigo
 * Mock offline determinístico + stub para IA real
 * CONTRACT.md §7.2, §8.1
 */

import { mockAnalyzePhoto, criarPRNG } from '../core/deck.js';

/**
 * Analisa foto e retorna nível de perigo + sugestões
 * @param {string} imageBase64 - Imagem em base64
 * @param {Object} options - { modo: 'visivel'|'oculto', usarMock: true }
 * @returns {Promise<Object>} { nivel_perigo, classe, postura, nome_criatura, confianca }
 */
export async function analyzePhotoThreat(imageBase64, options = {}) {
  const { modo = 'visivel', usarMock = true } = options;

  if (usarMock) {
    // Mock determinístico baseado no hash da imagem
    return mockAnalyzePhoto(imageBase64.slice(0, 100));
  }

  // TODO: IA Real - chamar API de visão
  // Exemplo de integração futura:
  /*
  const response = await fetch(VISION_API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${VISION_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      image: imageBase64,
      prompt: `Analise esta imagem e atribua um nível de perigo de 1 a 10 para uma criatura de batalha.
      Retorne JSON: {nivel_perigo: 1-10, classe: string, postura: string, nome_criatura: string, confianca: 0-1}`
    })
  });
  return response.json();
  */

  throw new Error('IA real não configurada. Use usarMock=true ou configure VISION_API_ENDPOINT.');
}

/**
 * Versão síncrona do mock (para testes rápidos)
 * @param {string} seed
 * @returns {Object}
 */
export function analyzePhotoThreatSync(seed) {
  return mockAnalyzePhoto(seed);
}

/**
 * Batch analyze para múltiplas fotos (criação de deck)
 * @param {string[]} imagesBase64
 * @param {Object} options
 * @returns {Promise<Object[]>}
 */
export async function analyzePhotoBatch(imagesBase64, options = {}) {
  const resultados = [];
  for (const img of imagesBase64) {
    resultados.push(await analyzePhotoThreat(img, options));
  }
  return resultados;
}

/**
 * MCP Tool Definition para analyze_photo_threat
 * CONTRACT.md §8.1
 */
export const MCP_ANALYZE_PHOTO_THREAT = {
  name: 'analyze_photo_threat',
  description: 'Analisa foto e retorna nível de perigo + sugestões de classe/postura/nome',
  inputSchema: {
    type: 'object',
    properties: {
      image_base64: {
        type: 'string',
        description: 'Imagem em base64 (sem prefixo data:)'
      },
      modo: {
        type: 'string',
        enum: ['visivel', 'oculto'],
        description: 'Modo de partida (afeta como atributos serão tratados)'
      }
    },
    required: ['image_base64']
  },
  // Handler para uso via MCP
  async handler({ image_base64, modo }) {
    return analyzePhotoThreat(image_base64, { modo, usarMock: true });
  }
};