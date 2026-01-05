import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import axios from "axios";

const prisma = new PrismaClient();
const WHATSAPP_SERVER_URL =
  process.env.BACKEND_WPP_CONNECT || "https://whatsapp.drzeuscapital.com.br";

// Função para enviar mensagem via WhatsApp
async function sendWhatsAppMessage(
  phone: string,
  messageData: any,
  sessionName: string
) {
  const baseUrl = WHATSAPP_SERVER_URL.replace(/\/+$/, "");
  const sanitizedSessionName = sessionName.trim();
  const messageType = messageData.type || "text";

  if (messageType === "text") {
    const sendUrl = `${baseUrl}/${sanitizedSessionName}/sendmessage`;
    try {
      const response = await axios.post(
        sendUrl,
        {
          telnumber: phone,
          message:
            messageData.text ||
            messageData.message ||
            JSON.stringify(messageData),
        },
        {
          timeout: 60000, // Aumentado para 60 segundos
          headers: {
            Connection: "keep-alive",
          },
        }
      );
      return { success: true, data: response.data };
    } catch (error: any) {
      // Se for timeout, tenta novamente uma vez
      if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
        console.log(
          `⏳ [dispatcher/process] Timeout na primeira tentativa, tentando novamente...`
        );
        try {
          const retryResponse = await axios.post(
            sendUrl,
            {
              telnumber: phone,
              message:
                messageData.text ||
                messageData.message ||
                JSON.stringify(messageData),
            },
            {
              timeout: 90000, // 90 segundos no retry
              headers: {
                Connection: "keep-alive",
              },
            }
          );
          return { success: true, data: retryResponse.data };
        } catch (retryError: any) {
          console.error(
            `❌ [dispatcher/process] Erro no retry:`,
            retryError.message
          );
          throw retryError;
        }
      }
      throw error;
    }
  } else if (messageType === "image" && messageData.imageUrl) {
    const sendUrl = `${baseUrl}/${sanitizedSessionName}/sendimage`;
    const response = await axios.post(
      sendUrl,
      {
        telnumber: phone,
        imagePath: messageData.imageUrl,
        caption: messageData.text || "",
      },
      { timeout: 60000 } // Aumentado para 60 segundos
    );
    return { success: true, data: response.data };
  } else if (messageType === "video" && messageData.videoUrl) {
    const sendUrl = `${baseUrl}/${sanitizedSessionName}/sendvideo`;
    const response = await axios.post(
      sendUrl,
      {
        telnumber: phone,
        videoPath: messageData.videoUrl,
        caption: messageData.text || "",
      },
      { timeout: 120000 } // 2 minutos para vídeo
    );
    return { success: true, data: response.data };
  } else if (messageType === "audio" && messageData.audioUrl) {
    const audioResponse = await axios.get(messageData.audioUrl, {
      responseType: "arraybuffer",
      timeout: 30000,
    });
    const audioBuffer = Buffer.from(audioResponse.data);
    const base64Audio = audioBuffer.toString("base64");
    const contentType = audioResponse.headers["content-type"] || "audio/ogg";
    const audioMimeType = contentType.includes("audio/")
      ? contentType
      : "audio/ogg";

    const sendUrl = `${baseUrl}/${sanitizedSessionName}/sendptt`;
    const response = await axios.post(
      sendUrl,
      {
        telnumber: phone,
        audioPath: `data:${audioMimeType};base64,${base64Audio}`,
      },
      { timeout: 90000 }
    );
    return { success: true, data: response.data };
  } else if (messageType === "document" && messageData.documentUrl) {
    const sendUrl = `${baseUrl}/${sanitizedSessionName}/sendfile`;
    const response = await axios.post(
      sendUrl,
      {
        telnumber: phone,
        filePath: messageData.documentUrl,
        fileName: messageData.fileName || "documento",
        caption: messageData.text || "",
      },
      { timeout: 90000 } // 90 segundos para documentos
    );
    return { success: true, data: response.data };
  }

  throw new Error(`Tipo de mensagem não suportado: ${messageType}`);
}

// Função para substituir variáveis no texto
function replaceTemplateVariables(
  text: string | null | undefined,
  contactData: {
    nome?: string;
    telefone?: string;
    email?: string;
    empresa?: string;
  }
): string {
  if (!text) return "";

  let replacedText = text;
  replacedText = replacedText.replace(
    /\{\{nome\}\}/gi,
    contactData.nome || "Cliente"
  );
  replacedText = replacedText.replace(
    /\{\{telefone\}\}/gi,
    contactData.telefone || ""
  );
  replacedText = replacedText.replace(
    /\{\{email\}\}/gi,
    contactData.email || ""
  );
  replacedText = replacedText.replace(
    /\{\{empresa\}\}/gi,
    contactData.empresa || ""
  );
  return replacedText;
}

