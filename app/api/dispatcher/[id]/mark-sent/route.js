import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(req, { params }) {
  try {
    const id = Number(params.id);

    const updated = await prisma.dispatch.update({
      where: { id },
      data: {
        status: "sent",
        errorMessage: null,
        providerResponse: "SENT",
      },
    });

    return NextResponse.json(
      { success: true, data: updated },
      { status: 200 }
    );
  } catch (err) {
    console.error("Erro ao marcar como enviado:", err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Erro interno no servidor",
      },
      { status: 500 }
    );
  }
}
