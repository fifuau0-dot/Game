/**
 * hidden.js — Lógica do Modo Oculto / Aleatório
 * CONTRACT.md §5.2
 *
 * No modo oculto: atributos reais dos rivais ficam ocultos (?/?)
 * Revelação ocorre apenas no momento do choque/combate
 * Valores de distração (decoration) podem ser mostrados mas nunca revelam reais
 */

import { VALID_SIDES, BALANCE_CONSTANTS } from '../core/contract.js';
import { mulberry32, hashCode } from '../core/deck.js';

// Cache de valores de distração por card (para consistência visual)
const decoyCache = new Map();

/**
 * Aplica configuração de modo oculto ao boardState
 * @param {Object} boardState
 * @returns {Object} boardState modificado
 */
export function aplicarModoOculto(boardState) {
  boardState.modo = 'oculto';

  for (const side of VALID_SIDES) {
    if (boardState[side]?.cards) {
      boardState[side].cards.forEach(card => {
        // Lado do jogador (me): sempre visível
        if (side === 'me') {
          card.oculto = false;
          card.revelado = true;
        }
        // Lado do rival (foe): oculto até revelação
        else {
          card.oculto = true;
          card.revelado = false;
          // Gerar valores de distração determinísticos
          gerarValoresDecoy(card);
        }
      });
    }
  }

  return boardState;
}

/**
 * Gera valores de distração (decoration) determinísticos para um card
 * Nunca igual aos reais
 * @param {Object} card
 * @returns {{atk: number, def: number, hp: number}}
 */
export function gerarValoresDecoy(card) {
  const cacheKey = card.id;

  if (decoyCache.has(cacheKey)) {
    return decoyCache.get(cacheKey);
  }

  // PRNG determinístico baseado no ID do card
  const rnd = mulberry32(hashCode(card.id + '_decoy'));

  // Gerar valores DIFERENTES dos reais
  let atk, def, hp;

  do {
    atk = 1 + Math.floor(rnd() * BALANCE_CONSTANTS.MAX_ATK);
  } while (atk === card.atk);

  do {
    def = 1 + Math.floor(rnd() * BALANCE_CONSTANTS.MAX_DEF);
  } while (def === card.def);

  do {
    hp = 1 + Math.floor(rnd() * BALANCE_CONSTANTS.MAX_HP);
  } while (hp === card.max_hp);

  const decoy = { atk, def, hp };
  decoyCache.set(cacheKey, decoy);

  return decoy;
}

/**
 * Verifica se card deve mostrar atributos reais
 * @param {Object} card
 * @returns {boolean}
 */
export function deveMostrarReais(card) {
  return !card.oculto || card.revelado;
}

/**
 * Obtém valores de display para UI
 * @param {Object} card
 * @param {string} perspectiveSide - 'me' | 'foe' (quem está olhando)
 * @returns {{atk: number|string, def: number|string, hp: number|string, isReal: boolean}}
 */
export function getDisplayValues(card, perspectiveSide = 'me') {
  // Se é card do próprio jogador, sempre mostra reais
  if (card.side === perspectiveSide) {
    return {
      atk: card.atk,
      def: card.def,
      hp: card.hp,
      max_hp: card.max_hp,
      isReal: true
    };
  }

  // Card do rival
  if (deveMostrarReais(card)) {
    return {
      atk: card.atk,
      def: card.def,
      hp: card.hp,
      max_hp: card.max_hp,
      isReal: true
    };
  }

  // Card rival oculto: mostrar valores de distração
  const decoy = gerarValoresDecoy(card);
  return {
    atk: decoy.atk,
    def: decoy.def,
    hp: decoy.hp,
    max_hp: decoy.hp, // Decoy usa hp como max_hp também
    isReal: false
  };
}

/**
 * Revela atributos no momento do combate
 * Chamado por combat.js quando modo === 'oculto'
 * @param {Object} atacante
 * @param {Object} alvo
 */
export function revelarNoCombate(atacante, alvo) {
  // Revelar ambos os cards envolvidos no combate
  atacante.revelado = true;
  alvo.revelado = true;

  // Limpar cache de decoy para estes cards (não mais necessários)
  decoyCache.delete(atacante.id);
  decoyCache.delete(alvo.id);
}

/**
 * Revela card específico (para uso quando jogador inspeciona após revelação)
 * @param {Object} card
 */
export function revelarCard(card) {
  card.revelado = true;
  decoyCache.delete(card.id);
}

/**
 * Verifica se API deve retornar atributos reais para cliente
 * Proteção contra vazamento: nunca retorna reais se oculto=true e revelado=false
 * @param {Object} card
 * @param {string} requesterSide - Lado de quem está pedindo
 * @returns {boolean}
 */
export function podeRetornarReais(card, requesterSide) {
  // Dono do card sempre vê reais
  if (card.side === requesterSide) return true;

  // Rival só vê se revelado
  return card.revelado === true;
}

/**
 * Sanitiza card para envio via API/Network (remove atributos ocultos)
 * @param {Object} card
 * @param {string} requesterSide
 * @returns {Object} Card sanitizado
 */
export function sanitizarParaRede(card, requesterSide) {
  const sanitizado = { ...card };

  if (!podeRetornarReais(card, requesterSide)) {
    // Substituir por valores de distração
    const decoy = gerarValoresDecoy(card);
    sanitizado.atk = decoy.atk;
    sanitizado.def = decoy.def;
    sanitizado.hp = decoy.hp;
    sanitizado.max_hp = decoy.hp;
    sanitizado.oculto = true;
    sanitizado.revelado = false;
  }

  return sanitizado;
}

/**
 * Limpa cache de decoys (nova partida)
 */
export function limparCacheDecoy() {
  decoyCache.clear();
}

export default {
  aplicarModoOculto,
  deveMostrarReais,
  getDisplayValues,
  revelarNoCombate,
  revelarCard,
  podeRetornarReais,
  sanitizarParaRede,
  limparCacheDecoy
};