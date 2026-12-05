/**
 * combat.js — Motor de combate (CONTRACT.md §6)
 * Resolução determinística usando atributos REAIS
 */

import { VALID_SIDES } from './contract.js';

/**
 * Resultado de um combate
 * @typedef {Object} CombatResult
 * @property {string} tipo - 'alvo_destruido' | 'atacante_caiu' | 'empate'
 * @property {number} dano - Dano aplicado
 * @property {boolean} alvo_morreu
 * @property {boolean} atacante_morreu
 * @property {boolean} ambos_caem
 * @property {Object} atacante_antes - Snapshot do atacante antes
 * @property {Object} alvo_antes - Snapshot do alvo antes
 * @property {Object} atacante_depois - Snapshot do atacante depois
 * @property {Object} alvo_depois - Snapshot do alvo depois
 */

/**
 * Resolve combate entre atacante e alvo
 * SEMPRE usa atributos REAIS (atk, def, hp, max_hp)
 * @param {Object} atacante - Card do atacante (mutado)
 * @param {Object} alvo - Card do alvo (mutado)
 * @param {string} modo - 'visivel' | 'oculto'
 * @returns {CombatResult}
 */
export function resolverCombate(atacante, alvo, modo = 'visivel') {
  // Snapshots para histórico
  const atacante_antes = { hp: atacante.hp, alive: atacante.alive, revelado: atacante.revelado };
  const alvo_antes = { hp: alvo.hp, alive: alvo.alive, revelado: alvo.revelado };

  // No modo oculto, revelar atributos de ambos no momento do choque
  if (modo === 'oculto') {
    atacante.revelado = true;
    alvo.revelado = true;
  }

  // ATRIBUTOS REAIS (ignorar qualquer display/decoy)
  const atk = atacante.atk;
  const def = alvo.def;

  let resultado;

  if (atk > def) {
    // Alvo recebe dano = atk - def
    const dano = atk - def;
    alvo.hp = Math.max(0, alvo.hp - dano);
    const alvo_morreu = alvo.hp <= 0;
    if (alvo_morreu) alvo.alive = false;

    resultado = {
      tipo: 'alvo_destruido',
      dano,
      alvo_morreu,
      atacante_morreu: false,
      ambos_caem: false
    };
  } else if (atk < def) {
    // Atacante recebe dano = def - atk
    const dano = def - atk;
    atacante.hp = Math.max(0, atacante.hp - dano);
    const atacante_morreu = atacante.hp <= 0;
    if (atacante_morreu) atacante.alive = false;

    resultado = {
      tipo: 'atacante_caiu',
      dano,
      alvo_morreu: false,
      atacante_morreu,
      ambos_caem: false
    };
  } else {
    // Empate: ambos recebem dano = atk (== def)
    const dano = atk;
    atacante.hp = Math.max(0, atacante.hp - dano);
    alvo.hp = Math.max(0, alvo.hp - dano);
    const atacante_morreu = atacante.hp <= 0;
    const alvo_morreu = alvo.hp <= 0;
    if (atacante_morreu) atacante.alive = false;
    if (alvo_morreu) alvo.alive = false;

    resultado = {
      tipo: 'empate',
      dano,
      alvo_morreu,
      atacante_morreu,
      ambos_caem: atacante_morreu && alvo_morreu
    };
  }

  // Snapshots finais
  const atacante_depois = { hp: atacante.hp, alive: atacante.alive, revelado: atacante.revelado };
  const alvo_depois = { hp: alvo.hp, alive: alvo.alive, revelado: alvo.revelado };

  return {
    ...resultado,
    atacante_antes,
    alvo_antes,
    atacante_depois,
    alvo_depois
  };
}

/**
 * Gera descrição textual do resultado (para UI/log)
 * @param {CombatResult} resultado
 * @param {Object} atacante
 * @param {Object} alvo
 * @returns {string}
 */
export function descreverResultado(resultado, atacante, alvo) {
  const nomeAtk = atacante.nome_criatura || atacante.id.slice(0, 8);
  const nomeDef = alvo.nome_criatura || alvo.id.slice(0, 8);

  switch (resultado.tipo) {
    case 'alvo_destruido':
      return `${nomeAtk} (ATK ${atacante.atk}) ataca ${nomeDef} (DEF ${alvo.def}): ${resultado.dano} de dano — Alvo destruído!${resultado.alvo_morreu ? ' 💀' : ''}`;
    case 'atacante_caiu':
      return `${nomeAtk} (ATK ${atacante.atk}) ataca ${nomeDef} (DEF ${alvo.def}): Ataque falhou — Atacante caiu (${resultado.dano} de dano)!${resultado.atacante_morreu ? ' 💀' : ''}`;
    case 'empate':
      return `${nomeAtk} (ATK ${atacante.atk}) ataca ${nomeDef} (DEF ${alvo.def}): Empate — Ambos recebem ${resultado.dano} de dano!${resultado.ambos_caem ? ' 💀💀' : ''}`;
    default:
      return 'Resultado desconhecido';
  }
}

/**
 * Verifica se um card pode ser selecionado como atacante
 * @param {Object} card
 * @param {string} turnoAtual
 * @returns {{valido: boolean, motivo?: string}}
 */
export function podeAtacar(card, turnoAtual) {
  if (!card) return { valido: false, motivo: 'Card inexistente' };
  if (card.side !== turnoAtual) return { valido: false, motivo: 'Não é seu turno' };
  if (!card.alive) return { valido: false, motivo: 'Guerreiro derrotado' };
  return { valido: true };
}

/**
 * Verifica se um card pode ser selecionado como alvo
 * @param {Object} card
 * @param {string} turnoAtual
 * @returns {{valido: boolean, motivo?: string}}
 */
export function podeSerAlvo(card, turnoAtual) {
  if (!card) return { valido: false, motivo: 'Card inexistente' };
  const ladoOposto = turnoAtual === 'me' ? 'foe' : 'me';
  if (card.side !== ladoOposto) return { valido: false, motivo: 'Não pode atacar aliado' };
  if (!card.alive) return { valido: false, motivo: 'Alvo já derrotado' };
  return { valido: true };
}

/**
 * IA simples para turno do oponente (foe)
 * Estratégia: maior ATK ataca alvo mais fraco que vence; senão aleatório
 * @param {Object} boardState
 * @returns {{atacante: Object, alvo: Object} | null}
 */
export function escolherJogadaIA(boardState) {
  const atacantes = boardState.foe.cards.filter(c => c.alive);
  const alvos = boardState.me.cards.filter(c => c.alive);

  if (atacantes.length === 0 || alvos.length === 0) return null;

  // Atacante: maior ATK
  const atacante = atacantes.reduce((max, c) => c.atk > max.atk ? c : max);

  // Alvo: primeiro com DEF < ATK do atacante (que ele vence)
  let alvo = alvos.find(c => c.def < atacante.atk);

  // Se nenhum, alvo aleatório
  if (!alvo) {
    alvo = alvos[Math.floor(Math.random() * alvos.length)];
  }

  return { atacante, alvo };
}

/**
 * Executa turno completo da IA
 * @param {Object} boardState
 * @returns {CombatResult | null}
 */
export function executarTurnoIA(boardState) {
  const jogada = escolherJogadaIA(boardState);
  if (!jogada) return null;

  const { atacante, alvo } = jogada;
  const resultado = resolverCombate(atacante, alvo, boardState.modo);

  return resultado;
}

export { resolverCombate as default };