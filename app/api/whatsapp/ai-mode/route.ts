import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      );
    }

    const { sessionName, enabled } = await request.json();

    if (!sessionName || typeof enabled !== 'boolean') {
      return NextResponse.json(
        { error: 'sessionName e enabled são obrigatórios' },
        { status: 400 }
      );
    }

    // Verificar se a sessão existe e pertence ao usuário
    const whatsappSession = await prisma.whatsAppSession.findUnique({
      where: { sessionName },
      include: { user: true },
    });

    if (!whatsappSession) {
      return NextResponse.json(
        { error: 'Sessão não encontrada' },
        { status: 404 }
      );
    }

    // Verificar se o usuário tem permissão (opcional - pode remover se não precisar)
    if (whatsappSession.user?.email !== session.user.email) {
      return NextResponse.json(
        { error: 'Sem permissão para alterar esta sessão' },
        { status: 403 }
      );
    }

    // Atualizar o modo IA
    const updated = await prisma.whatsAppSession.update({
      where: { sessionName },
      data: { aiModeEnabled: enabled },
    });

    return NextResponse.json({
      success: true,
      aiModeEnabled: updated.aiModeEnabled,
    });
  } catch (error: any) {
    console.error('Erro ao atualizar modo IA:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao atualizar modo IA' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const sessionName = searchParams.get('sessionName');

    if (!sessionName) {
      return NextResponse.json(
        { error: 'sessionName é obrigatório' },
        { status: 400 }
      );
    }

    const whatsappSession = await prisma.whatsAppSession.findUnique({
      where: { sessionName },
      select: { aiModeEnabled: true },
    });

    if (!whatsappSession) {
      return NextResponse.json(
        { error: 'Sessão não encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      aiModeEnabled: whatsappSession.aiModeEnabled,
    });
  } catch (error: any) {
    console.error('Erro ao buscar modo IA:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar modo IA' },
      { status: 500 }
    );
  }
}

