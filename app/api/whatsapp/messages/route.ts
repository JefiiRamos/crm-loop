import { PrismaClient } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chatId = searchParams.get("chatId");
    const sessionName = searchParams.get("sessionName");
    const sessionId = searchParams.get("sessionId");
    const showArchived = searchParams.get("showArchived") === "true";

    if (!chatId) {
      return NextResponse.json(
        { error: "ID do chat é obrigatório" },
        { status: 400 }
      );
    }

    console.log("📨 [whatsapp/messages] Buscando mensagens:", {
      chatId,
      sessionName,
      sessionId,
      showArchived,
    });

    // Se não houver sessionId nem sessionName, buscar todas as mensagens do chatId
    // (pode ser necessário para compatibilidade, mas idealmente sempre deve ter sessão)
    if (!sessionId && !sessionName) {
      console.warn("⚠️ [whatsapp/messages] Nenhuma sessão fornecida, buscando todas as mensagens do chatId");
    }

    // Construir filtro de where
    const baseWhere: any = {
      chatId,
    };

    // Se sessionId foi fornecido, filtrar por ele (mais preciso)
    let finalSessionId = sessionId;
    if (!finalSessionId && sessionName) {
      // Se apenas sessionName foi fornecido, buscar o sessionId primeiro
      const session = await prisma.whatsAppSession.findFirst({
        where: {
          sessionName: sessionName,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (session) {
        finalSessionId = session.id;
      }
    }

    if (finalSessionId) {
      baseWhere.sessionId = finalSessionId;
      console.log(`📨 [whatsapp/messages] Filtrando por sessionId: ${finalSessionId}`);
    } else {
      console.warn("⚠️ [whatsapp/messages] Nenhum sessionId encontrado, buscando mensagens de todas as sessões");
    }

    // Filtrar por archived
    // Se showArchived for true, buscar apenas arquivadas
    // Se showArchived for false, buscar apenas não arquivadas
    // Nota: archived tem @default(false) no schema, então nunca será null
    const whereClause = {
      ...baseWhere,
      archived: showArchived, // true para arquivadas, false para não arquivadas
    };

    // Buscar mensagens com os filtros aplicados
    const messages = await prisma.whatsAppMessage.findMany({
      where: whereClause,
      orderBy: { timestamp: "asc" },
      include: {
        contact: {
          include: {
            session: {
              select: { sessionName: true, connectionStatus: true },
            },
          },
        },
      },
    });

    console.log(`📨 [whatsapp/messages] Encontradas ${messages.length} mensagens para chatId: ${chatId}`);

    // Buscar uma mensagem para obter informações do contato (se não encontrou nenhuma, usar a primeira)
    const firstMsg = messages[0] || await prisma.whatsAppMessage.findFirst({
      where: {
        chatId,
        ...(sessionId ? { sessionId } : {}),
      },
      include: {
        contact: {
          include: {
            session: {
              select: { sessionName: true, connectionStatus: true },
            },
          },
        },
      },
      orderBy: { timestamp: "asc" },
    });

    if (!firstMsg || !firstMsg.contact) {
      console.log("❌ [whatsapp/messages] Chat ou contato não encontrado");
      return NextResponse.json(
        { error: "Chat ou contato não encontrado" },
        { status: 404 }
      );
    }

    // Formatar as mensagens
    const formattedMessages = messages.map((message) => ({
      id: message.id,
      messageId: message.messageId,
      text: message.body || message.caption || "",
      timestamp: message.timestamp,
      direction: message.fromMe ? "outbound" : "inbound",
      fromType: message.fromMe ? "user" : "contact",
      type: message.type,
      mediaUrl: message.mediaUrl,
      mediaType: message.mediaType,
      fileName: message.fileName,
      caption: message.caption,
      quotedMsgId: message.quotedMsgId,
      isForwarded: message.isForwarded,
      isGroupMsg: message.isGroupMsg,
      author: message.author,
      channel: "whatsapp",
      sessionName: message.contact?.session?.sessionName || firstMsg?.contact?.session?.sessionName || "",
      contactId: message.contact?.id || firstMsg.contact?.id,
      contactName: message.contact?.name || firstMsg.contact?.name,
      contactPhone: message.contact?.phone || firstMsg.contact?.phone,
      body: message.body, // Incluir body também para compatibilidade
    }));
    
    console.log(`✅ [whatsapp/messages] Retornando ${formattedMessages.length} mensagens formatadas`);
    return NextResponse.json(formattedMessages);
  } catch (error) {
    console.error("❌ Erro ao buscar mensagens do WhatsApp:", error);
    return NextResponse.json(
      {
        error: "Erro interno do servidor",
        message: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
