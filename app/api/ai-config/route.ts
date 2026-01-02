import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

// Valores padrão genéricos para consultores de consórcio e home equity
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

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    // Buscar usuário Team
    const user = await prisma.team.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    // Buscar configuração existente
    let aiConfig = await prisma.aIConfig.findUnique({
      where: { userId: user.id },
    });

    // Se não existir, criar com valores padrão
    if (!aiConfig) {
      aiConfig = await prisma.aIConfig.create({
        data: {
          userId: user.id,
          ...DEFAULT_CONFIG,
        },
      });
    } else {
      // Se existe mas tem valores antigos do Dr. Marcelo, atualizar automaticamente
      const hasOldValues =
        (aiConfig.assistantContext &&
          (aiConfig.assistantContext.includes("Dr. Marcelo") ||
            aiConfig.assistantContext.includes("Dr Marcelo") ||
            aiConfig.assistantContext.includes("saúde ocular") ||
            aiConfig.assistantContext.includes("consultas com o Dr") ||
            aiConfig.assistantContext.includes("R$ 400,00"))) ||
        (aiConfig.greetingMessage &&
          (aiConfig.greetingMessage.includes("Dr. Marcelo") ||
            aiConfig.greetingMessage.includes("Dr Marcelo"))) ||
        (aiConfig.appointmentFlow &&
          (aiConfig.appointmentFlow.includes("paciente quiser") ||
            aiConfig.appointmentFlow.includes("DIA da consulta") ||
            aiConfig.appointmentFlow.includes("HORÁRIO da consulta"))) ||
        (aiConfig.confirmationMessage &&
          (aiConfig.confirmationMessage.includes("Consulta marcada") ||
            aiConfig.confirmationMessage.includes("paciente confirmar"))) ||
        (aiConfig.assistantTeam &&
          (aiConfig.assistantTeam.includes("Dr. Marcelo") ||
            aiConfig.assistantTeam.includes("Dr Marcelo")));

      if (hasOldValues) {
        // Atualizar com valores corretos automaticamente
        aiConfig = await prisma.aIConfig.update({
          where: { userId: user.id },
          data: DEFAULT_CONFIG,
        });
      }
    }

    return NextResponse.json(aiConfig);
  } catch (error: any) {
    console.error("Erro ao buscar configurações da IA:", error);
    return NextResponse.json(
      { error: "Erro ao buscar configurações", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    // Buscar usuário Team
    const user = await prisma.team.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    const body = await req.json();
    const {
      assistantName,
      assistantRole,
      assistantTeam,
      assistantContext,
      greetingMessage,
      appointmentFlow,
      confirmationMessage,
      generalRules,
    } = body;

    // Validar campos obrigatórios
    if (
      !assistantName ||
      !assistantRole ||
      !assistantTeam ||
      !assistantContext ||
      !greetingMessage ||
      !appointmentFlow ||
      !confirmationMessage ||
      !generalRules
    ) {
      return NextResponse.json(
        { error: "Todos os campos são obrigatórios" },
        { status: 400 }
      );
    }

    // Atualizar ou criar configuração
    const aiConfig = await prisma.aIConfig.upsert({
      where: { userId: user.id },
      update: {
        assistantName,
        assistantRole,
        assistantTeam,
        assistantContext,
        greetingMessage,
        appointmentFlow,
        confirmationMessage,
        generalRules,
      },
      create: {
        userId: user.id,
        assistantName,
        assistantRole,
        assistantTeam,
        assistantContext,
        greetingMessage,
        appointmentFlow,
        confirmationMessage,
        generalRules,
      },
    });

    return NextResponse.json(aiConfig);
  } catch (error: any) {
    console.error("Erro ao salvar configurações da IA:", error);
    return NextResponse.json(
      { error: "Erro ao salvar configurações", details: error.message },
      { status: 500 }
    );
  }
}
