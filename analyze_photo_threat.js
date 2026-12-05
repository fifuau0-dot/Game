/**
 * analyze_photo_threat.js — MCP Tool Wrapper
 * CONTRACT.md §8.1
 */

import { analyzePhotoThreat, MCP_ANALYZE_PHOTO_THREAT } from '../photo/analyze.js';

/**
 * Handler MCP para analyze_photo_threat
 * @param {Object} params - { image_base64, modo }
 * @returns {Promise<Object>}
 */
export async function handleAnalyzePhotoThreat(params) {
  return MCP_ANALYZE_PHOTO_THREAT.handler(params);
}

/**
 * Registra tool no servidor MCP (stub)
 * @param {Object} server - Instância do servidor MCP
 */
export function registerAnalyzePhotoThreat(server) {
  if (server && server.registerTool) {
    server.registerTool(MCP_ANALYZE_PHOTO_THREAT, handleAnalyzePhotoThreat);
  }
}

export { MCP_ANALYZE_PHOTO_THREAT };