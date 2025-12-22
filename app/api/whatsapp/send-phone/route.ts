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
    let messageData: any;

    if (typeof message === "string") {
      // Tenta parsear se for JSON stringificado
      try {
        messageData = JSON.parse(message);
      } catch {
        // Se não for JSON, usa como texto
        messageData = { type: "text", text: message };
      }
    } else if (typeof message === "object") {
      messageData = message;
    } else {
      messageData = { type: "text", text: String(message) };
    }

    // Remove barras finais duplicadas e sanitiza a URL
    const baseUrl = WHATSAPP_SERVER_URL.replace(/\/+$/, "");
    const sanitizedSessionName = sessionName.trim();

    // Detecta tipo de mensagem e usa rota apropriada
    const messageType = messageData.type || "text";

    if (messageType === "audio" && messageData.audioUrl) {
      // 🔹 Envio de áudio
      console.log(`🎙️ Enviando áudio para ${phone} via sessão ${sessionName}`);
      console.log(`🔗 URL do áudio: ${messageData.audioUrl}`);

      try {
        // Faz download do áudio da URL
        const audioResponse = await axios.get(messageData.audioUrl, {
          responseType: "arraybuffer",
          timeout: 30000,
          maxContentLength: 50 * 1024 * 1024, // 50MB max
          maxBodyLength: 50 * 1024 * 1024,
        });

        const audioBuffer = Buffer.from(audioResponse.data);
        const base64Audio = audioBuffer.toString("base64");

        // Detecta o tipo MIME do áudio pela URL ou header
        const contentType =
          audioResponse.headers["content-type"] || "audio/ogg";
        const audioMimeType = contentType.includes("audio/")
          ? contentType
          : "audio/ogg"; // fallback para ogg

        const sendUrl = `${baseUrl}/${encodeURIComponent(
          sanitizedSessionName
        )}/sendptt`;

        console.log(`🌐 URL completa: ${sendUrl}`);
        console.log(
          `📦 Enviando áudio em base64 (tamanho: ${base64Audio.length} chars, tipo: ${audioMimeType})`
        );

        const response = await axios.post(
          sendUrl,
          {
            telnumber: phone,
            audioPath: `data:${audioMimeType};base64,${base64Audio}`,
          },
          {
            timeout: 90000, // 90 segundos para áudio (aumentado)
          }
        );

        console.log(`✅ Áudio enviado com sucesso:`, response.data);

        return NextResponse.json({
          success: true,
          provider: response.data,
        });
      } catch (audioError: any) {
        console.error("❌ Erro ao enviar áudio:", {
          message: audioError.message,
          response: audioError.response?.data,
          status: audioError.response?.status,
          url: messageData.audioUrl,
        });
        return NextResponse.json(
          {
            error: "Erro ao enviar áudio",
            details:
              audioError.response?.data?.message ||
              audioError.message ||
              "Falha ao processar áudio",
          },
          { status: 500 }
        );
      }
    } else if (messageType === "image" && messageData.imageUrl) {
      // 🔹 Envio de imagem
      console.log(`🖼️ Enviando imagem para ${phone} via sessão ${sessionName}`);

      try {
        const sendUrl = `${baseUrl}/${encodeURIComponent(
          sanitizedSessionName
        )}/sendimage`;
        const caption = messageData.text || "";

        const response = await axios.post(
          sendUrl,
          {
            telnumber: phone,
            imagePath: messageData.imageUrl,
            filename: `image-${Date.now()}.jpg`,
            caption,
          },
          {
            timeout: 60000,
          }
        );

        return NextResponse.json({
          success: true,
          provider: response.data,
        });
      } catch (imageError: any) {
        console.error(
          "❌ Erro ao enviar imagem:",
          imageError.response?.data || imageError.message
        );
        return NextResponse.json(
          {
            error: "Erro ao enviar imagem",
            details: imageError.message || "Falha ao processar imagem",
          },
          { status: 500 }
        );
      }
    } else if (messageType === "video" && messageData.videoUrl) {
      // 🔹 Envio de vídeo - assíncrono para não bloquear
      console.log(`🎥 Enviando vídeo para ${phone} via sessão ${sessionName}`);

      const sendUrl = `${baseUrl}/${encodeURIComponent(
        sanitizedSessionName
      )}/sendvideo`;
      const caption = messageData.text || "";
      const filename = messageData.filename || `video-${Date.now()}.mp4`;

      // Envia de forma assíncrona - não bloqueia a resposta
      // O processamento acontece em background no servidor WPPConnect
      const videoPromise = axios
        .post(
          sendUrl,
          {
            telnumber: phone,
            videoPath: messageData.videoUrl,
            filename,
            caption,
          },
          {
            timeout: 300000, // 5 minutos para processamento completo (mas não esperamos no Promise.race)
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
            // Headers para melhorar performance
            headers: {
              Connection: "keep-alive",
            },
          }
        )
        .catch((err) => {
          // Log do erro mas não bloqueia
          console.error(
            `⚠️ Erro no processamento assíncrono do vídeo para ${phone}:`,
            err.message
          );
        });

      // Não aguarda a resposta - retorna imediatamente
      // Tenta obter resposta rápida mas não bloqueia se demorar
      try {
        const quickResponse = await Promise.race([
          videoPromise,
          new Promise(
            (_, reject) =>
              setTimeout(() => reject(new Error("TIMEOUT_ACCEPTED")), 25000) // 25s para aceitar - tempo suficiente
          ),
        ]);

        return NextResponse.json({
          success: true,
          provider: (quickResponse as any)?.data || {
            message: "Vídeo em processamento",
          },
        });
      } catch (timeoutError: any) {
        // Se deu timeout mas a requisição foi enviada, considera sucesso
        if (timeoutError.message === "TIMEOUT_ACCEPTED") {
          console.log(
            `✅ Requisição de vídeo enviada (processando em background): ${phone}`
          );
          return NextResponse.json({
            success: true,
            provider: { message: "Vídeo em processamento" },
          });
        }

        // Se foi outro erro, tenta novamente de forma síncrona com timeout maior
        try {
          const response = await axios.post(
            sendUrl,
            {
              telnumber: phone,
              videoPath: messageData.videoUrl,
              filename,
              caption,
            },
            {
              timeout: 60000, // 60 segundos como fallback
              maxContentLength: Infinity,
              maxBodyLength: Infinity,
            }
          );

          return NextResponse.json({
            success: true,
            provider: response.data,
          });
        } catch (videoError: any) {
          console.error("❌ Erro ao enviar vídeo:", {
            message: videoError.message,
            code: videoError.code,
            response: videoError.response?.data,
          });

          // Mesmo com erro, se a requisição foi enviada, considera sucesso parcial
          if (
            videoError.code === "ECONNABORTED" ||
            videoError.response?.status === 200
          ) {
            return NextResponse.json({
              success: true,
              provider: { message: "Vídeo em processamento" },
            });
          }

          return NextResponse.json(
            {
              error: "Erro ao enviar vídeo",
              details:
                videoError.response?.data?.message ||
                videoError.message ||
                "Falha ao processar vídeo",
            },
            { status: 500 }
          );
        }
      }
    } else if (messageType === "document" && messageData.documentUrl) {
      // 🔹 Envio de documento
      console.log(
        `📄 Enviando documento para ${phone} via sessão ${sessionName}`
      );

      try {
        const sendUrl = `${baseUrl}/${encodeURIComponent(
          sanitizedSessionName
        )}/senddocument`;

        const response = await axios.post(
          sendUrl,
          {
            telnumber: phone,
            filePath: messageData.documentUrl,
            filename: `document-${Date.now()}.pdf`,
          },
          {
            timeout: 60000,
          }
        );

        return NextResponse.json({
          success: true,
          provider: response.data,
        });
      } catch (docError: any) {
        console.error(
          "❌ Erro ao enviar documento:",
          docError.response?.data || docError.message
        );
        return NextResponse.json(
          {
            error: "Erro ao enviar documento",
            details: docError.message || "Falha ao processar documento",
          },
          { status: 500 }
        );
      }
    } else {
      // 🔹 Envio de texto simples
      const messageText =
        messageData.text || messageData.message || JSON.stringify(messageData);

      const messagePayload = {
        telnumber: phone,
        message: messageText,
      };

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
    }
  } catch (err: any) {
    console.error("❌ DISPATCHER erro:", err.response?.data || err.message);
    return NextResponse.json(
      { error: "Erro ao enviar mensagem", details: err.message },
      { status: 500 }
    );
  }
}
