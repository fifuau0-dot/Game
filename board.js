/**
 * board.js — Estado do tabuleiro com exatamente 22 slots (11 me + 11 foe)
 * Implementação do CONTRACT.md §4
 */

import {
  BALANCE_CONSTANTS,
  VALID_SIDES,
  VALID_MODOS,
  VALID_PHASES,
  validarCard,
  validarDeck,
  gerarUUID
} from './contract.js';
import { calcularAtributos } from './balance.js';

// ============================================
// LAYOUT DO TABULEIRO (CONTRACT.md §4.1)
// ============================================

/**
 * Mapeia slot (0-10) para posição grid (row, col)
 * Linhas 0-1 = foe (topo), Linhas 4-5 = me (base)
 * Preenchimento: linha 0 col 0-5 (6), linha 1 col 0-4 (5) = 11 total
 */
export const SLOT_POSITIONS = {
  foe: [
    { row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 }, { row: 0, col: 4 }, { row: 0, col: 5 },
    { row: 1, col: 0 }, { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 }, { row: 1, col: 4 }
  ],
  me: [
    { row: 4, col: 0 }, { row: 4, col: 1 }, { row: 4, col: 2 }, { row: 4, col: 3 }, { row: 4, col: 4 }, { row: 4, col: 5 },
    { row: 5, col: 0 }, { row: 5, col: 1 }, { row: 5, col: 2 }, { row: 5, col: 3 }, { row: 5, col: 4 }
  ]
};

/**
 * Converte posição grid para % da imagem (para renderização)
 * @param {number} row - 0-5
 * @param {number} col - 0-5
 * @param {Object} boardRegion - {x, y, w, h} em % da imagem
 * @returns {{left: number, top: number, width: number, height: number}} em %
 */
export function gridToPercent(row, col, boardRegion) {
  const cw = boardRegion.w / BALANCE_CONSTANTS.GRID_COLS;
  const ch = boardRegion.h / BALANCE_CONSTANTS.GRID_ROWS;
  return {
    left: boardRegion.x + col * cw,
    top: boardRegion.y + row * ch,
    width: cw,
    height: ch
  };
}

// ============================================
// CRIAÇÃO DE ESTADO INICIAL
// ============================================

/**
 * Cria estado inicial do tabuleiro vazio
 * @param {string} modo - 'visivel' | 'oculto'
 * @returns {Object} boardState
 */
export function criarBoardState(modo = 'visivel') {
  return {
    turno: 'me',
    fase: 'selecao_atacante',
    me: { cards: [], vivos: 0 },
    foe: { cards: [], vivos: 0 },
    modo,
    historico: [],
    vencedor: null
  };
}

/**
 * Popula lado do tabuleiro com 11 cards
 * @param {Object} boardState
 * @param {string} side - 'me' | 'foe'
 * @param {Object[]} cards - Array de 11 cards (já validados)
 * @returns {Object} boardState atualizado
 */
export function popularLado(boardState, side, cards) {
  const validacao = validarDeck(cards, side);
  if (!validacao.valido) {
    throw new Error(`Deck ${side} inválido: ${validacao.erros.join('; ')}`);
  }

  // Ordenar por slot e garantir alive=true, hp=max_hp
  const cardsOrdenados = cards
    .map(c => ({ ...c, alive: true, hp: c.max_hp }))
    .sort((a, b) => a.slot - b.slot);

  boardState[side].cards = cardsOrdenados;
  boardState[side].vivos = cardsOrdenados.length;

  return boardState;
}

/**
 * Cria boardState completo com ambos os lados
 * @param {Object[]} deckMe - 11 cards do jogador
 * @param {Object[]} deckFoe - 11 cards do rival
 * @param {string} modo - 'visivel' | 'oculto'
 * @returns {Object} boardState completo
 */
export function criarPartida(deckMe, deckFoe, modo = 'visivel') {
  const state = criarBoardState(modo);
  popularLado(state, 'me', deckMe);
  popularLado(state, 'foe', deckFoe);

  // Aplicar modo: no oculto, cards foe ficam oculto=true, revelado=false
  if (modo === 'oculto') {
    state.foe.cards.forEach(c => {
      c.oculto = true;
      c.revelado = false;
    });
    // Cards me sempre visíveis para o dono
    state.me.cards.forEach(c => {
      c.oculto = false;
      c.revelado = true;
    });
  }

  return state;
}

// ============================================
// OPERAÇÕES NO TABULEIRO
// ============================================

/**
 * Obtém card por side e slot
 * @param {Object} boardState
 * @param {string} side
 * @param {number} slot
 * @returns {Object|null}
 */