// Função para buscar dados do contato
async function getContactData(
  phone: string,
  sessionId?: string
): Promise<{
  nome?: string;
  telefone?: string;
  email?: string;
  empresa?: string;
}> {
  const normalizedPhone = phone.replace(/[^\d]/g, "");

  // Buscar no SegmentContact
  const allSegmentContacts = await prisma.segmentContact.findMany({
    select: { name: true, phone: true, email: true, empresa: true },
  });

  const segmentContact = allSegmentContacts.find((c) => {
    const contactPhoneNormalized = c.phone.replace(/[^\d]/g, "");
    return contactPhoneNormalized === normalizedPhone;
  });

  if (segmentContact) {
    return {
      nome: segmentContact.name || undefined,
      telefone: segmentContact.phone || phone,
      email: segmentContact.email || undefined,
      empresa: segmentContact.empresa || undefined,
    };
  }

  // Buscar no WhatsAppContact
  if (sessionId) {
    const allWhatsAppContacts = await prisma.whatsAppContact.findMany({
      where: { sessionId },
      select: { name: true, phone: true },
    });

    const whatsappContact = allWhatsAppContacts.find((c) => {
      const contactPhoneNormalized = c.phone.replace(/[^\d]/g, "");
      return contactPhoneNormalized === normalizedPhone;
    });

    if (whatsappContact?.name) {
      return {
        nome: whatsappContact.name,
        telefone: whatsappContact.phone || phone,
        email: undefined,
        empresa: undefined,
      };
    }
  }

  return {
    nome: undefined,
    telefone: phone,
    email: undefined,
    empresa: undefined,
  };
}

// Processar e enviar uma mensagem agendada
async function processScheduledMessage(dispatch: any) {
  try {
    console.log(
      `🔄 [dispatcher/process] Processando mensagem agendada ID: ${dispatch.id}`
    );
    console.log(`   📞 Contato: ${dispatch.contact}`);
    console.log(
      `   📅 Agendado para: ${
        dispatch.scheduledAt?.toISOString() || "imediato"
      }`
    );
    console.log(`   📝 Sessão: ${dispatch.sessionName}`);

    // Buscar sessão
    const session = await prisma.whatsAppSession.findFirst({
      where: { sessionName: dispatch.sessionName },
      select: { id: true, sessionName: true, connectionStatus: true },
    });

    if (!session) {
      console.error(
        `❌ [dispatcher/process] Sessão ${dispatch.sessionName} não encontrada`
      );
      await prisma.campaignDispatch.update({
        where: { id: dispatch.id },
        data: { status: "failed", updatedAt: new Date() },
      });
      return { success: false, error: "Sessão não encontrada" };
    }

    if (session.connectionStatus !== "CONNECTED") {
      console.error(
        `❌ [dispatcher/process] Sessão ${dispatch.sessionName} desconectada (status: ${session.connectionStatus})`
      );
      await prisma.campaignDispatch.update({
        where: { id: dispatch.id },
        data: { status: "failed", updatedAt: new Date() },
      });
      return { success: false, error: "Sessão desconectada" };
    }

    // Buscar dados do contato
    const contactData = await getContactData(dispatch.contact, session.id);

    // Parsear mensagem
    let messageData: any;
    try {
      messageData =
        typeof dispatch.message === "string"
          ? JSON.parse(dispatch.message)
          : dispatch.message;
    } catch {
      messageData = { type: "text", text: String(dispatch.message) };
    }

    // Substituir variáveis
    if (messageData.text) {
      messageData.text = replaceTemplateVariables(
        messageData.text,
        contactData
      );
    }

    // Enviar mensagem usando a mesma lógica do send-phone que funciona
    console.log(
      `📤 [dispatcher/process] Tentando enviar mensagem para ${dispatch.contact}...`
    );

    try {
      const baseUrl = WHATSAPP_SERVER_URL.replace(/\/+$/, "");
      const sanitizedSessionName = dispatch.sessionName.trim();
      const messageType = messageData.type || "text";

      if (messageType === "text") {
        // Verificar status da sessão antes de enviar (como faz o send-message)
        try {
          const statusResp = await axios.get(
            `${baseUrl}/${sanitizedSessionName}/status`,
            { timeout: 10000 }
          );
          const sessionStatus =
            statusResp.data?.connectionState || statusResp.data?.state;
          if (sessionStatus !== "CONNECTED") {
            console.error(
              `❌ [dispatcher/process] Sessão não está conectada: ${sessionStatus}`
            );
            await prisma.campaignDispatch.update({
              where: { id: dispatch.id },
              data: { status: "failed", updatedAt: new Date() },
            });
            return {
              success: false,
              error: `Sessão não conectada: ${sessionStatus}`,
            };
          }
        } catch (statusErr: any) {
          console.warn(
            `⚠️ [dispatcher/process] Não foi possível verificar status, continuando...`
          );
          // Continua mesmo se não conseguir verificar status
        }

        // Enviar mensagem de texto com timeout de 30s (como no send-phone que funciona)
        const sendUrl = `${baseUrl}/${sanitizedSessionName}/sendmessage`;
        const payload = {
          telnumber: dispatch.contact,
          message:
            messageData.text ||
            messageData.message ||
            JSON.stringify(messageData),
        };

        console.log(`🌐 [dispatcher/process] URL: ${sendUrl}`);
        console.log(
          `📦 [dispatcher/process] Payload:`,
          JSON.stringify(payload, null, 2)
        );

        const response = await axios.post(sendUrl, payload, {
          timeout: 30000, // 30 segundos como no send-phone
        });
        console.log(
          `✅ [dispatcher/process] Mensagem enviada com sucesso:`,
          response.status
        );
      } else {
        // Para outros tipos (imagem, vídeo, áudio, documento), usar a função sendWhatsAppMessage
        const sendResult = await sendWhatsAppMessage(
          dispatch.contact,
          messageData,
          dispatch.sessionName
        );
        if (!sendResult.success) {
          throw new Error("Erro ao enviar mensagem");
        }
        console.log(
          `✅ [dispatcher/process] Mensagem ${messageType} enviada com sucesso`
        );
      }
    } catch (sendError: any) {
      console.error(`❌ [dispatcher/process] Erro ao enviar mensagem:`, {
        error: sendError.message,
        code: sendError.code,
        status: sendError.response?.status,
        phone: dispatch.contact,
        sessionName: dispatch.sessionName,
      });

      // Se for timeout, mantém como pending para tentar novamente
      if (
        sendError.code === "ECONNABORTED" ||
        sendError.message?.includes("timeout")
      ) {
        console.log(
          `⏳ [dispatcher/process] Timeout ao enviar, mantendo como pending para retry...`
        );
        return {
          success: false,
          error: "Timeout ao enviar, será tentado novamente",
        };
      }

      // Se for erro de sessão desconectada, marca como failed
      if (
        sendError.response?.status === 409 ||
        sendError.message?.includes("conectada")
      ) {
        await prisma.campaignDispatch.update({
          where: { id: dispatch.id },
          data: { status: "failed", updatedAt: new Date() },
        });
        return { success: false, error: "Sessão desconectada" };
      }

      // Para outros erros, mantém como pending para tentar novamente
      console.log(
        `⏳ [dispatcher/process] Erro ao enviar, mantendo como pending para retry...`
      );
      return {
        success: false,
        error: sendError.message || "Erro ao enviar, será tentado novamente",
      };
    }

    // Marcar como enviada
    await prisma.campaignDispatch.update({
      where: { id: dispatch.id },
      data: { status: "sent", updatedAt: new Date() },
    });

    console.log(`✅ Mensagem ${dispatch.id} enviada com sucesso`);
    return { success: true };
  } catch (error: any) {
    console.error(`❌ Erro ao processar mensagem ${dispatch.id}:`, error);
    await prisma.campaignDispatch.update({
      where: { id: dispatch.id },
      data: { status: "failed", updatedAt: new Date() },
    });
    return { success: false, error: error.message };
  }
}

