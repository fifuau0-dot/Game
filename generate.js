/**
 * generate.js — Geração visual de guerreiros
 * Mock offline determinístico (SVG) + stub para IA real
 * CONTRACT.md §7.2, §8.2
 */

import { mockGenerateVisual } from '../core/deck.js';

/**
 * Gera visual do guerreiro baseado no card
 * @param {Object} card - Card com atributos definidos
 * @param {Object} options - { usarMock: true, style?: 'svg'|'pixel'|'portrait' }
 * @returns {Promise<string>} Data URL da imagem gerada
 */
export async function generateWarriorVisual(card, options = {}) {
  const { usarMock = true, style = 'svg' } = options;

  if (usarMock) {
    // Seed determinística baseada no ID do card
    return mockGenerateVisual(card, card.id);
  }

  // TODO: IA Real - geração de imagem
  // Exemplo de integração futura:
  /*
  const prompt = `Character portrait of ${card.nome_criatura}, a ${card.classe.toLowerCase()}
  with ${card.postura.toLowerCase()} stance, danger level ${card.nivel_perigo}/10.
  Style: fantasy RPG card art, detailed, dramatic lighting.`;

  const response = await fetch(GENERATION_API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GENERATION_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      prompt,
      negative_prompt: 'low quality, blurry, deformed, ugly',
      width: 512,
      height: 768,
      steps: 30
    })
  });

  const blob = await response.blob();
  return URL.createObjectURL(blob);
  */

  throw new Error('Geração real não configurada. Use usarMock=true.');
}

/**
 * Gera visual para deck completo
 * @param {Object[]} cards
 * @param {Object} options
 * @returns {Promise<Object[]>} Cards com asset_ref atualizado
 */
export async function generateDeckVisuals(cards, options = {}) {
  const atualizados = [];
  for (const card of cards) {
    const asset_ref = await generateWarriorVisual(card, options);
    atualizados.push({ ...card, asset_ref });
  }
  return atualizados;
}

/**
 * Gera placeholder SVG customizado (para uso direto)
 * @param {Object} card
 * @param {Object} customization - { backgroundColor, accentColor, showStats }
 * @returns {string} SVG data URL
 */
export function gerarPlaceholderSVG(card, customization = {}) {
  const {
    backgroundColor = null,
    accentColor = null,
    showStats = true
  } = customization;

  // Cores baseadas na classe/postura se não customizadas
  const classColors = {
    'Predador': { bg: '#1a1a2e', accent: '#e94560' },
    'Guardião': { bg: '#0f3460', accent: '#00d9ff' },
    'Místico': { bg: '#2d132c', accent: '#bb86fc' },
    'Berserker': { bg: '#4a0404', accent: '#ff6b35' },
    'Arcanista': { bg: '#16213e', accent: '#00ffff' }
  };

  const colors = backgroundColor ? { bg: backgroundColor, accent: accentColor || '#fff' }
    : (classColors[card.classe] || { bg: '#1a1a2e', accent: '#e94560' });

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420" width="300" height="420">
  <defs>
    <linearGradient id="cardBg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${colors.bg}"/>
      <stop offset="100%" stop-color="#0a0a0f"/>
    </linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="4" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <!-- Background -->
  <rect width="300" height="420" fill="url(#cardBg)" rx="16"/>
  <rect width="300" height="420" fill="none" stroke="${colors.accent}" stroke-width="2" rx="16" opacity="0.5"/>

  <!-- Art area -->
  <rect x="20" y="20" width="260" height="260" fill="rgba(0,0,0,0.3)" rx="8"/>
  <circle cx="150" cy="130" r="80" fill="${colors.accent}" opacity="0.15" filter="url(#glow)"/>

  <!-- Creature emoji/icon placeholder -->
  <text x="150" y="140" text-anchor="middle" font-size="80" opacity="0.3">${getEmojiForClass(card.classe)}</text>

  <!-- Name -->
  <text x="150" y="300" text-anchor="middle" font-family="Georgia,serif" font-size="20" font-weight="bold" fill="${colors.accent}">${escapeXML(card.nome_criatura)}</text>

  <!-- Class & Posture -->
  <text x="150" y="325" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="rgba(255,255,255,0.7)">${card.classe} • ${card.postura}</text>

  <!-- Danger level -->
  <text x="150" y="345" text-anchor="middle" font-family="Georgia,serif" font-size="12" fill="rgba(255,255,255,0.5)">Nível de Perigo: ${card.nivel_perigo}/10</text>

  ${showStats ? `
  <!-- Stats bar -->
  <rect x="30" y="360" width="240" height="50" fill="rgba(0,0,0,0.5)" rx="8"/>
  <text x="150" y="382" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="bold" fill="${colors.accent}">ATK ${card.atk}</text>
  <text x="150" y="400" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="rgba(255,255,255,0.7)">DEF ${card.def}  •  HP ${card.hp}/${card.max_hp}</text>
  ` : ''}
</svg>`.trim();

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * Emoji representativo por classe
 */
function getEmojiForClass(classe) {
  const emojis = {
    'Predador': '🐺',
    'Guardião': '🛡️',
    'Místico': '🔮',
    'Berserker': '⚔️',
    'Arcanista': '📜'
  };
  return emojis[classe] || '❓';
}

function escapeXML(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * MCP Tool Definition para generate_test_deck
 * CONTRACT.md §8.2
 */
export const MCP_GENERATE_TEST_DECK = {
  name: 'generate_test_deck',
  description: 'Gera deck completo de 11 cards para testes (mock determinístico)',
  inputSchema: {
    type: 'object',
    properties: {
      seed: { type: 'string', description: 'Seed para reprodutibilidade' },
      modo: { type: 'string', enum: ['visivel', 'oculto'] },
      side: { type: 'string', enum: ['me', 'foe'] }
    },
    required: ['seed', 'modo', 'side']
  },
  async handler({ seed, modo, side }) {
    const { gerarDeckMock } = await import('../core/deck.js');
    const cards = gerarDeckMock(seed, side, modo);
    return { cards };
  }
};