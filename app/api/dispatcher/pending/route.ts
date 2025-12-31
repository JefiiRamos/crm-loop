import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const now = new Date();

    // Busca mensagens pendentes
    const pendentes = await prisma.campaignDispatch.findMany({
      where: {
        status: "pending",
        deletedAt: null,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
      },
      orderBy: [
        { campaignId: "asc" },
        { contact: "asc" },
        { messageOrder: "asc" },
        { scheduledAt: "asc" },
        { createdAt: "asc" },
      ],
    });

    if (pendentes.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
      });
    }

    // Busca delays das campanhas únicas
    const campaignIds = [...new Set(pendentes.map((p) => p.campaignId))];
    const campaigns = await prisma.campaing.findMany({
      where: { id: { in: campaignIds } },
      select: {
        id: true,
        delay: true,
        contactDelay: true,
      },
    });

    // Busca dados dos contatos únicos (telefones normalizados)
    const phones = [...new Set(pendentes.map((p) => p.contact))];

    // Normaliza telefones para busca (remove caracteres não numéricos)
    const normalizedPhones = phones.map((p) => p.replace(/[^\d]/g, ""));

    // Busca todos os contatos de segmento e normaliza para comparação
    const allSegmentContacts = await prisma.segmentContact.findMany({
      select: {
        id: true,
        phone: true,
        name: true,
        email: true,
        empresa: true,
      },
    });

    // Filtra contatos de segmento cujo telefone normalizado está na lista
    const segmentContacts = allSegmentContacts.filter((c) => {
      const normalized = c.phone.replace(/[^\d]/g, "");
      return normalizedPhones.includes(normalized);
    });

    // Busca sessões únicas para buscar contatos do WhatsApp
    const sessionNames = [...new Set(pendentes.map((p) => p.sessionName))];
    const sessions = await prisma.whatsAppSession.findMany({
      where: { sessionName: { in: sessionNames } },
      select: { id: true, sessionName: true },
    });

    // Busca contatos do WhatsApp de todas as sessões
    const allWhatsAppContacts = await prisma.whatsAppContact.findMany({
      where: {
        sessionId: { in: sessions.map((s) => s.id) },
      },
      select: {
        id: true,
        phone: true,
        name: true,
        sessionId: true,
      },
    });

    // Cria mapa de campanha -> delay
    const campaignMap = new Map(
      campaigns.map((c) => [
        c.id,
        { delay: c.delay, contactDelay: c.contactDelay },
      ])
    );

    // Cria mapa de telefone normalizado -> dados do contato (prioriza SegmentContact)
    const contactMap = new Map();

    // Primeiro adiciona contatos de segmento
    segmentContacts.forEach((c) => {
      const normalizedPhone = c.phone.replace(/[^\d]/g, "");
      contactMap.set(normalizedPhone, {
        name: c.name || "",
        email: c.email || "",
        empresa: c.empresa || "",
        phone: c.phone,
      });
    });

    // Depois adiciona/atualiza contatos do WhatsApp no mapa
    // Para disparos por tag, os contatos vêm do WhatsAppContact, então precisamos garantir que estejam no mapa
    // IMPORTANTE: Se o WhatsAppContact tem nome, sempre prioriza ele (mesmo que exista SegmentContact)
    allWhatsAppContacts.forEach((c) => {
      const normalizedPhone = c.phone.replace(/[^\d]/g, "");
      const existing = contactMap.get(normalizedPhone);

      // Se o WhatsAppContact tem nome válido, sempre usa ele (prioriza WhatsAppContact para tags)
      if (c.name && c.name.trim() !== "") {
        contactMap.set(normalizedPhone, {
          name: c.name.trim(),
          email: existing?.email || "",
          empresa: existing?.empresa || "",
          phone: c.phone,
        });
      } else if (!existing) {
        // Se não existe no mapa e WhatsAppContact não tem nome, adiciona mesmo assim
        contactMap.set(normalizedPhone, {
          name: "",
          email: "",
          empresa: "",
          phone: c.phone,
        });
      }
    });

    // Formata os dados para incluir delay, contactDelay e dados do contato
    const formatted = pendentes.map((p) => {
      const campaign = campaignMap.get(p.campaignId);
      const normalizedContactPhone = p.contact.replace(/[^\d]/g, "");

      // Busca dados do contato no mapa
      let contactData = contactMap.get(normalizedContactPhone);

      // Se não encontrou no mapa, OU se encontrou mas não tem nome válido, tenta buscar diretamente no WhatsAppContact
      // Isso garante que para disparos por tag, sempre use o nome do WhatsAppContact
      if (!contactData || !contactData.name || contactData.name.trim() === "") {
        const session = sessions.find((s) => s.sessionName === p.sessionName);
        if (session) {
          const whatsappContact = allWhatsAppContacts.find((c) => {
            const normalized = c.phone.replace(/[^\d]/g, "");
            return (
              normalized === normalizedContactPhone &&
              c.sessionId === session.id
            );
          });

          if (
            whatsappContact &&
            whatsappContact.name &&
            whatsappContact.name.trim() !== ""
          ) {
            // Se encontrou no WhatsAppContact e tem nome válido, usa ele (prioriza WhatsAppContact para tags)
            contactData = {
              name: whatsappContact.name.trim(),
              email: contactData?.email || "",
              empresa: contactData?.empresa || "",
              phone: whatsappContact.phone,
            };
          } else if (!contactData) {
            // Se não encontrou nada, cria um objeto vazio
            contactData = {
              name: "",
              email: "",
              empresa: "",
              phone: p.contact,
            };
          }
        }
      }

      // Fallback se ainda não encontrou
      if (!contactData) {
        contactData = {
          name: "",
          email: "",
          empresa: "",
          phone: p.contact,
        };
      }

      return {
        ...p,
        delay: campaign?.delay || 30000,
        contactDelay: campaign?.contactDelay || 10000,
        contactData, // Adiciona dados do contato para substituição de variáveis
      };
    });

    return NextResponse.json({
      success: true,
      data: formatted,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
