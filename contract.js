/**
 * contract.js — Validação de schema, constantes e tipos do jogo
 * Fonte da verdade: CONTRACT.md
 */

// ============================================
// CONSTANTES DE BALANCEAMENTO (CONTRACT.md §3)
// ============================================

export const BALANCE_CONSTANTS = {
  BASE_HP: 50,
  HP_PER_LEVEL: 12,
  ATK_BASE: 5,
  DEF_BASE: 5,
  STAT_PER_LEVEL: 3.5,
  MAX_ATK: 50,
  MAX_DEF: 50,
  MAX_HP: 200,
  MIN_STAT: 1,
  CARDS_PER_PLAYER: 11,
  TOTAL_SLOTS: 22,
  GRID_COLS: 6,
  GRID_ROWS: 6
};

export const POSTURA_MOD = {
  'Ofensiva':     { atk: 1.35, def: 0.70, hp: 0.90 },
  'Defensiva':    { atk: 0.70, def: 1.35, hp: 1.10 },
  'Equilibrada':  { atk: 1.00, def: 1.00, hp: 1.00 },
  'Furtiva':      { atk: 1.20, def: 0.80, hp: 0.95 },
  'Agressiva':    { atk: 1.50, def: 0.60, hp: 0.85 }
};

export const VALID_POSTURAS = Object.keys(POSTURA_MOD);
export const VALID_CLASSES = ['Predador', 'Guardião', 'Místico', 'Berserker', 'Arcanista'];
export const VALID_SIDES = ['me', 'foe'];
export const VALID_MODOS = ['visivel', 'oculto'];
export const VALID_PHASES = ['selecao_atacante', 'selecao_alvo', 'resolucao', 'fim'];

// ============================================
// SCHEMA DE VALIDAÇÃO (CONTRACT.md §2)
// ============================================

export const CARD_SCHEMA = {
  id: { type: 'string', required: true, pattern: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i },
  nome_criatura: { type: 'string', required: true, min: 1, max: 50 },
  classe: { type: 'string', required: true, enum: VALID_CLASSES },
  nivel_perigo: { type: 'number', required: true, min: 1, max: 10, integer: true },
  postura: { type: 'string', required: true, enum: VALID_POSTURAS },
  atk: { type: 'number', required: true, min: 1, max: 50, integer: true },
  def: { type: 'number', required: true, min: 1, max: 50, integer: true },
  hp: { type: 'number', required: true, min: 0, max: 200, integer: true },
  max_hp: { type: 'number', required: true, min: 1, max: 200, integer: true },
  oculto: { type: 'boolean', required: true },
  revelado: { type: 'boolean', required: true },
  asset_ref: { type: 'string', required: true },
  side: { type: 'string', required: true, enum: VALID_SIDES },
  alive: { type: 'boolean', required: true },
  slot: { type: 'number', required: true, min: 0, max: 10, integer: true }
};

export const BOARD_STATE_SCHEMA = {
  turno: { type: 'string', required: true, enum: VALID_SIDES },
  fase: { type: 'string', required: true, enum: VALID_PHASES },
  me: { type: 'object', required: true },
  foe: { type: 'object', required: true },
  modo: { type: 'string', required: true, enum: VALID_MODOS },
  historico: { type: 'array', required: true },
  vencedor: { type: ['string', 'null'], required: true, enum: ['me', 'foe', 'empate', null] }
};

// ============================================
// FUNÇÕES DE VALIDAÇÃO
// ============================================

