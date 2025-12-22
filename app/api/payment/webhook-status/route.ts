import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

/**
 * Rota para verificar o status do webhook e assinaturas
 * GET /api/payment/webhook-status
 */
export async function GET() {
  try {
    // 1. Verificar planos
    const plans = await prisma.plan.findMany({
      select: {
        id: true,
        name: true,
        kiwifyProductId: true,
        price: true,
      },
    })

    // 2. Verificar todas as assinaturas
    const subscriptions = await prisma.subscription.findMany({
      include: {
        plan: true,
        team: {
          select: {
            email: true,
            name: true,
          },
        },
      },
      orderBy: {
        startedAt: "desc",
      },
      take: 10, // Últimas 10
    })

    // 3. Verificar usuário específico
    const user = await prisma.team.findUnique({
      where: { email: "jefaoodev@gmail.com" },
      include: {
        subscriptions: {
          include: {
            plan: true,
          },
          orderBy: {
            startedAt: "desc",
          },
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        plans: {
          total: plans.length,
          items: plans,
        },
        subscriptions: {
          total: subscriptions.length,
          recent: subscriptions,
        },
        user: user
          ? {
              id: user.id,
              name: user.name,
              email: user.email,
              accessStatus: user.accessStatus,
              subscriptions: user.subscriptions.map((sub) => ({
                id: sub.id,
                status: sub.status,
                plan: sub.plan.name,
                orderId: sub.kiwifyOrderId,
                startedAt: sub.startedAt,
              })),
            }
          : null,
        webhookConfig: {
          tokenConfigured: !!process.env.KIWIFY_WEBHOOK_TOKEN,
          signatureConfigured: !!process.env.KIWIFY_WEBHOOK_SIGNATURE,
          nodeEnv: process.env.NODE_ENV,
        },
      },
    })
  } catch (error: any) {
    console.error("Erro ao verificar status do webhook:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    )
  }
}

