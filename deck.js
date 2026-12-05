/**
 * deck.js — Criação e validação de decks (exatamente 11 cards)
 * Implementação do CONTRACT.md §2, §7
 */

import {
  BALANCE_CONSTANTS,
  VALID_CLASSES,
  VALID_POSTURAS,
  VALID_SIDES,
  validarCard,
  validarDeck,
  gerarUUID,
  criarCardVazio
} from './contract.js';
import { calcularAtributos, verificarBalanceamento } from './balance.js';

// ============================================
// DADOS PARA MOCK/GERAÇÃO (CONTRACT.md §7.3)
// ============================================

export const MOCK_CLASSES = VALID_CLASSES;
export const MOCK_POSTURAS = VALID_POSTURAS;
export const MOCK_NOMES = [
  'Lobo das Sombras', 'Águia de Ferro', 'Serpente Venenosa', 'Escorpião de Aço',
  'Javali Blindado', 'Coruja Sábia', 'Urso das Cavernas', 'Tubarão Terreno',
  'Crocodilo Antigo', 'Leão Celestial', 'Dragão Primordial'
];

// ============================================
// HASH DETERMINÍSTICO PARA MOCK
// ============================================

/**
 * Hash simples para seed determinístico
 * @param {string} str
 * @returns {number}
 */
function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * PRNG determinístico (Mulberry32)
 * @param {number} seed
 * @returns {Function} função que retorna 0-1
 */