export function validarCard(card, context = '') {
  const erros = [];

  for (const [campo, regras] of Object.entries(CARD_SCHEMA)) {
    const valor = card[campo];

    if (regras.required && (valor === undefined || valor === null)) {
      erros.push(`${context}${campo}: obrigatório`);
      continue;
    }
    if (valor === undefined) continue;

    if (regras.type === 'string' && typeof valor !== 'string') {
      erros.push(`${context}${campo}: deve ser string`);
    }
    if (regras.type === 'number' && typeof valor !== 'number') {
      erros.push(`${context}${campo}: deve ser number`);
    }
    if (regras.type === 'boolean' && typeof valor !== 'boolean') {
      erros.push(`${context}${campo}: deve ser boolean`);
    }
    if (regras.integer && !Number.isInteger(valor)) {
      erros.push(`${context}${campo}: deve ser inteiro`);
    }
    if (regras.min !== undefined && valor < regras.min) {
      erros.push(`${context}${campo}: mínimo ${regras.min}`);
    }
    if (regras.max !== undefined && valor > regras.max) {
      erros.push(`${context}${campo}: máximo ${regras.max}`);
    }
    if (regras.enum && !regras.enum.includes(valor)) {
      erros.push(`${context}${campo}: valor inválido (esperado: ${regras.enum.join(', ')})`);
    }
    if (regras.pattern && !regras.pattern.test(valor)) {
      erros.push(`${context}${campo}: formato inválido`);
    }
  }

  // Invariante: hp <= max_hp
  if (card.hp !== undefined && card.max_hp !== undefined && card.hp > card.max_hp) {
    erros.push(`${context}hp: não pode exceder max_hp`);
  }

  // Invariante: alive === (hp > 0)
  if (card.alive !== undefined && card.hp !== undefined) {
    const expectedAlive = card.hp > 0;
    if (card.alive !== expectedAlive) {
      erros.push(`${context}alive: inconsistente com hp (hp=${card.hp} => alive=${expectedAlive})`);
    }
  }

  return { valido: erros.length === 0, erros };
}

export function validarDeck(deck, side) {
  const erros = [];

  if (!Array.isArray(deck)) {
    return { valido: false, erros: ['Deck deve ser array'] };
  }

  if (deck.length !== BALANCE_CONSTANTS.CARDS_PER_PLAYER) {
    erros.push(`Deck deve ter exatamente ${BALANCE_CONSTANTS.CARDS_PER_PLAYER} cards (tem ${deck.length})`);
  }

  const slotsUsados = new Set();
  deck.forEach((card, i) => {
    const r = validarCard(card, `card[${i}].`);
    if (!r.valido) erros.push(...r.erros);

    if (card.side !== side) {
      erros.push(`card[${i}]: side deve ser '${side}'`);
    }

    if (card.slot !== undefined) {
      if (slotsUsados.has(card.slot)) {
        erros.push(`card[${i}]: slot ${card.slot} duplicado`);
      }
      slotsUsados.add(card.slot);
    }
  });

  // Verificar slots 0-10 todos presentes
  for (let s = 0; s < BALANCE_CONSTANTS.CARDS_PER_PLAYER; s++) {
    if (!slotsUsados.has(s)) {
      erros.push(`Slot ${s} ausente no deck`);
    }
  }

  return { valido: erros.length === 0, erros };
}

export function validarBoardState(state) {
  const erros = [];

  for (const [campo, regras] of Object.entries(BOARD_STATE_SCHEMA)) {
    const valor = state[campo];
    if (regras.required && (valor === undefined || valor === null)) {
      erros.push(`${campo}: obrigatório`);
    }
  }

  if (state.me) {
    const r = validarDeck(state.me.cards || [], 'me');
    if (!r.valido) erros.push(...r.erros.map(e => `me: ${e}`));
  }
  if (state.foe) {
    const r = validarDeck(state.foe.cards || [], 'foe');
    if (!r.valido) erros.push(...r.erros.map(e => `foe: ${e}`));
  }

  return { valido: erros.length === 0, erros };
}

// ============================================
// UTILITÁRIOS
// ============================================

export function gerarUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export function criarCardVazio(side, slot) {
  return {
    id: gerarUUID(),
    nome_criatura: '',
    classe: 'Equilibrada',
    nivel_perigo: 1,
    postura: 'Equilibrada',
    atk: 5,
    def: 5,
    hp: 50,
    max_hp: 50,
    oculto: false,
    revelado: true,
    asset_ref: '',
    side,
    alive: true,
    slot
  };
}

export function clamp(valor, min, max) {
  return Math.max(min, Math.min(max, valor));
}