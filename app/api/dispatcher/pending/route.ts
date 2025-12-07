import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const pendentes = await prisma.campaignDispatch.findMany({
      where: { status: "pending" },
      orderBy: { createdAt: "asc" }
    });

    return NextResponse.json({
      success: true,
      data: pendentes,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
