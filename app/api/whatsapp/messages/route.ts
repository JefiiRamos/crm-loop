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

    // Função para normalizar chatId (extrair número de telefone)
    function normalizePhone(phone: string): string {
      if (!phone) return "";
      return phone.replace(/\D/g, "");
    }

    // Função para normalizar chatId para o formato do banco
    function normalizeChatId(chatId: string, sessionId?: string): string[] {
      const formats: string[] = [chatId]; // Incluir o formato original
      
      // Extrair número do telefone do chatId
      const phoneMatch = chatId.match(/^(\d+)@/);
      if (phoneMatch) {
        const phone = phoneMatch[1];
        // Adicionar formato do webhook: phone@c.us-sessionId
        if (sessionId) {
          formats.push(`${phone}@c.us-${sessionId}`);
        }
        // Adicionar formato alternativo: phone@s.whatsapp.net
        formats.push(`${phone}@s.whatsapp.net`);
        // Adicionar formato alternativo: phone@c.us
        formats.push(`${phone}@c.us`);
      }
      
      return [...new Set(formats)]; // Remover duplicatas
    }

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

    // Gerar todos os formatos possíveis de chatId
    const chatIdFormats = normalizeChatId(chatId, finalSessionId || undefined);
    console.log(`📨 [whatsapp/messages] Formatos de chatId a buscar:`, chatIdFormats);

    // Construir filtro de where com OR para múltiplos formatos
    const baseWhere: any = {
      OR: chatIdFormats.map(format => ({ chatId: format })),
    };

    if (finalSessionId) {
      baseWhere.sessionId = finalSessionId;
      console.log(`📨 [whatsapp/messages] Filtrando por sessionId: ${finalSessionId}`);
    } else {
      console.warn("⚠️ [whatsapp/messages] Nenhum sessionId encontrado, buscando mensagens de todas as sessões");
    }

    // Filtrar por archived
    const whereClause = {
      ...baseWhere,
      archived: showArchived,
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

    // Se não encontrou mensagens, tentar buscar pelo contato diretamente
    let firstMsg = messages[0];
    let contact = null;

    if (!firstMsg) {
      // Extrair número do telefone do chatId
      const phoneMatch = chatId.match(/^(\d+)@/);
      if (phoneMatch) {
        const phone = normalizePhone(phoneMatch[1]);
        console.log(`🔍 [whatsapp/messages] Tentando buscar contato pelo telefone: ${phone}`);
        
        // Buscar contato pelo telefone (com ou sem sessionId)
        const contactWhere: any = {
          phone: phone,
        };
        
        if (finalSessionId) {
          contactWhere.sessionId = finalSessionId;
        }
        
        contact = await prisma.whatsAppContact.findFirst({
          where: contactWhere,
          include: {
            session: {
              select: { sessionName: true, connectionStatus: true },
            },
          },
        });

        // Se não encontrou pelo telefone exato, tentar buscar por parte do número
        if (!contact) {
          console.log(`🔍 [whatsapp/messages] Tentando buscar contato por parte do telefone: ${phone.slice(-8)}`);
          contact = await prisma.whatsAppContact.findFirst({
            where: {
              phone: { contains: phone.slice(-8) }, // Últimos 8 dígitos
              ...(finalSessionId ? { sessionId: finalSessionId } : {}),
            },
            include: {
              session: {
                select: { sessionName: true, connectionStatus: true },
              },
            },
          });
        }

        if (contact) {
          console.log(`✅ [whatsapp/messages] Contato encontrado diretamente: ${contact.name || contact.phone}`);
          
          // Tentar buscar mensagens pelo contactId
          const messagesByContact = await prisma.whatsAppMessage.findMany({
            where: {
              contactId: contact.id,
              archived: showArchived,
            },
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

          if (messagesByContact.length > 0) {
            // Adicionar mensagens encontradas ao array (evitar duplicatas)
            const existingIds = new Set(messages.map(m => m.id));
            const newMessages = messagesByContact.filter(m => !existingIds.has(m.id));
            messages.push(...newMessages);
            // Reordenar por timestamp
            messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
            firstMsg = messages[0];
            console.log(`✅ [whatsapp/messages] Encontradas ${messagesByContact.length} mensagens pelo contactId (${newMessages.length} novas)`);
          }
        } else {
          // Se ainda não encontrou, tentar buscar por nome (se o chatId contém texto)
          const nameMatch = chatId.match(/^([^@]+)@/);
          if (nameMatch && nameMatch[1] && !/^\d+$/.test(nameMatch[1])) {
            const searchName = nameMatch[1].trim();
            console.log(`🔍 [whatsapp/messages] Tentando buscar contato pelo nome: ${searchName}`);
            
            // Buscar todos os contatos e filtrar por nome (compatibilidade com diferentes bancos)
            const allContacts = await prisma.whatsAppContact.findMany({
              where: {
                ...(finalSessionId ? { sessionId: finalSessionId } : {}),
                name: { not: null },
              },
              include: {
                session: {
                  select: { sessionName: true, connectionStatus: true },
                },
              },
            });
            
            // Filtrar por nome (case insensitive)
            contact = allContacts.find(c => 
              c.name && c.name && c.name.toLowerCase().includes(searchName.toLowerCase())
            ) || null;
            
            if (contact) {
              console.log(`✅ [whatsapp/messages] Contato encontrado pelo nome: ${contact.name}`);
              
              // Buscar mensagens deste contato
              const messagesByContact = await prisma.whatsAppMessage.findMany({
                where: {
                  contactId: contact.id,
                  archived: showArchived,
                },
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
              
              if (messagesByContact.length > 0) {
                messages.push(...messagesByContact);
                messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
                firstMsg = messages[0];
                console.log(`✅ [whatsapp/messages] Encontradas ${messagesByContact.length} mensagens pelo nome do contato`);
              }
            }
          }
        }
      }
    } else {
      contact = firstMsg.contact;
    }

    // Se ainda não encontrou mensagens mas tem contato, buscar qualquer mensagem do contato
    if (messages.length === 0 && contact) {
      const fallbackMessages = await prisma.whatsAppMessage.findMany({
        where: {
          contactId: contact.id,
          archived: showArchived,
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
      
      if (fallbackMessages.length > 0) {
        messages.push(...fallbackMessages);
        firstMsg = fallbackMessages[0];
        console.log(`✅ [whatsapp/messages] Encontradas ${fallbackMessages.length} mensagens pelo contactId (fallback)`);
      }
    }

    // Se não encontrou mensagens mas encontrou contato, retornar array vazio com informações do contato
    if (!firstMsg && contact) {
      console.log(`✅ [whatsapp/messages] Contato encontrado mas sem mensagens: ${contact.name || contact.phone}`);
      // Retornar array vazio, mas não erro 404
      return NextResponse.json([]);
    }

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
