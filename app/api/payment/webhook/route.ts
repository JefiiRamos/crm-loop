import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    // 🔐 Validação do token do webhook (Kiwify usa Authorization)
    const authHeader = req.headers.get("authorization")

    if (authHeader !== `Bearer ${process.env.KIWIFY_WEBHOOK_TOKEN}`) {
      console.error("Webhook Kiwify: token inválido")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const event = body.event

    console.log("📩 Webhook Kiwify recebido:", {
      event,
      orderId: body.order_id,
    })

    switch (event) {
      case "order.approved":
        await handlePaymentApproved(body)
        break

      case "order.rejected":
      case "order.refunded":
        await handlePaymentCancelled(body)
        break

      case "subscription.canceled":
        await handleSubscriptionCancelled(body)
        break

      default:
        console.log("⚠️ Evento não tratado:", event)
    }

    // ✅ A Kiwify exige resposta 200
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error("❌ Erro no webhook Kiwify:", error)
    return NextResponse.json(
      { error: "Erro interno no webhook" },
      { status: 500 }
    )
  }
}

/* ============================
   HANDLERS
============================ */

async function handlePaymentApproved(data: any) {
  try {
    const orderId = data.order_id
    const email = data.customer?.email
    const kiwifyProductId = data.product?.id

    if (!email || !orderId || !kiwifyProductId) {
      console.error("Dados insuficientes no order.approved:", data)
      return
    }

    // 🛑 IDMPOTÊNCIA — evita webhook duplicado
    const existingSubscription = await prisma.subscription.findUnique({
      where: { kiwifyOrderId: orderId },
    })

    if (existingSubscription) {
      console.log("Webhook duplicado ignorado:", orderId)
      return
    }

    // 🔎 Buscar plano pelo productId da Kiwify
    const plan = await prisma.plan.findUnique({
      where: { kiwifyProductId },
    })

    if (!plan) {
      console.error("Plano não encontrado para productId:", kiwifyProductId)
      return
    }

    // 🔎 Buscar team pelo email
    const team = await prisma.team.findUnique({
      where: { email },
    })

    if (!team) {
      console.error("Team não encontrado para email:", email)
      return
    }

    // 🔄 Cancelar assinatura ativa anterior (se existir)
    await prisma.subscription.updateMany({
      where: {
        teamId: team.id,
        status: "ACTIVE",
      },
      data: {
        status: "CANCELED",
        endedAt: new Date(),
      },
    })

    // ✅ Criar nova assinatura
    await prisma.subscription.create({
      data: {
        teamId: team.id,
        planId: plan.id,
        status: "ACTIVE",
        kiwifyOrderId: orderId,
        kiwifyCustomerEmail: email,
      },
    })

    console.log("✅ ASSINATURA ATIVADA", {
      teamId: team.id,
      plan: plan.name,
      orderId,
    })
  } catch (error) {
    console.error("Erro ao processar order.approved:", error)
  }
}

async function handlePaymentCancelled(data: any) {
  console.log("❌ PAGAMENTO CANCELADO / REEMBOLSADO", {
    orderId: data.order_id,
    email: data.customer?.email,
    event: data.event,
  })

  // 👉 Opcional: marcar assinatura como cancelada
}

async function handleSubscriptionCancelled(data: any) {
  const email = data.customer?.email

  if (!email) return

  const team = await prisma.team.findUnique({
    where: { email },
  })

  if (!team) return

  await prisma.subscription.updateMany({
    where: {
      teamId: team.id,
      status: "ACTIVE",
    },
    data: {
      status: "CANCELED",
      endedAt: new Date(),
    },
  })

  console.log("🔕 ASSINATURA CANCELADA", { teamId: team.id })
}
