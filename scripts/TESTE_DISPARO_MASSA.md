# 🧪 Guia de Teste - Disparo em Massa

Este guia explica como testar a funcionalidade de disparo de mensagens em massa.

## 📋 Pré-requisitos

Antes de testar, você precisa ter:
- ✅ Banco de dados configurado e rodando
- ✅ Servidor Next.js rodando (se testar via API)
- ✅ Pelo menos uma sessão WhatsApp conectada (para teste real)

## 🎯 Opções de Teste

### Opção 1: Teste Direto no Banco (Recomendado para início)

Este script cria dados de teste e simula o disparo diretamente no banco de dados.

```bash
node scripts/test-disparo-massa.js
```

**O que este script faz:**
1. ✅ Cria/verifica usuário de teste
2. ✅ Cria/verifica segmento com 3 contatos de teste
3. ✅ Cria/verifica template com 2 mensagens de teste
4. ✅ Verifica se há sessão WhatsApp conectada
5. ✅ Cria campanha e enfileira mensagens

**Vantagens:**
- Não precisa de autenticação
- Cria dados automaticamente
- Testa a lógica completa

**Limitações:**
- Precisa de sessão WhatsApp CONECTADA para envio real
- Não testa a API HTTP completa

---

### Opção 2: Teste via API HTTP

Este script testa a API completa via HTTP, incluindo autenticação.

```bash
# 1. Obter token de sessão
# - Faça login no sistema
# - Abra DevTools > Application > Cookies
# - Copie o valor de "next-auth.session-token"

# 2. Configurar token
export SESSION_TOKEN="seu_token_aqui"

# 3. Executar teste
node scripts/test-disparo-api.js
```

**O que este script faz:**
1. ✅ Verifica autenticação
2. ✅ Busca segmentos existentes
3. ✅ Busca templates existentes
4. ✅ Busca sessões WhatsApp conectadas
5. ✅ Chama a API `/api/campaigns/create-and-send`
6. ✅ Mostra resultado do disparo

**Vantagens:**
- Testa a API completa
- Testa autenticação
- Mais próximo do uso real

**Limitações:**
- Precisa estar logado
- Precisa ter dados criados manualmente
- Precisa configurar token

---

## 🔍 Verificando se Funcionou

### 1. Verificar no Banco de Dados

```sql
-- Ver campanhas criadas
SELECT * FROM Campaing ORDER BY createdAt DESC LIMIT 5;

-- Ver mensagens enfileiradas
SELECT 
  cd.id,
  cd.status,
  cd.contact,
  cd.messageOrder,
  c.name as campaign_name
FROM CampaignDispatch cd
JOIN Campaing c ON cd.campaignId = c.id
ORDER BY cd.createdAt DESC
LIMIT 20;

-- Contar mensagens por status
SELECT status, COUNT(*) as total
FROM CampaignDispatch
GROUP BY status;
```

### 2. Verificar na Interface

1. Acesse: `/dashboard/active-page` (Campanhas Ativas)
2. Procure pela campanha de teste
3. Verifique o status e quantidade de mensagens

### 3. Verificar Logs

```bash
# Logs do Next.js (se estiver rodando)
# Procure por mensagens como:
# - "Mensagens enfileiradas"
# - "CampaignDispatch created"
# - Erros relacionados ao dispatcher
```

---

## 🐛 Troubleshooting

### Erro: "Nenhuma sessão WhatsApp CONECTADA encontrada"

**Solução:**
1. Acesse `/dashboard/conexoes`
2. Conecte uma sessão WhatsApp
3. Aguarde o status mudar para "CONNECTED"
4. Execute o teste novamente

### Erro: "Segmento vazio ou não encontrado"

**Solução:**
1. Acesse `/dashboard/conexoes` > Aba "Segmentação"
2. Crie um segmento
3. Adicione contatos ao segmento
4. Execute o teste novamente

### Erro: "Nenhum template associado"

**Solução:**
1. Acesse `/dashboard/conexoes` > Aba "Templates"
2. Crie um template
3. Adicione mensagens ao template
4. Execute o teste novamente

### Erro: "Campos obrigatórios ausentes"

**Solução:**
Verifique se todos os campos estão preenchidos:
- ✅ Nome da campanha
- ✅ Segmento selecionado
- ✅ Sessão WhatsApp selecionada
- ✅ Pelo menos um template selecionado

---

## 📊 Entendendo os Resultados

### Status das Mensagens

- **pending**: Mensagem aguardando envio
- **sent**: Mensagem enviada com sucesso
- **failed**: Mensagem falhou ao enviar
- **canceled**: Mensagem cancelada

### Delays Configurados

- **delay**: Tempo entre mensagens do mesmo contato (padrão: 30s)
- **contactDelay**: Tempo entre contatos diferentes (padrão: 10s)

### Cálculo de Tempo Total

```
Tempo total ≈ (contatos × mensagens × delay) + (contatos × contactDelay)
```

Exemplo:
- 3 contatos × 2 mensagens × 30s = 180s
- 3 contatos × 10s = 30s
- **Total: ~210 segundos (~3.5 minutos)**

---

## 💡 Dicas

1. **Para testes rápidos**: Use poucos contatos (2-3) e poucas mensagens (1-2)
2. **Para testes reais**: Use números de teste ou números próprios
3. **Monitore os logs**: Acompanhe o dispatcher para ver o progresso
4. **Use scheduledAt**: Agende para o futuro para testar agendamento
5. **Limpe dados de teste**: Use `scripts/clear-test-messages.js` se necessário

---

## 🔗 Arquivos Relacionados

- `app/api/campaigns/create-and-send/route.ts` - API de disparo
- `app/api/dispatcher/` - Processador de mensagens
- `app/dashboard/conexoes/page.tsx` - Interface de disparo
- `app/dashboard/active-page/page.tsx` - Visualização de campanhas

