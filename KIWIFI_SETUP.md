# 🔐 Configuração da Integração Kiwifi

## 📋 **Passo a Passo para Configuração**

### 1. **Criar Conta na Kiwifi**

1. Acesse: https://kiwifi.com.br (ou a URL oficial da Kiwifi)
2. Crie uma conta de empresa
3. Configure seus produtos/planos na plataforma
4. Obtenha suas credenciais de API

### 2. **Configurar Variáveis de Ambiente**

Adicione ao seu arquivo `.env.local`:

```env
# Kiwifi Payment Integration
KIWIFI_API_URL=https://api.kiwifi.com.br
KIWIFI_API_KEY=sua_api_key_aqui

# IDs dos Produtos (obtidos na plataforma Kiwifi)
KIWIFI_PRODUCT_ESSENCIAL=produto_id_essencial
KIWIFI_PRODUCT_PROFISSIONAL=produto_id_profissional
KIWIFI_PRODUCT_GESTOR=produto_id_gestor

# URL Base (para callbacks)
NEXTAUTH_URL=http://localhost:3000
# Em produção: NEXTAUTH_URL=https://seudominio.com
```

### 3. **Configurar Webhook na Kiwifi**

1. Acesse o painel da Kiwifi
2. Vá em **Webhooks** ou **Notificações**
3. Configure o webhook para:
   - **URL**: `https://seudominio.com/api/payment/webhook`
   - **Eventos**: 
     - `payment.approved`
     - `payment.cancelled`
     - `subscription.cancelled`
     - `checkout.paid`

### 4. **Estrutura de Dados**

A API espera receber os seguintes dados no webhook:

```json
{
  "event": "payment.approved",
  "checkout_id": "checkout_xxx",
  "metadata": {
    "userId": "user_id",
    "planId": "essencial|profissional|gestor",
    "email": "user@email.com"
  }
}
```

### 5. **Testar a Integração**

1. Acesse `/dashboard/planos`
2. Selecione um plano
3. Será redirecionado para o checkout da Kiwifi
4. Complete o pagamento
5. Será redirecionado de volta com `?success=true`

## 🔧 **Ajustes Necessários**

Você pode precisar ajustar a estrutura da API da Kiwifi conforme sua documentação oficial. Verifique:

- Endpoint correto para criar checkout
- Formato dos dados esperado
- Formato da resposta
- Validação de webhook (assinatura)
- Estrutura de eventos do webhook

## 📝 **Notas Importantes**

- Os valores são enviados em **centavos** (19700 = R$ 197,00)
- O webhook precisa ser configurado na plataforma Kiwifi
- Teste sempre em ambiente de sandbox antes de produção
- Mantenha suas credenciais seguras e nunca as commite no git

## 🚀 **Próximos Passos**

1. Implementar tabela de `Subscription` no Prisma (opcional)
2. Criar página de gerenciamento de assinaturas
3. Adicionar lógica de downgrade/upgrade de planos
4. Implementar validação de assinatura de webhook
5. Adicionar histórico de pagamentos

