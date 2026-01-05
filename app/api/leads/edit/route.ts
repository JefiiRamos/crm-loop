import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";

const prisma = new PrismaClient();

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const {
      leadId,
      name,
      email,
      phone,
      ocupation,
      potentialValue,
      observations,
      status,
      product,
    } = await request.json();

    if (!leadId) {
      return NextResponse.json(
        { error: "ID do lead é obrigatório" },
        { status: 400 }
      );
    }

    // Verificar se o lead existe e não está deletado
    const existingLead = await prisma.lead.findFirst({
      where: { 
        id: leadId,
        deletedAt: null,
      },
      include: { creator: true },
    });

    if (!existingLead) {
      return NextResponse.json(
        { error: "Lead não encontrado ou está na lixeira" },
        { status: 404 }
      );
    }

    // Verificar permissão (criador do lead ou admin)
    const user = await prisma.team.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    // Preparar dados para atualização (apenas campos que foram enviados)
    const updateData: any = {
      updatedAt: new Date(),
    };
    
    // Atualizar apenas os campos que foram fornecidos (não undefined)
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (ocupation !== undefined) updateData.ocupation = ocupation;
    if (potentialValue !== undefined) updateData.potentialValue = potentialValue;
    if (observations !== undefined) updateData.observations = observations;
    if (status !== undefined) updateData.status = status;
    if (product !== undefined) updateData.product = product;

    // Atualizar o lead
    const updatedLead = await prisma.lead.update({
      where: { id: leadId },
      data: updateData,
      include: {
        creator: true,
        proposals: true,
        followups: true,
        meetings: true,
        files: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Lead atualizado com sucesso!",
      lead: updatedLead,
    });
  } catch (error: any) {
    console.error("Error updating lead:", error);
    
    // Tratamento específico para erros de conexão com banco
    if (error?.code === 'P1001' || error?.message?.includes('Can\'t reach database')) {
      return NextResponse.json(
        { error: "Erro de conexão com o banco de dados. Tente novamente." },
        { status: 503 }
      );
    }
    
    // Tratamento para erro de lead não encontrado
    if (error?.code === 'P2025') {
      return NextResponse.json(
        { error: "Lead não encontrado" },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { error: error?.message || "Erro interno do servidor" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
