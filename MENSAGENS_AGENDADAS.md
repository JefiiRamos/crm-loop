# Sistema de Mensagens Agendadas

## Como Funciona

O sistema de mensagens agendadas funciona de **duas formas**:

### 1. Processamento Automático (Backend) ✅

- **Funciona mesmo com a guia fechada**
- O servidor processa mensagens agendadas automaticamente a cada 1 minuto
- Configurado via **Vercel Cron** (se hospedado na Vercel)
- Ou pode ser configurado via serviços externos de cron

### 2. Processamento em Tempo Real (Frontend)

- Quando você está usando a aplicação, o frontend também verifica a cada 30 segundos
- Isso permite feedback imediato quando mensagens são enviadas
- **Não é necessário** - o backend já processa automaticamente

## Configuração

### Vercel (Recomendado)

Se você está hospedado na Vercel, o cron job já está configurado em `vercel.json`:

- Processa mensagens a cada **1 minuto**
- Funciona automaticamente, sem necessidade de configuração adicional

### Outros Serviços de Hospedagem

Se você está usando outro serviço de hospedagem, você pode:

#### Opção 1: Usar um serviço de Cron externo

Configure um serviço como:

- [EasyCron](https://www.easycron.com/)
- [cron-job.org](https://cron-job.org/)
- [UptimeRobot](https://uptimerobot.com/)

Para chamar: `GET https://seu-dominio.com/api/dispatcher/process` a cada 1-5 minutos

#### Opção 2: Usar um Worker/Processo contínuo

Crie um script Node.js que roda continuamente:

```javascript
// scripts/process-scheduled-messages.js
const fetch = require("node-fetch");

async function processMessages() {
  try {
    const response = await fetch(
      "https://seu-dominio.com/api/dispatcher/process",
      {
        method: "GET",
      }
    );
    const data = await response.json();
    console.log("Processadas:", data);
  } catch (error) {
    console.error("Erro:", error);
  }
}

// Processar a cada 1 minuto
setInterval(processMessages, 60000);

// Processar imediatamente ao iniciar
processMessages();
```

Execute com: `node scripts/process-scheduled-messages.js` (use PM2 ou similar para manter rodando)

## Como Usar

1. **Agende uma mensagem** através da interface do WhatsApp
2. **Pode fechar a guia** - a mensagem será enviada automaticamente no horário agendado
3. O sistema processa mensagens a cada 1 minuto
4. Mensagens são enviadas quando `scheduledAt <= agora`

## Monitoramento

Você pode verificar o status das mensagens agendadas:

- Na interface do WhatsApp, veja a lista de mensagens agendadas
- Logs do servidor mostram quando mensagens são processadas
- Mensagens com erro são marcadas como "failed" e podem ser reenviadas

## Troubleshooting

### Mensagens não estão sendo enviadas

1. **Verifique se o cron job está configurado**

   - Se estiver na Vercel, verifique o dashboard de Cron Jobs
   - Se estiver em outro serviço, verifique se o endpoint está sendo chamado

2. **Verifique os logs do servidor**

   - Procure por `[dispatcher/process]` nos logs
   - Verifique se há erros de conexão com o servidor WhatsApp

3. **Verifique se a sessão está conectada**

   - Mensagens só são enviadas se a sessão WhatsApp estiver conectada
   - Verifique o status da sessão na página de Conexões

4. **Teste manualmente**
   - Chame `GET /api/dispatcher/process` manualmente para testar
   - Verifique a resposta para ver se há mensagens pendentes

## Notas Importantes

- ⚠️ **Não é necessário manter a guia aberta** - o processamento é automático no servidor
- ⚠️ **Mensagens são processadas a cada 1 minuto** - pode haver um pequeno atraso (até 1 minuto)
- ⚠️ **Sessão deve estar conectada** - mensagens não são enviadas se a sessão estiver desconectada
- ⚠️ **Timeouts são tratados** - mensagens com timeout são mantidas como "pending" para tentar novamente