export async function POST() {
  try {
    const now = new Date();
    console.log(
      `🕐 [dispatcher/process] Verificando mensagens agendadas às ${now.toISOString()}`
    );

    // Buscar mensagens pendentes que já devem ser enviadas
    const pendentes = await prisma.campaignDispatch.findMany({
      where: {
        status: "pending",
        deletedAt: null,
        OR: [
          { scheduledAt: null }, // Sem agendamento (enviar imediatamente)
          { scheduledAt: { lte: now } }, // Agendadas para agora ou antes
        ],
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "asc" }],
      take: 10, // Processar até 10 por vez para não sobrecarregar
    });

    console.log(
      `📋 [dispatcher/process] Encontradas ${pendentes.length} mensagens pendentes`
    );

    if (pendentes.length > 0) {
      pendentes.forEach((p, idx) => {
        console.log(
          `  ${idx + 1}. ID: ${p.id}, Contato: ${p.contact}, Agendado para: ${
            p.scheduledAt?.toISOString() || "imediato"
          }`
        );
      });
    }

    if (pendentes.length === 0) {
      return NextResponse.json({
        success: true,
        processed: 0,
        message: "Nenhuma mensagem para processar",
      });
    }

    // Processar cada mensagem
    const results = await Promise.allSettled(
      pendentes.map((dispatch) => processScheduledMessage(dispatch))
    );

    const successful = results.filter(
      (r) => r.status === "fulfilled" && r.value.success
    ).length;
    const failed = results.length - successful;

    return NextResponse.json({
      success: true,
      processed: pendentes.length,
      successful,
      failed,
      message: `Processadas ${pendentes.length} mensagens: ${successful} enviadas, ${failed} falharam`,
    });
  } catch (error: any) {
    console.error("❌ Erro ao processar mensagens agendadas:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Erro interno" },
      { status: 500 }
    );
  }
}

// GET também funciona para facilitar chamadas de cron
// Este endpoint pode ser chamado por:
// 1. Cron job do Vercel (configurado em vercel.json)
// 2. Serviços externos de cron (como EasyCron, cron-job.org)
// 3. Frontend (quando o usuário está usando a aplicação)
export async function GET() {
  // Verificar se é uma chamada de cron (header especial do Vercel)
  const isCronCall =
    process.env.VERCEL === "1" && (process.env.CRON_SECRET || true); // Vercel adiciona headers especiais

  console.log("🔄 [dispatcher/process] GET chamado", {
    isCronCall,
    timestamp: new Date().toISOString(),
  });

  return POST();
}
