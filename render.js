/**
 * render.js — Renderização do tabuleiro e tokens
 * Adapta o index.html existente para usar a arquitetura nova
 */

import { gridToPercent, SLOT_POSITIONS } from '../core/board.js';
import { getCardsParaRender, getStatusMessage, isMinhaVez } from '../core/game.js';

// Região do tabuleiro sobre a imagem (em % da imagem) - do index.html original
const BOARD_REGION = { x: 24.2, y: 22.8, w: 53.6, h: 53.4 };
const COLS = 6, ROWS = 6;

let wrapEl = null;
let gridEl = null;
let mapImgEl = null;

/**
 * Inicializa renderizador
 * @param {HTMLElement} wrap - Container principal (#wrap)
 * @param {HTMLElement} grid - Grid container (#grid)
 * @param {HTMLImageElement} img - Imagem do mapa
 */
export function initRenderer(wrap, grid, img) {
  wrapEl = wrap;
  gridEl = grid;
  mapImgEl = img;
}

/**
 * Desenha tabuleiro completo
 * @param {Object} boardRegion - {x, y, w, h} em % (override opcional)
 */
export function drawBoard(boardRegion = BOARD_REGION) {
  if (!gridEl) return;

  gridEl.innerHTML = '';
  const state = getCardsParaRender ? getCardsParaRender('me').concat(getCardsParaRender('foe')) : [];

  // Se game.js não estiver carregado, usar estado global
  const allCards = [...(window.__gameState?.me?.cards || []), ...(window.__gameState?.foe?.cards || [])];

  for (const card of allCards) {
    if (!card.alive) continue;

    const pos = SLOT_POSITIONS[card.side][card.slot];
    if (!pos) continue;

    const pct = gridToPercent(pos.row, pos.col, boardRegion);

    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.style.cssText = `left:${pct.left}%;top:${pct.top}%;width:${pct.width}%;height:${pct.height}%`;

    const token = document.createElement('div');
    token.className = `tok ${card.side}${card.selecionado ? ' sel' : ''}`;

    // Mostrar atributos conforme modo e revelação
    let atkDisplay = '?';
    let defDisplay = '?';

    if (!card.oculto || card.revelado) {
      atkDisplay = card.atk;
      defDisplay = card.def;
    }

    token.innerHTML = `
      <span class="e">${getEmoji(card)}</span>
      <span>${atkDisplay}/${defDisplay}</span>
    `;

    // Cursor e interação
    if (card.podeAtacar) {
      token.style.cursor = 'pointer';
      token.title = 'Clique para selecionar como atacante';
    } else if (card.podeSerAlvo) {
      token.style.cursor = 'crosshair';
      token.title = 'Clique para atacar';
    } else {
      token.style.cursor = 'default';
    }

    token.onclick = () => handleTokenClick(card);
    cell.appendChild(token);
    gridEl.appendChild(cell);
  }

  // Atualizar placar
  updateScore();
}

/**
 * Obtém emoji para card (fallback se não tiver asset_ref)
 */
function getEmoji(card) {
  if (card.asset_ref && card.asset_ref.startsWith('data:image/svg')) {
    // Para SVG inline, retornar texto simples
    return '⚔️';
  }
  const emojis = ['🐺','🦅','🐍','🦂','🐗','🦉','🐻','🦈','🐊','🦁','🐉'];
  return emojis[card.slot % emojis.length];
}

/**
 * Handle click em token (delegado para game.js via callbacks)
 * @param {Object} card
 */
function handleTokenClick(card) {
  if (window.__gameCallbacks) {
    if (card.podeAtacar) {
      window.__gameCallbacks.onAttackerSelect(card.id);
    } else if (card.podeSerAlvo) {
      window.__gameCallbacks.onTargetSelect(card.id);
    }
  }
}

/**
 * Atualiza placar
 */
function updateScore() {
  const scoreEl = document.getElementById('score');
  const msgEl = document.getElementById('msg');

  if (window.__gameState) {
    const me = window.__gameState.me?.vivos || 0;
    const foe = window.__gameState.foe?.vivos || 0;
    if (scoreEl) scoreEl.textContent = `Você ${me} × ${foe} Rival  `;
    if (msgEl) msgEl.textContent = getStatusMessage();
  }
}

/**
 * Animação de hit em token
 * @param {string} side - 'me' | 'foe'
 * @param {number} slot
 * @param {string} tipo - 'hit' | 'miss' | 'destroy'
 */
export function animateHit(side, slot, tipo = 'hit') {
  if (!gridEl) return;

  const tokens = gridEl.querySelectorAll(`.tok.${side}`);
  const token = tokens[slot];
  if (!token) return;

  token.classList.add('hit');
  setTimeout(() => token.classList.remove('hit'), 400);
}

/**
 * Mostra mensagem na UI
 * @param {string} texto
 */
export function showMessage(texto) {
  const msgEl = document.getElementById('msg');
  if (msgEl) msgEl.textContent = texto;
}

/**
 * Toggle debug grid
 */
export function toggleDebug() {
  if (wrapEl) wrapEl.classList.toggle('dbg');
}

/**
 * Redesenha apenas tokens modificados (otimização)
 * @param {Object[]} cards - Cards que mudaram
 */
export function drawPartial(cards) {
  if (!gridEl) return;

  for (const card of cards) {
    if (!card.alive) {
      // Remover token morto
      const tokens = gridEl.querySelectorAll(`.tok.${card.side}`);
      if (tokens[card.slot]) {
        tokens[card.slot].remove();
      }
    } else {
      // Atualizar token existente
      const tokens = gridEl.querySelectorAll(`.tok.${card.side}`);
      const token = tokens[card.slot];
      if (token) {
        let atkDisplay = '?', defDisplay = '?';
        if (!card.oculto || card.revelado) {
          atkDisplay = card.atk; defDisplay = card.def;
        }
        token.innerHTML = `<span class="e">${getEmoji(card)}</span><span>${atkDisplay}/${defDisplay}</span>`;
        token.classList.toggle('sel', card.selecionado);
      }
    }
  }
  updateScore();
}