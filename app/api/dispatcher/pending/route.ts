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

    // Busca todos os contatos e normaliza para comparação
    // Como não podemos fazer busca com normalização direto no Prisma,
    // buscamos todos e filtramos em memória
    const allContacts = await prisma.segmentContact.findMany({
      select: {
        id: true,
        phone: true,
        name: true,
        email: true,
        empresa: true,
      },
    });

    // Filtra contatos cujo telefone normalizado está na lista
    const contacts = allContacts.filter((c) => {
      const normalized = c.phone.replace(/[^\d]/g, "");
      return normalizedPhones.includes(normalized);
    });

    // Cria mapa de campanha -> delay
    const campaignMap = new Map(
      campaigns.map((c) => [
        c.id,
        { delay: c.delay, contactDelay: c.contactDelay },
      ])
    );

    // Cria mapa de telefone normalizado -> dados do contato
    const contactMap = new Map();
    contacts.forEach((c) => {
      const normalizedPhone = c.phone.replace(/[^\d]/g, "");
      contactMap.set(normalizedPhone, {
        name: c.name || "",
        email: c.email || "",
        empresa: c.empresa || "",
        phone: c.phone,
      });
    });

    // Formata os dados para incluir delay, contactDelay e dados do contato
    const formatted = pendentes.map((p) => {
      const campaign = campaignMap.get(p.campaignId);
      const normalizedContactPhone = p.contact.replace(/[^\d]/g, "");
      const contactData = contactMap.get(normalizedContactPhone) || {
        name: "",
        email: "",
        empresa: "",
        phone: p.contact,
      };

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
