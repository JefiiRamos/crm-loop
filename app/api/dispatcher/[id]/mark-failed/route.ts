import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { error } = await req.json();

    await prisma.campaignDispatch.update({
      where: { id: params.id },
      data: {
        status: "failed",
        error: error?.substring(0, 500) ?? "Unknown error",
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
