# 🤖 Configuração Completa da Agnes IA

## 📋 **Pré-requisitos**

Para a Agnes IA funcionar corretamente, você precisa configurar as seguintes variáveis de ambiente:

1. **OPENAI_API_KEY** - Chave da API da OpenAI (obrigatório)
2. **ASSISTANT_ID** - ID do Assistant criado na OpenAI (recomendado)
3. **VECTOR_STORE_ID** - ID do Vector Store com documentos (opcional, mas recomendado)
4. **ALLOW_PUBLIC_AGNES** - Permitir acesso público (opcional)

---

## 🔑 **Passo 1: Obter a Chave da API da OpenAI**

### 1.1. Criar conta na OpenAI
- Acesse: https://platform.openai.com/
- Crie uma conta ou faça login
- Vá para: https://platform.openai.com/api-keys

### 1.2. Criar uma API Key
- Clique em "Create new secret key"
- Dê um nome (ex: "Loop CRM - Agnes")
- Copie a chave (ela começa com `sk-proj-...` ou `sk-...`)
- ⚠️ **IMPORTANTE**: Salve a chave imediatamente, você não poderá vê-la novamente!

### 1.3. Adicionar ao arquivo `.env.local`
```env
OPENAI_API_KEY=sk-proj-sua-chave-aqui
```

---

## 🤖 **Passo 2: Criar um Assistant na OpenAI**

### 2.1. Acessar a plataforma
- Vá para: https://platform.openai.com/assistants
- Clique em "Create assistant"

### 2.2. Configurar o Assistant
- **Name**: `Agnes - Loop CRM`
- **Model**: `gpt-4o-mini` (mais econômico) ou `gpt-4o` (mais preciso)
- **Instructions**: 
```
Você é Agnes, IA do Loop CRM. Sua missão é explicar, orientar e qualificar leads com precisão e transparência sobre produtos financeiros (Home Equity, Consórcio, etc.). Seja clara, consultiva e humana. Use APENAS as informações dos arquivos anexados via file_search quando disponível.
```

### 2.3. Adicionar File Search (se tiver Vector Store)
- Em **Tools**, adicione: `File search`
- Se você já tem um Vector Store, configure-o aqui

### 2.4. Salvar e copiar o Assistant ID
- Clique em "Save"
- Copie o **Assistant ID** (começa com `asst_...`)
- Adicione ao `.env.local`:
```env
ASSISTANT_ID=asst_seu-assistant-id-aqui
```

---

## 📚 **Passo 3: Criar Vector Store (Opcional, mas Recomendado)**

O Vector Store permite que a Agnes acesse documentos PDF com conhecimento específico da sua empresa.

### 3.1. Preparar o documento
- Tenha um PDF com informações sobre seus produtos (Home Equity, Consórcio, etc.)
- O PDF deve estar em português e bem estruturado

### 3.2. Criar Vector Store via API

Crie um arquivo `scripts/create-vector-store.ts`:

```typescript
import OpenAI from "openai";
import * as fs from "fs";
import * as path from "path";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

async function createVectorStore() {
  // 1. Criar Vector Store
  const vectorStore = await client.beta.vectorStores.create({
    name: "Loop CRM Knowledge Base",
  });
  console.log("✅ Vector Store criado:", vectorStore.id);

  // 2. Fazer upload do PDF
  const filePath = path.join(process.cwd(), "docs", "seu-documento.pdf");
  const file = await client.files.create({
    file: fs.createReadStream(filePath),
    purpose: "assistants",
  });
  console.log("✅ Arquivo enviado:", file.id);

  // 3. Adicionar arquivo ao Vector Store
  await client.beta.vectorStores.files.create(vectorStore.id, {
    file_id: file.id,
  });
  console.log("✅ Arquivo adicionado ao Vector Store");

  // 4. Aguardar indexação (pode levar alguns minutos)
  console.log("⏳ Aguardando indexação...");
  let status = "in_progress";
  while (status === "in_progress") {
    await new Promise((r) => setTimeout(r, 5000));
    const vs = await client.beta.vectorStores.retrieve(vectorStore.id);
    status = vs.status;
    console.log("Status:", status);
  }

  console.log("\n✅ Vector Store configurado com sucesso!");
  console.log("VECTOR_STORE_ID=", vectorStore.id);
}

createVectorStore().catch(console.error);
```

### 3.3. Executar o script
```bash
# Instalar dependências se necessário
npm install openai

# Executar
npx tsx scripts/create-vector-store.ts
```

### 3.4. Adicionar ao `.env.local`
```env
VECTOR_STORE_ID=vs_seu-vector-store-id-aqui
```

---

## ⚙️ **Passo 4: Configurar Variáveis de Ambiente**

