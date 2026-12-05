/**
 * interaction.js — Interação do usuário (cliques, seleção, feedback)
 * Conecta UI aos callbacks do game.js
 */

import {
  selecionarAtacante,
  selecionarAlvo,
  cancelarSelecao,
  novaPartida,
  isMinhaVez
} from '../core/game.js';
import { drawBoard, showMessage, animateHit } from './render.js';

// Estado local da UI
let uiState = {
  attackerSelected: null,
  awaitingTarget: false
};

/**
 * Inicializa listeners de UI
 */
export function initInteraction() {
  // Botão nova partida
  const newBtn = document.getElementById('new');
  if (newBtn) {
    newBtn.onclick = () => iniciarNovaPartida();
  }

  // Botão debug grid
  const dbgBtn = document.getElementById('dbg');
  if (dbgBtn) {
    dbgBtn.onclick = () => {
      const wrap = document.getElementById('wrap');
      if (wrap) wrap.classList.toggle('dbg');
    };
  }

  // Tecla G para debug
  document.addEventListener('keydown', (e) => {
    if (e.key === 'g' || e.key === 'G') {
      const wrap = document.getElementById('wrap');
      if (wrap) wrap.classList.toggle('dbg');
    }
    if (e.key === 'Escape') {
      cancelarSelecaoUI();
    }
  });

  // Registrar callbacks no game.js
  window.__gameCallbacks = {
    onAttackerSelect: handleAttackerSelect,
    onTargetSelect: handleTargetSelect
  };

  // Iniciar primeira partida
  iniciarNovaPartida();
}

/**
 * Inicia nova partida com decks mock
 */
async function iniciarNovaPartida() {
  showMessage('Iniciando nova partida...');

  try {
    // Usar seed baseada em timestamp para variabilidade
    const seed = `game_${Date.now()}`;
    await novaPartida({
      seed,
      modo: 'oculto' // Default: modo oculto para mais diversão
    });

    // Sincronizar estado global para render.js
    window.__gameState = getGameState();

    drawBoard();
    showMessage('Sua vez: escolha um guerreiro azul.');
  } catch (err) {
    showMessage(`Erro: ${err.message}`);
    console.error(err);
  }
}

/**
 * Handler: jogador selecionou atacante
 * @param {string} cardId
 */
function handleAttackerSelect(cardId) {
  if (!isMinhaVez()) return;

  const result = selecionarAtacante(cardId);

  if (result.sucesso) {
    uiState.attackerSelected = cardId;
    uiState.awaitingTarget = true;
    showMessage('Agora escolha qual rival atacar.');
    drawBoard(); // Redesenhar para mostrar seleção
  } else {
    showMessage(result.erro || 'Seleção inválida');
  }
}

/**
 * Handler: jogador selecionou alvo
 * @param {string} cardId
 */
function handleTargetSelect(cardId) {
  if (!uiState.awaitingTarget) return;

  const result = selecionarAlvo(cardId);

  uiState.attackerSelected = null;
  uiState.awaitingTarget = false;

  if (result.sucesso) {
    const { resultado, fimDeJogo, vencedor } = result;

    // Animação de hit
    // TODO: determinar side/slot do alvo para animateHit

    if (fimDeJogo) {
      // drawBoard() já chamado via callback onStateChange
    } else {
      drawBoard();
    }
  } else {
    showMessage(result.erro || 'Alvo inválido');
    drawBoard();
  }
}

/**
 * Cancela seleção via UI (botão Escape ou clique fora)
 */
export function cancelarSelecaoUI() {
  if (uiState.awaitingTarget) {
    cancelarSelecao();
    uiState.attackerSelected = null;
    uiState.awaitingTarget = false;
    drawBoard();
  }
}

/**
 * Obtém estado do jogo (para sincronização)
 */
function getGameState() {
  // Acessar estado interno do game.js
  return window._gameState || null;
}

/**
 * Configura seed personalizada para nova partida (para testes)
 * @param {string} seed
 * @param {string} modo
 */
export function novaPartidaComSeed(seed, modo = 'oculto') {
  return novaPartida({ seed, modo });
}