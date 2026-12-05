#!/bin/bash
# build.sh — Build de produção do Nin

set -e

echo "🏗️  Build de produção — Nin"

# Verificar se há package.json com scripts de build
if [ -f "package.json" ] && grep -q '"build"' package.json; then
    echo "📦 Executando npm run build..."
    npm run build
else
    echo "ℹ️  Projeto vanilla JS — sem step de build necessário"
    echo "   Arquivos já prontos para deploy estático"
fi

# Verificar arquivos essenciais
echo ""
echo "🔍 Verificando arquivos essenciais..."

REQUIRED=("index.html" "CONTRACT.md" "assets/mapa.jpg")
for file in "${REQUIRED[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file"
    else
        echo "❌ $file (FALTANDO!)"
        exit 1
    fi
done

# Verificar estrutura src/
if [ -d "src" ]; then
    echo "✅ src/ existe"
    find src -name "*.js" | wc -l | xargs echo "   Módulos JS:"
else
    echo "⚠️  src/ não encontrado"
fi

# Verificar testes
if [ -d "tests" ]; then
    echo "✅ tests/ existe"
    find tests -name "*.test.js" | wc -l | xargs echo "   Arquivos de teste:"
fi

# Criar pasta dist/ para deploy (copia estática)
echo ""
echo "📦 Preparando dist/ para deploy..."
rm -rf dist
mkdir -p dist/assets

cp index.html dist/
cp CONTRACT.md dist/
cp -r assets/* dist/assets/ 2>/dev/null || true

# Copiar src/ para referência (opcional)
cp -r src dist/ 2>/dev/null || true

echo "✅ dist/ pronto para GitHub Pages / Netlify / Vercel"

# Tamanho
echo ""
echo "📏 Tamanho do build:"
du -sh dist/

echo ""
echo "🎉 Build concluído! Deploy a pasta dist/"