#!/bin/bash
# test.sh — Executa todos os testes do projeto Nin

set -e

echo "🧪 Executando testes do Nin — Batalha de Ruínas"
echo ""

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado"
    exit 1
fi

# Função para rodar arquivo de teste
run_test() {
    local file=$1
    local name=$2

    echo "▶️  $name"
    if node --test "$file" 2>&1; then
        echo "✅ $name PASSOU"
        return 0
    else
        echo "❌ $name FALHOU"
        return 1
    fi
}

# Contadores
TOTAL=0
PASSED=0
FAILED=0

# Testes unitários
echo ""
echo "📋 TESTES UNITÁRIOS"
echo "==================="

for test in tests/unit/*.test.js; do
    if [ -f "$test" ]; then
        TOTAL=$((TOTAL + 1))
        if run_test "$test" "$(basename "$test")"; then
            PASSED=$((PASSED + 1))
        else
            FAILED=$((FAILED + 1))
        fi
    fi
done

# Testes de integração
echo ""
echo "📋 TESTES DE INTEGRAÇÃO"
echo "======================="

for test in tests/integration/*.test.js; do
    if [ -f "$test" ]; then
        TOTAL=$((TOTAL + 1))
        if run_test "$test" "$(basename "$test")"; then
            PASSED=$((PASSED + 1))
        else
            FAILED=$((FAILED + 1))
        fi
    fi
done

# Resumo
echo ""
echo "📊 RESUMO"
echo "========="
echo "Total:  $TOTAL"
echo "Passou: $PASSED"
echo "Falhou: $FAILED"

if [ $FAILED -eq 0 ]; then
    echo ""
    echo "🎉 TODOS OS TESTES PASSARAM!"
    exit 0
else
    echo ""
    echo "💥 ALGUNS TESTES FALHARAM"
    exit 1
fi