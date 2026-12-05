# CONTRACT.md — Nin: Batalha de Ruínas

**Versão:** 1.0  
**Data:** 2026-12-05  
**Status:** Autoritativo — toda implementação deve obedecer a este contrato.

---

## 1. VISÃO GERAL

Jogo de batalha de tabuleiro 1v1. Dois jogadores, cada um com **exatamente 11 cards/guerreiros**. Tabuleiro com **exatamente 22 slots ativos** (11 aliados + 11 rivais). Guerreiros criados a partir de fotos (câmera ou upload) analisadas por IA.

---

## 2. MODELO DE DADOS — CARD / GUERREIRO

```json
{
  "id": "string (uuid v4)",
  "nome_criatura": "string (ex: 'Lobo das Sombras')",
  "classe": "string (ex: 'Predador', 'Guardião', 'Místico', 'Berserker', 'Arcanista')",
  "nivel_perigo": "integer (1-10)",
  "postura": "string (ex: 'Ofensiva', 'Defensiva', 'Equilibrada', 'Furtiva', 'Agressiva')",
  "atk": "integer (1-50)",
  "def": "integer (1-50)",
  "hp": "integer (atual, 1-200)",
  "max_hp": "integer (1-200)",
  "oculto": "boolean (true = atributos ocultos no modo oculto)",
  "revelado": "boolean (true = atributos já revelados em combate)",
  "asset_ref": "string (path/URL da imagem gerada/estilizada)",
  "side": "string ('me' | 'foe')",
  "alive": "boolean",
  "slot": "integer (0-10, posição no lado do jogador)"
}
```

### 2.1 Restrições de Validação

| Campo | Mín | Máx | Regra |
|-------|-----|-----|-------|
| `nivel_perigo` | 1 | 10 | Determina faixa de atributos |
| `atk` | 1 | 50 | Nunca > 50 |
| `def` | 1 | 50 | Nunca > 50 |
| `hp` / `max_hp` | 1 | 200 | Nunca > 200 |
| `slot` | 0 | 10 | Exatamente 11 por lado |

**Invariante:** `hp ≤ max_hp` sempre. `alive = false` ⇔ `hp ≤ 0`.

---

## 3. FÓRMULA DETERMINÍSTICA DE BALANCEAMENTO

Dado `nivel_perigo` (1-10) e `postura`, calcular atributos base:

```javascript
// Constantes de balanceamento
const BASE_HP = 50;
const HP_PER_LEVEL = 12;
const ATK_BASE = 5;
const DEF_BASE = 5;
const STAT_PER_LEVEL = 3.5;

// Modificadores por postura
const POSTURA_MOD = {
  'Ofensiva':     { atk: 1.35, def: 0.70, hp: 0.90 },
  'Defensiva':    { atk: 0.70, def: 1.35, hp: 1.10 },
  'Equilibrada':  { atk: 1.00, def: 1.00, hp: 1.00 },
  'Furtiva':      { atk: 1.20, def: 0.80, hp: 0.95 },
  'Agressiva':    { atk: 1.50, def: 0.60, hp: 0.85 }
};

function calcularAtributos(nivel_perigo, postura) {
  const mod = POSTURA_MOD[postura] || POSTURA_MOD['Equilibrada'];
  
  const hp_raw = Math.round(BASE_HP + (nivel_perigo - 1) * HP_PER_LEVEL);
  const atk_raw = Math.round(ATK_BASE + (nivel_perigo - 1) * STAT_PER_LEVEL);
  const def_raw = Math.round(DEF_BASE + (nivel_perigo - 1) * STAT_PER_LEVEL);
  
  const max_hp = Math.min(200, Math.max(1, Math.round(hp_raw * mod.hp)));
  const atk = Math.min(50, Math.max(1, Math.round(atk_raw * mod.atk)));
  const def = Math.min(50, Math.max(1, Math.round(def_raw * mod.def)));
  
  return { atk, def, hp: max_hp, max_hp };
}
```

### 3.1 Tabela de Referência (postura Equilibrada)

| Nível | ATK | DEF | HP  |
|-------|-----|-----|-----|
| 1     | 5   | 5   | 50  |
| 2     | 9   | 9   | 62  |
| 3     | 12  | 12  | 74  |
| 4     | 16  | 16  | 86  |
| 5     | 19  | 19  | 98  |
| 6     | 23  | 23  | 110 |
| 7     | 26  | 26  | 122 |
| 8     | 30  | 30  | 134 |
| 9     | 33  | 33  | 146 |
| 10    | 37  | 37  | 158 |

*Com modificadores de postura, valores ficam entre 1-50 (ATK/DEF) e 1-200 (HP).*

