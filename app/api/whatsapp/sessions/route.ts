import { PrismaClient } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
const prisma = new PrismaClient();

// GET - Listar todas as sessões
export async function GET() {
  const nextSession = await getServerSession(authOptions);
  try {
    // Buscar usuário Team pelo email (como outras APIs fazem)
    let teamId: number | undefined;
    if (nextSession?.user?.email) {
      const team = await prisma.team.findUnique({
        where: { email: nextSession.user.email },
        select: { id: true },
      });
      teamId = team?.id;
    }

    const sessions = await prisma.whatsAppSession.findMany({
      where: {
        ...(teamId ? { userId: teamId } : {}),
        deletedAt: null,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      status: true,
      sessions,
    });
  } catch (error) {
    console.error("Erro ao buscar sessões:", error);
    return NextResponse.json(
      {
        status: false,
        error: "Erro interno do servidor",
      },
      { status: 500 }
    );
  }
}

// POST - Criar nova sessão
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

    // Buscar usuário Team pelo email (como outras APIs fazem)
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

    const { sessionName } = await request.json();

    if (!sessionName || !sessionName.trim()) {
      return NextResponse.json(
        {
          status: false,
          error: "sessionName é obrigatório",
        },
        { status: 400 }
      );
    }

    // Verificar se já existe uma sessão com esse nome (incluindo deletadas)
    const existingSession = await prisma.whatsAppSession.findUnique({
      where: { 
        sessionName: sessionName.trim()
      },
    });

    if (existingSession) {
      // Se a sessão existe mas está deletada, restaurar
      if (existingSession.deletedAt) {
        const restoredSession = await prisma.whatsAppSession.update({
          where: { id: existingSession.id },
          data: {
            deletedAt: null,
            isActive: true,
            connectionStatus: "DISCONNECTED",
            userId: team.id,
          },
        });
        return NextResponse.json({
          status: true,
          session: restoredSession,
          message: "Sessão restaurada com sucesso",
        });
      }
      
      // Se a sessão já existe e não está deletada, retornar ela
      return NextResponse.json({
        status: true,
        session: existingSession,
        message: "Sessão já existe",
      });
    }

    // Criar nova sessão usando upsert para evitar race conditions
    const session = await prisma.whatsAppSession.upsert({
      where: {
        sessionName: sessionName.trim(),
      },
      update: {
        deletedAt: null,
        isActive: true,
        connectionStatus: "DISCONNECTED",
        userId: team.id,
      },
      create: {
        sessionName: sessionName.trim(),
        connectionStatus: "DISCONNECTED",
        isActive: true,
        userId: team.id,
      },
    });

    return NextResponse.json({
      status: true,
      session,
      message: "Sessão criada com sucesso",
    });
  } catch (error: any) {
    console.error("❌ Erro ao criar sessão:", error);
    return NextResponse.json(
      {
        status: false,
        error: error.message || "Erro interno do servidor",
      },
      { status: 500 }
    );
  }
}

// PUT - Atualizar status da sessão
export async function PUT(request: NextRequest) {
  try {
    const { sessionName, connectionStatus, qrCode, numberInfo } =
      await request.json();
    console.log(numberInfo, sessionName, connectionStatus, qrCode);

    if (!sessionName) {
      return NextResponse.json(
        {
          status: false,
          error: "sessionName é obrigatório",
        },
        { status: 400 }
      );
    }

    const updateData: any = {};

    if (connectionStatus) {
      updateData.connectionStatus = connectionStatus;
    }

    if (qrCode !== undefined) {
      updateData.qrCode = qrCode;
    }

    if (connectionStatus === "CONNECTED") {
      updateData.lastConnected = new Date();
    }
    if (numberInfo !== undefined) {
      updateData.phoneNumber = numberInfo.id;
      updateData.formattedNumber = numberInfo.id;
    }
    console.log(numberInfo);
    console.log(updateData);

    const session = await prisma.whatsAppSession.update({
      where: { sessionName },
      data: updateData,
    });

    return NextResponse.json({
      status: true,
      session,
      message: "Sessão atualizada com sucesso",
    });
  } catch (error) {
    console.error("Erro ao atualizar sessão:", error);
    return NextResponse.json(
      {
        status: false,
        error: "Erro interno do servidor",
      },
      { status: 500 }
    );
  }
}

// DELETE - Deletar sessão
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionName = searchParams.get("sessionName");

    if (!sessionName) {
      return NextResponse.json(
        {
          status: false,
          error: "sessionName é obrigatório",
        },
        { status: 400 }
      );
    }

    await prisma.whatsAppSession.delete({
      where: { sessionName },
    });

    return NextResponse.json({
      status: true,
      message: "Sessão deletada com sucesso",
    });
  } catch (error) {
    console.error("Erro ao deletar sessão:", error);
    return NextResponse.json(
      {
        status: false,
        error: "Erro interno do servidor",
      },
      { status: 500 }
    );
  }
}
