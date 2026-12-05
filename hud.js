/**
 * hud.js — Heads-Up Display: mensagens, placar, indicadores de modo
 */

let msgEl = null;
let scoreEl = null;
let modeEl = null;
let turnEl = null;

/**
 * Inicializa HUD
 */
export function initHUD() {
  msgEl = document.getElementById('msg');
  scoreEl = document.getElementById('score');

  // Criar elementos extras se não existirem
  if (!modeEl) {
    modeEl = document.createElement('div');
    modeEl.id = 'mode-indicator';
    modeEl.style.cssText = 'font-size:0.8rem;color:var(--gold);margin:4px 0;';
    const header = document.querySelector('header');
    if (header && msgEl) {
      header.insertBefore(modeEl, msgEl.nextSibling);
    }
  }

  if (!turnEl) {
    turnEl = document.createElement('div');
    turnEl.id = 'turn-indicator';
    turnEl.style.cssText = 'font-size:0.85rem;font-weight:bold;';
    const header = document.querySelector('header');
    if (header && modeEl) {
      header.insertBefore(turnEl, modeEl.nextSibling);
    }
  }
}

/**
 * Atualiza indicador de modo
 * @param {string} modo - 'visivel' | 'oculto'
 */
export function setMode(modo) {
  if (modeEl) {
    modeEl.textContent = modo === 'visivel'
      ? '👁️ Modo: Perigo Real (Visível)'
      : '🕵️ Modo: Oculto / Aleatório';
    modeEl.style.color = modo === 'visivel' ? 'var(--gold)' : 'var(--me)';
  }
}

/**
 * Atualiza indicador de turno
 * @param {string} turno - 'me' | 'foe'
 * @param {string} fase
 */
export function setTurn(turno, fase) {
  if (turnEl) {
    const labels = {
      me: '🎮 Sua vez',
      foe: '🤖 Vez do rival'
    };
    const phaseLabels = {
      selecao_atacante: '— Escolha atacante',
      selecao_alvo: '— Escolha alvo',
      resolucao: '— Resolvendo...',
      fim: '— Fim de turno'
    };
    turnEl.textContent = `${labels[turno] || turno} ${phaseLabels[fase] || ''}`;
    turnEl.style.color = turno === 'me' ? 'var(--me)' : 'var(--foe)';
  }
}

/**
 * Mostra mensagem principal
 * @param {string} texto
 * @param {string} tipo - 'info' | 'success' | 'error' | 'warning'
 */
export function showMessage(texto, tipo = 'info') {
  if (msgEl) {
    msgEl.textContent = texto;
    msgEl.style.color =
      tipo === 'success' ? 'var(--me)' :
      tipo === 'error' ? 'var(--foe)' :
      tipo === 'warning' ? 'var(--gold)' : 'var(--gold)';
  }
}

/**
 * Atualiza placar
 * @param {number} meVivos
 * @param {number} foeVivos
 */
export function updateScore(meVivos, foeVivos) {
  if (scoreEl) {
    scoreEl.textContent = `Você ${meVivos} × ${foeVivos} Rival  `;
  }
}

/**
 * Mostra log de combate na área de mensagens (temporário)
 * @param {string} texto
 */
export function showCombatLog(texto) {
  showMessage(texto, 'info');
}

/**
 * Mostra tela de fim de jogo
 * @param {string} vencedor - 'me' | 'foe' | 'empate'
 */
export function showGameOver(vencedor) {
  const mensagens = {
    me: { texto: '🏆 VITÓRIA! As ruínas são suas!', tipo: 'success' },
    foe: { texto: '💀 DERROTA. O rival dominou o tabuleiro.', tipo: 'error' },
    empate: { texto: '⚖️ EMPATE. Ambos os lados caíram.', tipo: 'warning' }
  };

  const msg = mensagens[vencedor] || { texto: 'Fim de jogo', tipo: 'info' };
  showMessage(msg.texto, msg.tipo);

  if (turnEl) turnEl.textContent = '— Fim de partida';
}

/**
 * Mostra estado de carregamento
 * @param {string} texto
 */
export function showLoading(texto = 'Carregando...') {
  showMessage(texto, 'info');
}

/**
 * Limpa mensagens
 */
export function clearMessages() {
  if (msgEl) msgEl.textContent = '';
}