---

## 4. ESTADO DO TABULEIRO

```json
{
  "turno": "string ('me' | 'foe')",
  "fase": "string ('selecao_atacante' | 'selecao_alvo' | 'resolucao' | 'fim')",
  "me": { "cards": [Card[11]], "vivos": 11 },
  "foe": { "cards": [Card[11]], "vivos": 11 },
  "modo": "string ('visivel' | 'oculto')",
  "historico": [AcaoCombate[]],
  "vencedor": "string | null ('me' | 'foe' | 'empate')"
}
```

### 4.1 Layout Físico (6x6 grid, mapeado sobre imagem)

- **Linhas 0-1 (topo):** 11 slots rivais (foe) — slots 0-10
- **Linhas 4-5 (base):** 11 slots aliados (me) — slots 0-10
- **Linhas 2-3:** Zona neutra (vazia)

Slots preenchidos em ordem: linha 0 col 0-5, linha 1 col 0-4 (total 11). Idem para base.

---

## 5. MODOS DE PARTIDA

### 5.1 MODO 1 — PERIGO REAL (VISÍVEL)

- IA analisa foto → `nivel_perigo` 1-10
- Fórmula determinística calcula `atk`, `def`, `hp`, `max_hp`
- **Todos atributos visíveis** para ambos jogadores desde o início
- `oculto = false`, `revelado = true` para todos cards

### 5.2 MODO 2 — OCULTO / ALEATÓRIO

- IA analisa foto → `nivel_perigo` 1-10 → atributos reais calculados
- **Atributos reais dos rivais ficam ocultos** (`oculto = true`, `revelado = false`)
- Interface mostra `?/?` para ATK/DEF e `???` para HP dos rivais
- Valores **aleatórios de distração** (decoration only) podem ser exibidos:
  - `atk_display = random(1, 50)` — nunca igual ao real
  - `def_display = random(1, 50)` — nunca igual ao real
  - `hp_display = random(1, 200)` — nunca igual ao real
- **Revelação:** No momento do choque (combate), atributos reais do atacante e alvo tornam-se visíveis (`revelado = true`)
- **Proteção:** API nunca retorna atributos reais de cards `oculto=true` e `revelado=false` para o cliente adversário

---

## 6. SISTEMA DE COMBATE

### 6.1 Fluxo do Turno

```
TURNO DO JOGADOR (me)
1. FASE: selecao_atacante
   - Jogador clica em um card aliado vivo (me.alive=true)
   - Sistema valida: card existe, side='me', alive=true
   - Card fica 'selecionado'

2. FASE: selecao_alvo
   - Jogador clica em um card rival vivo (foe.alive=true)
   - Sistema valida: card existe, side='foe', alive=true
   - Executa resolução

3. FASE: resolucao
   - Calcula combate com atributos REAIS (ignorando display)
   - Atualiza HP, alive, revelado
   - Registra no histórico
   - Verifica vitória/derrota

4. FASE: fim
   - Se jogo não acabou: turno = 'foe' (IA) ou próximo jogador
```

### 6.2 Regras de Validação (Bloqueantes)

| Situação | Ação |
|----------|------|
| Atacante `alive=false` | Rejeitar — "Guerreiro derrotado não pode atacar" |
| Alvo `alive=false` | Rejeitar — "Alvo já foi derrotado" |
| Fora do turno | Rejeitar — "Aguarde sua vez" |
| Atacante `side !== turno` | Rejeitar |
| Alvo `side === turno` | Rejeitar — "Não pode atacar aliado" |

### 6.3 Cálculo de Dano (Atributos REAIS)

```javascript
function resolverCombate(atacante, alvo, modo) {
  // Revela atributos no modo oculto
  if (modo === 'oculto') {
    atacante.revelado = true;
    alvo.revelado = true;
  }
  
  const atk = atacante.atk;
  const def = alvo.def;
  
  let resultado;
  if (atk > def) {
    // Alvo recebe dano = atk - def
    const dano = atk - def;
    alvo.hp = Math.max(0, alvo.hp - dano);
    if (alvo.hp <= 0) alvo.alive = false;
    resultado = { tipo: 'alvo_destruido', dano, alvo_morreu: !alvo.alive };
  } else if (atk < def) {
    // Atacante recebe dano = def - atk
    const dano = def - atk;
    atacante.hp = Math.max(0, atacante.hp - dano);
    if (atacante.hp <= 0) atacante.alive = false;
    resultado = { tipo: 'atacante_caiu', dano, atacante_morreu: !atacante.alive };
  } else {
    // Empate: ambos recebem dano = atk (ou def, são iguais)
    const dano = atk;
    atacante.hp = Math.max(0, atacante.hp - dano);
    alvo.hp = Math.max(0, alvo.hp - dano);
    atacante.alive = atacante.hp > 0;
    alvo.alive = alvo.hp > 0;
    resultado = { tipo: 'empate', dano, ambos_caem: !atacante.alive && !alvo.alive };
  }
  
  return resultado;
}
```

