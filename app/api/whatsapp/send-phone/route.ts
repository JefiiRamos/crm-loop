import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import axios from "axios";

const prisma = new PrismaClient();
const WHATSAPP_SERVER_URL = process.env.BACKEND_WPP_CONNECT;

export async function POST(req: NextRequest) {
    try {
        const { phone, message, sessionName } = await req.json();

        if (!phone || !message || !sessionName) {
            return NextResponse.json(
                { error: "phone, message e sessionName são obrigatórios" },
                { status: 400 }
            );
        }

        console.log(`📨 Enviando (DISPATCHER) para ${phone} via sessão ${sessionName}`);

        const sendUrl = `${WHATSAPP_SERVER_URL}/${sessionName}/sendmessage`;

        const response = await axios.post(sendUrl, {
            telnumber: phone,
            message
        });

        return NextResponse.json({
            success: true,
            provider: response.data
        });

    } catch (err: any) {
        console.error("❌ DISPATCHER erro:", err.response?.data || err.message);
        return NextResponse.json(
            { error: "Erro ao enviar mensagem", details: err.message },
            { status: 500 }
        );
    }
}
