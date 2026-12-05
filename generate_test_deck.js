/**
 * generate_test_deck.js — MCP Tool Wrapper
 * CONTRACT.md §8.2
 */

import { gerarDeckMock } from '../core/deck.js';

/**
 * MCP Tool Definition
 */
export const MCP_GENERATE_TEST_DECK = {
  name: 'generate_test_deck',
  description: 'Gera deck completo de 11 cards para testes (mock determinístico)',
  inputSchema: {
    type: 'object',
    properties: {
      seed: { type: 'string', description: 'Seed para reprodutibilidade' },
      modo: { type: 'string', enum: ['visivel', 'oculto'] },
      side: { type: 'string', enum: ['me', 'foe'] }
    },
    required: ['seed', 'modo', 'side']
  }
};

/**
 * Handler MCP para generate_test_deck
 * @param {Object} params - { seed, modo, side }
 * @returns {Promise<Object>} { cards: Card[11] }
 */
export async function handleGenerateTestDeck(params) {
  const { seed, modo, side } = params;

  if (!seed || !modo || !side) {
    throw new Error('Parâmetros obrigatórios: seed, modo, side');
  }

  if (!['visivel', 'oculto'].includes(modo)) {
    throw new Error('modo deve ser "visivel" ou "oculto"');
  }

  if (!['me', 'foe'].includes(side)) {
    throw new Error('side deve ser "me" ou "foe"');
  }

  const cards = gerarDeckMock(seed, side, modo);

  return { cards };
}

/**
 * Registra tool no servidor MCP (stub)
 * @param {Object} server - Instância do servidor MCP
 */
export function registerGenerateTestDeck(server) {
  if (server && server.registerTool) {
    server.registerTool(MCP_GENERATE_TEST_DECK, handleGenerateTestDeck);
  }
}

export { MCP_GENERATE_TEST_DECK };