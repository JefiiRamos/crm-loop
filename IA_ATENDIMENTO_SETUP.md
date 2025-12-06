# IA de Atendimento - Home Equity Dr. Zeus Capital

## Visão Geral

A IA de Atendimento é um sistema inteligente especializado em **Home Equity** que ajuda os consultores a responder dúvidas dos clientes sobre produtos, serviços e procedimentos da Dr. Zeus Capital. A IA utiliza uma base de conhecimento personalizada baseada no PDF oficial da empresa para fornecer respostas precisas e consistentes.

## Funcionalidades

### 🎯 Chat Inteligente
- Interface de chat em tempo real
- Respostas baseadas na documentação da empresa
- Suporte a múltiplas categorias de perguntas
- Histórico de conversas

### 📚 Base de Conhecimento
- Documentação organizada por categorias
- Filtros por tipo de informação
- Sistema de tags para busca rápida
- Atualizações automáticas de conteúdo

### 🔍 Categorias Disponíveis
- **Produtos**: Home Equity e soluções financeiras
- **Políticas**: Elegibilidade e perfis de cliente
- **Procedimentos**: Processos e documentação
- **Segurança**: Seguros e proteções
- **Perfis**: Tipos de cliente e estratégias
- **Empresa**: Visão, missão e pilares estratégicos

## Como Usar

### 1. Acessar a IA
- Navegue para `/dashboard/ia-atendimento` na sidebar
- A página requer permissão de "whatsapp" (mesma do atendimento)

### 2. Fazer Perguntas
- Digite sua pergunta no campo de texto
- Pressione Enter para enviar
- A IA processará e responderá automaticamente

### 3. Consultar Documentação
- Clique em "Documentação" para abrir a sidebar
- Use os filtros por categoria
- Clique em qualquer item para ver detalhes

## Configuração

### Base de Conhecimento Atual

A IA está configurada com informações completas do PDF oficial da Dr. Zeus Capital sobre:

#### Home Equity - Produto Principal
- **Valor mínimo**: R$100.000,00
- **Juros**: 1,19% a 1,60% ao mês
- **Prazos**: 36 a 240 meses
- **Carência**: Até 180 dias
- **LTV máximo**: 60% do valor do imóvel

#### Elegibilidade e Perfis
- **Idade máxima**: 80 anos
- **Perfil ideal**: Alta renda, bom patrimônio
- **Aceitamos**: Negativados, casais com um cônjuge negativado, autônomos
- **Não atendemos**: Cidades pequenas, terrenos sem liquidez, renda muito baixa

#### Imóveis Aceitos
- **Urbanos**: Residenciais (LTV 60%), comerciais (LTV 50%), mistos (LTV 45%), galpões (LTV 40%)
- **Rurais**: Área superior a 30 hectares, produção ativa, documentação regular

#### Benefícios e Vantagens
- Planejamento patrimonial e blindagem estratégica
- Carência de até 180 dias para empresários
- Venda de imóveis com Home Equity
- Uso livre do recurso
- Alavancagem financeira com retorno acima da dívida

### Personalização

Para personalizar as respostas da IA:

1. **Editar Base de Conhecimento**:
   - Acesse `app/api/ai-chat/route.ts`
   - Modifique o objeto `knowledgeBase` (já configurado com o PDF)
   - Adicione novas categorias e respostas específicas

2. **Adicionar Documentação**:
   - Acesse `app/api/ai-documentation/route.ts`
   - Adicione novos itens ao array `documentation`
   - Use as categorias existentes ou crie novas
   - A documentação já está sincronizada com o PDF oficial

3. **Configurar Permissões**:
   - Apenas admins e diretores podem criar documentação
   - Todos os usuários com permissão de atendimento podem usar a IA

## Estrutura Técnica

### Arquivos Principais
- `app/dashboard/ia-atendimento/page.tsx` - Interface principal
- `app/api/ai-chat/route.ts` - API do chat da IA
- `app/api/ai-documentation/route.ts` - API da documentação
- `app/dashboard/ia-atendimento/ia-styles.module.scss` - Estilos

