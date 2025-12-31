import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getServerSession } from "next-auth";
import { DateTime } from "luxon";

const prisma = new PrismaClient();

type TemplateWithMessages = {
  id: string;
  name: string;
  messages: {
    id: string;
    text: string | null;
    audioUrl?: string | null;
    imageUrl?: string | null;
    videoUrl?: string | null;
    documentUrl?: string | null;
    scheduledAt?: Date | null;
  }[];
};

export async function POST(req: NextRequest) {
  try {
    const {
      campaignName,
      tagId,
      sessionName,
      sessionNames,
      useAllSessions,
      scheduledAt,
      delay,
      contactDelay,
      templateIds,
    } = await req.json();

    if (!campaignName || !tagId || !templateIds?.length) {
      return NextResponse.json(
        { status: false, error: "Campos obrigatórios ausentes" },
        { status: 400 }
      );
    }

    // Valida que pelo menos uma forma de seleção de sessão foi fornecida
    if (!useAllSessions && !sessionNames?.length && !sessionName) {
      return NextResponse.json(
        { status: false, error: "Selecione pelo menos uma sessão" },
        { status: 400 }
      );
    }

    const Nextsession = await getServerSession().catch(() => null);
    const user = await prisma.team.findFirst({
      where: {
        email: Nextsession?.user.email ?? "",
      },
    });

    let parsedDate: Date | null = null;
    if (scheduledAt) {
      try {
        const luxonDate = DateTime.fromISO(scheduledAt);
        if (luxonDate.isValid) {
          parsedDate = luxonDate.toJSDate();
        } else {
          parsedDate = new Date(scheduledAt);
          if (isNaN(parsedDate.getTime())) {
            return NextResponse.json(
              { status: false, error: "scheduledAt inválido" },
              { status: 400 }
            );
          }
        }
      } catch (error) {
        parsedDate = new Date(scheduledAt);
        if (isNaN(parsedDate.getTime())) {
          return NextResponse.json(
            { status: false, error: "scheduledAt inválido" },
            { status: 400 }
          );
        }
      }
    }

    // 1) Determina quais sessões usar
    let sessions: { id: string; sessionName: string }[] = [];

    if (useAllSessions) {
      // Busca todas as sessões conectadas
      sessions = await prisma.whatsAppSession.findMany({
        where: { connectionStatus: "CONNECTED" },
        select: { id: true, sessionName: true },
      });
    } else if (sessionNames && sessionNames.length > 0) {
      // Busca sessões específicas
      sessions = await prisma.whatsAppSession.findMany({
        where: {
          sessionName: { in: sessionNames },
          connectionStatus: "CONNECTED",
        },
        select: { id: true, sessionName: true },
      });
    } else if (sessionName) {
      // Mantém compatibilidade com versão antiga
      const session = await prisma.whatsAppSession.findFirst({
        where: { sessionName, connectionStatus: "CONNECTED" },
        select: { id: true, sessionName: true },
      });
      if (session) sessions = [session];
    }

    if (!sessions.length) {
      return NextResponse.json(
        { status: false, error: "Nenhuma sessão conectada encontrada" },
        { status: 400 }
      );
    }

    // 2) Valida tag
    const tag = await prisma.whatsAppTag.findUnique({
      where: { id: tagId },
      select: { id: true, name: true },
    });

    if (!tag) {
      return NextResponse.json(
        { status: false, error: "Tag não encontrada" },
        { status: 404 }
      );
    }

    // 3) Cria campanha
    const campaign = await prisma.campaing.create({
      data: {
        name: campaignName,
        delay: delay ?? 30000,
        contactDelay: contactDelay ?? 10000,
        userId: user?.id,
        templates: {
          create: templateIds.map((templateId: string) => ({
            template: { connect: { id: templateId } },
          })),
        },
      },
      include: {
        templates: {
          include: {
            template: {
              include: { messages: { orderBy: { createdAt: "asc" } } },
            },
          },
        },
      },
    });

    const templates: TemplateWithMessages[] = campaign.templates.map(
      (t) => t.template
    ) as any;

    if (!templates.length) {
      return NextResponse.json(
        { status: false, error: "Nenhum template associado" },
        { status: 400 }
      );
    }

    // 4) Busca contatos do WhatsApp que têm a tag selecionada e pertencem às sessões
    const sessionIds = sessions.map((s) => s.id);
    const contactsWithTag = await prisma.whatsAppContact.findMany({
      where: {
        sessionId: { in: sessionIds },
        tags: {
          some: {
            tagId: tagId,
          },
        },
        archived: false, // Apenas contatos não arquivados
      },
      select: {
        id: true,
        phone: true,
        name: true,
        sessionId: true,
      },
    });

    if (!contactsWithTag.length) {
      return NextResponse.json(
        {
          status: false,
          error: `Nenhum contato encontrado com a tag "${tag.name}" nas sessões selecionadas`,
        },
        { status: 400 }
      );
    }

    // 5) Distribui contatos entre as sessões
    const contactsBySession = new Map<string, typeof contactsWithTag>();
    contactsWithTag.forEach((contact) => {
      const session = sessions.find((s) => s.id === contact.sessionId);
      if (session) {
        if (!contactsBySession.has(session.sessionName)) {
          contactsBySession.set(session.sessionName, []);
        }
        contactsBySession.get(session.sessionName)!.push(contact);
      }
    });

    // Se algum contato não está em nenhuma sessão válida, distribui entre todas
    const allContacts = Array.from(contactsBySession.values()).flat();
    const contactsWithoutSession = contactsWithTag.filter(
      (c) => !sessions.find((s) => s.id === c.sessionId)
    );

    // 6) Monta registros de disparo
    const rows: {
      campaignId: string;
      sessionName: string;
      contact: string;
      message: string;
      status: "pending";
      scheduledAt?: Date | null;
      messageOrder: number;
    }[] = [];

    const normalizePhone = (p: string) => p.replace(/[^\d]/g, "");

    // Processa contatos por sessão
    let globalIndex = 0;
    sessions.forEach((session) => {
      const sessionContacts = contactsBySession.get(session.sessionName) || [];
      
      sessionContacts.forEach((contact) => {
        const phone = normalizePhone(contact.phone);
        if (!phone) return;

        let orderCounter = 1;

        // pega o template correspondente à posição do contato
        const tpl = templates[globalIndex % templates.length];

        tpl.messages.forEach((m) => {
          const type = m.audioUrl
            ? "audio"
            : m.imageUrl
            ? "image"
            : m.videoUrl
            ? "video"
            : m.documentUrl
            ? "document"
            : "text";

          const payload = JSON.stringify({
            type,
            text: m.text,
            audioUrl: m.audioUrl || null,
            imageUrl: m.imageUrl || null,
            videoUrl: m.videoUrl || null,
            documentUrl: m.documentUrl || null,
          });

          const effectiveSchedule = m.scheduledAt
            ? (() => {
                try {
                  const luxonDate = DateTime.fromJSDate(new Date(m.scheduledAt));
                  return luxonDate.isValid
                    ? luxonDate.toJSDate()
                    : new Date(m.scheduledAt);
                } catch {
                  return new Date(m.scheduledAt);
                }
              })()
            : parsedDate || null;

          rows.push({
            campaignId: campaign.id,
            sessionName: session.sessionName,
            contact: phone,
            message: payload,
            status: "pending",
            scheduledAt: effectiveSchedule,
            messageOrder: orderCounter++,
          });
        });

        globalIndex++;
      });
    });

    // Distribui contatos sem sessão entre todas as sessões disponíveis
    contactsWithoutSession.forEach((contact, index) => {
      const phone = normalizePhone(contact.phone);
      if (!phone) return;

      const session = sessions[index % sessions.length];
      let orderCounter = 1;

      const tpl = templates[globalIndex % templates.length];

      tpl.messages.forEach((m) => {
        const type = m.audioUrl
          ? "audio"
          : m.imageUrl
          ? "image"
          : m.videoUrl
          ? "video"
          : m.documentUrl
          ? "document"
          : "text";

        const payload = JSON.stringify({
          type,
          text: m.text,
          audioUrl: m.audioUrl || null,
          imageUrl: m.imageUrl || null,
          videoUrl: m.videoUrl || null,
          documentUrl: m.documentUrl || null,
        });

        const effectiveSchedule = m.scheduledAt
          ? (() => {
              try {
                const luxonDate = DateTime.fromJSDate(new Date(m.scheduledAt));
                return luxonDate.isValid
                  ? luxonDate.toJSDate()
                  : new Date(m.scheduledAt);
              } catch {
                return new Date(m.scheduledAt);
              }
            })()
          : parsedDate || null;

        rows.push({
          campaignId: campaign.id,
          sessionName: session.sessionName,
          contact: phone,
          message: payload,
          status: "pending",
          scheduledAt: effectiveSchedule,
          messageOrder: orderCounter++,
        });
      });

      globalIndex++;
    });

    if (!rows.length) {
      return NextResponse.json(
        { status: false, error: "Nada para enfileirar" },
        { status: 400 }
      );
    }

    // 7) Salva no banco
    const batch = await prisma.campaignDispatch.createMany({
      data: rows,
      skipDuplicates: false,
    });

    return NextResponse.json({
      status: true,
      enqueued: batch.count,
      campaignId: campaign.id,
      sessionNames: sessions.map((s) => s.sessionName),
      sessionCount: sessions.length,
      tagId: tag.id,
      tagName: tag.name,
      contactsCount: contactsWithTag.length,
    });
  } catch (err: any) {
    console.error("[create-and-send-by-tag] error:", err);
    return NextResponse.json(
      { status: false, error: err.message || "Erro interno" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}


