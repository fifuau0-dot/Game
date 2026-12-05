/**
 * game.js — Loop principal do jogo, fases, controle de turno
 * Orquestra board, combat, deck
 */

import {
  criarPartida,
  getAtacantesValidos,
  getAlvosValidos,
  getCardById,
  validarAtacante,
  validarAlvo,
  alternarTurno,
  verificarVitoria,
  atualizarContadores,
  registrarHistorico,
  VALID_PHASES
} from './board.js';
import { resolverCombate, descreverResultado, executarTurnoIA } from './combat.js';
import { gerarDeckMock } from './deck.js';

// ============================================
// ESTADO DO JOGO (Singleton por partida)
// ============================================

let gameState = null;
let callbacks = {
  onStateChange: null,
  onMessage: null,
  onCombatLog: null,
  onTurnChange: null,
  onGameEnd: null
};

/**
 * Inicializa nova partida
 * @param {Object} options - { deckMe?, deckFoe?, modo, seed? }
 * @returns {Object} gameState
 */
export function novaPartida(options = {}) {
  const {
    deckMe,
    deckFoe,
    modo = 'visivel',
    seed = 'default_seed_' + Date.now()
  } = options;

  // Usar decks mock se não fornecidos
  const finalDeckMe = deckMe || gerarDeckMock(seed + '_me', 'me', modo);
  const finalDeckFoe = deckFoe || gerarDeckMock(seed + '_foe', 'foe', modo);

  gameState = criarPartida(finalDeckMe, finalDeckFoe, modo);

  notificarMudanca();
  callback('onMessage', 'Nova partida iniciada. Sua vez: escolha um guerreiro.');

  return gameState;
}

/**
 * Retorna estado atual
 * @returns {Object|null}
 */
export function getState() {
  return gameState;
}

/**
 * Registra callbacks de UI
 * @param {Object} cb
 */
export function setCallbacks(cb) {
  callbacks = { ...callbacks, ...cb };
}

/**
 * Notifica listeners de mudança de estado
 */
function notificarMudanca() {
  if (callbacks.onStateChange) {
    callbacks.onStateChange({ ...gameState });
  }
}

function callback(nome, ...args) {
  if (callbacks[nome]) callbacks[nome](...args);
}

// ============================================
// AÇÕES DO JOGADOR
// ============================================

/**
 * Seleciona atacante (fase 1)
 * @param {string} cardId
 * @returns {{sucesso: boolean, erro?: string, atacante?: Object}}
 */
export function selecionarAtacante(cardId) {
  if (!gameState) return { sucesso: false, erro: 'Nenhuma partida ativa' };
  if (gameState.fase !== 'selecao_atacante') {
    return { sucesso: false, erro: `Fase inválida: ${gameState.fase}` };
  }
  if (gameState.turno !== 'me') {
    return { sucesso: false, erro: 'Não é sua vez' };
  }

  const validacao = validarAtacante(gameState, cardId);
  if (!validacao.valido) {
    return { sucesso: false, erro: validacao.erro };
  }

  // Marcar como selecionado (poderia usar flag no card ou variável externa)
  gameState.atacanteSelecionado = cardId;
  gameState.fase = 'selecao_alvo';

  notificarMudanca();
  callback('onMessage', 'Agora escolha o alvo inimigo.');

  return { sucesso: true, atacante: validacao.atacante };
}

/**
 * Seleciona alvo e resolve combate (fase 2→3)
 * @param {string} cardId
 * @returns {{sucesso: boolean, erro?: string, resultado?: Object}}
 */
export function selecionarAlvo(cardId) {
  if (!gameState) return { sucesso: false, erro: 'Nenhuma partida ativa' };
  if (gameState.fase !== 'selecao_alvo') {
    return { sucesso: false, erro: `Fase inválida: ${gameState.fase}` };
  }
  if (!gameState.atacanteSelecionado) {
    return { sucesso: false, erro: 'Nenhum atacante selecionado' };
  }

  const validacaoAlvo = validarAlvo(gameState, cardId);
  if (!validacaoAlvo.valido) {
    return { sucesso: false, erro: validacaoAlvo.erro };
  }

  const atacante = getCardById(gameState, gameState.atacanteSelecionado);
  const alvo = validacaoAlvo.alvo;

  // FASE: resolucao
  gameState.fase = 'resolucao';

  // Resolver combate
  const resultado = resolverCombate(atacante, alvo, gameState.modo);

  // Log descritivo
  const descricao = descreverResultado(resultado, atacante, alvo);
  callback('onCombatLog', descricao);
  callback('onMessage', descricao);

  // Registrar no histórico
  registrarHistorico(gameState, {
    tipo: 'combate',
    atacante: { id: atacante.id, nome: atacante.nome_criatura, side: atacante.side },
    alvo: { id: alvo.id, nome: alvo.nome_criatura, side: alvo.side },
    resultado: resultado.tipo,
    dano: resultado.dano
  });

  // Atualizar contadores
  atualizarContadores(gameState);

  // Limpar seleção
  gameState.atacanteSelecionado = null;

  // Verificar vitória
  const vencedor = verificarVitoria(gameState);
  if (vencedor) {
    gameState.vencedor = vencedor;
    gameState.fase = 'fim';
    notificarMudanca();
    finalizarPartida(vencedor);
    return { sucesso: true, resultado, fimDeJogo: true, vencedor };
  }

  // Turno do oponente (IA)
  gameState.fase = 'fim';
  notificarMudanca();

  // Pequeno delay antes do turno da IA
  setTimeout(() => executarTurnoOponente(), 800);

  return { sucesso: true, resultado };
}

