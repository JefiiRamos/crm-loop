import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import axios from "axios";

const prisma = new PrismaClient();
const WHATSAPP_SERVER_URL =
  process.env.BACKEND_WPP_CONNECT || "https://whatsapp.drzeuscapital.com.br";

export async function POST(req: NextRequest) {
  try {
    const { phone, message, sessionName } = await req.json();

    if (!phone || !message || !sessionName) {
      return NextResponse.json(
        { error: "phone, message e sessionName são obrigatórios" },
        { status: 400 }
      );
    }

    // Debug: verifica se a variável de ambiente está definida
    const envUrl = process.env.BACKEND_WPP_CONNECT;
    console.log(
      `🔍 BACKEND_WPP_CONNECT da env:`,
      envUrl ? "✅ definida" : "❌ não definida"
    );
    console.log(`🔗 URL base usada: ${WHATSAPP_SERVER_URL}`);

    if (!WHATSAPP_SERVER_URL || WHATSAPP_SERVER_URL === "undefined") {
      console.error("❌ BACKEND_WPP_CONNECT não configurado!");
      return NextResponse.json(
        {
          error: "Servidor WhatsApp não configurado",
          details: "BACKEND_WPP_CONNECT não está definida",
        },
        { status: 500 }
      );
    }

    console.log(
      `📨 Enviando (DISPATCHER) para ${phone} via sessão ${sessionName}`
    );

    // Processa a mensagem (pode ser objeto ou string)
    let messageText: string;
    let messagePayload: { telnumber: string; message: string };

    if (typeof message === "string") {
      // Tenta parsear se for JSON stringificado
      try {
        const parsed = JSON.parse(message);
        messageText = parsed.text || parsed.message || message;
      } catch {
        // Se não for JSON, usa como texto
        messageText = message;
      }
    } else if (typeof message === "object") {
      // Se for objeto, extrai o texto
      messageText = message.text || message.message || JSON.stringify(message);
    } else {
      messageText = String(message);
    }

    // Monta payload simples (apenas texto por enquanto)
    // Para mídias, seria necessário usar rotas específicas (/sendimage, /sendvideo, etc)
    messagePayload = {
      telnumber: phone,
      message: messageText,
    };

    // Remove barras finais duplicadas e sanitiza a URL
    const baseUrl = WHATSAPP_SERVER_URL.replace(/\/+$/, "");
    const sanitizedSessionName = sessionName.trim();
    const sendUrl = `${baseUrl}/${sanitizedSessionName}/sendmessage`;

    console.log(`🌐 URL completa: ${sendUrl}`);
    console.log(`📦 Payload:`, JSON.stringify(messagePayload, null, 2));

    // Valida se a URL é válida
    try {
      new URL(sendUrl);
    } catch (urlError) {
      console.error(`❌ URL inválida: ${sendUrl}`);
      return NextResponse.json(
        {
          error: "URL do servidor WhatsApp inválida",
          details: `URL: ${sendUrl}`,
        },
        { status: 500 }
      );
    }

    const response = await axios.post(sendUrl, messagePayload, {
      timeout: 30000,
    });

    return NextResponse.json({
      success: true,
      provider: response.data,
    });
  } catch (err: any) {
    console.error("❌ DISPATCHER erro:", err.response?.data || err.message);
    return NextResponse.json(
      { error: "Erro ao enviar mensagem", details: err.message },
      { status: 500 }
    );
  }
}
