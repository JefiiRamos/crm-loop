# Script para regenerar Prisma Client
# Execute este script após adicionar campos ao schema

Write-Host "🔄 Regenerando Prisma Client..." -ForegroundColor Yellow

# Verificar se o servidor está rodando
$nodeProcesses = Get-Process | Where-Object {$_.ProcessName -like "*node*"}
if ($nodeProcesses) {
    Write-Host "⚠️  Servidor Node.js detectado. Pare o servidor antes de continuar." -ForegroundColor Red
    Write-Host "   Pressione Ctrl+C no terminal onde o servidor está rodando" -ForegroundColor Yellow
    Write-Host ""
    $continue = Read-Host "Servidor foi parado? (s/n)"
    if ($continue -ne "s") {
        Write-Host "❌ Operação cancelada" -ForegroundColor Red
        exit 1
    }
}

# Regenerar Prisma Client
Write-Host "📦 Executando: npx prisma generate" -ForegroundColor Cyan
npx prisma generate

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Prisma Client regenerado com sucesso!" -ForegroundColor Green
    Write-Host ""
    Write-Host "🚀 Agora você pode reiniciar o servidor com: npm run dev" -ForegroundColor Green
} else {
    Write-Host "❌ Erro ao regenerar Prisma Client" -ForegroundColor Red
    exit 1
}

