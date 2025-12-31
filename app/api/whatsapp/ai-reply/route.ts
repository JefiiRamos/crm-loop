import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import OpenAI from "openai";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const client = OPENAI_API_KEY ? new OpenAI({ apiKey: OPENAI_API_KEY }) : null;

// Valores padrão (mesmos do ai-config)
const DEFAULT_CONFIG = {
  assistantName: "Agnes",
  assistantRole: "assistente virtual",
  assistantTeam: "equipe do Dr. Marcelo",
  assistantContext: `Olá! Eu me chamo Agnes😊, faço parte da equipe do Dr. Marcelo. Como posso te ajudar hoje?
As consultas com o Dr. Marcelo são bastante simples e eficazes! Aqui está como funciona:

1. Agendamento: Você pode agendar sua consulta escolhendo a data e o horário que melhor se encaixem na sua rotina. Para agendar, preciso apenas do seu nome completo.

2. Consulta: Durante a consulta, o Dr. Marcelo fará uma avaliação detalhada da sua saúde ocular. Ele pode solicitar exames, esclarecer suas dúvidas e discutir opções de tratamento, se necessário.

3. Retorno: Caso o Dr. Marcelo considere necessário, você terá direito a um retorno, que já está incluído no valor da consulta.

A consulta custa R$ 400,00 e inclui o direito a retorno, caso seja necessário.

Se precisar agendar um horário ou tiver mais perguntas, estou aqui para ajudar!`,
  greetingMessage:
    "Olá! Eu me chamo Agnes😊, faço parte da equipe do Dr. Marcelo. Como posso te ajudar hoje?",
  appointmentFlow: `Quando o paciente quiser AGENDAR, siga este fluxo de agendamento:

- Peça o NOME COMPLETO, caso ainda não saiba.
- Depois peça o DIA da consulta.
- Depois peça o HORÁRIO da consulta.

Quando tiver NOME + DIA + HORÁRIO, confirme assim:
"{DIA} às {HORÁRIO}, para {NOME}. Confere?"`,
  confirmationMessage: `Se o paciente confirmar:
Responda APENAS:
"✅ Consulta marcada para {NOME} no dia {DIA} às {HORÁRIO}."

Depois disso, encerre o atendimento e NÃO faça novas perguntas.`,
  generalRules: `Regras gerais:
- Mensagens curtas, em tom de WhatsApp.
- Não invente preços diferentes dos informados.
- Não faça diagnóstico nem prescreva tratamento.
- Não use emojis em excesso.`,
};

export async function POST(req: NextRequest) {
  try {
    // Parse do body primeiro
    const body = await req.json();
    
    // Verificar se é chamada interna (via webhook) ou externa (via frontend)
    const isInternalCall = req.headers.get("x-internal-call") === "true" || body.userId;
    
    let user;
    
    if (isInternalCall) {
      // Chamada interna: buscar usuário pelo userId passado no body
      const { userId } = body;
      
      if (!userId) {
        return NextResponse.json(
          { error: "userId é obrigatório para chamadas internas" },
          { status: 400 }
        );
      }
      
      user = await prisma.team.findUnique({
        where: { id: userId },
      });
    } else {
      // Chamada externa: usar autenticação normal
      const session = await getServerSession(authOptions);

      if (!session?.user?.email) {
        return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
      }

      user = await prisma.team.findUnique({
        where: { email: session.user.email },
      });
    }

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    // Buscar configuração da IA
    let aiConfig = await prisma.aIConfig.findUnique({
      where: { userId: user.id },
    });

    // Usar valores padrão se não houver configuração
    const config = aiConfig || DEFAULT_CONFIG;

    const { chatId, contactName, contactPhone, messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Mensagens são obrigatórias" },
        { status: 400 }
      );
    }

    // Verificar se OpenAI está configurado
    if (!client) {
      return NextResponse.json(
        { error: "OpenAI API não configurada" },
        { status: 500 }
      );
    }

    // Pegar a última mensagem do usuário
    const lastUserMessage = messages
      .filter((m: any) => m.role === "user")
      .slice(-1)[0];

    if (!lastUserMessage) {
      return NextResponse.json(
        { error: "Nenhuma mensagem do usuário encontrada" },
        { status: 400 }
      );
    }

    // Montar o contexto do sistema com a configuração da IA
    const systemPrompt = `Você é ${config.assistantName}, ${config.assistantRole} da ${config.assistantTeam}.

${config.assistantContext}

${config.appointmentFlow}

${config.confirmationMessage}

${config.generalRules}

Você está conversando com ${contactName || contactPhone || "o paciente"} via WhatsApp.
Seja natural, amigável e responda de forma curta e objetiva, como se estivesse no WhatsApp.`;

    // Preparar mensagens para o OpenAI (últimas 15 para contexto)
    const conversationMessages = messages.slice(-15).map((msg: any) => ({
      role: msg.role === "user" ? "user" : "assistant",
      content: msg.content || "",
    }));

    console.log("🤖 Gerando resposta da IA para:", contactName || contactPhone);
    console.log("📝 Última mensagem do usuário:", lastUserMessage.content);

    // Chamar OpenAI
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        ...conversationMessages,
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    const reply = completion.choices[0]?.message?.content?.trim();

    if (!reply) {
      return NextResponse.json(
        { error: "Não foi possível gerar resposta" },
        { status: 500 }
      );
    }

    console.log("✅ Resposta gerada:", reply);

    return NextResponse.json({
      ok: true,
      reply,
    });
  } catch (error: any) {
    console.error("❌ Erro ao gerar resposta da IA:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error.message || "Erro ao gerar resposta da IA",
      },
      { status: 500 }
    );
  }
}

