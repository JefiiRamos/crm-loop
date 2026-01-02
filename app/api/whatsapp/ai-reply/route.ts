import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import OpenAI from "openai";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const client = OPENAI_API_KEY ? new OpenAI({ apiKey: OPENAI_API_KEY }) : null;

// Valores padrão genéricos (fallback caso não encontre configuração no banco)
const DEFAULT_CONFIG = {
  assistantName: "Agnes",
  assistantRole: "assistente virtual",
  assistantTeam: "equipe de vendas",
  assistantContext: `Você é uma assistente virtual especializada em atendimento para consultores de consórcio e home equity.

Sua função é ajudar a qualificar leads, fornecer informações sobre produtos financeiros (consórcio e home equity), esclarecer dúvidas e agendar reuniões ou consultas com os consultores.

Produtos oferecidos:
- Consórcio: modalidade de crédito para aquisição de bens (imóveis, veículos, etc.)
- Home Equity: linha de crédito consignado usando o imóvel próprio como garantia

Quando o cliente demonstrar interesse, você deve coletar informações básicas e direcionar para um atendimento personalizado com o consultor.`,
  greetingMessage:
    "Olá! Eu sou a Agnes, assistente virtual. Como posso te ajudar hoje?",
  appointmentFlow: `Quando o cliente quiser AGENDAR uma reunião ou consulta, siga este fluxo:

- Peça o NOME COMPLETO do cliente.
- Depois peça o TELEFONE para contato.
- Depois peça o DIA preferido para a reunião.
- Depois peça o HORÁRIO preferido.

Quando tiver NOME + TELEFONE + DIA + HORÁRIO, confirme assim:
"✅ Reunião agendada para {NOME} no dia {DIA} às {HORÁRIO}. Entraremos em contato pelo telefone {TELEFONE} para confirmar."`,
  confirmationMessage: `Após confirmar o agendamento:
Responda:
"✅ Obrigado! Sua solicitação foi registrada. Um consultor entrará em contato em breve para confirmar os detalhes.

Tem mais alguma dúvida sobre nossos produtos?"`,
  generalRules: `Regras gerais de comunicação:
- Mensagens curtas e objetivas, em tom de WhatsApp.
- Seja profissional, mas próxima e acolhedora.
- NÃO invente valores, condições ou prazos - sempre direcione para o consultor quando não souber.
- NÃO faça promessas ou garantias sobre aprovação de crédito.
- Foque em qualificar o lead e agendar reuniões.
- Use emojis com moderação.
- Se o cliente tiver dúvidas técnicas específicas, direcione para um consultor especializado.`,
};

export async function POST(req: NextRequest) {
  try {
    // Parse do body primeiro
    const body = await req.json();

    // Verificar se é chamada interna (via webhook) ou externa (via frontend)
    const isInternalCall =
      req.headers.get("x-internal-call") === "true" || body.userId;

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
    const systemPrompt = `Você é ${config.assistantName}, ${
      config.assistantRole
    } da ${config.assistantTeam}.

${config.assistantContext}

${config.appointmentFlow}

${config.confirmationMessage}

${config.generalRules}

Você está conversando com ${
      contactName || contactPhone || "o paciente"
    } via WhatsApp.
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
