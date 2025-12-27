import { PrismaClient } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import axios from "axios";

const prisma = new PrismaClient();
const WHATSAPP_SERVER_URL = process.env.BACKEND_WPP_CONNECT;

// Função para normalizar o chatId no mesmo formato usado pelo webhook
function normalizeChatIdForDB(phone: string, sessionId: string): string {
  // Remove caracteres não numéricos
  const cleanPhone = phone.replace(/\D/g, "");
  // Retorna no formato usado pelo webhook: phone@c.us-sessionId
  return `${cleanPhone}@c.us-${sessionId}`;
}

export async function POST(request: NextRequest) {
  try {
    const nextSession = await getServerSession(authOptions);

    if (!nextSession?.user?.email) {
      return NextResponse.json(
        {
          status: false,
          error: "Não autenticado",
        },
        { status: 401 }
      );
    }

    // Buscar usuário Team pelo email
    const team = await prisma.team.findUnique({
      where: { email: nextSession.user.email },
      select: { id: true },
    });

    if (!team) {
      return NextResponse.json(
        {
          status: false,
          error: "Usuário não encontrado",
        },
        { status: 404 }
      );
    }

    const { phone, sessionName, name, firstMessage } = await request.json();

    // Validações
    if (!phone || !phone.trim()) {
      return NextResponse.json(
        {
          status: false,
          error: "Número do WhatsApp é obrigatório",
        },
        { status: 400 }
      );
    }

    if (!sessionName || !sessionName.trim()) {
      return NextResponse.json(
        {
          status: false,
          error: "Sessão é obrigatória",
        },
        { status: 400 }
      );
    }

    // Buscar sessão
    const session = await prisma.whatsAppSession.findFirst({
      where: {
        sessionName: sessionName.trim(),
        deletedAt: null,
      },
    });

    if (!session) {
      return NextResponse.json(
        {
          status: false,
          error: "Sessão não encontrada",
        },
        { status: 404 }
      );
    }

    // Verificar se a sessão está conectada
    try {
      const statusResp = await axios.get(
        `${WHATSAPP_SERVER_URL}/${encodeURIComponent(sessionName)}/status`,
        { timeout: 10000 }
      );

      const sessionStatus = statusResp.data?.connectionState || statusResp.data?.state;

      if (sessionStatus !== "CONNECTED") {
        return NextResponse.json(
          {
            status: false,
            error: "Sessão WhatsApp não está conectada",
            details: `Status atual: ${sessionStatus || "DESCONHECIDO"}`,
          },
          { status: 409 }
        );
      }
    } catch (statusErr: any) {
      console.error("❌ Erro ao verificar status da sessão:", statusErr);
      
      // Se o erro for 404 ou 500, permitir continuar (sessão pode não estar no servidor ainda)
      if (statusErr.response?.status === 404 || statusErr.response?.status === 500) {
        console.warn("⚠️ Sessão não encontrada no servidor WPPConnect, mas continuando...");
        // Não bloquear a criação do chat se a sessão não estiver no servidor
      } else {
        return NextResponse.json(
          {
            status: false,
            error: "Não foi possível verificar o status da sessão",
            details: statusErr.message || "Erro desconhecido",
          },
          { status: 502 }
        );
      }
    }

    // Limpar e formatar número
    let cleanPhone = phone.replace(/\D/g, "");
    
    // Se começar com 55, manter; caso contrário, assumir que é número nacional
    if (!cleanPhone.startsWith("55") && cleanPhone.length <= 11) {
      // Adicionar 55 se for número nacional brasileiro
      cleanPhone = "55" + cleanPhone;
    }

    // Formatar número para WhatsApp (adicionar @s.whatsapp.net)
    const formattedPhone = cleanPhone.includes("@")
      ? cleanPhone
      : `${cleanPhone}@s.whatsapp.net`;

    // Verificar se o contato já existe
    let contact = await prisma.whatsAppContact.findFirst({
      where: {
        phone: cleanPhone,
        sessionId: session.id,
      },
    });

    // Flag para saber se o contato é novo
    let isNewContact = false;

    // Criar ou atualizar contato
    if (!contact) {
      contact = await prisma.whatsAppContact.create({
        data: {
          phone: cleanPhone,
          formattedPhone: formattedPhone,
          name: name?.trim() || null,
          sessionId: session.id,
          isGroup: false,
        },
      });
      isNewContact = true;
    } else {
      // Atualizar nome se fornecido
      if (name?.trim()) {
        contact = await prisma.whatsAppContact.update({
          where: { id: contact.id },
          data: { name: name.trim() },
        });
      }
    }

    // Enviar primeira mensagem se fornecida
    if (firstMessage?.trim()) {
      try {
        const response = await axios.post(
          `${WHATSAPP_SERVER_URL}/${encodeURIComponent(sessionName)}/sendmessage`,
          {
            telnumber: cleanPhone,
            message: firstMessage.trim(),
          },
          {
            timeout: 30000,
          }
        );

        if (response.data?.status) {
          console.log("📤 Resposta do envio de mensagem:", JSON.stringify(response.data, null, 2));
          
          // Atualizar última mensagem do contato
          await prisma.whatsAppContact.update({
            where: { id: contact.id },
            data: {
              lastMessageAt: new Date(),
            },
          });

          // Salvar a mensagem no banco de dados
          try {
            // Extrair messageId da resposta (pode vir em diferentes formatos)
            const messageId = response.data?.message?.id?.id || 
                             response.data?.message?.id || 
                             response.data?.id?.id || 
                             response.data?.id || 
                             `sent_${Date.now()}_${cleanPhone}_${session.id}`;

            // Usar o formato do webhook: phone@c.us-sessionId
            const chatIdForMessage = normalizeChatIdForDB(cleanPhone, session.id);

            console.log(`💾 Tentando salvar mensagem:`, {
              messageId,
              chatId: chatIdForMessage,
              sessionId: session.id,
              contactId: contact.id,
              contactPhone: cleanPhone,
            });

            // Verificar se a mensagem já existe (evitar duplicatas)
            const existingMessage = await prisma.whatsAppMessage.findUnique({
              where: { messageId: String(messageId) },
            });

            if (!existingMessage) {
              const savedMessage = await prisma.whatsAppMessage.create({
                data: {
                  messageId: String(messageId),
                  chatId: chatIdForMessage, // Formato: phone@c.us-sessionId (formato do webhook)
                  sessionId: session.id,
                  contactId: contact.id,
                  contactPhone: cleanPhone,
                  fromMe: true,
                  timestamp: new Date(),
                  type: "text",
                  body: firstMessage.trim(),
                  archived: false,
                },
              });

              console.log(`✅ Primeira mensagem salva no banco com sucesso:`, {
                id: savedMessage.id,
                messageId: savedMessage.messageId,
                chatId: savedMessage.chatId,
              });
            } else {
              console.log(`ℹ️ Mensagem já existe no banco: ${messageId}`);
            }
          } catch (saveError: any) {
            console.error("❌ Erro ao salvar primeira mensagem no banco:", saveError);
            console.error("❌ Detalhes do erro:", {
              message: saveError.message,
              code: saveError.code,
              meta: saveError.meta,
            });
            // Não falhar a criação do chat se o salvamento da mensagem falhar
          }
        } else {
          console.warn("⚠️ Mensagem enviada mas status não é true:", response.data);
        }
      } catch (msgError: any) {
        console.error("❌ Erro ao enviar primeira mensagem:", msgError);
        
        // Se for erro de LID, informar ao usuário
        if (msgError.response?.data?.message?.includes('LID') || 
            msgError.message?.includes('LID') || 
            msgError.message?.includes('No LID')) {
          console.warn("⚠️ Número não possui LID - mensagem não pode ser enviada automaticamente");
          // Continuar mesmo assim, o chat foi criado
        }
        // Não falhar a criação do chat se a mensagem falhar
      }
    }

    // Criar lead automaticamente sempre que enviar mensagem via "iniciar novo chat"
    // Isso garante que o contato apareça na coluna "Novos Leads"
    let createdLead = null;
    
      try {
        // Verificar se já existe um lead com este telefone
        const existingLead = await prisma.lead.findFirst({
          where: {
            phone: cleanPhone,
            deletedAt: null,
          },
        });

        if (!existingLead) {
          // Gerar email único baseado no telefone para evitar conflitos
          const timestamp = Date.now();
          const phoneHash = cleanPhone.slice(-8); // últimos 8 dígitos
          const leadEmail = `whatsapp_${phoneHash}_${timestamp}@temp.lead`;

          // Criar lead na coluna "novos_leads"
          createdLead = await prisma.lead.create({
            data: {
            name: contact.name || name?.trim() || `Contato WhatsApp ${cleanPhone.slice(-4)}`,
              email: leadEmail,
              phone: cleanPhone,
              ocupation: "",
              potentialValue: "R$ 0",
              observations: firstMessage?.trim() 
                ? `Contato criado via WhatsApp (Sessão: ${sessionName}). Primeira mensagem: ${firstMessage.trim()}`
                : `Contato criado via WhatsApp (Sessão: ${sessionName})`,
              product: "",
              status: "novos_leads",
              createdBy: team.id,
            },
          });

        console.log("✅ Lead criado automaticamente em 'novos_leads':", {
          id: createdLead.id,
          name: createdLead.name,
          phone: createdLead.phone,
          status: createdLead.status,
        });
      } else {
        // Se o lead já existe, atualizar para garantir que está em "novos_leads"
        // e atualizar observações com a nova mensagem
        if (existingLead.status !== "novos_leads") {
          await prisma.lead.update({
            where: { id: existingLead.id },
            data: {
              status: "novos_leads",
              observations: firstMessage?.trim() 
                ? `${existingLead.observations}\n\nNova mensagem via WhatsApp (${new Date().toLocaleString('pt-BR')}): ${firstMessage.trim()}`
                : `${existingLead.observations}\n\nNovo contato via WhatsApp (${new Date().toLocaleString('pt-BR')})`,
            },
          });
          console.log("✅ Lead existente movido para 'novos_leads':", existingLead.id);
        } else {
          // Atualizar observações mesmo se já estiver em "novos_leads"
          await prisma.lead.update({
            where: { id: existingLead.id },
            data: {
              observations: firstMessage?.trim() 
                ? `${existingLead.observations}\n\nNova mensagem via WhatsApp (${new Date().toLocaleString('pt-BR')}): ${firstMessage.trim()}`
                : existingLead.observations,
            },
          });
          console.log("ℹ️ Lead já existe em 'novos_leads', observações atualizadas:", existingLead.id);
        }
        createdLead = existingLead;
        }
      } catch (leadError: any) {
      console.error("❌ Erro ao criar/atualizar lead automaticamente:", leadError);
        // Não falhar a criação do chat se o lead falhar
    }

    return NextResponse.json({
      status: true,
      contact: {
        id: contact.id,
        phone: contact.phone,
        name: contact.name,
        sessionName: session.sessionName,
        sessionId: session.id,
        chatId: formattedPhone, // Retorna o chatId no formato phone@s.whatsapp.net para o frontend
      },
      lead: createdLead ? {
        id: createdLead.id,
        name: createdLead.name,
        status: createdLead.status,
      } : null,
      message: "Chat criado com sucesso",
    });
  } catch (error: any) {
    console.error("❌ Erro ao criar chat:", error);
    return NextResponse.json(
      {
        status: false,
        error: error.message || "Erro interno do servidor",
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