### APIs

#### `/api/ai-chat`
- **POST**: Envia mensagem e recebe resposta da IA
- **Autenticação**: Requer sessão válida
- **Resposta**: Mensagem da IA com formatação

#### `/api/ai-documentation`
- **GET**: Lista documentação (com filtros opcionais)
- **POST**: Cria nova documentação (apenas admin/diretor)
- **Filtros**: `category`, `search`

### Estado da Aplicação
- Mensagens do chat
- Documentação carregada
- Categoria selecionada
- Estado de loading

## Exemplos de Uso

### Perguntas Comuns e Respostas

#### "Como funciona o Home Equity?"
A IA responderá com:
- Descrição completa do produto
- Características principais (valor mínimo, prazos, carência, juros)
- Por que escolher a Dr. Zeus Capital

#### "Quem pode contratar?"
A IA explicará:
- Perfil ideal do cliente
- Idade máxima (80 anos)
- Quem atendemos com eficiência
- Quem não conseguimos atender

#### "Quais imóveis são aceitos?"
A IA listará:
- Tipos de imóveis urbanos e seus LTVs
- Requisitos para imóveis rurais
- Outros critérios de elegibilidade

#### "Quais são os benefícios?"
A IA detalhará:
- Planejamento patrimonial e blindagem
- Carência para empresários
- Venda de imóveis com Home Equity
- Uso livre do recurso
- Alavancagem financeira

#### "Como funciona a segurança?"
A IA explicará:
- Seguros obrigatórios (DFI e MIP)
- Como mitigamos riscos
- Recomendações inteligentes

## Integração com o Sistema

### Permissões
- **Usuários comuns**: Podem usar a IA e consultar documentação
- **Gerentes**: Podem usar a IA e consultar documentação
- **Diretores**: Podem usar a IA, consultar e criar documentação
- **Administradores**: Acesso total ao sistema

### Sidebar
- Item "IA de Atendimento - Home Equity" adicionado à sidebar
- Posicionado após "Atendimento" para organização lógica
- Ícone de robô (Bot) para identificação visual
- Mesma permissão do atendimento (whatsapp)

## Manutenção e Atualizações

### Adicionar Novas Respostas
1. Identifique a categoria da pergunta
2. Adicione a lógica no `findBestResponse()` em `ai-chat/route.ts`
3. Teste com diferentes variações da pergunta
4. Atualize a documentação se necessário

### Atualizar Documentação
1. Acesse a API de documentação
2. Adicione novos itens ou modifique existentes
3. Use tags relevantes para melhor busca
4. Mantenha as datas de atualização corretas

### Monitoramento
- Verifique logs da API para erros
- Monitore tempo de resposta da IA
- Acompanhe uso e feedback dos usuários

## Próximos Passos

### Funcionalidades Futuras
- **Histórico de Conversas**: Salvar conversas no banco
- **Análise de Sentimento**: Identificar intenção do cliente
- **Integração com Leads**: Associar conversas a leads específicos
- **Relatórios**: Métricas de uso e eficácia da IA
- **Treinamento**: Sistema de feedback para melhorar respostas
- **Simulador Integrado**: Cálculos automáticos de Home Equity
- **Perfil do Cliente**: Identificação automática do perfil ideal
- **Documentação Dinâmica**: Atualização automática da base de conhecimento

### Melhorias Técnicas
- **Cache**: Implementar cache para respostas frequentes
- **Rate Limiting**: Proteger contra spam
- **Logs Estruturados**: Melhor monitoramento
- **Testes**: Cobertura de testes automatizados

## Suporte

Para dúvidas ou problemas:
1. Verifique os logs da API
2. Teste as funcionalidades básicas
3. Consulte a documentação técnica
4. Entre em contato com a equipe de desenvolvimento
5. Consulte o PDF oficial da Dr. Zeus Capital para referência
6. Verifique se as respostas estão alinhadas com a documentação oficial

---

**Versão**: 1.0.0  
**Última Atualização**: Janeiro 2024  
**Desenvolvido para**: Dr. Zeus Capital CRM 