/**
 * visible.js — Lógica do Modo Perigo Real (Visível)
 * CONTRACT.md §5.1
 *
 * No modo visível: todos atributos visíveis desde o início
 * oculto = false, revelado = true para todos cards
 */

import { VALID_SIDES } from '../core/contract.js';

/**
 * Aplica configuração de modo visível ao boardState
 * @param {Object} boardState
 * @returns {Object} boardState modificado
 */
export function aplicarModoVisivel(boardState) {
  boardState.modo = 'visivel';

  for (const side of VALID_SIDES) {
    if (boardState[side]?.cards) {
      boardState[side].cards.forEach(card => {
        card.oculto = false;
        card.revelado = true;
      });
    }
  }

  return boardState;
}

/**
 * Verifica se card deve mostrar atributos reais (sempre true no visível)
 * @param {Object} card
 * @returns {boolean}
 */
export function deveMostrarReais(card) {
  return true;
}

/**
 * Obtém valores de display para UI (sempre reais no visível)
 * @param {Object} card
 * @returns {{atk: number|string, def: number|string, hp: number|string}}
 */
export function getDisplayValues(card) {
  return {
    atk: card.atk,
    def: card.def,
    hp: card.hp,
    max_hp: card.max_hp
  };
}

/**
 * No modo visível, não há revelação durante combate (já revelados)
 * @param {Object} atacante
 * @param {Object} alvo
 */
export function revelarNoCombate(atacante, alvo) {
  // No-op: já estão revelados
  atacante.revelado = true;
  alvo.revelado = true;
}

export default {
  aplicarModoVisivel,
  deveMostrarReais,
  getDisplayValues,
  revelarNoCombate
};