/**
 * Executa turno do oponente (IA)
 */
function executarTurnoOponente() {
  if (!gameState || gameState.vencedor) return;

  gameState.turno = 'foe';
  gameState.fase = 'resolucao';
  callback('onTurnChange', 'foe');
  callback('onMessage', 'Turno do rival...');
  notificarMudanca();

  const resultado = executarTurnoIA(gameState);

  if (resultado) {
    const atacante = getCardById(gameState, gameState.historico[gameState.historico.length - 1]?.atacante?.id);
    const alvo = getCardById(gameState, gameState.historico[gameState.historico.length - 1]?.alvo?.id);

    if (atacante && alvo) {
      const descricao = `Rival: ${descreverResultado(resultado, atacante, alvo)}`;
      callback('onCombatLog', descricao);
      callback('onMessage', descricao);
    }

    atualizarContadores(gameState);

    const vencedor = verificarVitoria(gameState);
    if (vencedor) {
      gameState.vencedor = vencedor;
      gameState.fase = 'fim';
      notificarMudanca();
      finalizarPartida(vencedor);
      return;
    }
  }

  // Voltar turno para jogador
  gameState.turno = 'me';
  gameState.fase = 'selecao_atacante';
  callback('onTurnChange', 'me');
  callback('onMessage', 'Sua vez: escolha um guerreiro.');
  notificarMudanca();
}

/**
 * Finaliza partida
 * @param {string} vencedor - 'me' | 'foe' | 'empate'
 */
function finalizarPartida(vencedor) {
  const mensagens = {
    me: '🏆 Vitória! Você dominou as ruínas.',
    foe: '💀 Derrota. O rival dominou o tabuleiro.',
    empate: '⚖️ Empate. Ambos os lados caíram.'
  };

  callback('onMessage', mensagens[vencedor] || 'Fim de jogo');
  callback('onGameEnd', vencedor);
}

// ============================================
// UTILITÁRIOS
// ============================================

/**
 * Cancela seleção de atacante (volta para fase 1)
 */
export function cancelarSelecao() {
  if (!gameState) return;
  if (gameState.fase === 'selecao_alvo') {
    gameState.atacanteSelecionado = null;
    gameState.fase = 'selecao_atacante';
    callback('onMessage', 'Sua vez: escolha um guerreiro.');
    notificarMudanca();
  }
}

/**
 * Obtém cards para renderização (com info de seleção)
 * @param {string} side
 * @returns {Object[]}
 */
export function getCardsParaRender(side) {
  if (!gameState) return [];
  return gameState[side].cards.map(card => ({
    ...card,
    selecionado: card.id === gameState.atacanteSelecionado,
    turnoAtual: gameState.turno,
    podeAtacar: side === gameState.turno && card.alive,
    podeSerAlvo: side !== gameState.turno && card.alive && gameState.fase === 'selecao_alvo'
  }));
}

/**
 * Verifica se é turno do jogador
 * @returns {boolean}
 */
export function isMinhaVez() {
  return gameState && gameState.turno === 'me' && !gameState.vencedor;
}

/**
 * Obtém mensagem de status atual
 * @returns {string}
 */
export function getStatusMessage() {
  if (!gameState) return 'Nenhuma partida ativa';
  if (gameState.vencedor) {
    return gameState.vencedor === 'me' ? 'Vitória!' :
           gameState.vencedor === 'foe' ? 'Derrota' : 'Empate';
  }
  return `Turno: ${gameState.turno === 'me' ? 'Você' : 'Rival'} | Fase: ${gameState.fase}`;
}

// ============================================
// EXPORTS PARA TESTES
// ============================================

export {
  gameState as _gameState, // Para testes apenas
  callbacks as _callbacks
};