### 6.4 Atualização de Contadores

Após cada resolução:
- `me.vivos = me.cards.filter(c => c.alive).length`
- `foe.vivos = foe.cards.filter(c => c.alive).length`

### 6.5 Condições de Vitória

| Condição | Vencedor |
|----------|----------|
| `foe.vivos === 0` e `me.vivos > 0` | `'me'` |
| `me.vivos === 0` e `foe.vivos > 0` | `'foe'` |
| `me.vivos === 0` e `foe.vivos === 0` | `'empate'` |
| Caso contrário | Jogo continua |

---

## 7. PIPELINE DE FOTOS → CARDS

### 7.1 Entradas Aceitas

1. **Câmera** — `navigator.mediaDevices.getUserMedia({video:true})` → capture frame
2. **Upload** — `<input type="file" accept="image/*">` → FileReader → base64/blob

### 7.2 Processamento

```
Foto (base64/blob)
    ↓
[Mock Offline] OU [IA Real: analyze_photo_threat]
    ↓
{ nivel_perigo: 1-10, classe_sugerida, postura_sugerida, nome_sugerido }
    ↓
calcularAtributos(nivel_perigo, postura)
    ↓
[Mock Offline] OU [IA Real: generate_warrior_visual]
    ↓
asset_ref (URL/imagem gerada)
    ↓
Card JSON completo (salvo no deck)
```

### 7.3 Mock Offline Determinístico (Para Testes)

```javascript
const MOCK_CLASSES = ['Predador', 'Guardião', 'Místico', 'Berserker', 'Arcanista'];
const MOCK_POSTURAS = ['Ofensiva', 'Defensiva', 'Equilibrada', 'Furtiva', 'Agressiva'];
const MOCK_NOMES = [
  'Lobo das Sombras', 'Águia de Ferro', 'Serpente Venenosa', 'Escorpião de Aço',
  'Javali Blindado', 'Coruja Sábia', 'Urso das Cavernas', 'Tubarão Terreno',
  'Crocodilo Antigo', 'Leão Celestial', 'Dragão Primordial'
];

function mockAnalyzePhoto(seed) {
  // Determinístico baseado em hash da imagem ou seed numérico
  const h = typeof seed === 'string' ? hashCode(seed) : seed;
  const rnd = mulberry32(h);
  
  return {
    nivel_perigo: 1 + Math.floor(rnd() * 10),
    classe: MOCK_CLASSES[Math.floor(rnd() * MOCK_CLASSES.length)],
    postura: MOCK_POSTURAS[Math.floor(rnd() * MOCK_POSTURAS.length)],
    nome_criatura: MOCK_NOMES[Math.floor(rnd() * MOCK_NOMES.length)]
  };
}

function mockGenerateVisual(card, seed) {
  // Retorna placeholder SVG determinístico ou data URL
  return `data:image/svg+xml,${encodeURIComponent(generatePlaceholderSVG(card))}`;
}
```

---

## 8. FERRAMENTAS MCP (Model Context Protocol)

### 8.1 `analyze_photo_threat`

```json
{
  "name": "analyze_photo_threat",
  "description": "Analisa foto e retorna nível de perigo + sugestões",
  "inputSchema": {
    "type": "object",
    "properties": {
      "image_base64": { "type": "string", "description": "Imagem em base64" },
      "modo": { "type": "string", "enum": ["visivel", "oculto"] }
    },
    "required": ["image_base64"]
  },
  "output": {
    "nivel_perigo": "integer (1-10)",
    "classe": "string",
    "postura": "string",
    "nome_criatura": "string",
    "confianca": "float (0-1)"
  }
}
```

### 8.2 `generate_test_deck`

```json
{
  "name": "generate_test_deck",
  "description": "Gera deck completo de 11 cards para testes (mock determinístico)",
  "inputSchema": {
    "type": "object",
    "properties": {
      "seed": { "type": "string", "description": "Seed para reprodutibilidade" },
      "modo": { "type": "string", "enum": ["visivel", "oculto"] },
      "side": { "type": "string", "enum": ["me", "foe"] }
    },
    "required": ["seed", "modo", "side"]
  },
  "output": {
    "cards": "Card[11]"
  }
}
```

---

## 9. ARQUITETURA DE PASTAS

