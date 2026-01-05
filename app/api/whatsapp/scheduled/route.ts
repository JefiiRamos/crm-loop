import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const contactId = searchParams.get("contactId");
    const sessionName = searchParams.get("sessionName");

    if (!contactId || !sessionName) {
      return NextResponse.json(
        { status: false, error: "contactId e sessionName são obrigatórios" },
        { status: 400 }
      );
    }

    // contactId pode ser o ID do contato ou o chatId do WhatsApp
    // Primeiro, tenta buscar como ID do contato
    let contact = await prisma.whatsAppContact.findUnique({
      where: { id: contactId },
      select: { id: true, phone: true, sessionId: true },
    });

    // Se não encontrou, tenta buscar pelo chatId (formato: 5541984877482@s.whatsapp.net)
    if (!contact) {
      const whatsappMessage = await prisma.whatsAppMessage.findFirst({
        where: {
          chatId: contactId,
        },
        select: { contactId: true },
      });
      
      if (whatsappMessage?.contactId) {
        contact = await prisma.whatsAppContact.findUnique({
          where: { id: whatsappMessage.contactId },
          select: { id: true, phone: true, sessionId: true },
        });
      }
    }

    // Se ainda não encontrou, tenta buscar pelo phone (removendo formatação)
    if (!contact) {
      const phoneDigits = contactId.replace(/[^\d]/g, "");
      if (phoneDigits.length >= 10) {
        // Busca sessão primeiro
        const session = await prisma.whatsAppSession.findFirst({
          where: { sessionName },
          select: { id: true },
        });
        
        if (session) {
          contact = await prisma.whatsAppContact.findFirst({
            where: {
              OR: [
                { phone: phoneDigits },
                { phone: { contains: phoneDigits } },
              ],
              sessionId: session.id,
            },
            select: { id: true, phone: true, sessionId: true },
          });
        }
      }
    }

    if (!contact) {
      console.error("[whatsapp/scheduled] Contato não encontrado para:", {
        contactId,
        sessionName,
      });
      // Retorna array vazio em vez de erro 404 para não quebrar a UI
      return NextResponse.json({ status: true, items: [] });
    }

    const phoneDigits = contact.phone.replace(/[^\d]/g, "");

    const items = await prisma.campaignDispatch.findMany({
      where: {
        sessionName,
        contact: phoneDigits,
        status: "pending",
        deletedAt: null,
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        message: true,
        scheduledAt: true,
        createdAt: true,
        status: true,
      },
    });

    const parsed = items.map((i) => {
      let msg: any = null;
      try {
        msg = JSON.parse(i.message);
      } catch {}
      return { ...i, parsedMessage: msg };
    });

    return NextResponse.json({ status: true, items: parsed });
  } catch (err: any) {
    console.error("[whatsapp/scheduled][GET] error:", err);
    return NextResponse.json(
      { status: false, error: err?.message || "Erro interno" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { status: false, error: "id é obrigatório" },
        { status: 400 }
      );
    }

    // marcar como cancelado (status) e soft-delete
    await prisma.campaignDispatch.update({
      where: { id },
      data: { status: "cancelled", deletedAt: new Date() },
    });

    return NextResponse.json({ status: true, cancelled: id });
  } catch (err: any) {
    console.error("[whatsapp/scheduled][DELETE] error:", err);
    return NextResponse.json(
      { status: false, error: err?.message || "Erro interno" },
      { status: 500 }
    );
  }
}
