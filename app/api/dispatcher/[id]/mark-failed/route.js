import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(req, { params }) {
  try {
    const id = Number(params.id);
    const body = await req.json();

    const updated = await prisma.dispatch.update({
      where: { id },
      data: {
        status: "failed",
        errorMessage: body?.error || "Erro desconhecido",
      },
    });

    return NextResponse.json(
      { success: true, data: updated },
      { status: 200 }
    );
  } catch (err) {
    console.error("Erro mark-failed:", err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Erro interno",
      },
      { status: 500 }
    );
  }
}
