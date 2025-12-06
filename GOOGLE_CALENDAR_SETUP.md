# Configuração do Google Calendar + Meet

## 1. Configurar Projeto no Google Cloud Console

1. Acesse [Google Cloud Console](https://console.cloud.google.com/)
2. Crie um novo projeto ou selecione um existente
3. Ative as APIs necessárias:
   - Google Calendar API
   - Google+ API (para obter informações do usuário)

## 2. Configurar OAuth 2.0

1. No Google Cloud Console, vá para "APIs & Services" > "Credentials"
2. Clique em "Create Credentials" > "OAuth 2.0 Client IDs"
3. Configure:
   - Application type: Web application
   - Name: CRM Platform
   - Authorized redirect URIs: 
     - `http://localhost:3000/api/google/callback` (desenvolvimento)
     - `https://seudominio.com/api/google/callback` (produção)

## 3. Variáveis de Ambiente

Adicione ao seu arquivo `.env`:

```env
# Google Calendar Integration
GOOGLE_CLIENT_ID=seu_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=seu_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/google/callback
```

## 4. Como Usar

1. **Conectar Conta Google:**
   - Acesse a página `/agenda`
   - Clique em "Conectar Google"
   - Autorize o acesso ao Google Calendar

2. **Criar Reuniões:**
   - Após conectar, o botão "Nova Reunião" ficará habilitado
   - Preencha os dados da reunião
   - Clique em "Criar Reunião"
   - O evento será criado no Google Calendar com link do Meet

## 5. Funcionalidades

- ✅ Integração multiusuário (cada usuário conecta sua conta)
- ✅ Criação de eventos no Google Calendar
- ✅ Geração automática de links do Google Meet
- ✅ Envio de convites por e-mail
- ✅ Visualização de status de conexão
- ✅ Interface intuitiva

## 6. Estrutura de Arquivos

```
app/api/google/
├── login/route.ts          # Redireciona para autenticação Google
├── callback/route.ts       # Processa callback do OAuth
├── create-event/route.ts   # Cria eventos no Calendar
└── status/route.ts         # Verifica status da conexão
```

## 7. Banco de Dados

Os campos adicionados ao modelo `User`:
- `googleAccessToken`: Token de acesso do Google
- `googleRefreshToken`: Token de renovação
- `googleEmail`: Email da conta Google conectada

## 8. Segurança

- Tokens são armazenados de forma segura no banco
- Cada usuário tem acesso apenas à sua própria conta Google
- Tokens são renovados automaticamente quando necessário 