export function getCard(boardState, side, slot) {
  const cards = boardState[side]?.cards || [];
  return cards.find(c => c.slot === slot) || null;
}

/**
 * Obtém card por ID
 * @param {Object} boardState
 * @param {string} id
 * @returns {Object|null}
 */
export function getCardById(boardState, id) {
  for (const side of VALID_SIDES) {
    const card = boardState[side]?.cards?.find(c => c.id === id);
    if (card) return card;
  }
  return null;
}

/**
 * Obtém todos os cards vivos de um lado
 * @param {Object} boardState
 * @param {string} side
 * @returns {Object[]}
 */
export function getCardsVivos(boardState, side) {
  return (boardState[side]?.cards || []).filter(c => c.alive);
}

/**
 * Obtém cards válidos para atacar (lado do turno, vivos)
 * @param {Object} boardState
 * @returns {Object[]}
 */
export function getAtacantesValidos(boardState) {
  return getCardsVivos(boardState, boardState.turno);
}

/**
 * Obtém alvos válidos (lado oposto, vivos)
 * @param {Object} boardState
 * @returns {Object[]}
 */
export function getAlvosValidos(boardState) {
  const ladoOposto = boardState.turno === 'me' ? 'foe' : 'me';
  return getCardsVivos(boardState, ladoOposto);
}

/**
 * Atualiza contadores de vivos
 * @param {Object} boardState
 */
export function atualizarContadores(boardState) {
  boardState.me.vivos = getCardsVivos(boardState, 'me').length;
  boardState.foe.vivos = getCardsVivos(boardState, 'foe').length;
}

/**
 * Alterna turno
 * @param {Object} boardState
 */
export function alternarTurno(boardState) {
  boardState.turno = boardState.turno === 'me' ? 'foe' : 'me';
  boardState.fase = 'selecao_atacante';
}

/**
 * Verifica condições de vitória
 * @param {Object} boardState
 * @returns {string|null} 'me' | 'foe' | 'empate' | null
 */
export function verificarVitoria(boardState) {
  const meVivos = boardState.me.vivos;
  const foeVivos = boardState.foe.vivos;

  if (meVivos === 0 && foeVivos === 0) return 'empate';
  if (meVivos === 0) return 'foe';
  if (foeVivos === 0) return 'me';
  return null;
}

/**
 * Registra ação no histórico
 * @param {Object} boardState
 * @param {Object} acao
 */
export function registrarHistorico(boardState, acao) {
  boardState.historico.push({
    ...acao,
    timestamp: Date.now(),
    turno: boardState.historico.length + 1
  });
}

// ============================================
// SERIALIZAÇÃO (para save/load, network)
// ============================================

/**
 * Serializa estado para JSON (remove referências circulares)
 * @param {Object} boardState
 * @returns {string}
 */
export function serializarBoard(boardState) {
  return JSON.stringify(boardState, null, 2);
}

/**
 * Desserializa e valida estado
 * @param {string} json
 * @returns {Object}
 */
export function desserializarBoard(json) {
  const state = JSON.parse(json);
  const validacao = validarBoardState(state);
  if (!validacao.valido) {
    throw new Error(`Estado inválido: ${validacao.erros.join('; ')}`);
  }
  return state;
}

// ============================================
// VALIDAÇÃO DE AÇÕES
// ============================================

/**
 * Valida se atacante pode atacar
 * @param {Object} boardState
 * @param {string} attackerId
 * @returns {{valido: boolean, erro?: string, atacante?: Object}}
 */
export function validarAtacante(boardState, attackerId) {
  const atacante = getCardById(boardState, attackerId);

  if (!atacante) return { valido: false, erro: 'Atacante não encontrado' };
  if (atacante.side !== boardState.turno) return { valido: false, erro: 'Não é o turno deste guerreiro' };
  if (!atacante.alive) return { valido: false, erro: 'Guerreiro derrotado não pode atacar' };

  return { valido: true, atacante };
}

/**
 * Valida se alvo pode ser atacado
 * @param {Object} boardState
 * @param {string} targetId
 * @returns {{valido: boolean, erro?: string, alvo?: Object}}
 */
export function validarAlvo(boardState, targetId) {
  const alvo = getCardById(boardState, targetId);
  const ladoOposto = boardState.turno === 'me' ? 'foe' : 'me';

  if (!alvo) return { valido: false, erro: 'Alvo não encontrado' };
  if (alvo.side !== ladoOposto) return { valido: false, erro: 'Não pode atacar aliado' };
  if (!alvo.alive) return { valido: false, erro: 'Alvo já foi derrotado' };

  return { valido: true, alvo };
}

