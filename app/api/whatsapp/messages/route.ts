import { PrismaClient } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chatId = searchParams.get("chatId");
    const showArchived = searchParams.get("showArchived") === "true";

    if (!chatId) {
      return NextResponse.json(
        { error: "ID do chat é obrigatório" },
        { status: 400 }
      );
    }

    console.log("📨 [whatsapp/messages] Buscando mensagens:", {
      chatId,
      showArchived,
    });

    // Buscar uma mensagem desse chat (e sessão, se informada) para descobrir o contato
    const firstMsg = await prisma.whatsAppMessage.findFirst({
      where: {
        chatId,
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
      console.log(firstMsg, "firstMsg");
      return NextResponse.json(
        { error: "Chat ou contato não encontrado" },
        { status: 404 }
      );
    }

    // Buscar mensagens baseado no parâmetro showArchived
    const messages = await prisma.whatsAppMessage.findMany({
      where: {
        chatId,
        archived: showArchived, // <-- se showArchived=true, busca arquivadas; se false, busca não arquivadas
      },
      orderBy: { timestamp: "asc" },
    });
    console.log(messages);

    // Formatar as mensagens
    const formattedMessages = messages.map((message) => ({
      id: message.id,
      messageId: message.messageId,
      text: message.body || "",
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
      sessionName: firstMsg?.contact?.session?.sessionName || "",
      contactId: firstMsg.contact?.id,
      contactName: firstMsg.contact?.name,
      contactPhone: firstMsg.contact?.phone,
    }));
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
  }
}
