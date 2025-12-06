# 🔐 Configuração do Google OAuth 2.0

## 📋 **Passo a Passo Completo**

### 1. **Google Cloud Console**

#### 1.1 Acesse o Console

- Vá para: https://console.cloud.google.com/
- Selecione seu projeto (ou crie um novo)

#### 1.2 Ative a Google Calendar API

- No menu lateral: **"APIs e Serviços"** → **"Biblioteca"**
- Procure por **"Google Calendar API"**
- Clique em **"Ativar"**

#### 1.3 Configure as Credenciais OAuth 2.0

- Vá em **"APIs e Serviços"** → **"Credenciais"**
- Clique em **"+ CRIAR CREDENCIAIS"** → **"ID do cliente OAuth 2.0"**

#### 1.4 Configure o Tipo de Aplicação

- Selecione **"Aplicação da Web"**
- Nome: `CRM Sistema` (ou qualquer nome)

#### 1.5 Configure os URIs de Redirecionamento

**Para desenvolvimento local:**

```
http://localhost:3000/api/google/callback
```

**Para produção:**

```
https://seu-dominio.com/api/google/callback
```

### 2. **Variáveis de Ambiente**

Crie um arquivo `.env.local` na raiz do projeto com:

```env
# Google OAuth 2.0 Configuration
GOOGLE_CLIENT_ID=seu_client_id_aqui
GOOGLE_CLIENT_SECRET=seu_client_secret_aqui
GOOGLE_REDIRECT_URI=http://localhost:3000/api/google/callback
```

### 3. **Informações Necessárias do Google Cloud Console**

Após configurar, você precisará de:

1. **Client ID** (ex: `123456789-abcdefg.apps.googleusercontent.com`)
2. **Client Secret** (ex: `GOCSPX-abcdefghijklmnop`)

### 4. **Teste a Configuração**

1. Reinicie o servidor de desenvolvimento
2. Vá para `/agenda`
3. Clique em "Conectar Google"
4. Faça login com sua conta Google
5. Autorize as permissões
6. Teste o agendamento de reuniões

### 5. **Permissões Necessárias**

O sistema solicitará estas permissões:

- ✅ **Google Calendar** - Para criar eventos
- ✅ **Google Meet** - Para gerar links de videoconferência
- ✅ **Informações do perfil** - Para identificar o usuário

### 6. **Troubleshooting**

#### Erro: "redirect_uri_mismatch"

- Verifique se o URI no Google Cloud Console está exatamente igual ao do `.env.local`

#### Erro: "invalid_client"

- Verifique se o Client ID e Client Secret estão corretos

#### Erro: "access_denied"

- O usuário negou as permissões - tente novamente

### 7. **Para Produção**

Quando for para produção:

1. Adicione o domínio de produção no Google Cloud Console
2. Atualize o `GOOGLE_REDIRECT_URI` no `.env.local`
3. Reinicie o servidor

---

## 🚀 **Próximos Passos**

Após configurar:

1. ✅ Teste a conexão na página `/agenda`
2. ✅ Teste o agendamento de reuniões na página `/leads`
3. ✅ Verifique se os links do Google Meet são gerados corretamente
