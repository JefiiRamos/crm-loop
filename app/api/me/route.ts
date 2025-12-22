import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerAuth } from "@/lib/server-auth"

export async function GET() {
  try {
    // 🔐 Usuário autenticado (Team)
    const team = await getServerAuth()

    if (!team) {
      return NextResponse.json(
        { error: "Não autenticado" },
        { status: 401 }
      )
    }

    // 🔎 Buscar assinatura ativa com plano
    const subscription = await prisma.subscription.findFirst({
      where: {
        teamId: team.id,
        status: "ACTIVE",
      },
      include: {
        plan: true,
      },
    })

    // ✅ Resposta padronizada
    return NextResponse.json({
      id: team.id,
      name: team.name,
      email: team.email,
      role: team.position ?? null,
      accessStatus: team.accessStatus ?? null,

      subscription: subscription
        ? {
            id: subscription.id,
            status: subscription.status,
            startedAt: subscription.startedAt,
            endedAt: subscription.endedAt,
            plan: {
              id: subscription.plan.id,
              name: subscription.plan.name,
              price: subscription.plan.price,
              interval: subscription.plan.interval,
              maxUsers: subscription.plan.maxUsers,
              maxWhatsapps: subscription.plan.maxWhatsapps,
            },
          }
        : null,
    })
  } catch (error) {
    console.error("Erro em /api/me:", error)
    return NextResponse.json(
      { error: "Erro interno" },
      { status: 500 }
    )
  }
}
