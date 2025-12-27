import { PrismaClient } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const prisma = new PrismaClient();

/**
 * API para buscar chats/conversas do WhatsApp
 *
 * NOVA ABORDAGEM:
 * - Busca diretamente os contatos (WhatsAppContact) das sessões do usuário
 * - Filtra por archived conforme o parâmetro showArchived
 * - Para cada contato, busca a última mensagem
 * - Ordena por lastMessageAt (mais recente primeiro)
 */
export async function GET(request: NextRequest) {
  const nextSession = await getServerSession(authOptions);

  if (!nextSession?.user?.email) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  try {
    // Buscar usuário Team pelo email
    const team = await prisma.team.findUnique({
      where: { email: nextSession.user.email },
      select: { id: true },
    });

    if (!team) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    const userId = team.id;
    const { searchParams } = new URL(request.url);
    const showArchived = searchParams.get("showArchived") === "true";

    console.log("📋 [whatsapp/chats] showArchived:", showArchived);
    console.log("📋 [whatsapp/chats] userId:", userId);

    // Buscar contatos diretamente das sessões do usuário
    // Filtro: contatos de sessões que pertencem ao userId E archived conforme showArchived
    // Nota: archived tem @default(false) no schema, então nunca será null
    const contactsWhere = {
        session: {
          userId: userId,
          deletedAt: null, // Apenas sessões não deletadas
        },
      archived: showArchived, // true para arquivados, false para não arquivados
    };

    const contacts = await prisma.whatsAppContact.findMany({
      where: contactsWhere,
      include: {
        session: {
          select: {
            id: true,
            sessionName: true,
            connectionStatus: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
      orderBy: {
        lastMessageAt: "desc", // Ordenar por última mensagem (mais recente primeiro)
      },
    });

    console.log("📋 [whatsapp/chats] Total de contatos encontrados:", contacts.length);

    // Para cada contato, buscar a última mensagem
    const chats = await Promise.all(
      contacts.map(async (contact) => {
        // Buscar a última mensagem deste contato
        // Nota: archived tem @default(false) no schema, então nunca será null
        const lastMessage = await prisma.whatsAppMessage.findFirst({
          where: {
            contactId: contact.id,
            archived: showArchived, // true para arquivadas, false para não arquivadas
          },
          orderBy: {
            timestamp: "desc",
          },
          });

        // Construir o chatId (formato: phone@s.whatsapp.net ou phone@g.us para grupos)
        const chatId = contact.isGroup 
          ? `${contact.phone}@g.us`
          : `${contact.phone}@s.whatsapp.net`;

          return {
          id: chatId,
          chatId: contact.id, // ID do contato
          sessionName: contact.session?.sessionName || null,
          sessionId: contact.sessionId,
            channel: "whatsapp",
            contact: {
            id: contact.id,
            name: contact.name || contact.phone || "Sem nome",
            phone: contact.phone,
            avatarUrl: contact.profilePic,
            },
          lastMessage: lastMessage
            ? {
                id: lastMessage.id,
                text: lastMessage.body || lastMessage.caption || "",
                timestamp: lastMessage.timestamp,
                direction: lastMessage.fromMe ? "outbound" : "inbound",
                fromType: lastMessage.fromMe ? "user" : "contact",
                type: lastMessage.type,
              }
            : null,
          tags: contact.tags?.map((ct) => ct.tag) || [],
          lastMessageAt: contact.lastMessageAt || contact.createdAt,
          isGroup: contact.isGroup,
            isAssigned: false,
            isAssignedToCurrentUser: false,
          archived: contact.archived,
          };
        })
      );

    // Log para debug
    console.log("📋 [whatsapp/chats] Total de chats processados:", chats.length);
    const archivedCount = chats.filter((chat) => chat.archived).length;
    console.log("📋 [whatsapp/chats] Chats arquivados:", archivedCount);

    return NextResponse.json(chats);
  } catch (error) {
    console.error("❌ Erro ao buscar chats das sessões:", error);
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
