# Configuração do WPPConnect

Este documento descreve como configurar a conexão entre o CRM e o servidor WPPConnect.

## Variáveis de Ambiente Necessárias

Crie um arquivo `.env.local` na raiz do projeto `crm-1-main` com as seguintes variáveis:

```env
# URL do servidor WPPConnect (backend - porta 3001)
BACKEND_WPP_CONNECT=http://localhost:3001

# URL do servidor WPPConnect (frontend - para criar sessões)
NEXT_PUBLIC_BACKEND_WPP_CONNECT=http://localhost:3001

# URL base do CRM (para webhooks)
# Ajuste conforme necessário se estiver rodando em outra porta ou domínio
NEXT_PUBLIC_NEXTAUTH_URL=http://localhost:3000
```

## Configuração do Servidor WPPConnect

O servidor WPPConnect está configurado para rodar na porta **3001** e está localizado em:
- `wppconnet-masterclub/examples/rest/index.js`

## Endpoints Utilizados

O CRM se conecta ao WPPConnect através dos seguintes endpoints:

- **Status da sessão**: `GET /{sessionName}/status`
- **Criar sessão**: `POST /{sessionName}/createsession`
- **Enviar mensagem**: `POST /{sessionName}/sendmessage`
- **Obter QR Code**: `GET /{sessionName}/getqrcode`
- **Enviar imagem**: `POST /{sessionName}/sendimage`
- **Enviar documento**: `POST /{sessionName}/senddocument`
- **Enviar vídeo**: `POST /{sessionName}/sendvideo`
- **Enviar áudio**: `POST /{sessionName}/sendptt`

## Webhook

O WPPConnect está configurado para enviar webhooks para:
- `https://www.trianguloempresa.com/api/whatsappwebhook`

**Nota**: Se você estiver rodando localmente, pode ser necessário atualizar a variável `WEBHOOK_URL` no arquivo `wppconnet-masterclub/examples/rest/index.js` para apontar para a URL do seu CRM.

Para desenvolvimento local, você pode usar:
- `http://localhost:3000/api/whatsappwebhook` (se o CRM estiver rodando na porta 3000)

## Como Iniciar

1. **Inicie o servidor WPPConnect**:
   ```bash
   cd wppconnet-masterclub
   node examples/rest/index.js
   ```
   O servidor deve iniciar na porta 3001.

2. **Inicie o CRM**:
   ```bash
   cd crm-1-main
   npm run dev
   ```
   O CRM deve iniciar na porta 3000 (padrão do Next.js).

3. **Acesse o CRM** e vá para a página de conexões para criar uma nova sessão WhatsApp.

## Verificação

Para verificar se a conexão está funcionando:

1. Acesse `http://localhost:3001/{sessionName}/status` no navegador
2. Deve retornar o status da sessão
3. No CRM, ao criar uma nova sessão, você deve ver o QR Code