```
/c/Users/aralt/Game/
├── CONTRACT.md                 # Este arquivo
├── index.html                  # Entry point (atualizar)
├── assets/
│   ├── mapa.jpg                # Mapa do tabuleiro
│   └── placeholders/           # SVGs gerados pelo mock
├── src/
│   ├── core/
│   │   ├── contract.js         # Validação de schema, constantes
│   │   ├── balance.js          # calcularAtributos, POSTURA_MOD
│   │   ├── board.js            # Estado do tabuleiro, 22 slots
│   │   ├── combat.js           # resolverCombate, validações
│   │   ├── deck.js             # Criação/validação de deck (11 cards)
│   │   └── game.js             # Loop principal, fases, vitória
│   ├── photo/
│   │   ├── capture.js          # Camera API
│   │   ├── upload.js           # File input handling
│   │   ├── analyze.js          # analyze_photo_threat (real + mock)
│   │   └── generate.js         # generate_warrior_visual (real + mock)
│   ├── mcp/
│   │   ├── analyze_photo_threat.js
│   │   └── generate_test_deck.js
│   ├── ui/
│   │   ├── render.js           # Desenha tabuleiro, tokens, HP
│   │   ├── interaction.js      # Cliques, seleção, feedback
│   │   └── hud.js              # Mensagens, placar, modo
│   └── modes/
│       ├── visible.js          # Lógica modo visível
│       └── hidden.js           # Lógica modo oculto (ocultação/revelação)
├── tests/
│   ├── unit/
│   │   ├── balance.test.js
│   │   ├── combat.test.js
│   │   ├── deck.test.js
│   │   └── board.test.js
│   ├── integration/
│   │   ├── full_match_visible.test.js
│   │   ├── full_match_hidden.test.js
│   │   └── photo_pipeline.test.js
│   └── mocks/
│       └── deterministic_mock.js
├── scripts/
│   ├── install.sh
│   ├── test.sh
│   └── build.sh
├── .gitignore
├── .env.example
├── package.json
└── README.md
```

---

## 10. REGRAS DE INTEGRAÇÃO E GIT

### 10.1 Branches Obrigatórias

| Agente | Branch |
|--------|--------|
| Miler | `feat/arch-miler` |
| Rovier | `feat/gameplay-rovier` |
| Moniq | `feat/qa-moniq` |
| Ponte | `feat/devops-ponte` |

### 10.2 Padrão de Commits

- `arch(miler): descrição`
- `feat(rovier): descrição`
- `test(moniq): descrição`
- `chore(ponte): descrição`

### 10.3 .gitignore (Mínimo)

```
.env
.env.local
node_modules/
dist/
build/
*.log
.DS_Store
Thumbs.db
coverage/
.nyc_output/
*.tmp
*.temp
.vscode/
.idea/
```

### 10.4 .env.example

```
# IA Real (opcional - mock funciona sem)
VISION_API_KEY=
VISION_API_ENDPOINT=
GENERATION_API_KEY=
GENERATION_API_ENDPOINT=

# App
APP_MODE=development
MOCK_MODE=true
```

---

## 11. CRITÉRIOS DE ACEITAÇÃO (Definition of Done)

| # | Critério | Validado Por |
|---|----------|--------------|
| 1 | Cada jogador cria deck com exatamente 11 cards | Moniq |
| 2 | Tabuleiro tem exatamente 22 guerreiros (11+11) | Moniq |
| 3 | Captura câmera + upload funcionam | Moniq |
| 4 | Geração visual de guerreiros funciona | Moniq |
| 5 | Análise de perigo (mock + real) funciona | Moniq |
| 6 | Mock offline determinístico reproduzível | Moniq |
| 7 | Modo Visível: atributos visíveis desde início | Moniq |
| 8 | Modo Oculto: atributos rivais ocultos (`?/?`) | Moniq |
| 9 | Modo Oculto: revelação no choque funciona | Moniq |
| 10 | Seleção atacante → alvo → validação bloqueia inválidos | Moniq |
| 11 | Combate atualiza HP, alive, revealed corretamente | Moniq |
| 12 | Vitória/derrota/empate detectados corretamente | Moniq |
| 13 | Testes automatizados passam (suite completa) | Moniq |
| 14 | Integração módulos concluída, main estável | Ponte |
| 15 | Projeto instala e roda com instruções documentadas | Ponte |

---

## 12. HISTÓRICO DE VERSÕES

| Versão | Data | Autor | Mudanças |
|--------|------|-------|----------|
| 1.0 | 2026-12-05 | Miler | Criação inicial — contrato completo |

---

**FIM DO CONTRATO** — Qualquer divergência deve ser discutida e registrada aqui antes de implementar.