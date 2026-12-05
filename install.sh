#!/bin/bash
# install.sh — Instalação do projeto Nin

set -e

echo "🔧 Instalando Nin — Batalha de Ruínas"

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado. Instale Node.js 18+ primeiro."
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js 18+ requerido (atual: $(node --version))"
    exit 1
fi

echo "✅ Node.js $(node --version)"

# Verificar npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm não encontrado"
    exit 1
fi

echo "✅ npm $(npm --version)"

# Instalar dependências (se package.json existir)
if [ -f "package.json" ]; then
    echo "📦 Instalando dependências..."
    npm install
    echo "✅ Dependências instaladas"
else
    echo "ℹ️  Sem package.json — projeto roda direto no navegador (vanilla JS)"
fi

# Copiar .env.example se .env não existir
if [ ! -f ".env" ] && [ -f ".env.example" ]; then
    cp .env.example .env
    echo "✅ .env criado a partir de .env.example"
fi

# Verificar estrutura
echo ""
echo "📁 Estrutura do projeto:"
find . -type f -name "*.js" -o -name "*.html" -o -name "*.md" -o -name "*.json" | head -30 | sort

echo ""
echo "✅ Instalação concluída!"
echo ""
echo "🚀 Para jogar:"
echo "   1. Abra index.html no navegador"
echo "   2. Ou: npx serve . (serve local)"
echo ""
echo "🧪 Para testar:"
echo "   ./scripts/test.sh"
echo ""
echo "📖 Documentação: CONTRACT.md"