import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
    try {
        const pendentes = await prisma.dispatch.findMany({
            where: { status: "pending" },
            orderBy: { createdAt: "asc" }
        });

        return NextResponse.json({
            success: true,
            data: pendentes.map((d) => ({
                id: d.id,
                phone: d.phone,
                message: d.message,
                sessionName: d.sessionName
            }))
        });

    } catch (error) {
        console.error("Erro ao buscar pendentes:", error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
