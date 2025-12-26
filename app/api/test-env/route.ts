import { NextResponse } from "next/server";

export async function GET() {
  const config = {
    OPENAI_API_KEY: process.env.OPENAI_API_KEY ? "✅ Configurada" : "❌ Não configurada",
    ASSISTANT_ID: process.env.ASSISTANT_ID || "❌ Não configurado",
    VECTOR_STORE_ID: process.env.VECTOR_STORE_ID || "❌ Não configurado (opcional)",
    ALLOW_PUBLIC_AGNES: process.env.ALLOW_PUBLIC_AGNES || "Não configurado",
    status: "ok" as const,
    nivel: "" as string,
  };

  // Determinar nível de configuração
  if (!process.env.OPENAI_API_KEY) {
    config.status = "error" as const;
    config.nivel = "❌ Nenhum - OPENAI_API_KEY é obrigatória";
  } else if (!process.env.ASSISTANT_ID && !process.env.VECTOR_STORE_ID) {
    config.nivel = "⚠️ Básico - Só Chat Completions (sem documentos)";
  } else if (process.env.ASSISTANT_ID && !process.env.VECTOR_STORE_ID) {
    config.nivel = "✅ Intermediário - Assistants API (sem documentos)";
  } else if (process.env.ASSISTANT_ID && process.env.VECTOR_STORE_ID) {
    config.nivel = "🚀 Completo - Assistants API + Vector Store (com documentos)";
  } else {
    config.nivel = "✅ Básico - Chat Completions";
  }

  return NextResponse.json(config, {
    status: config.status === "error" ? 500 : 200,
  });
} 