export function mulberry32(seed) {
  let t = seed >>> 0;
  return function() {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Cria PRNG a partir de string seed
 * @param {string} seedStr
 * @returns {Function}
 */
export function criarPRNG(seedStr) {
  return mulberry32(hashCode(seedStr));
}

// ============================================
// MOCK: ANÁLISE DE FOTO (OFFLINE)
// ============================================

/**
 * Simula análise de foto determinística
 * @param {string|number} seed - Seed ou hash da imagem
 * @returns {Object} {nivel_perigo, classe, postura, nome_criatura, confianca}
 */
export function mockAnalyzePhoto(seed) {
  const rnd = typeof seed === 'function' ? seed : criarPRNG(String(seed));

  return {
    nivel_perigo: 1 + Math.floor(rnd() * 10),
    classe: MOCK_CLASSES[Math.floor(rnd() * MOCK_CLASSES.length)],
    postura: MOCK_POSTURAS[Math.floor(rnd() * MOCK_POSTURAS.length)],
    nome_criatura: MOCK_NOMES[Math.floor(rnd() * MOCK_NOMES.length)],
    confianca: 0.85 + rnd() * 0.1 // 0.85-0.95
  };
}

/**
 * Gera placeholder SVG determinístico para um card
 * @param {Object} card
 * @param {number} seed
 * @returns {string} SVG data URL
 */
export function mockGenerateVisual(card, seed) {
  const rnd = criarPRNG(String(seed) + card.id);
  const hue = Math.floor(rnd() * 360);
  const sat = 50 + Math.floor(rnd() * 30);
  const light = 30 + Math.floor(rnd() * 20);
  const bgHue = (hue + 180) % 360;

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280" width="200" height="280">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="hsl(${bgHue}, ${sat}%, ${light}%)"/>
      <stop offset="100%" stop-color="hsl(${hue}, ${sat}%, ${light - 10}%)"/>
    </linearGradient>
  </defs>
  <rect width="200" height="280" fill="url(#bg)" rx="12"/>
  <circle cx="100" cy="100" r="50" fill="hsl(${hue}, 60%, 40%)" opacity="0.3"/>
  <text x="100" y="110" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="white" opacity="0.9">${card.nome_criatura}</text>
  <text x="100" y="130" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="white" opacity="0.7">${card.classe} • ${card.postura}</text>
  <text x="100" y="150" text-anchor="middle" font-family="Georgia,serif" font-size="10" fill="white" opacity="0.6">Perigo: ${card.nivel_perigo}/10</text>
  <rect x="20" y="200" width="160" height="60" fill="rgba(0,0,0,0.3)" rx="8"/>
  <text x="100" y="222" text-anchor="middle" font-family="Georgia,serif" font-size="16" font-weight="bold" fill="white">ATK ${card.atk} / DEF ${card.def}</text>
  <text x="100" y="246" text-anchor="middle" font-family="Georgia,serif" font-size="12" fill="white">HP ${card.hp}/${card.max_hp}</text>
</svg>`.trim();

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// ============================================
// CRIAÇÃO DE CARDS COMPLETOS
// ============================================

/**
 * Cria card completo a partir de análise de foto
 * @param {Object} analise - Resultado de mockAnalyzePhoto ou IA real
 * @param {string} side - 'me' | 'foe'
 * @param {number} slot - 0-10
 * @param {string|number} seed - Para visual determinístico
 * @returns {Object} Card completo
 */
export function criarCardDeAnalise(analise, side, slot, seed) {
  const { atk, def, hp, max_hp } = calcularAtributos(analise.nivel_perigo, analise.postura);
  const asset_ref = mockGenerateVisual({
    ...analise, atk, def, hp, max_hp
  }, seed);

  return {
    id: gerarUUID(),
    nome_criatura: analise.nome_criatura,
    classe: analise.classe,
    nivel_perigo: analise.nivel_perigo,
    postura: analise.postura,
    atk,
    def,
    hp,
    max_hp,
    oculto: false, // Será ajustado pelo board conforme modo
    revelado: true,
    asset_ref,
    side,
    alive: true,
    slot
  };
}

/**
 * Cria deck completo de 11 cards (mock determinístico)
 * @param {string} seed - Seed base
 * @param {string} side - 'me' | 'foe'
 * @param {string} modo - 'visivel' | 'oculto'
 * @returns {Object[]} Array de 11 cards
 */
export function gerarDeckMock(seed, side, modo = 'visivel') {
  const deck = [];
  const rnd = criarPRNG(seed + side);

  for (let slot = 0; slot < BALANCE_CONSTANTS.CARDS_PER_PLAYER; slot++) {
    // Sub-seed único por card
    const cardSeed = seed + side + slot;
    const analise = mockAnalyzePhoto(cardSeed);
    const card = criarCardDeAnalise(analise, side, slot, cardSeed);

    // Ajustar oculto/revelado conforme modo
    if (modo === 'oculto' && side === 'foe') {
      card.oculto = true;
      card.revelado = false;
    }

    deck.push(card);
  }

  return deck;
}

/**
 * Valida e normaliza deck (garante 11 cards, slots corretos, alive=true)
 * @param {Object[]} deck
 * @param {string} side
 * @returns {{valido: boolean, deck: Object[], erros: string[]}}
 */
export function normalizarDeck(deck, side) {
  const erros = [];
  let cards = [...deck];

  // Garantir 11 cards
  if (cards.length !== BALANCE_CONSTANTS.CARDS_PER_PLAYER) {
    erros.push(`Deck deve ter 11 cards (tem ${cards.length})`);
    // Completar ou truncar
    while (cards.length < BALANCE_CONSTANTS.CARDS_PER_PLAYER) {
      cards.push(criarCardVazio(side, cards.length));
    }
    cards = cards.slice(0, BALANCE_CONSTANTS.CARDS_PER_PLAYER);
  }

  // Normalizar cada card
  cards = cards.map((card, i) => {
    const c = { ...card };
    c.side = side;
    c.slot = i;
    c.alive = true;
    c.hp = c.max_hp || c.hp;
    if (!c.id) c.id = gerarUUID();
    return c;
  });

  // Validar
  const validacao = validarDeck(cards, side);
  if (!validacao.valido) {
    erros.push(...validacao.erros);
  }

  // Verificar balanceamento
  const bal = verificarBalanceamento(cards[0]); // spot check
  if (!bal.valido) {
    erros.push(`Balanceamento: ${bal.violacoes.join(', ')}`);
  }

  return { valido: erros.length === 0, deck: cards, erros };
}

// ============================================
// PIPELINE DE FOTO → CARD (CONTRACT.md §7.2)
// ============================================

/**
 * Processa arquivo de imagem (File ou base64) → Card
 * Usa mock por padrão; substituir por IA real em produção
 * @param {File|string} input - File object ou base64 string
 * @param {string} side
 * @param {number} slot
 * @param {Object} opts - { usarMock: true, seed?: string }
 * @returns {Promise<Object>} Card completo
 */
export async function processarFotoParaCard(input, side, slot, opts = {}) {
  const { usarMock = true, seed } = opts;

  let imageBase64;
  if (input instanceof File) {
    imageBase64 = await fileToBase64(input);
  } else if (typeof input === 'string') {
    imageBase64 = input;
  } else {
    throw new Error('Input deve ser File ou base64 string');
  }

  // Seed baseada na imagem se não fornecida
  const cardSeed = seed || hashCode(imageBase64.slice(0, 100));

  let analise;
  if (usarMock) {
    analise = mockAnalyzePhoto(cardSeed);
  } else {
    // TODO: Chamar IA real (analyze_photo_threat MCP)
    throw new Error('IA real não implementada - use usarMock=true');
  }

  return criarCardDeAnalise(analise, side, slot, cardSeed);
}

/**
 * Converte File para base64
 * @param {File} file
 * @returns {Promise<string>}
 */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]); // Remove data: prefix
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Captura frame da câmera
 * @param {HTMLVideoElement} videoEl
 * @returns {Promise<string>} base64
 */
export async function capturarCamera(videoEl) {
  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(videoEl, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
}

export {
  hashCode
};