Crie ou edite o arquivo `.env.local` na raiz do projeto:

```env
# OpenAI API Key (OBRIGATÓRIO)
OPENAI_API_KEY=sk-proj-sua-chave-aqui

# Assistant ID (RECOMENDADO)
ASSISTANT_ID=asst_seu-assistant-id-aqui

# Vector Store ID (OPCIONAL, mas recomendado para conhecimento específico)
VECTOR_STORE_ID=vs_seu-vector-store-id-aqui

# Permitir acesso público (OPCIONAL)
# Se definido como "1", usuários não logados podem usar a Agnes
ALLOW_PUBLIC_AGNES=0
```

---

## ✅ **Passo 5: Verificar Configuração**

### 5.1. Verificar variáveis de ambiente
Acesse: http://localhost:3000/api/test-env

Você deve ver:
```json
{
  "OPENAI_API_KEY": "Configurada",
  "ASSISTANT_ID": "asst_...",
  "ALLOW_PUBLIC_AGNES": "0"
}
```

### 5.2. Testar a Agnes
1. Inicie o servidor: `npm run dev`
2. Acesse: http://localhost:3000/dashboard/agnes
3. Faça uma pergunta de teste: "O que é Home Equity?"

---

## 🎯 **Níveis de Funcionamento**

A Agnes funciona em 3 níveis, dependendo da configuração:

### **Nível 1: Básico (só OPENAI_API_KEY)**
- ✅ Funciona com Chat Completions
- ✅ Respostas genéricas baseadas no conhecimento da OpenAI
- ⚠️ Não tem acesso a documentos específicos

### **Nível 2: Intermediário (+ ASSISTANT_ID)**
- ✅ Usa Assistants API
- ✅ Melhor contexto e memória
- ✅ Respostas mais consistentes
- ⚠️ Ainda sem documentos específicos

### **Nível 3: Completo (+ VECTOR_STORE_ID)**
- ✅ Acesso a documentos PDF
- ✅ Respostas baseadas no conhecimento da empresa
- ✅ Citações automáticas
- ✅ Conhecimento específico sobre produtos

---

## 🔧 **Solução de Problemas**

### **Problema: "OpenAI API não configurada"**
**Solução:**
1. Verifique se o arquivo `.env.local` existe
2. Verifique se `OPENAI_API_KEY` está definida
3. Reinicie o servidor: `npm run dev`

### **Problema: "ASSISTANT_ID não configurado"**
**Solução:**
1. Crie um Assistant na OpenAI (Passo 2)
2. Adicione `ASSISTANT_ID` ao `.env.local`
3. Reinicie o servidor

### **Problema: Respostas genéricas**
**Solução:**
1. Configure o `VECTOR_STORE_ID` (Passo 3)
2. Certifique-se de que o PDF foi indexado corretamente
3. Verifique os logs do servidor para erros

### **Problema: Erro 401 (Não autorizado)**
**Solução:**
1. Verifique se está logado no sistema
2. Ou defina `ALLOW_PUBLIC_AGNES=1` no `.env.local`

### **Problema: Erro 500**
**Solução:**
1. Verifique os logs do servidor
2. Verifique se todas as variáveis estão corretas
3. Teste a API Key diretamente na OpenAI

---

## 📊 **Verificar Status**

### **Endpoint de Teste:**
```
GET /api/test-env
```

### **Testar API diretamente:**
```bash
curl -X POST http://localhost:3000/api/agnes/ask-varied \
  -H "Content-Type: application/json" \
  -d '{"question": "O que é Home Equity?"}'
```

---

## 🚀 **Próximos Passos**

Após configurar:

1. ✅ Teste a Agnes fazendo perguntas variadas
2. ✅ Adicione mais documentos ao Vector Store se necessário
3. ✅ Ajuste as instruções do Assistant conforme necessário
4. ✅ Monitore os custos na OpenAI Dashboard

---

## 💰 **Custos**

### **Modelos OpenAI:**
- `gpt-4o-mini`: ~$0.15 por 1M tokens (recomendado)
- `gpt-4o`: ~$2.50 por 1M tokens (mais preciso)

### **Assistants API:**
- Custo adicional por uso
- File Search: custo de indexação + uso

### **Monitoramento:**
- Acesse: https://platform.openai.com/usage
- Configure limites de uso se necessário

---

## ✅ **Checklist Final**

- [ ] `OPENAI_API_KEY` configurada no `.env.local`
- [ ] `ASSISTANT_ID` criado e configurado
- [ ] `VECTOR_STORE_ID` criado (opcional)
- [ ] Servidor reiniciado após adicionar variáveis
- [ ] Teste realizado com sucesso
- [ ] Agnes respondendo corretamente

---

**🎉 Pronto! Sua Agnes IA está configurada e funcionando!**

