import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// GET - Listar pipelines do usuário
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userEmail = searchParams.get("userEmail");

    if (!userEmail) {
      return NextResponse.json(
        { error: "userEmail é obrigatório" },
        { status: 400 }
      );
    }

    // Buscar o ID do usuário pelo email
    const user = await prisma.team.findUnique({
      where: { email: userEmail },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    // Buscar pipelines do usuário (não deletados)
    const pipelines = await prisma.pipeline.findMany({
      where: {
        userId: user.id,
        deletedAt: null,
      },
      orderBy: {
        order: "asc",
      },
    });

    // Se não houver pipelines, retornar os padrão
    if (pipelines.length === 0) {
      const defaultPipelines = [
        { id: "novos_leads", title: "Novos Leads", color: "bg-blue-500", order: 0 },
        { id: "primeiro_contato", title: "Primeiro Contato", color: "bg-purple-500", order: 1 },
        { id: "agendamento", title: "Agendamento", color: "bg-yellow-500", order: 2 },
        { id: "reuniao", title: "Reunião", color: "bg-orange-500", order: 3 },
        { id: "negociacao", title: "Negociação", color: "bg-green-500", order: 4 },
        { id: "proposta", title: "Proposta", color: "bg-green-500", order: 5 },
        { id: "lixeira", title: "Lixeira", color: "bg-red-800", order: 6 },
      ];
      return NextResponse.json(defaultPipelines);
    }

    return NextResponse.json(pipelines);
  } catch (error) {
    console.error("Erro ao buscar pipelines:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

// POST - Criar ou atualizar pipelines (batch)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pipelines, userEmail } = body;

    if (!userEmail || !pipelines || !Array.isArray(pipelines)) {
      return NextResponse.json(
        { error: "userEmail e pipelines são obrigatórios" },
        { status: 400 }
      );
    }

    // Buscar o ID do usuário pelo email
    const user = await prisma.team.findUnique({
      where: { email: userEmail },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    // Soft delete de todos os pipelines existentes do usuário
    await prisma.pipeline.updateMany({
      where: {
        userId: user.id,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
      },
    });

    // Criar ou atualizar pipelines usando upsert para evitar conflito de chave primária
    const createdPipelines = await Promise.all(
      pipelines.map((pipeline: any, index: number) => {
        const pipelineId = pipeline.id || `pipeline_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`;
        
        return prisma.pipeline.upsert({
          where: {
            id: pipelineId,
          },
          update: {
            title: pipeline.title,
            color: pipeline.color,
            order: index,
            userId: user.id,
            deletedAt: null, // Restaurar se estava soft-deleted
          },
          create: {
            id: pipelineId,
            title: pipeline.title,
            color: pipeline.color,
            order: index,
            userId: user.id,
          },
        });
      })
    );

    return NextResponse.json({
      success: true,
      pipelines: createdPipelines,
    });
  } catch (error: any) {
    console.error("Erro ao salvar pipelines:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

// PUT - Atualizar pipeline individual
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, title, color, order, userEmail } = body;

    if (!id || !userEmail) {
      return NextResponse.json(
        { error: "ID e userEmail são obrigatórios" },
        { status: 400 }
      );
    }

    // Buscar o ID do usuário pelo email
    const user = await prisma.team.findUnique({
      where: { email: userEmail },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    // Verificar se o pipeline pertence ao usuário
    const existingPipeline = await prisma.pipeline.findFirst({
      where: {
        id,
        userId: user.id,
        deletedAt: null,
      },
    });

    if (!existingPipeline) {
      return NextResponse.json(
        { error: "Pipeline não encontrado" },
        { status: 404 }
      );
    }

    // Atualizar pipeline
    const updatedPipeline = await prisma.pipeline.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(color && { color }),
        ...(order !== undefined && { order }),
      },
    });

    return NextResponse.json(updatedPipeline);
  } catch (error: any) {
    console.error("Erro ao atualizar pipeline:", error);

    if (error.code === "P2025") {
      return NextResponse.json(
        { error: "Pipeline não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

// DELETE - Soft delete de pipeline
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pipelineId = searchParams.get("id");
    const userEmail = searchParams.get("userEmail");

    if (!pipelineId || !userEmail) {
      return NextResponse.json(
        { error: "ID e userEmail são obrigatórios" },
        { status: 400 }
      );
    }

    // Buscar o ID do usuário pelo email
    const user = await prisma.team.findUnique({
      where: { email: userEmail },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    // Verificar se o pipeline pertence ao usuário
    const existingPipeline = await prisma.pipeline.findFirst({
      where: {
        id: pipelineId,
        userId: user.id,
        deletedAt: null,
      },
    });

    if (!existingPipeline) {
      return NextResponse.json(
        { error: "Pipeline não encontrado" },
        { status: 404 }
      );
    }

    // Soft delete
    const deletedPipeline = await prisma.pipeline.update({
      where: { id: pipelineId },
      data: { deletedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      message: "Pipeline removido com sucesso",
      pipeline: deletedPipeline,
    });
  } catch (error: any) {
    console.error("Erro ao deletar pipeline:", error);

    if (error.code === "P2025") {
      return NextResponse.json(
        { error: "Pipeline não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

