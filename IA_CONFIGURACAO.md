# 🤖 Configuração da IA - Dr. Zeus Capital

## 📚 Base de Conhecimento Implementada

A IA foi configurada com uma base de conhecimento completa sobre **Home Equity** da Dr. Zeus Capital, incluindo:

### 🏠 **Produto Principal**
- **Home Equity**: Solução financeira usando imóvel como garantia
- **Valor mínimo**: R$100.000,00
- **Prazos**: 36 a 240 meses
- **Carência**: até 180 dias
- **Juros**: 1,19% a 1,60% ao mês
- **LTV máximo**: 60% do valor do imóvel

### 🏘️ **Tipos de Imóveis Aceitos**
- **Residenciais**: casas, apartamentos (LTV até 60%)
- **Comerciais**: lojas, escritórios (LTV até 50%)
- **Mistos**: comercial + residencial (LTV até 45%)
- **Galpões**: (LTV até 40%)
- **Rurais**: área superior a 30 hectares, com produção ativa

### 👥 **Elegibilidade**
- **Idade máxima**: 80 anos
- **Perfil ideal**: alta renda, bom patrimônio
- **Aceita negativados**: sim, com análise personalizada
- **Casais**: um dos cônjuges pode estar negativado
- **Autônomos**: renda irregular mas bom patrimônio

### 🛡️ **Seguros e Proteções**
- **Seguro DFI**: Danos Físicos ao Imóvel
- **Seguro MIP**: Morte ou Invalidez Permanente
- **Proteção completa**: incluídos no contrato

### ⏰ **Processo e Prazos**
- **Processo completo**: 15 a 30 dias
- **Liberação**: 4 a 10 dias úteis após aprovação
- **Documentação**: equipe cuida de 90% da burocracia

## 🔧 **Como Funciona**

### 1. **Sistema de Chat**
- Interface amigável em `/ai-chat`
- Histórico salvo no banco de dados
- Respostas baseadas na base de conhecimento

### 2. **API de IA**
- Endpoint: `/api/ask`
- Usa GPT-4o-mini da OpenAI
- Contexto específico sobre Home Equity
- Respostas em português brasileiro

### 3. **Base de Dados**
- Modelo `KbMessage` para histórico
- Campo `answer` com suporte a textos longos
- Relacionamento com usuário autenticado

## 📖 **Exemplos de Perguntas**

### ✅ **Perguntas que a IA responde:**
- "Como funciona o Home Equity?"
- "Quem pode contratar?"
- "Quais são os juros?"
- "Quanto tempo demora a aprovação?"
- "Quais documentos preciso?"
- "Aceitam imóveis rurais?"
- "Como funciona a carência?"
- "Quais são os seguros?"

### ❌ **Perguntas fora do escopo:**
- "Como investir em ações?"
- "Qual o melhor banco?"
- "Como funciona o financiamento tradicional?"

## 🚀 **Como Usar**

### **Para Usuários:**
1. Acesse `/ai-chat`
2. Faça perguntas sobre Home Equity
3. Receba respostas baseadas na base de conhecimento
4. Histórico salvo automaticamente

### **Para Desenvolvedores:**
1. API disponível em `/api/ask`
2. Autenticação via NextAuth
3. Respostas em formato JSON
4. Suporte a citações (futuro)

## 🔮 **Funcionalidades Futuras**

### **Próximas Implementações:**
- [ ] Integração com Vector Store para PDFs
- [ ] Citações automáticas de documentos
- [ ] Análise de documentos enviados
- [ ] Chat em tempo real
- [ ] Múltiplas bases de conhecimento

### **Melhorias Técnicas:**
- [ ] Cache de respostas frequentes
- [ ] Análise de sentimento das perguntas
- [ ] Sugestões de perguntas relacionadas
- [ ] Métricas de uso e satisfação

## 📝 **Configuração Técnica**

### **Variáveis de Ambiente:**
```env
OPENAI_API_KEY=sk-...
VECTOR_STORE_ID=vs_... # Para futuras implementações
```

### **Dependências:**
- `openai`: Cliente da API OpenAI
- `next-auth`: Autenticação
- `@prisma/client`: Banco de dados
- `bcryptjs`: Hash de senhas

### **Arquivos Principais:**
- `app/api/ask/route.ts`: API principal da IA
- `app/ai-chat/page.tsx`: Interface do chat
- `components/Chat.tsx`: Componente do chat
- `lib/auth.ts`: Configuração de autenticação
- `prisma/schema.prisma`: Modelo de dados

## 🎯 **Objetivos da IA**

1. **Educar**: Explicar Home Equity de forma clara
2. **Qualificar**: Identificar leads interessados
3. **Apoiar**: Ajudar equipe de vendas
4. **Documentar**: Manter histórico de conversas
5. **Melhorar**: Aprender com interações

---

*IA configurada para ser especialista em Home Equity da Dr. Zeus Capital* 🏢✨ 