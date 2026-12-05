/**
 * balance.js — Fórmula determinística de balanceamento
 * Implementação direta do CONTRACT.md §3
 */

import { BALANCE_CONSTANTS, POSTURA_MOD, VALID_POSTURAS } from './contract.js';

/**
 * Calcula atributos base a partir de nível de perigo e postura
 * @param {number} nivel_perigo - 1 a 10
 * @param {string} postura - Uma das VALID_POSTURAS
 * @returns {{atk: number, def: number, hp: number, max_hp: number}}
 */
export function calcularAtributos(nivel_perigo, postura) {
  // Validar entrada
  const nivel = Math.max(1, Math.min(10, Math.floor(nivel_perigo)));
  const mod = POSTURA_MOD[postura] || POSTURA_MOD['Equilibrada'];

  // Cálculo base (fórmula do contrato)
  const hp_raw = Math.round(BALANCE_CONSTANTS.BASE_HP + (nivel - 1) * BALANCE_CONSTANTS.HP_PER_LEVEL);
  const atk_raw = Math.round(BALANCE_CONSTANTS.ATK_BASE + (nivel - 1) * BALANCE_CONSTANTS.STAT_PER_LEVEL);
  const def_raw = Math.round(BALANCE_CONSTANTS.DEF_BASE + (nivel - 1) * BALANCE_CONSTANTS.STAT_PER_LEVEL);

  // Aplicar modificadores de postura e clamp nos limites
  const max_hp = clamp(Math.round(hp_raw * mod.hp), BALANCE_CONSTANTS.MIN_STAT, BALANCE_CONSTANTS.MAX_HP);
  const atk = clamp(Math.round(atk_raw * mod.atk), BALANCE_CONSTANTS.MIN_STAT, BALANCE_CONSTANTS.MAX_ATK);
  const def = clamp(Math.round(def_raw * mod.def), BALANCE_CONSTANTS.MIN_STAT, BALANCE_CONSTANTS.MAX_DEF);

  return { atk, def, hp: max_hp, max_hp };
}

/**
 * Gera tabela de referência para uma postura (útil para debug/balanceamento)
 * @param {string} postura
 * @returns {Array<{nivel: number, atk: number, def: number, hp: number}>}
 */
export function gerarTabelaReferencia(postura = 'Equilibrada') {
  const tabela = [];
  for (let nivel = 1; nivel <= 10; nivel++) {
    const attrs = calcularAtributos(nivel, postura);
    tabela.push({ nivel, ...attrs });
  }
  return tabela;
}

/**
 * Verifica se um card está dentro dos limites de balanceamento
 * @param {Object} card
 * @returns {{valido: boolean, violacoes: string[]}}
 */
export function verificarBalanceamento(card) {
  const violacoes = [];

  if (card.atk < BALANCE_CONSTANTS.MIN_STAT || card.atk > BALANCE_CONSTANTS.MAX_ATK) {
    violacoes.push(`ATK ${card.atk} fora de limites [${BALANCE_CONSTANTS.MIN_STAT}-${BALANCE_CONSTANTS.MAX_ATK}]`);
  }
  if (card.def < BALANCE_CONSTANTS.MIN_STAT || card.def > BALANCE_CONSTANTS.MAX_DEF) {
    violacoes.push(`DEF ${card.def} fora de limites [${BALANCE_CONSTANTS.MIN_STAT}-${BALANCE_CONSTANTS.MAX_DEF}]`);
  }
  if (card.max_hp < BALANCE_CONSTANTS.MIN_STAT || card.max_hp > BALANCE_CONSTANTS.MAX_HP) {
    violacoes.push(`MAX_HP ${card.max_hp} fora de limites [${BALANCE_CONSTANTS.MIN_STAT}-${BALANCE_CONSTANTS.MAX_HP}]`);
  }
  if (card.hp < 0 || card.hp > card.max_hp) {
    violacoes.push(`HP ${card.hp} inválido (0-${card.max_hp})`);
  }
  if (card.nivel_perigo < 1 || card.nivel_perigo > 10) {
    violacoes.push(`Nível perigo ${card.nivel_perigo} fora de limites [1-10]`);
  }

  return { valido: violacoes.length === 0, violacoes };
}

/**
 * Calcula o "power level" total de um card (para balanceamento de deck)
 * @param {Object} card
 * @returns {number}
 */
export function calcularPowerLevel(card) {
  // Fórmula: HP normalizado + ATK + DEF
  const hpNorm = (card.max_hp / BALANCE_CONSTANTS.MAX_HP) * 50;
  return Math.round(hpNorm + card.atk + card.def);
}

/**
 * Verifica se um deck está balanceado (power level total dentro de faixa)
 * @param {Object[]} deck
 * @returns {{valido: boolean, powerTotal: number, media: number, avisos: string[]}}
 */
export function verificarDeckBalanceado(deck) {
  const powerLevels = deck.map(calcularPowerLevel);
  const powerTotal = powerLevels.reduce((a, b) => a + b, 0);
  const media = powerTotal / deck.length;

  const avisos = [];
  // Faixa esperada para 11 cards nível médio 5 postura equilibrada: ~11 * 80 = 880
  if (powerTotal < 600) avisos.push('Deck muito fraco (power total < 600)');
  if (powerTotal > 1400) avisos.push('Deck muito forte (power total > 1400)');

  const minPL = Math.min(...powerLevels);
  const maxPL = Math.max(...powerLevels);
  if (maxPL - minPL > 80) avisos.push('Grande disparidade entre cards do deck');

  return { valido: avisos.length === 0, powerTotal, media: Math.round(media), avisos };
}

// ============================================
// HELPERS
// ============================================

function clamp(valor, min, max) {
  return Math.max(min, Math.min(max, valor));
}

// Exportar constantes para uso externo
export { BALANCE_CONSTANTS, POSTURA_MOD, VALID_POSTURAS };