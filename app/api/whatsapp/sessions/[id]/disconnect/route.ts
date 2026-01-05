import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// PUT - Desconectar sessão (mantém conversas)
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Apenas desconecta, sem marcar como deletada
    // Isso mantém todas as conversas e mensagens
    const session = await prisma.whatsAppSession.update({
      where: { id },
      data: {
        isActive: false,
        connectionStatus: "DISCONNECTED",
        // NÃO marca deletedAt - isso preserva as conversas
      },
    });

    return NextResponse.json({
      status: true,
      message: "Sessão desconectada com sucesso. As conversas foram preservadas.",
      session,
    });
  } catch (err: any) {
    console.error("❌ Erro ao desconectar sessão:", err);
    return NextResponse.json(
      { status: false, error: err.message || "Erro interno" },
      { status: 500 }
    );
  }
}

