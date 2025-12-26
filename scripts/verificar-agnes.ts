#!/usr/bin/env tsx
/**
 * Script para verificar a configuração da Agnes IA
 * 
 * Uso: npx tsx scripts/verificar-agnes.ts
 */

import OpenAI from "openai";

async function verificarConfiguracao() {
  console.log("🔍 Verificando configuração da Agnes IA...\n");

  // 1. Verificar variáveis de ambiente
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  const ASSISTANT_ID = process.env.ASSISTANT_ID;
  const VECTOR_STORE_ID = process.env.VECTOR_STORE_ID;

  console.log("📋 Variáveis de Ambiente:");
  console.log(`   OPENAI_API_KEY: ${OPENAI_API_KEY ? "✅ Configurada" : "❌ Não configurada"}`);
  console.log(`   ASSISTANT_ID: ${ASSISTANT_ID || "❌ Não configurado"}`);
  console.log(`   VECTOR_STORE_ID: ${VECTOR_STORE_ID || "❌ Não configurado (opcional)"}`);
  console.log("");

  // 2. Verificar nível de configuração
  if (!OPENAI_API_KEY) {
    console.log("❌ ERRO: OPENAI_API_KEY é obrigatória!");
    console.log("   Configure no arquivo .env.local:");
    console.log("   OPENAI_API_KEY=sk-proj-...");
    process.exit(1);
  }

  // 3. Testar conexão com OpenAI
  console.log("🔌 Testando conexão com OpenAI...");
  try {
    const client = new OpenAI({ apiKey: OPENAI_API_KEY });
    
    // Testar listagem de modelos (requisição simples)
    await client.models.list();
    console.log("   ✅ Conexão com OpenAI OK\n");
  } catch (error: any) {
    console.log("   ❌ Erro na conexão com OpenAI:");
    console.log(`   ${error.message}\n`);
    if (error.message.includes("Invalid API key")) {
      console.log("   Verifique se a OPENAI_API_KEY está correta!");
    }
    process.exit(1);
  }

  // 4. Verificar Assistant (se configurado)
  if (ASSISTANT_ID) {
    console.log("🤖 Verificando Assistant...");
    try {
      const client = new OpenAI({ apiKey: OPENAI_API_KEY });
      const assistant = await client.beta.assistants.retrieve(ASSISTANT_ID);
      console.log(`   ✅ Assistant encontrado: ${assistant.name || "Sem nome"}`);
      console.log(`   Modelo: ${assistant.model}`);
      console.log(`   ID: ${assistant.id}\n`);
    } catch (error: any) {
      console.log(`   ❌ Erro ao verificar Assistant: ${error.message}\n`);
      console.log("   Verifique se o ASSISTANT_ID está correto!");
    }
  } else {
    console.log("⚠️  ASSISTANT_ID não configurado (opcional, mas recomendado)\n");
  }

  // 5. Verificar Vector Store (se configurado)
  if (VECTOR_STORE_ID) {
    console.log("📚 Verificando Vector Store...");
    try {
      const client = new OpenAI({ apiKey: OPENAI_API_KEY });
      const vectorStore = await client.beta.vectorStores.retrieve(VECTOR_STORE_ID);
      console.log(`   ✅ Vector Store encontrado: ${vectorStore.name || "Sem nome"}`);
      console.log(`   Status: ${vectorStore.status}`);
      console.log(`   ID: ${vectorStore.id}\n`);
    } catch (error: any) {
      console.log(`   ❌ Erro ao verificar Vector Store: ${error.message}\n`);
      console.log("   Verifique se o VECTOR_STORE_ID está correto!");
    }
  } else {
    console.log("⚠️  VECTOR_STORE_ID não configurado (opcional, mas recomendado)\n");
  }

  // 6. Resumo
  console.log("📊 Resumo da Configuração:");
  if (ASSISTANT_ID && VECTOR_STORE_ID) {
    console.log("   🚀 Nível: COMPLETO");
    console.log("   ✅ Assistants API + Vector Store configurados");
    console.log("   ✅ Agnes terá acesso a documentos específicos");
  } else if (ASSISTANT_ID) {
    console.log("   ✅ Nível: INTERMEDIÁRIO");
    console.log("   ✅ Assistants API configurado");
    console.log("   ⚠️  Sem acesso a documentos (configure VECTOR_STORE_ID)");
  } else {
    console.log("   ⚠️  Nível: BÁSICO");
    console.log("   ✅ Chat Completions funcionando");
    console.log("   ⚠️  Sem Assistants API (configure ASSISTANT_ID)");
    console.log("   ⚠️  Sem acesso a documentos (configure VECTOR_STORE_ID)");
  }

  console.log("\n✅ Verificação concluída!");
}

verificarConfiguracao().catch((error) => {
  console.error("❌ Erro durante verificação:", error);
  process.exit(1);
});

